import React from 'react';
import { Play, Square, Activity } from 'lucide-react';
import { useWebSocketStore } from '../../store/websocketStore';
import { useAutomaticStore } from '../../store/automaticStore';

export default function Automatic() {
  const { autoPnl, isAutoRunning, watchlist } = useWebSocketStore();
  const { startAlgo, killAlgo } = useAutomaticStore();

  return (
    <div className="space-y-4 sm:space-y-6 max-w-6xl mx-auto px-2 sm:px-0 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-700/50 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/20 text-primary rounded-lg shrink-0">
            <Activity size={20} className="sm:w-6 sm:h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-wide">Automatic Trading</h1>
            <p className="text-xs sm:text-sm text-slate-400">Algorithmic execution, Greeks management, and live legs</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Section 1: Control Panel */}
        <div className="bg-card border border-slate-700 rounded-xl p-4 sm:p-6 shadow-lg min-w-0 flex flex-col justify-between">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-200 mb-4 sm:mb-6">Control Panel</h2>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <button
                onClick={startAlgo}
                className="flex-1 bg-profit/20 text-profit border border-profit/50 hover:bg-profit hover:text-white py-2.5 sm:py-3 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm sm:text-lg font-medium"
              >
                <Play size={18} className="sm:w-5 sm:h-5" /> Start Algorithm
              </button>
              <button
                onClick={killAlgo}
                className="flex-1 bg-loss/20 text-loss border border-loss/50 hover:bg-loss hover:text-white py-2.5 sm:py-3 rounded-lg flex items-center justify-center gap-2 transition-colors text-sm sm:text-lg font-medium"
              >
                <Square size={18} className="sm:w-5 sm:h-5" /> Kill Algorithm
              </button>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-700 pt-4">
            <span className="text-sm sm:text-base text-slate-400">Algo Status</span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                isAutoRunning
                  ? 'bg-profit/20 text-profit border border-profit/50'
                  : 'bg-slate-800 text-slate-400 border border-slate-700'
              }`}
            >
              {isAutoRunning ? 'Running' : 'Stopped'}
            </span>
          </div>
        </div>

        {/* Section 2: Live PnL */}
        <div className="bg-card border border-slate-700 rounded-xl p-4 sm:p-6 shadow-lg min-w-0 flex flex-col justify-between">
          <h2 className="text-base sm:text-lg font-semibold text-slate-200 mb-4 sm:mb-6">Live Algo PnL</h2>
          <div className="grid grid-cols-3 gap-2 sm:gap-3 flex-1 items-stretch">
            <div className="bg-background border border-slate-700 rounded-lg p-2 sm:p-3 flex flex-col items-center justify-center">
              <span className="text-[11px] sm:text-xs text-slate-400 mb-1">CE Leg</span>
              <span className={`text-sm sm:text-lg font-bold tracking-tight ${Number(autoPnl?.ce || 0) >= 0 ? 'text-profit' : 'text-loss'}`}>
                {Number(autoPnl?.ce || 0) >= 0 ? '+' : ''}{autoPnl?.ce?.toFixed(2) ?? '0.00'}
              </span>
            </div>

            <div className="bg-background border border-slate-700 rounded-lg p-2 sm:p-3 flex flex-col items-center justify-center">
              <span className="text-[11px] sm:text-xs text-slate-400 mb-1">PE Leg</span>
              <span className={`text-sm sm:text-lg font-bold tracking-tight ${Number(autoPnl?.pe || 0) >= 0 ? 'text-profit' : 'text-loss'}`}>
                {Number(autoPnl?.pe || 0) >= 0 ? '+' : ''}{autoPnl?.pe?.toFixed(2) ?? '0.00'}
              </span>
            </div>

            <div className="bg-background border border-primary/30 rounded-lg p-2 sm:p-3 flex flex-col items-center justify-center bg-primary/5">
              <span className="text-[11px] sm:text-xs text-primary font-medium mb-1">Total PnL</span>
              <span className={`text-sm sm:text-xl font-bold tracking-tight ${Number(autoPnl?.total || 0) >= 0 ? 'text-profit' : 'text-loss'}`}>
                {Number(autoPnl?.total || 0) >= 0 ? '+' : ''}{autoPnl?.total?.toFixed(2) ?? '0.00'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Active Watchlist / Selected Strikes */}
      <div className="bg-card border border-slate-700 rounded-xl p-4 sm:p-6 shadow-lg w-full flex flex-col min-w-0">
        <h2 className="text-base sm:text-lg font-semibold text-slate-200 mb-4 sm:mb-6">Selected Algo Strikes & Greeks</h2>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto w-full">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="text-slate-400 border-b border-slate-700/50 bg-slate-800/30">
              <tr>
                <th className="py-3 px-4 font-medium rounded-tl-lg">Strike</th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium text-right">LTP</th>
                <th className="py-3 px-4 font-medium text-right">IV</th>
                <th className="py-3 px-4 font-medium text-right">Delta</th>
                <th className="py-3 px-4 font-medium text-right">VWAP</th>
                <th className="py-3 px-4 font-medium text-center rounded-tr-lg">Position Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {watchlist && watchlist.length > 0 ? (
                watchlist.map((item, index) => (
                  <tr key={item.id || index} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-white font-medium">{item.strike ?? '--'}</td>
                    <td className={`py-3 px-4 font-bold ${item.type === 'CE' ? 'text-green-400' : 'text-red-400'}`}>
                      {item.type ?? '--'}
                    </td>
                    <td className="py-3 px-4 text-right text-white">
                      ₹{item.ltp !== undefined ? Number(item.ltp).toFixed(2) : '0.00'}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-300">
                      {item.iv ?? 0}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-300">
                      {item.delta ?? 0}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-300">
                      ₹{item.vwap !== undefined ? Number(item.vwap).toFixed(2) : '0.00'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          item.status?.includes('ACTIVE')
                            ? 'bg-profit/20 text-profit border border-profit/40'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-500">
                    No active algo strikes selected
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card View */}
        <div className="grid grid-cols-1 gap-3.5 md:hidden">
          {watchlist && watchlist.length > 0 ? (
            watchlist.map((item, index) => (
              <div
                key={item.id || index}
                className="bg-slate-900/90 border border-slate-700/80 rounded-2xl p-4 shadow-lg space-y-3 relative overflow-hidden backdrop-blur-sm"
              >
                {/* Top Decorative Line */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1 ${
                    item.type === 'CE'
                      ? 'bg-gradient-to-r from-green-500 to-emerald-400'
                      : 'bg-gradient-to-r from-red-500 to-rose-400'
                  }`}
                />

                {/* Card Header: Strike, Type Badge & LTP */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-white text-base tracking-wide">
                      {item.strike ?? '--'}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wider uppercase border shadow-sm ${
                        item.type === 'CE'
                          ? 'bg-green-500/15 text-green-400 border-green-500/30'
                          : 'bg-red-500/15 text-red-400 border-red-500/30'
                      }`}
                    >
                      {item.type ?? '--'}
                    </span>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] uppercase text-slate-400 tracking-wider block font-medium">
                      LTP
                    </span>
                    <span className="font-bold text-base text-white">
                      ₹{item.ltp !== undefined ? Number(item.ltp).toFixed(2) : '0.00'}
                    </span>
                  </div>
                </div>

                {/* Stats Mini Grid: IV, Delta, VWAP */}
                <div className="grid grid-cols-3 gap-2 py-2 px-3 bg-slate-950/60 rounded-xl border border-slate-800/80 text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 block">IV</span>
                    <span className="text-xs font-semibold text-slate-200">
                      {item.iv ?? 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Delta</span>
                    <span className="text-xs font-semibold text-slate-200">
                      {item.delta ?? 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">VWAP</span>
                    <span className="text-xs font-semibold text-slate-200">
                      ₹{item.vwap !== undefined ? Number(item.vwap).toFixed(2) : '0.00'}
                    </span>
                  </div>
                </div>

                {/* Footer Status Bar */}
                <div className="flex items-center justify-between pt-1 border-t border-slate-800/80">
                  <span className="text-xs text-slate-400 font-medium">Position Status</span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide ${
                      item.status?.includes('ACTIVE')
                        ? 'bg-profit/20 text-profit border border-profit/40'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="py-8 text-center text-slate-500 text-xs">
              No active algo strikes selected
            </div>
          )}
        </div>
      </div>
    </div>
  );
}