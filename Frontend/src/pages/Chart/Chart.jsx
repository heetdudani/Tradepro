import React, { useEffect, useRef } from 'react';
import { createChart, CrosshairMode, CandlestickSeries } from 'lightweight-charts';
import { BarChart2 } from 'lucide-react';

export default function Chart() {
  const chartContainerRef = useRef(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    // Initialize the chart with the professional dark theme
    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: 'solid', color: '#1E293B' }, 
        textColor: '#cbd5e1', 
      },
      grid: {
        vertLines: { color: '#334155' }, 
        horzLines: { color: '#334155' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
      },
      rightPriceScale: {
        borderColor: '#475569', 
      },
      timeScale: {
        borderColor: '#475569',
        timeVisible: true,
      },
    });

    // UPDATED FOR V5: Use addSeries(CandlestickSeries, options)
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#22C55E', 
      downColor: '#EF4444', 
      borderVisible: false,
      wickUpColor: '#22C55E',
      wickDownColor: '#EF4444',
    });

    // Mock Intraday Data (Unix Timestamps)
    const currentTime = Math.floor(Date.now() / 1000);
    const data = [
      { time: currentTime - 3600, open: 25100, high: 25150, low: 25080, close: 25120 },
      { time: currentTime - 2700, open: 25120, high: 25180, low: 25100, close: 25175 },
      { time: currentTime - 1800, open: 25175, high: 25200, low: 25150, close: 25160 },
      { time: currentTime - 900, open: 25160, high: 25190, low: 25140, close: 25184.35 },
    ];
    
    candleSeries.setData(data);

    // Make the chart responsive to window resizing
    const handleResize = () => {
      chart.applyOptions({ width: chartContainerRef.current.clientWidth });
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto h-full flex flex-col pb-6">
      
      {/* Page Header */}
      <div className="flex items-center gap-3 border-b border-slate-700/50 pb-4 shrink-0">
        <div className="p-2 bg-primary/20 text-primary rounded-lg">
          <BarChart2 size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white tracking-wide">Market Chart</h1>
          <p className="text-sm text-slate-400">Advanced technical analysis</p>
        </div>
      </div>

      {/* Chart Container */}
      <div className="flex-1 bg-card border border-slate-700 rounded-xl p-1 shadow-lg overflow-hidden min-h-[500px]">
        <div ref={chartContainerRef} className="w-full h-full rounded-lg overflow-hidden" />
      </div>

    </div>
  );
}