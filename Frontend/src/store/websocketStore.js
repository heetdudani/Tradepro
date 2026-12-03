import { create } from 'zustand';
import toast from 'react-hot-toast';
import { useManualStore } from './manualStore';

let reconnectTimer = null;
let shouldReconnect = true;

const isValidUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  const clean = url.trim();
  if (clean === '' || clean === 'undefined' || clean.includes('undefined') || clean.includes('null')) {
    return false;
  }
  return true;
};

export const useWebSocketStore = create((set, get) => ({
  socket: null,
  isConnected: false,
  spotLTP: 0,
  serverTime: '--:--:--',
  
  isAutoRunning: false, 
  watchlist: [],
  records: [], 

  profile: {
    uid: '--',
    name: '--',
    fund: 0,
  },
  settings: {
    targetDelta: '0.25',
    adjTarget: '100',
    lot: 1,
    sl: 0, 
    pl: 0, 
  },
  autoPnl: {
    ce: 0,
    pe: 0,
    total: 0
  },
  logs: [], 

  setConnectionStatus: (status) => set({ isConnected: status }),

  connectWebSocket: (apiUrl) => {
    if (!isValidUrl(apiUrl)) {
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      return;
    }

    shouldReconnect = true;

    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }

    const existingSocket = get().socket;
    if (existingSocket && (existingSocket.readyState === WebSocket.OPEN || existingSocket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const cleanUrl = apiUrl.trim().replace(/^http/, 'ws').replace(/\/$/, '');
    const wsUrl = `${cleanUrl}/ws`;

    if (wsUrl.includes('undefined')) {
      return;
    }

    try {
      const ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        console.log('Connected to Backend WebSocket:', wsUrl);
        set({ isConnected: true, socket: ws });
        if (reconnectTimer) {
          clearTimeout(reconnectTimer);
          reconnectTimer = null;
        }
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          get().processMarketFeed(payload);
        } catch (err) {
          console.error('WebSocket message parsing error:', err);
        }
      };

      ws.onclose = () => {
        set({ isConnected: false, socket: null });

        if (shouldReconnect && isValidUrl(apiUrl)) {
          if (reconnectTimer) clearTimeout(reconnectTimer);
          reconnectTimer = setTimeout(() => {
            console.log('Attempting to reconnect...');
            get().connectWebSocket(apiUrl);
          }, 3000);
        }
      };

      ws.onerror = (err) => {
        console.error('WebSocket Error:', err);
        ws.close();
      };

      set({ socket: ws });
    } catch (e) {
      console.error('Socket init error:', e);
    }
  },

  disconnectWebSocket: () => {
    shouldReconnect = false;
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (get().socket) {
      get().socket.close();
      set({ socket: null, isConnected: false });
    }
  },

  processMarketFeed: (payload) => {
    if (payload.type === 'Data' && payload.data) {
      const { SpotLtp, Dashbord, Auto, Manual, record } = payload.data;

      // Logs & Notifications
      const incomingLogs = Dashbord?.Logs || [];
      const currentLogs = get().logs;

      if (incomingLogs.length > currentLogs.length && currentLogs.length > 0) {
        const newLogs = incomingLogs.slice(currentLogs.length);
        newLogs.forEach((log) => {
          const type = (log.Status || log.Type || 'info').toLowerCase();
          const message = log.Massage || log.Msg || log.Title || 'New Notification';

          if (type === 'error') {
            toast.error(message);
          } else if (type === 'success') {
            toast.success(message);
          } else {
            toast(message, { icon: 'ℹ️' });
          }
        });
      }

      // Sync Manual Positions
      if (Manual) {
        try {
          useManualStore.getState().updateManualData(Manual);
        } catch (e) {
          console.error("Manual data sync error:", e);
        }
      }

      // ----------------------------------------------------
      // FIXED PnL LOGIC: Ensure values are always valid Numbers
      // ----------------------------------------------------
      const ceVal = Number(Dashbord?.AutoOverview?.CE || get().autoPnl.ce || 0);
      const peVal = Number(Dashbord?.AutoOverview?.PE || get().autoPnl.pe || 0);
      const totalVal = ceVal + peVal;

      // Watchlist
      let currentWatchlist = get().watchlist;
      if (Auto) {
        let newWatchlist = [];
        if (Auto.CE && Auto.CE.strike) {
          newWatchlist.push({
            id: 'CE',
            type: 'CE',
            strike: Auto.CE.strike,
            ltp: Auto.CE.ltp,
            iv: Auto.CE.greek?.iv,
            delta: Auto.CE.greek?.delta,
            gamma: Auto.CE.greek?.gamma ?? 0.0,
            vwap: Auto.CE.vwap ?? 0.0,
            status: Auto.CE.sell?.status ? 'ACTIVE (SOLD)' : 'IDLE',
          });
        }
        if (Auto.PE && Auto.PE.strike) {
          newWatchlist.push({
            id: 'PE',
            type: 'PE',
            strike: Auto.PE.strike,
            ltp: Auto.PE.ltp,
            iv: Auto.PE.greek?.iv,
            delta: Auto.PE.greek?.delta,
            gamma: Auto.PE.greek?.gamma ?? 0.0,
            vwap: Auto.PE.vwap ?? 0.0,
            status: Auto.PE.sell?.status ? 'ACTIVE (SOLD)' : 'IDLE',
          });
        }
        if (newWatchlist.length > 0) {
          currentWatchlist = newWatchlist;
        }
      }

      // Apply Updates
      set({
        spotLTP: SpotLtp !== undefined ? SpotLtp : get().spotLTP,
        serverTime: Auto?.Time || get().serverTime,
        isAutoRunning: Auto?.Flag ?? get().isAutoRunning,
        watchlist: currentWatchlist,
        records: Array.isArray(record) ? record : get().records,
        profile: {
          uid: Dashbord?.UID || get().profile.uid,
          name: Dashbord?.UserName || get().profile.name,
          fund: Dashbord?.Fund ?? get().profile.fund,
        },
        settings: {
          targetDelta: Dashbord?.Auto_setting?.target_delta !== undefined
            ? String(Dashbord.Auto_setting.target_delta)
            : get().settings.targetDelta,
          adjTarget: Dashbord?.Auto_setting?.adj_target !== undefined
            ? String(Dashbord.Auto_setting.adj_target)
            : get().settings.adjTarget,
          lot: Dashbord?.Auto_setting?.lot ?? get().settings.lot,
          sl: Dashbord?.Auto_setting?.SL ?? get().settings.sl,
          pl: Dashbord?.Auto_setting?.PL ?? get().settings.pl,
        },
        autoPnl: {
          ce: ceVal,
          pe: peVal,
          total: totalVal,
        },
        logs: incomingLogs.length > 0 ? incomingLogs : currentLogs,
      });
    }
  },
}));