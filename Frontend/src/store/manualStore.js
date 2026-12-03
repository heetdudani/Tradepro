import { create } from 'zustand';
import toast from 'react-hot-toast';
import { useAuthStore } from './authStore';
import { useDashboardStore } from './dashboardStore';

export const useManualStore = create((set, get) => ({
  positions: {},
  pendingOrders: {}, // Backend thi aavta pending orders mate
  strikeList: [],
  manualPnl: 0.0,
  
  // Real-time backend data for CE and PE legs
  manualCE: { strike: '', ltp: 0.0, vwap: 0.0, token: '', iv: 0, delta: 0 },
  manualPE: { strike: '', ltp: 0.0, vwap: 0.0, token: '', iv: 0, delta: 0 },

  setStrikeList: (list) => set({ strikeList: list }),

  // WebSocket data.Manual live sync
  updateManualData: (manualData) => {
    if (!manualData) return;
    const pos = manualData.Position || {};
    const pending = manualData.Pending_Order || {}; // Backend mathi Pending fetch karyu
    
    let totalPnl = 0.0;
    Object.values(pos).forEach((item) => {
      totalPnl += parseFloat(item.PnL || item.pnl || 0);
    });

    const ce = manualData.CE || {};
    const pe = manualData.PE || {};

    set({
      positions: pos,
      pendingOrders: pending, // Store ma set karyu
      manualPnl: totalPnl,
      manualCE: {
        strike: ce.strike !== undefined ? String(ce.strike) : get().manualCE.strike,
        ltp: ce.ltp !== undefined ? ce.ltp : get().manualCE.ltp,
        vwap: ce.vwap !== undefined ? ce.vwap : get().manualCE.vwap,
        token: ce.token || get().manualCE.token,
        iv: ce.greek?.iv ?? get().manualCE.iv,
        delta: ce.greek?.delta ?? get().manualCE.delta,
      },
      manualPE: {
        strike: pe.strike !== undefined ? String(pe.strike) : get().manualPE.strike,
        ltp: pe.ltp !== undefined ? pe.ltp : get().manualPE.ltp,
        vwap: pe.vwap !== undefined ? pe.vwap : get().manualPE.vwap,
        token: pe.token || get().manualPE.token,
        iv: pe.greek?.iv ?? get().manualPE.iv,
        delta: pe.greek?.delta ?? get().manualPE.delta,
      }
    });

    useDashboardStore.getState().setManualPnl(totalPnl);
  },

  fetchStrikes: async () => {
    const apiUrl = useAuthStore.getState().apiUrl;
    if (!apiUrl) return [];
    try {
      const res = await fetch(`${apiUrl}/manual/strikelist/`);
      if (res.ok) {
        const data = await res.json();
        const list = data.StrikeList || [];
        set({ strikeList: list });
        return list;
      }
    } catch (e) {
      console.error('Strike fetch error:', e);
    }
    return [];
  },

  updateBackendStrike: async (type, strike) => {
    const apiUrl = useAuthStore.getState().apiUrl;
    if (!apiUrl) return false;

    try {
      const res = await fetch(`${apiUrl}/manual/update_strike/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, strike: Number(strike) })
      });
      if (res.ok) {
        if (type === 'CE') {
          set((s) => ({ manualCE: { ...s.manualCE, strike: String(strike) } }));
        }
        if (type === 'PE') {
          set((s) => ({ manualPE: { ...s.manualPE, strike: String(strike) } }));
        }
        return true;
      }
    } catch (e) {
      console.error('Strike update error:', e);
    }
    return false;
  },

  placeOrder: async (orderPayload) => {
    const apiUrl = useAuthStore.getState().apiUrl;
    if (!apiUrl) {
      toast.error('API URL not found');
      return false;
    }
    try {
      const res = await fetch(`${apiUrl}/manual/placeOrder/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderPayload),
      });
      return res.ok;
    } catch (e) {
      toast.error('Network error during order execution');
      return false;
    }
  },

  removePositionFromStore: (oid) => {
    set((state) => {
      const nextPos = { ...state.positions };
      delete nextPos[oid];
      return { positions: nextPos };
    });
  },
}));