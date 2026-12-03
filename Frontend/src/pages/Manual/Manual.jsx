import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  Settings,
  XCircle,
  Send,
  MoreVertical,
  X,
  ArrowUpRight,
  ArrowDownRight,
  Check,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Target,
  ShieldAlert,
  Edit2,
} from "lucide-react";
import toast from "react-hot-toast";
import { useManualStore } from "../../store/manualStore";
import { useDashboardStore } from "../../store/dashboardStore";
import { useAuthStore } from "../../store/authStore";
import { useWebSocketStore } from "../../store/websocketStore";

export default function Manual() {
  const {
    positions,
    pendingOrders,
    removePositionFromStore,
    setStrikeList,
    manualCE,
    manualPE,
    updateBackendStrike,
  } = useManualStore();

  const { lotSize } = useDashboardStore();
  const { watchlist } = useWebSocketStore();
  const apiUrl = useAuthStore((state) => state.apiUrl);
  const [availableStrikes, setAvailableStrikes] = useState([]);

  // Collapse Toggle States
  const [collapsed, setCollapsed] = useState({
    form: false,
    watchlist: false,
    buy: false,
    sell: false,
    pending: false,
  });

  const toggleCollapse = (section) => {
    setCollapsed((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  // Order Form
  const { register, handleSubmit, reset, setValue } = useForm({
    defaultValues: {
      strike: "",
      type: "CE",
      orderType: "Buy",
      qty: lotSize || 65,
      limit: "",
      indexLimit: "",
    },
  });

  // Watchlist State
  const [watchRows, setWatchRows] = useState([
    {
      type: "CE",
      strike: "",
      ltp: 0.0,
      iv: 0.0,
      delta: 0.0,
      gamma: 0.0,
      lot: lotSize || 65,
      limit: "",
      indexLimit: "",
    },
    {
      type: "PE",
      strike: "",
      ltp: 0.0,
      iv: 0.0,
      delta: 0.0,
      gamma: 0.0,
      lot: lotSize || 65,
      limit: "",
      indexLimit: "",
    },
  ]);

  const [activePopover, setActivePopover] = useState(null);
  const [activePosPopover, setActivePosPopover] = useState(null);
  const [activePopoverData, setActivePopoverData] = useState({
    target: "",
    sl: "",
    indexTarget: "",
  });

  const [activeBuyPositions, setActiveBuyPositions] = useState([]);
  const [activeSellPositions, setActiveSellPositions] = useState([]);
  const [pendingPositions, setPendingPositions] = useState([]);

  const [isStrikeModalOpen, setIsStrikeModalOpen] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [tempStrike, setTempStrike] = useState("");

  useEffect(() => {
    const fetchStrikes = async () => {
      if (!apiUrl) return;
      try {
        const res = await fetch(`${apiUrl}/manual/strikelist/`);
        if (res.ok) {
          const data = await res.json();
          const list = data.StrikeList || [];
          if (Array.isArray(list) && list.length > 0) {
            setAvailableStrikes(list);
            setStrikeList(list);
            setValue("strike", list[0]);
            setTempStrike(list[0]);
          }
        }
      } catch (err) {
        console.error("Strikelist fetch error:", err);
      }
    };
    fetchStrikes();
  }, [apiUrl, setValue, setStrikeList]);

  useEffect(() => {
    setWatchRows((prev) =>
      prev.map((row) => {
        if (row.type === "CE" && manualCE.strike) {
          return {
            ...row,
            strike: manualCE.strike,
            ltp: manualCE.ltp !== undefined ? manualCE.ltp : row.ltp,
            iv: manualCE.iv !== undefined ? manualCE.iv : row.iv,
            delta: manualCE.delta !== undefined ? manualCE.delta : row.delta,
          };
        }
        if (row.type === "PE" && manualPE.strike) {
          return {
            ...row,
            strike: manualPE.strike,
            ltp: manualPE.ltp !== undefined ? manualPE.ltp : row.ltp,
            iv: manualPE.iv !== undefined ? manualPE.iv : row.iv,
            delta: manualPE.delta !== undefined ? manualPE.delta : row.delta,
          };
        }
        return row;
      }),
    );
  }, [manualCE, manualPE]);

  useEffect(() => {
    if (positions && Object.keys(positions).length > 0) {
      const real = Object.entries(positions).map(([oid, data]) => ({
        oid,
        ...data,
      }));
      const b = real.filter(
        (p) => p.Ordertype === "BUY" || p.Ordertype === "B",
      );
      const s = real.filter(
        (p) => p.Ordertype === "SELL" || p.Ordertype === "S",
      );
      setActiveBuyPositions(b);
      setActiveSellPositions(s);
    } else {
      setActiveBuyPositions([]);
      setActiveSellPositions([]);
    }
  }, [positions]);

  useEffect(() => {
    if (pendingOrders) {
      setPendingPositions((prev) => {
        const backendIds = Object.keys(pendingOrders);
        let updated = [...prev];
        updated = updated.filter((p) => backendIds.includes(String(p.id)));

        backendIds.forEach((id) => {
          const backendPos = pendingOrders[id];
          const existingIdx = updated.findIndex(
            (p) => String(p.id) === String(id),
          );

          if (existingIdx === -1) {
            updated.push({ id, ...backendPos });
          } else {
            updated[existingIdx].ltp = backendPos.ltp;
          }
        });
        return updated;
      });
    }
  }, [pendingOrders]);

  const sendManualOrder = async (orderPayload) => {
    if (!apiUrl) {
      toast.error("API URL not found. Please log in again.");
      return false;
    }
    try {
      const res = await fetch(`${apiUrl}/manual/placeOrder/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderPayload),
      });
      return res.ok;
    } catch (err) {
      console.error("Order error:", err);
      return false;
    }
  };

  const updateBackendPositionTriggers = async (oid, triggersData) => {
    if (!apiUrl) return;
    try {
      await fetch(`${apiUrl}/manual/update_position/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ Oid: oid, ...triggersData }),
      });
    } catch (err) {
      console.error("Update position triggers error:", err);
    }
  };

  const onSubmit = async (data) => {
    let currentLtp = 0;
    const matchedRow = watchRows.find(
      (r) => String(r.strike) === String(data.strike) && r.type === data.type,
    );

    if (matchedRow) {
      currentLtp = parseFloat(matchedRow.ltp) || 0;
    }

    const limitInput = parseFloat(data.limit);
    const finalLimit = isNaN(limitInput) ? 0 : limitInput;

    const payload = {
      type: "form",
      Operation: "take",
      OrderData: {
        strike: parseFloat(data.strike),
        type: data.type,
        index: data.indexLimit ? parseFloat(data.indexLimit) : 0,
        limit: finalLimit,
        qty: parseInt(data.qty, 10),
        Price: currentLtp, 
        Ordertype: data.orderType === "Buy" ? "BUY" : "SELL",
      },
    };

    const success = await sendManualOrder(payload);
    if (success) {
      toast.success(
        `${data.orderType} Order sent: ${data.strike} ${data.type}`,
      );
      reset({
        strike: availableStrikes[0] || "",
        type: "CE",
        orderType: "Buy",
        qty: lotSize || 65,
        limit: "",
        indexLimit: "",
      });
    }
  };

  const handleWatchlistAction = async (row, actionType) => {
    const currentLtp = parseFloat(row.ltp) || 0;
    const limitInput = parseFloat(row.limit);
    const finalLimit = isNaN(limitInput) ? 0 : limitInput;

    const payload = {
      type: "form",
      Operation: "take",
      OrderData: {
        strike: parseFloat(row.strike),
        type: row.type,
        index: row.indexLimit ? parseFloat(row.indexLimit) : 0,
        limit: finalLimit,
        qty: parseInt(row.lot, 10),
        Price: currentLtp, 
        Ordertype: actionType === "Buy" ? "BUY" : "SELL",
      },
    };

    const success = await sendManualOrder(payload);
    if (success) {
      toast.success(`${actionType} Order Placed: ${row.strike} ${row.type}`);
    }
  };

  const handleExitSingleBuy = async (pos) => {
    const payload = {
      type: "direct",
      Operation: "exit",
      OrderData: {
        token: pos.token || "",
        qty: pos.qty,
        Price: pos.ltp || 0,
        Ordertype: "SELL",
        Oid: pos.oid,
      },
    };
    const success = await sendManualOrder(payload);
    if (success) {
      setActiveBuyPositions((prev) => prev.filter((p) => p.oid !== pos.oid));
      removePositionFromStore(pos.oid);
      toast.success(`Exited Buy Position: ${pos.Symbol || pos.strike}`);
    }
  };

  const handleExitSingleSell = async (pos) => {
    const payload = {
      type: "direct",
      Operation: "exit",
      OrderData: {
        token: pos.token || "",
        qty: pos.qty,
        Price: pos.ltp || 0,
        Ordertype: "BUY",
        Oid: pos.oid,
      },
    };
    const success = await sendManualOrder(payload);
    if (success) {
      setActiveSellPositions((prev) => prev.filter((p) => p.oid !== pos.oid));
      removePositionFromStore(pos.oid);
      toast.success(`Exited Sell Position: ${pos.Symbol || pos.strike}`);
    }
  };

  // -------------------------------------------------------------
  // Bulk Exit Functions for "Exit All"
  // -------------------------------------------------------------
  const handleExitAllBuy = async () => {
    if (activeBuyPositions.length === 0) return;
    const payload = {
      type: "bulk",
      Operation: "exit_all",
      Orders: activeBuyPositions.map((pos) => ({
        token: pos.token || "",
        qty: pos.qty,
        Price: pos.ltp || 0,
        Ordertype: "SELL",
        Oid: pos.oid,
        strike: pos.strike || pos.Symbol,
        type: pos.type
      }))
    };
    const success = await sendManualOrder(payload);
    if (success) {
      activeBuyPositions.forEach((pos) => removePositionFromStore(pos.oid));
      setActiveBuyPositions([]);
      toast.success(`Exited All Buy Positions Successfully`);
    }
  };

  const handleExitAllSell = async () => {
    if (activeSellPositions.length === 0) return;
    const payload = {
      type: "bulk",
      Operation: "exit_all",
      Orders: activeSellPositions.map((pos) => ({
        token: pos.token || "",
        qty: pos.qty,
        Price: pos.ltp || 0,
        Ordertype: "BUY",
        Oid: pos.oid,
        strike: pos.strike || pos.Symbol,
        type: pos.type
      }))
    };
    const success = await sendManualOrder(payload);
    if (success) {
      activeSellPositions.forEach((pos) => removePositionFromStore(pos.oid));
      setActiveSellPositions([]);
      toast.success(`Exited All Sell Positions Successfully`);
    }
  };

  const openPosTriggerPopover = (pos) => {
    if (activePosPopover === pos.oid) {
      setActivePosPopover(null);
    } else {
      setActivePosPopover(pos.oid);
      setActivePopoverData({
        target: pos.target || "",
        sl: pos.sl || "",
        indexTarget: pos.index_target || pos.indexTarget || "",
      });
    }
  };

  const handlePopoverDataChange = (field, value) => {
    setActivePopoverData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSaveBuyTriggers = (pos) => {
    const triggersData = {
      target: activePopoverData.target
        ? parseFloat(activePopoverData.target)
        : 0,
      sl: activePopoverData.sl ? parseFloat(activePopoverData.sl) : 0,
      index_target: activePopoverData.indexTarget
        ? parseFloat(activePopoverData.indexTarget)
        : 0,
    };

    setActiveBuyPositions((prev) =>
      prev.map((p) =>
        p.oid === pos.oid
          ? {
              ...p,
              target: triggersData.target,
              sl: triggersData.sl,
              indexTarget: triggersData.index_target,
            }
          : p,
      ),
    );

    updateBackendPositionTriggers(pos.oid, triggersData);
    setActivePosPopover(null);
    toast.success("Triggers saved to backend");
  };

  const handleSaveSellTriggers = (pos) => {
    const triggersData = {
      target: activePopoverData.target
        ? parseFloat(activePopoverData.target)
        : 0,
      sl: activePopoverData.sl ? parseFloat(activePopoverData.sl) : 0,
      index_target: activePopoverData.indexTarget
        ? parseFloat(activePopoverData.indexTarget)
        : 0,
    };

    setActiveSellPositions((prev) =>
      prev.map((p) =>
        p.oid === pos.oid
          ? {
              ...p,
              target: triggersData.target,
              sl: triggersData.sl,
              indexTarget: triggersData.index_target,
            }
          : p,
      ),
    );

    updateBackendPositionTriggers(pos.oid, triggersData);
    setActivePosPopover(null);
    toast.success("Triggers saved to backend");
  };

  // -------------------------------------------------------------
  // Pending Orders API Call Helper
  // -------------------------------------------------------------
  const sendPendingAction = async (payload) => {
    if (!apiUrl) {
      toast.error('API URL not found.');
      return false;
    }
    try {
      const res = await fetch(`${apiUrl}/manual/pending`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = await res.json();
        return data.status === "Success";
      }
    } catch (err) {
      console.error('Pending action error:', err);
    }
    return false;
  };

  const handleCancelAllPending = () => {
    toast.success("Cancelled all Pending orders (Demo)");
  };

  const handleCancelPendingOrder = async (id, strike, type) => {
    const payload = {
      operation: "cancle",
      Oid: id
    };
    const success = await sendPendingAction(payload);
    if (success) {
      toast.success(`Cancel request sent for ${strike} ${type}`);
    } else {
      toast.error("Failed to cancel pending order");
    }
  };

  const handleModifyPendingOrder = async (pos) => {
    const payload = {
      operation: "update",
      Oid: pos.id,
      index: parseFloat(pos.index) || 0,
      limit: parseFloat(pos.limit) || 0,
      qty: parseInt(pos.qty, 10) || 0
    };
    const success = await sendPendingAction(payload);
    if (success) {
      toast.success(`Modification sent: ${pos.strike} ${pos.type}`);
    } else {
      toast.error("Failed to modify pending order");
    }
  };

  const handlePendingPositionChange = (id, field, value) => {
    setPendingPositions((prev) =>
      prev.map((pos) => (pos.id === id ? { ...pos, [field]: value } : pos)),
    );
  };

  const handleWatchRowChange = (type, field, value) => {
    setWatchRows((prev) =>
      prev.map((row) => (row.type === type ? { ...row, [field]: value } : row)),
    );
  };

  const openStrikeModal = (type, currentStrike) => {
    setEditingType(type);
    setTempStrike(currentStrike || availableStrikes[0] || "");
    setIsStrikeModalOpen(true);
  };

  const handleSaveStrike = async () => {
    const success = await updateBackendStrike(editingType, tempStrike);
    if (success) {
      toast.success(`${editingType} Strike updated to ${tempStrike}`);
      setIsStrikeModalOpen(false);
    } else {
      toast.error(`Failed to update ${editingType} Strike`);
    }
  };

  const totalBuyPnl = activeBuyPositions.reduce(
    (acc, p) => acc + (parseFloat(p.PnL) || 0),
    0,
  );
  const totalSellPnl = activeSellPositions.reduce(
    (acc, p) => acc + (parseFloat(p.PnL) || 0),
    0,
  );
  const displayTotalPnl = (totalBuyPnl + totalSellPnl).toFixed(2);

  return (
    <div className="space-y-4 sm:space-y-6 max-w-[1550px] mx-auto relative px-2 sm:px-0 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700/50 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-primary/20 text-primary rounded-xl shrink-0 border border-primary/30">
            <Settings size={22} className="sm:w-6 sm:h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-wide">
              Manual Trading
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              Place and manage manual option trades
            </p>
          </div>
        </div>

        <div className="bg-gradient-to-r from-card to-slate-800/80 border border-slate-700/80 px-4 sm:px-6 py-2.5 rounded-xl flex items-center justify-between sm:justify-start gap-4 shadow-md">
          <span className="text-slate-400 font-medium text-xs sm:text-sm">
            Total Manual PnL
          </span>
          <span
            className={`text-xl sm:text-2xl font-bold tracking-tight ${Number(displayTotalPnl) >= 0 ? "text-profit" : "text-loss"}`}
          >
            {Number(displayTotalPnl) >= 0 ? "+" : ""}
            {displayTotalPnl}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:gap-6 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-1 gap-4 sm:gap-6 items-start">
          <div className="bg-card border border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col justify-between relative">
            <div
              onClick={() => toggleCollapse("watchlist")}
              className="flex justify-between items-center cursor-pointer select-none pb-2 border-b border-slate-700/40"
            >
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-200">
                  Watchlist
                </h2>
                <span className="text-xs text-slate-400 hidden sm:inline">
                  (Settings via 3-dots)
                </span>
              </div>
              <button
                type="button"
                className="text-slate-400 hover:text-white p-1"
              >
                {collapsed.watchlist ? (
                  <ChevronDown size={18} />
                ) : (
                  <ChevronUp size={18} />
                )}
              </button>
            </div>

            {!collapsed.watchlist && (
              <div className="mt-4">
                <div className="hidden md:block overflow-visible">
                  <table className="w-full text-left text-sm">
                    <thead className="text-slate-400 border-b border-slate-700/50 bg-slate-800/30">
                      <tr>
                        <th className="py-2.5 px-2.5 font-medium">Strike</th>
                        <th className="py-2.5 px-2 font-medium">Type</th>
                        <th className="py-2.5 px-2.5 font-medium text-right">LTP</th>
                        <th className="py-2.5 px-2 font-medium text-right">IV</th>
                        <th className="py-2.5 px-2 font-medium text-right">Delta</th>
                        <th className="py-2.5 px-2 font-medium text-center">Settings</th>
                        <th className="py-2.5 px-2.5 font-medium text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/50">
                      {watchRows.map((row) => (
                        <tr
                          key={row.type}
                          className="hover:bg-slate-800/30 transition-colors relative"
                        >
                          <td
                            onClick={() => openStrikeModal(row.type, row.strike)}
                            className="py-3 px-2.5 text-primary underline cursor-pointer font-medium hover:text-blue-400"
                          >
                            {row.strike || "Select"}
                          </td>
                          <td className={`py-3 px-2 font-bold ${row.type === "CE" ? "text-green-400" : "text-red-400"}`}>
                            {row.type}
                          </td>
                          <td className="py-3 px-2.5 text-right text-white font-medium">
                            ₹{Number(row.ltp || 0).toFixed(2)}
                          </td>
                          <td className="py-3 px-2 text-right text-slate-300">
                            {Number(row.iv || 0).toFixed(1)}
                          </td>
                          <td className="py-3 px-2 text-right text-slate-300">
                            {Number(row.delta || 0).toFixed(2)}
                          </td>
                          <td className="py-3 px-2 text-center relative">
                            <button
                              type="button"
                              onClick={() => setActivePopover(activePopover === row.type ? null : row.type)}
                              className={`p-1.5 rounded-lg border transition-colors ${activePopover === row.type ? "bg-primary text-white border-primary" : "bg-slate-800 text-slate-300 border-slate-600 hover:text-white"}`}
                            >
                              <MoreVertical size={15} />
                            </button>

                            {activePopover === row.type && (
                              <div className="absolute right-0 top-10 sm:right-6 z-50 w-64 bg-slate-900 border border-slate-600 rounded-xl p-3.5 shadow-2xl text-left">
                                <div className="flex justify-between items-center border-b border-slate-700 pb-2 mb-2.5">
                                  <span className="font-semibold text-white text-xs">
                                    {row.strike} {row.type} Settings
                                  </span>
                                  <button onClick={() => setActivePopover(null)} className="text-slate-400 hover:text-white p-0.5 rounded hover:bg-slate-800">
                                    <X size={14} />
                                  </button>
                                </div>
                                <div className="space-y-2.5">
                                  <div>
                                    <label className="block text-[11px] text-slate-400 mb-1">Qty / Lot</label>
                                    <input type="number" min="1" value={row.lot} onChange={(e) => handleWatchRowChange(row.type, "lot", e.target.value)} className="w-full bg-background border border-slate-600 rounded px-2.5 py-1 text-white text-xs"/>
                                  </div>
                                  <div>
                                    <label className="block text-[11px] text-slate-400 mb-1">Limit Price (0 = MKT)</label>
                                    <input type="number" step="0.05" placeholder="0 for MKT" value={row.limit} onChange={(e) => handleWatchRowChange(row.type, "limit", e.target.value)} className="w-full bg-background border border-slate-600 rounded px-2.5 py-1 text-white text-xs"/>
                                  </div>
                                  <div>
                                    <label className="block text-[11px] text-slate-400 mb-1">Index Limit</label>
                                    <input type="number" step="0.05" placeholder="Index Price" value={row.indexLimit} onChange={(e) => handleWatchRowChange(row.type, "indexLimit", e.target.value)} className="w-full bg-background border border-slate-600 rounded px-2.5 py-1 text-white text-xs"/>
                                  </div>
                                </div>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-2.5 text-center">
                            <div className="flex items-center justify-center gap-1.5">
                              <button onClick={() => handleWatchlistAction(row, "Buy")} className="p-1.5 bg-profit/20 text-profit border border-profit/50 hover:bg-profit hover:text-white rounded-md transition-colors">
                                <ArrowUpRight size={15} />
                              </button>
                              <button onClick={() => handleWatchlistAction(row, "Sell")} className="p-1.5 bg-loss/20 text-loss border border-loss/50 hover:bg-loss hover:text-white rounded-md transition-colors">
                                <ArrowDownRight size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="grid grid-cols-1 gap-3.5 md:hidden">
                  {watchRows.map((row) => (
                    <div key={row.type} className="bg-slate-900/90 border border-slate-700/80 rounded-2xl p-4 shadow-lg space-y-3 relative overflow-hidden backdrop-blur-sm">
                      <div className={`absolute top-0 left-0 right-0 h-1 ${row.type === "CE" ? "bg-gradient-to-r from-green-500 to-emerald-400" : "bg-gradient-to-r from-red-500 to-rose-400"}`} />

                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-2.5">
                          <span onClick={() => openStrikeModal(row.type, row.strike)} className="font-bold text-white text-base tracking-wide flex items-center gap-1 active:text-primary cursor-pointer">
                            {row.strike || "Select"}
                            <span className="text-[10px] text-slate-400 underline font-normal">(change)</span>
                          </span>
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wider uppercase border shadow-sm ${row.type === "CE" ? "bg-green-500/15 text-green-400 border-green-500/30" : "bg-red-500/15 text-red-400 border-red-500/30"}`}>
                            {row.type}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] uppercase text-slate-400 tracking-wider block font-medium">LTP</span>
                          <span className="font-bold text-base text-white">₹{Number(row.ltp || 0).toFixed(2)}</span>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-2 py-2 px-3 bg-slate-950/60 rounded-xl border border-slate-800/80 text-center">
                        <div>
                          <span className="text-[10px] text-slate-400 block">IV</span>
                          <span className="text-xs font-semibold text-slate-200">{Number(row.iv || 0).toFixed(1)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Delta</span>
                          <span className="text-xs font-semibold text-slate-200">{Number(row.delta || 0).toFixed(2)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Lot</span>
                          <span className="text-xs font-semibold text-slate-200">{row.lot}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Limit</span>
                          <span className="text-xs font-semibold text-slate-200">{row.limit || "MKT"}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1 gap-2">
                        <button type="button" onClick={() => setActivePopover(activePopover === row.type ? null : row.type)} className={`flex items-center gap-1.5 text-xs py-2 px-3 rounded-xl border transition-all ${activePopover === row.type ? "bg-primary/20 text-primary border-primary/50" : "bg-slate-800/90 text-slate-300 border-slate-700 hover:text-white"}`}>
                          <SlidersHorizontal size={14} /> Params
                        </button>
                        <div className="flex items-center gap-2 flex-1 justify-end">
                          <button onClick={() => handleWatchlistAction(row, "Buy")} className="flex-1 max-w-[90px] flex items-center justify-center gap-1 text-xs bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/40 py-2 rounded-xl font-semibold shadow-sm active:scale-95 transition-all">
                            <ArrowUpRight size={14} /> Buy
                          </button>
                          <button onClick={() => handleWatchlistAction(row, "Sell")} className="flex-1 max-w-[90px] flex items-center justify-center gap-1 text-xs bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 border border-rose-500/40 py-2 rounded-xl font-semibold shadow-sm active:scale-95 transition-all">
                            <ArrowDownRight size={14} /> Sell
                          </button>
                        </div>
                      </div>
                      
                      {activePopover === row.type && (
                        <div className="mt-3 p-3.5 bg-slate-950 border border-slate-700 rounded-xl space-y-3 animate-in fade-in duration-150">
                          <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                            <span className="font-semibold text-white text-xs flex items-center gap-1.5">
                              <SlidersHorizontal size={13} className="text-primary" /> Modify Inputs
                            </span>
                            <button onClick={() => setActivePopover(null)} className="text-slate-400 hover:text-white">
                              <X size={14} />
                            </button>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="text-[10px] text-slate-400 block mb-1">Qty</label>
                              <input type="number" min="1" value={row.lot} onChange={(e) => handleWatchRowChange(row.type, "lot", e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-white text-xs"/>
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-400 block mb-1">Limit (0=MKT)</label>
                              <input type="number" step="0.05" value={row.limit} onChange={(e) => handleWatchRowChange(row.type, "limit", e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-white text-xs"/>
                            </div>
                            <div>
                              <label className="text-[10px] text-slate-400 block mb-1">Index Limit</label>
                              <input type="number" step="0.05" value={row.indexLimit} onChange={(e) => handleWatchRowChange(row.type, "indexLimit", e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-white text-xs"/>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="bg-card border border-slate-700/80 rounded-2xl p-4 sm:p-6 shadow-lg flex flex-col w-full min-w-0">
          <div
            onClick={() => toggleCollapse("buy")}
            className="flex justify-between items-center cursor-pointer select-none pb-2 border-b border-slate-700/40"
          >
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-semibold text-blue-400">
                Active BUY Positions
              </h2>
              <span className="text-xs bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/30">
                {activeBuyPositions.length}
              </span>
            </div>
            <div className="flex items-center gap-3">
              {activeBuyPositions.length > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleExitAllBuy();
                  }}
                  className="bg-loss/20 text-loss border border-loss/50 hover:bg-loss hover:text-white px-2.5 sm:px-3 py-1 rounded-lg text-xs flex items-center gap-1 transition-colors font-medium shrink-0"
                >
                  <XCircle size={14} /> Exit All
                </button>
              )}
              <button type="button" className="text-slate-400 hover:text-white p-1">
                {collapsed.buy ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
              </button>
            </div>
          </div>

          {!collapsed.buy && (
            <div className="mt-4">
              <div className="hidden md:block overflow-visible w-full">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="text-slate-400 border-b border-slate-700/50 bg-slate-800/30">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">Symbol / Strike</th>
                      <th className="py-2.5 px-2 font-medium">Type</th>
                      <th className="py-2.5 px-3 font-medium text-right">Qty</th>
                      <th className="py-2.5 px-3 font-medium text-right">Avg Price</th>
                      <th className="py-2.5 px-3 font-medium text-right">LTP</th>
                      <th className="py-2.5 px-3 font-medium text-right">PnL</th>
                      <th className="py-2.5 px-3 font-medium text-center">Settings</th>
                      <th className="py-2.5 px-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {activeBuyPositions.length > 0 ? (
                      activeBuyPositions.map((pos) => {
                        const posPnL = parseFloat(pos.PnL || 0);
                        return (
                          <tr key={pos.oid} className="hover:bg-slate-800/30 transition-colors relative">
                            <td className="py-2.5 px-3 text-white font-medium">{pos.Symbol || pos.strike}</td>
                            <td className={`py-2.5 px-2 font-bold ${pos.type === "CE" ? "text-green-400" : "text-red-400"}`}>{pos.type}</td>
                            <td className="py-2.5 px-3 text-right text-slate-300">{pos.qty}</td>
                            <td className="py-2.5 px-3 text-right text-slate-300">₹{Number(pos.avg || pos.Price || 0).toFixed(2)}</td>
                            <td className="py-2.5 px-3 text-right text-white">₹{Number(pos.ltp || 0).toFixed(2)}</td>
                            <td className={`py-2.5 px-3 text-right font-medium ${posPnL >= 0 ? "text-profit" : "text-loss"}`}>
                              {posPnL >= 0 ? "+" : ""}{posPnL.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-3 text-center relative">
                              <button onClick={() => openPosTriggerPopover(pos)} className={`p-1.5 rounded-lg border transition-colors ${activePosPopover === pos.oid ? "bg-primary text-white border-primary" : "bg-slate-800 text-slate-300 border-slate-600 hover:text-white"}`}>
                                <MoreVertical size={15} />
                              </button>
                              {activePosPopover === pos.oid && (
                                <div className="absolute right-0 top-10 z-50 w-64 bg-slate-900 border border-slate-600 rounded-xl p-3.5 shadow-2xl text-left">
                                  <div className="flex justify-between items-center border-b border-slate-700 pb-2 mb-2.5">
                                    <span className="font-semibold text-white text-xs">{pos.Symbol || pos.strike} Triggers</span>
                                    <button onClick={() => setActivePosPopover(null)} className="text-slate-400 hover:text-white"><X size={14} /></button>
                                  </div>
                                  <div className="space-y-2">
                                    <div>
                                      <label className="block text-[11px] text-slate-400 mb-0.5">Target</label>
                                      <input type="number" step="0.05" value={activePopoverData.target} onChange={(e) => handlePopoverDataChange("target", e.target.value)} className="w-full bg-background border border-slate-600 rounded px-2 py-1 text-white text-xs"/>
                                    </div>
                                    <div>
                                      <label className="block text-[11px] text-slate-400 mb-0.5">Stoploss</label>
                                      <input type="number" step="0.05" value={activePopoverData.sl} onChange={(e) => handlePopoverDataChange("sl", e.target.value)} className="w-full bg-background border border-slate-600 rounded px-2 py-1 text-white text-xs"/>
                                    </div>
                                    <div>
                                      <label className="block text-[11px] text-slate-400 mb-0.5">Index Tgt</label>
                                      <input type="number" step="0.05" value={activePopoverData.indexTarget} onChange={(e) => handlePopoverDataChange("indexTarget", e.target.value)} className="w-full bg-background border border-slate-600 rounded px-2 py-1 text-white text-xs"/>
                                    </div>
                                  </div>
                                  <div className="mt-3 pt-2 border-t border-slate-700">
                                    <button onClick={() => handleSaveBuyTriggers(pos)} className="w-full bg-primary/20 hover:bg-primary text-primary hover:text-white py-1 rounded text-xs font-medium border border-primary/40 flex items-center justify-center gap-1">
                                      <Check size={12} /> Save Triggers
                                    </button>
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button onClick={() => handleExitSingleBuy(pos)} className="text-xs bg-slate-700 hover:bg-slate-600 text-white px-2.5 py-1 rounded transition-colors">
                                Exit
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr><td colSpan="8" className="py-6 text-center text-slate-500">No active buy positions.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:hidden">
                {activeBuyPositions.length > 0 ? (
                  activeBuyPositions.map((pos) => {
                    const posPnL = parseFloat(pos.PnL || 0);
                    return (
                      <div key={pos.oid} className="bg-slate-900/90 border border-slate-700/80 rounded-2xl p-4 shadow-lg space-y-3 relative overflow-hidden backdrop-blur-sm">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />
                        <div className="flex justify-between items-start pt-1">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white text-base tracking-wide">{pos.Symbol || pos.strike}</span>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase border ${pos.type === "CE" ? "bg-green-500/15 text-green-500 border-green-500/30" : "bg-red-500/15 text-red-500 border-red-500/30"}`}>{pos.type}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] uppercase text-slate-400 tracking-wider block font-medium">PnL</span>
                            <span className={`text-base font-bold tracking-tight ${posPnL >= 0 ? "text-profit" : "text-loss"}`}>{posPnL >= 0 ? "+" : ""}₹{posPnL.toFixed(2)}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 py-2 px-3 bg-slate-950/60 rounded-xl border border-slate-800/80 text-center">
                          <div>
                            <span className="text-[10px] text-slate-400 block">Qty</span>
                            <span className="text-xs font-semibold text-slate-200">{pos.qty}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">Avg</span>
                            <span className="text-xs font-semibold text-slate-200">₹{Number(pos.avg || pos.Price || 0).toFixed(2)}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">LTP</span>
                            <span className="text-xs font-bold text-white">₹{Number(pos.ltp || 0).toFixed(2)}</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-800 gap-2">
                          <button onClick={() => openPosTriggerPopover(pos)} className={`flex items-center gap-1.5 text-xs py-2 px-3 rounded-xl border transition-all ${activePosPopover === pos.oid ? "bg-primary/20 text-primary border-primary/50" : "bg-slate-800/90 text-slate-300 border-slate-700 hover:text-white"}`}>
                            <SlidersHorizontal size={13} /> Triggers
                          </button>
                          <button onClick={() => handleExitSingleBuy(pos)} className="flex items-center justify-center gap-1 text-xs bg-loss/15 hover:bg-loss/25 text-loss border border-loss/40 px-4 py-2 rounded-xl font-semibold active:scale-95 transition-all">
                            <XCircle size={14} /> Exit
                          </button>
                        </div>
                        {activePosPopover === pos.oid && (
                          <div className="bg-slate-950 border border-slate-700 rounded-xl p-3.5 space-y-3 mt-2 animate-in fade-in duration-150">
                            <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                              <span className="font-semibold text-white text-xs flex items-center gap-1.5"><Target size={13} className="text-primary" /> Settings</span>
                              <button onClick={() => setActivePosPopover(null)} className="text-slate-400 hover:text-white"><X size={14} /></button>
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                              <div><input type="number" step="0.05" placeholder="TGT" value={activePopoverData.target} onChange={(e) => handlePopoverDataChange("target", e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-white text-xs focus:border-profit"/></div>
                              <div><input type="number" step="0.05" placeholder="SL" value={activePopoverData.sl} onChange={(e) => handlePopoverDataChange("sl", e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-white text-xs focus:border-loss"/></div>
                              <div><input type="number" step="0.05" placeholder="IDX" value={activePopoverData.indexTarget} onChange={(e) => handlePopoverDataChange("indexTarget", e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-white text-xs focus:border-primary"/></div>
                            </div>
                            <button onClick={() => handleSaveBuyTriggers(pos)} className="w-full bg-primary/20 hover:bg-primary text-primary hover:text-white py-1.5 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5"><Check size={13} /> Save</button>
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="py-6 text-center text-slate-500 text-xs">No active buy positions.</div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="bg-card border border-slate-700/80 rounded-2xl p-4 sm:p-6 shadow-lg flex flex-col w-full min-w-0">
          <div
            onClick={() => toggleCollapse("sell")}
            className="flex justify-between items-center cursor-pointer select-none pb-2 border-b border-slate-700/40"
          >
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-semibold text-orange-400">
                Active SELL Positions
              </h2>
              <span className="text-xs bg-orange-500/10 text-orange-400 px-2 py-0.5 rounded-full border border-orange-500/30">
                {activeSellPositions.length}
              </span>
            </div>
            <div className="flex items-center gap-3">
              {activeSellPositions.length > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleExitAllSell();
                  }}
                  className="bg-loss/20 text-loss border border-loss/50 hover:bg-loss hover:text-white px-2.5 sm:px-3 py-1 rounded-lg text-xs flex items-center gap-1 transition-colors font-medium shrink-0"
                >
                  <XCircle size={14} /> Exit All
                </button>
              )}
              <button type="button" className="text-slate-400 hover:text-white p-1">
                {collapsed.sell ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
              </button>
            </div>
          </div>

          {!collapsed.sell && (
            <div className="mt-4">
              <div className="hidden md:block overflow-visible w-full">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="text-slate-400 border-b border-slate-700/50 bg-slate-800/30">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">Symbol / Strike</th>
                      <th className="py-2.5 px-2 font-medium">Type</th>
                      <th className="py-2.5 px-3 font-medium text-right">Qty</th>
                      <th className="py-2.5 px-3 font-medium text-right">Avg Price</th>
                      <th className="py-2.5 px-3 font-medium text-right">LTP</th>
                      <th className="py-2.5 px-3 font-medium text-right">PnL</th>
                      <th className="py-2.5 px-3 font-medium text-center">Settings</th>
                      <th className="py-2.5 px-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {activeSellPositions.length > 0 ? (
                      activeSellPositions.map((pos) => {
                        const posPnL = parseFloat(pos.PnL || 0);
                        return (
                          <tr key={pos.oid} className="hover:bg-slate-800/30 transition-colors relative">
                            <td className="py-2.5 px-3 text-white font-medium">{pos.Symbol || pos.strike}</td>
                            <td className={`py-2.5 px-2 font-bold ${pos.type === "CE" ? "text-green-400" : "text-red-400"}`}>{pos.type}</td>
                            <td className="py-2.5 px-3 text-right text-slate-300">{pos.qty}</td>
                            <td className="py-2.5 px-3 text-right text-slate-300">₹{Number(pos.avg || pos.Price || 0).toFixed(2)}</td>
                            <td className="py-2.5 px-3 text-right text-white">₹{Number(pos.ltp || 0).toFixed(2)}</td>
                            <td className={`py-2.5 px-3 text-right font-medium ${posPnL >= 0 ? "text-profit" : "text-loss"}`}>
                              {posPnL >= 0 ? "+" : ""}{posPnL.toFixed(2)}
                            </td>
                            <td className="py-2.5 px-3 text-center relative">
                              <button onClick={() => openPosTriggerPopover(pos)} className={`p-1.5 rounded-lg border transition-colors ${activePosPopover === pos.oid ? "bg-primary text-white border-primary" : "bg-slate-800 text-slate-300 border-slate-600 hover:text-white"}`}>
                                <MoreVertical size={15} />
                              </button>
                              {activePosPopover === pos.oid && (
                                <div className="absolute right-0 top-10 z-50 w-64 bg-slate-900 border border-slate-600 rounded-xl p-3.5 shadow-2xl text-left">
                                  <div className="flex justify-between items-center border-b border-slate-700 pb-2 mb-2.5">
                                    <span className="font-semibold text-white text-xs">{pos.Symbol || pos.strike} Triggers</span>
                                    <button onClick={() => setActivePosPopover(null)} className="text-slate-400 hover:text-white"><X size={14} /></button>
                                  </div>
                                  <div className="space-y-2">
                                    <div>
                                      <label className="block text-[11px] text-slate-400 mb-0.5">Target</label>
                                      <input type="number" step="0.05" value={activePopoverData.target} onChange={(e) => handlePopoverDataChange("target", e.target.value)} className="w-full bg-background border border-slate-600 rounded px-2 py-1 text-white text-xs"/>
                                    </div>
                                    <div>
                                      <label className="block text-[11px] text-slate-400 mb-0.5">Stoploss</label>
                                      <input type="number" step="0.05" value={activePopoverData.sl} onChange={(e) => handlePopoverDataChange("sl", e.target.value)} className="w-full bg-background border border-slate-600 rounded px-2 py-1 text-white text-xs"/>
                                    </div>
                                    <div>
                                      <label className="block text-[11px] text-slate-400 mb-0.5">Index Tgt</label>
                                      <input type="number" step="0.05" value={activePopoverData.indexTarget} onChange={(e) => handlePopoverDataChange("indexTarget", e.target.value)} className="w-full bg-background border border-slate-600 rounded px-2 py-1 text-white text-xs"/>
                                    </div>
                                  </div>
                                  <div className="mt-3 pt-2 border-t border-slate-700">
                                    <button onClick={() => handleSaveSellTriggers(pos)} className="w-full bg-primary/20 hover:bg-primary text-primary hover:text-white py-1 rounded text-xs font-medium flex items-center justify-center gap-1">
                                      <Check size={12} /> Save
                                    </button>
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button onClick={() => handleExitSingleSell(pos)} className="text-xs bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded transition-colors">
                                Exit
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr><td colSpan="8" className="py-6 text-center text-slate-500">No active sell positions.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 gap-3.5 md:hidden">
                {activeSellPositions.length > 0 ? (
                  activeSellPositions.map((pos) => {
                    const posPnL = parseFloat(pos.PnL || 0);
                    return (
                      <div key={pos.oid} className="bg-slate-900/90 border border-slate-700/80 rounded-2xl p-4 shadow-lg space-y-3 relative overflow-hidden backdrop-blur-sm">
                        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-orange-500 to-amber-500" />
                        <div className="flex justify-between items-start pt-1">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white text-base tracking-wide">{pos.Symbol || pos.strike}</span>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase border ${pos.type === "CE" ? "bg-green-500/15 text-green-500 border-green-500/30" : "bg-red-500/15 text-red-500 border-red-500/30"}`}>{pos.type}</span>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] uppercase text-slate-400 tracking-wider block font-medium">PnL</span>
                            <span className={`text-base font-bold tracking-tight ${posPnL >= 0 ? "text-profit" : "text-loss"}`}>{posPnL >= 0 ? "+" : ""}₹{posPnL.toFixed(2)}</span>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 py-2 px-3 bg-slate-950/60 rounded-xl border border-slate-800/80 text-center">
                          <div>
                            <span className="text-[10px] text-slate-400 block">Qty</span>
                            <span className="text-xs font-semibold text-slate-200">{pos.qty}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">Avg</span>
                            <span className="text-xs font-semibold text-slate-200">₹{Number(pos.avg || pos.Price || 0).toFixed(2)}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">LTP</span>
                            <span className="text-xs font-bold text-white">₹{Number(pos.ltp || 0).toFixed(2)}</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-800 gap-2">
                          <button onClick={() => openPosTriggerPopover(pos)} className={`flex items-center gap-1.5 text-xs py-2 px-3 rounded-xl border transition-all ${activePosPopover === pos.oid ? "bg-primary/20 text-primary border-primary/50" : "bg-slate-800/90 text-slate-300 border-slate-700 hover:text-white"}`}>
                            <SlidersHorizontal size={13} /> Triggers
                          </button>
                          <button onClick={() => handleExitSingleSell(pos)} className="flex items-center justify-center gap-1 text-xs bg-loss/15 hover:bg-loss/25 text-loss border border-loss/40 px-4 py-2 rounded-xl font-semibold active:scale-95 transition-all">
                            <XCircle size={14} /> Exit
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-6 text-center text-slate-500 text-xs">No active sell positions.</div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="bg-card border border-slate-700/80 rounded-2xl p-4 sm:p-6 shadow-lg flex flex-col w-full">
          <div
            onClick={() => toggleCollapse("pending")}
            className="flex justify-between items-center cursor-pointer select-none pb-2 border-b border-slate-700/40"
          >
            <h2 className="text-base sm:text-lg font-semibold text-yellow-400">
              Pending Positions / Orders
            </h2>
            <div className="flex items-center gap-3">
              {pendingPositions.length > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCancelAllPending();
                  }}
                  className="bg-slate-700/80 text-slate-200 border border-slate-600 hover:bg-slate-600 hover:text-white px-2.5 sm:px-3 py-1 rounded-lg text-xs flex items-center gap-1 transition-colors font-medium shrink-0"
                >
                  <XCircle size={14} /> Cancel All
                </button>
              )}
              <button type="button" className="text-slate-400 hover:text-white p-1">
                {collapsed.pending ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
              </button>
            </div>
          </div>
          {!collapsed.pending && (
            <div className="mt-4">
              <div className="hidden md:block overflow-x-auto w-full">
                <table className="w-full text-left text-sm whitespace-nowrap">
                  <thead className="text-slate-400 border-b border-slate-700/50 bg-slate-800/30">
                    <tr>
                      <th className="py-2.5 px-3 font-medium">Strike</th>
                      <th className="py-2.5 px-3 font-medium">Type</th>
                      <th className="py-2.5 px-3 font-medium">Action</th>
                      <th className="py-2.5 px-3 font-medium text-right">Qty</th>
                      <th className="py-2.5 px-3 font-medium text-right">LTP</th>
                      <th className="py-2.5 px-3 font-medium text-right">Limit Price</th>
                      <th className="py-2.5 px-3 font-medium text-right">Index Target</th>
                      <th className="py-2.5 px-3 font-medium text-center">Modify</th>
                      <th className="py-2.5 px-3 font-medium text-right">Cancel</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700/50">
                    {pendingPositions.length > 0 ? (
                      pendingPositions.map((pos) => (
                        <tr key={pos.id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-2.5 px-3 text-white font-medium">{pos.strike}</td>
                          <td className={`py-2.5 px-3 font-bold ${pos.type === "CE" ? "text-green-400" : "text-red-400"}`}>{pos.type}</td>
                          <td className={`py-2.5 px-3 font-medium ${(pos.Ordertype || pos.orderType) === "SELL" ? "text-orange-400" : "text-blue-400"}`}>{pos.Ordertype || pos.orderType}</td>
                          <td className="py-2.5 px-3 text-right">
                            <input type="number" min="1" value={pos.qty} onChange={(e) => handlePendingPositionChange(pos.id, "qty", e.target.value)} className="w-16 bg-background border border-slate-600 rounded px-2 py-1 text-white focus:outline-none focus:border-primary text-right text-xs"/>
                          </td>
                          <td className="py-2.5 px-3 text-right text-white">₹{Number(pos.ltp || 0).toFixed(2)}</td>
                          <td className="py-2.5 px-3 text-right">
                            <input type="number" step="0.05" value={pos.limit} onChange={(e) => handlePendingPositionChange(pos.id, "limit", e.target.value)} className="w-20 bg-background border border-slate-600 rounded px-2 py-1 text-white focus:outline-none focus:border-primary text-right text-xs"/>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <input type="number" step="0.05" value={pos.index} onChange={(e) => handlePendingPositionChange(pos.id, "index", e.target.value)} className="w-24 bg-background border border-slate-600 rounded px-2 py-1 text-white focus:outline-none focus:border-primary text-right text-xs"/>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button onClick={() => handleModifyPendingOrder(pos)} className="text-xs bg-blue-500/20 text-blue-400 border border-blue-500/50 hover:bg-blue-500 hover:text-white px-2.5 py-1 rounded flex items-center justify-center gap-1 mx-auto transition-colors">
                              <Edit2 size={12} /> Modify
                            </button>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button onClick={() => handleCancelPendingOrder(pos.id, pos.strike, pos.type)} className="text-xs bg-loss/20 text-loss border border-loss/50 hover:bg-loss hover:text-white px-2.5 py-1 rounded transition-colors">
                              Cancel
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan="9" className="py-6 text-center text-slate-500">No pending positions / orders.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {isStrikeModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-card border border-slate-700 p-5 sm:p-6 rounded-2xl w-full max-w-sm shadow-2xl">
            <h2 className="text-base sm:text-lg font-semibold text-white mb-4">Select Strike for {editingType}</h2>
            <div className="mb-6">
              <label className="block text-xs sm:text-sm text-slate-400 mb-2">Available Strikes</label>
              <select value={tempStrike} onChange={(e) => setTempStrike(e.target.value)} className="w-full bg-slate-900 border border-slate-600 rounded-xl px-3 py-2 sm:px-4 sm:py-3 text-white focus:outline-none focus:border-primary cursor-pointer text-sm sm:text-base">
                {(availableStrikes.length > 0 ? availableStrikes : ["24400", "24500", "24600", "24700"]).map((stk) => (
                  <option key={stk} value={stk}>{stk}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setIsStrikeModalOpen(false)} className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl text-slate-300 hover:bg-slate-800 transition-colors font-medium text-sm sm:text-base">Cancel</button>
              <button onClick={handleSaveStrike} className="px-3 sm:px-4 py-1.5 sm:py-2 bg-primary hover:bg-blue-600 text-white rounded-xl transition-colors font-medium text-sm sm:text-base">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}