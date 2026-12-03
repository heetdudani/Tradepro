import { useWebSocketStore } from '../store/websocketStore';
import { useAuthStore } from '../store/authStore';

class WebSocketManager {
  constructor() {
    this.ws = null;
    this.reconnectTimer = null;
    this.isIntentionalDisconnect = false;
  }

  getWsUrl() {
    const authState = useAuthStore.getState();
    const apiUrl = authState.apiUrl;

    if (apiUrl && typeof apiUrl === 'string' && !apiUrl.includes('undefined')) {
      const cleanUrl = apiUrl.trim().replace(/^http/, 'ws').replace(/\/$/, '');
      return `${cleanUrl}/ws`;
    }

    const port = authState.port || 8000;
    let host = authState.url1;

    if (!host && typeof window !== 'undefined' && window.location.hostname) {
      host = window.location.hostname;
    }

    if (!host || host.includes('undefined')) {
      return null;
    }

    return `ws://${host}:${port}/ws`;
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const wsUrl = this.getWsUrl();
    if (!wsUrl || wsUrl.includes('undefined')) {
      if (this.reconnectTimer) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      return;
    }

    this.isIntentionalDisconnect = false;

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log(`WebSocket Connected to ${wsUrl}`);
        useWebSocketStore.getState().setConnectionStatus(true);
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }
      };

      this.ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          useWebSocketStore.getState().processMarketFeed(payload);
        } catch (error) {
          console.error('WebSocket parsing error:', error);
        }
      };

      this.ws.onclose = () => {
        useWebSocketStore.getState().setConnectionStatus(false);
        this.ws = null;

        if (!this.isIntentionalDisconnect && this.getWsUrl()) {
          if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
          this.reconnectTimer = setTimeout(() => {
            console.log('Attempting to reconnect...');
            this.connect();
          }, 3000);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket Error:', error);
        if (this.ws) {
          this.ws.close();
        }
      };
    } catch (err) {
      console.error('WebSocket Initialization Error:', err);
    }
  }

  disconnect() {
    this.isIntentionalDisconnect = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    useWebSocketStore.getState().setConnectionStatus(false);
  }
}

export const wsManager = new WebSocketManager();