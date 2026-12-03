import React, { useState, useEffect } from 'react';
import { useWebSocketStore } from '../../store/websocketStore';
import { useDashboardStore } from '../../store/dashboardStore';
import { useAutomaticStore } from '../../store/automaticStore';
import { useManualStore } from '../../store/manualStore';
import { useAuthStore } from '../../store/authStore';
import { Play, Square, XCircle, Save, CheckCircle2, AlertCircle, Info, Clock } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const { spotLTP, profile, settings, autoPnl, logs, serverTime } = useWebSocketStore();
  const { pnl } = useDashboardStore();
  const { positions, placeOrder, removePositionFromStore } = useManualStore();
  const { startAlgo, killAlgo, saveSettings } = useAutomaticStore();
  
  const user = useAuthStore((state) => state.user);

  const [localDelta, setLocalDelta] = useState(settings.targetDelta);
  const [localAdj, setLocalAdj] = useState(settings.adjTarget);
  const [localLot, setLocalLot] = useState(settings.lot);
  const [localSL, setLocalSL] = useState(settings.sl);
  const [localPL, setLocalPL] = useState(settings.pl);

  useEffect(() => {
    setLocalDelta(settings.targetDelta);
    setLocalAdj(settings.adjTarget);
    setLocalLot(settings.lot);
    setLocalSL(settings.sl);
    setLocalPL(settings.pl);
  }, [settings.targetDelta, settings.adjTarget, settings.lot, settings.sl, settings.pl]);

  const handleIncrementLot = () => setLocalLot((prev) => prev + 1);
  const handleDecrementLot = () => setLocalLot((prev) => Math.max(1, prev - 1));

  const handleSaveSettings = () => {
    saveSettings({
      target_delta: parseFloat(localDelta),
      adj_target: parseFloat(localAdj),
      lot: parseInt(localLot, 10),
      sl: parseFloat(localSL),
      pl: parseFloat(localPL),
    });
  };

  const manualPositionsList = Object.entries(positions || {}).map(([id, item]) => ({ id, ...item }));

  const handleExitSingleManual = async (pos) => {
    const payload = {
      Operation: 'exit',
      Ordertype: pos.Ordertype || (pos.type === 'CE' ? 'B' : 'S'),
      symbol: pos.symbol || pos.Symbol || `${pos.strike}${pos.type}`,
      qty: pos.qty || 65,
      price: pos.ltp || pos.Price || 0,
      index: null,
    };
    const success = await placeOrder(payload);
    if (success) {
      removePositionFromStore(pos.id);
      toast.success(`Exited strike ${pos.strike || pos.symbol}`);
    }
  };

  const exitAllManual = async () => {
    for (const pos of manualPositionsList) {
      await handleExitSingleManual(pos);
    }
  };

  const getStatusColor = (type) => {
    switch (type) {
      case 'success': return 'text-profit';
      case 'error': return 'text-loss';
      case 'info': return 'text-primary';
      default: return 'text-slate-300';
    }
  };

  const getLogIcon = (type) => {
    const colorClass = getStatusColor(type);
    switch (type) {
      case 'success': return <CheckCircle2 size={16} className={`${colorClass} mt-1`} />;
      case 'error': return <AlertCircle size={16} className={`${colorClass} mt-1`} />;
      default: return <Info size={16} className={`${colorClass} mt-1`} />;
    }
  };

  const totalOverallPnl = (parseFloat(autoPnl.total || 0) + parseFloat(pnl.manual || 0)).toFixed(2);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 pb-6">
      
      {/* ROW 1 */}
      {/* Section 1: Profile Details */}
      <div className="bg-card border border-slate-700 rounded-xl p-5 shadow-lg">
        <h2 className="text-lg font-semibold text-slate-200 mb-4 border-b border-slate-700 pb-2">Profile</h2>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-400">UID</span> 
            <span className="font-medium text-white">{profile?.uid || user?.uid || '--'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Name</span> 
            <span className="font-medium text-white">{profile?.name || user?.name || '--'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Balance</span> 
            <span className="font-bold text-primary">₹{(user?.balance ?? profile?.fund ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
          </div>
        </div>
      </div>

      {/* Section 2: Trading Settings */}
      <div className="bg-card border border-slate-700 rounded-xl p-5 shadow-lg flex flex-col">
        <h2 className="text-lg font-semibold text-slate-200 mb-4 border-b border-slate-700 pb-2">Trading Settings</h2>
        <div className="space-y-4 text-sm flex-1">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Target Delta</span>
            <select 
              value={localDelta} 
              onChange={(e) => setLocalDelta(e.target.value)} 
              className="bg-background border border-slate-600 rounded px-2 py-1 text-white focus:outline-none focus:border-primary"
            >
              {['0.15', '0.20', '0.25', '0.30','0.35','0.40','0.45','0.50'].map(val => <option key={val} value={val}>{val}</option>)}
            </select>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Adjustment Points</span>
            <input 
              type="number" 
              step="5" 
              value={localAdj} 
              onChange={(e) => setLocalAdj(e.target.value)} 
              className="bg-background border border-slate-600 rounded px-2 py-1 text-white w-20 text-right focus:outline-none focus:border-primary" 
            />
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Stop Loss (SL)</span>
            <input 
              type="number" 
              value={localSL ?? ''} 
              onChange={(e) => setLocalSL(e.target.value)} 
              className="bg-background border border-slate-600 rounded px-2 py-1 text-white w-20 text-right focus:outline-none focus:border-loss" 
            />
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Profit Limit (PL)</span>
            <input 
              type="number" 
              value={localPL ?? ''} 
              onChange={(e) => setLocalPL(e.target.value)} 
              className="bg-background border border-slate-600 rounded px-2 py-1 text-white w-20 text-right focus:outline-none focus:border-profit" 
            />
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Lot Multiplier</span>
            <div className="flex items-center gap-3">
              <button onClick={handleDecrementLot} className="bg-slate-700 hover:bg-slate-600 px-2 rounded text-white font-bold">-</button>
              <span className="font-bold w-4 text-center">{localLot}</span>
              <button onClick={handleIncrementLot} className="bg-slate-700 hover:bg-slate-600 px-2 rounded text-white font-bold">+</button>
            </div>
          </div>
        </div>
        <div className="mt-5 pt-4 border-t border-slate-700/50">
          <button onClick={handleSaveSettings} className="w-full bg-primary hover:bg-blue-600 text-white py-2 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm">
            <Save size={16} /> Save Settings
          </button>
        </div>
      </div>

      {/* Section 3: Spot LTP */}
      <div className="bg-card border border-slate-700 rounded-xl p-5 shadow-lg flex flex-col items-center justify-center relative">
        <div className="absolute top-4 right-4 flex items-center gap-1 text-xs font-mono text-slate-400 bg-slate-800/50 px-2 py-1 rounded">
          <Clock size={12} /> {serverTime}
        </div>
        
        <h2 className="text-sm font-medium text-slate-400 mb-2 mt-2">NIFTY Spot LTP</h2>
        <span className="text-4xl font-bold text-white tracking-wider">
          ₹{spotLTP ? Number(spotLTP).toFixed(2) : '0.00'}
        </span>
      </div>

      {/* ROW 2 */}
      {/* Section 4: PnL Overview */}
      <div className="bg-card border border-slate-700 rounded-xl p-5 shadow-lg flex flex-col">
        <h2 className="text-lg font-semibold text-slate-200 mb-4 border-b border-slate-700 pb-2">PnL Overview</h2>
        <div className="space-y-3 text-sm font-medium flex-1">
          <div className="flex justify-between">
            <span className="text-slate-400">Automatic</span> 
            <span className={autoPnl.total >= 0 ? 'text-profit' : 'text-loss'}>{autoPnl.total >= 0 ? '+' : ''}{autoPnl.total}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Manual</span> 
            <span className={pnl.manual >= 0 ? 'text-profit' : 'text-loss'}>{pnl.manual >= 0 ? '+' : ''}{pnl.manual}</span>
          </div>
          <div className="border-t border-slate-700 pt-2 flex justify-between text-base mt-auto">
            <span className="text-white">Total</span> 
            <span className={totalOverallPnl >= 0 ? 'text-profit font-bold' : 'text-loss font-bold'}>
              {totalOverallPnl >= 0 ? '+' : ''}{totalOverallPnl}
            </span>
          </div>
        </div>
      </div>

      {/* Section 5: Automatic Trading Overview */}
      <div className="bg-card border border-slate-700 rounded-xl p-5 shadow-lg flex flex-col">
        <h2 className="text-lg font-semibold text-slate-200 mb-4 border-b border-slate-700 pb-2">Automatic Overview</h2>
        <div className="flex gap-3 mb-4">
          <button onClick={startAlgo} className="flex-1 bg-profit/20 text-profit border border-profit/50 hover:bg-profit hover:text-white py-2 rounded-lg flex items-center justify-center gap-2 transition-colors">
            <Play size={16} /> Start
          </button>
          <button onClick={killAlgo} className="flex-1 bg-loss/20 text-loss border border-loss/50 hover:bg-loss hover:text-white py-2 rounded-lg flex items-center justify-center gap-2 transition-colors">
            <Square size={16} /> Kill
          </button>
        </div>
        <div className="space-y-2 text-sm flex-1">
          <div className="flex justify-between">
            <span className="text-slate-400">Total</span> 
            <span className={autoPnl.total >= 0 ? 'text-profit font-medium' : 'text-loss font-medium'}>
              {autoPnl.total >= 0 ? '+' : ''}{autoPnl.total}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">CE</span> 
            <span className={autoPnl.ce >= 0 ? 'text-profit font-medium' : 'text-loss font-medium'}>
              {autoPnl.ce >= 0 ? '+' : ''}{autoPnl.ce}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">PE</span> 
            <span className={autoPnl.pe >= 0 ? 'text-profit font-medium' : 'text-loss font-medium'}>
              {autoPnl.pe >= 0 ? '+' : ''}{autoPnl.pe}
            </span>
          </div>
        </div>
      </div>

      {/* Section 6: Manual Trading Overview */}
      <div className="bg-card border border-slate-700 rounded-xl p-5 shadow-lg flex flex-col">
        <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-2">
          <h2 className="text-lg font-semibold text-slate-200">Manual Overview</h2>
          <button onClick={exitAllManual} className="bg-loss hover:bg-red-600 text-white px-3 py-1 rounded text-sm flex items-center gap-2 transition-colors">
            <XCircle size={16} /> Exit All
          </button>
        </div>
        
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="text-slate-400 border-b border-slate-700/50">
              <tr>
                <th className="pb-2 font-medium">Strike</th>
                <th className="pb-2 font-medium">Type</th>
                <th className="pb-2 font-medium text-right">PnL</th>
                <th className="pb-2 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {manualPositionsList.length > 0 ? (
                manualPositionsList.map((pos) => (
                  <tr key={pos.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-2 text-white pr-4">{pos.strike || pos.symbol}</td>
                    <td className="py-2 text-slate-300 pr-4">{pos.type || (pos.symbol?.endsWith('CE') ? 'CE' : 'PE')}</td>
                    <td className={`py-2 text-right font-medium pr-4 ${Number(pos.PnL || 0) >= 0 ? 'text-profit' : 'text-loss'}`}>
                      {Number(pos.PnL || 0) >= 0 ? '+' : ''}{Number(pos.PnL || 0).toFixed(2)}
                    </td>
                    <td className="py-2 text-right">
                      <button onClick={() => handleExitSingleManual(pos)} className="text-xs bg-slate-700 hover:bg-slate-600 text-white px-2 py-1 rounded transition-colors">
                        Exit
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="py-6 text-center text-slate-500">No active manual positions</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ROW 3 */}
      {/* Section 7: System Logs */}
      <div className="bg-card border border-slate-700 rounded-xl p-5 shadow-lg xl:col-span-3">
        <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-2">
          <h2 className="text-lg font-semibold text-slate-200 flex items-center gap-2">
            System Logs
          </h2>
        </div>
        
        <div className="bg-background rounded-lg border border-slate-700/50 p-3 h-56 overflow-y-auto">
          {logs.length > 0 ? (
            <div className="space-y-2">
              {[...logs].reverse().map((log, index) => {
                const logType = (log.Status || log.Type || 'info').toLowerCase();
                const logMsg = log.Massage || log.Msg || JSON.stringify(log);

                return (
                  <div key={index} className="flex items-start gap-3 p-3 rounded-lg hover:bg-slate-800/60 border border-slate-800/50 transition-colors text-sm">
                    {getLogIcon(logType)}
                    
                    <div className="flex-1 flex flex-col">
                      <div className="flex justify-between items-start">
                        <span className={`font-semibold ${getStatusColor(logType)}`}>
                          {log.Title || 'Log'}
                        </span>
                        {log.Time && (
                          <span className="text-slate-400 text-xs font-mono ml-2">
                            {log.Time}
                          </span>
                        )}
                      </div>
                      <span className="text-slate-300 text-xs mt-0.5">
                        {logMsg}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-500 text-sm">
              No recent logs to display.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}