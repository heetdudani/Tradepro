import { create } from 'zustand';

export const useDashboardStore = create((set) => ({
  lotSize: 65,
  pnl: {
    manual: 0.0,
  },
  setManualPnl: (val) => set((state) => ({ pnl: { ...state.pnl, manual: val } })),
  setLotSize: (size) => set({ lotSize: size }),
}));