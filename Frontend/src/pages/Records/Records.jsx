import React, { useState, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getFilteredRowModel,
  flexRender,
} from '@tanstack/react-table';
import { List, Search, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { useWebSocketStore } from '../../store/websocketStore';

export default function Records() {
  const [globalFilter, setGlobalFilter] = useState('');

  // Fetch live Trades_Record from Backend WebSocket
  const { records } = useWebSocketStore(); 
  
  // Wrap in useMemo and default to empty array safely
  const data = useMemo(() => {
    return Array.isArray(records) ? [...records].reverse() : [];
  }, [records]);

  // Define Table Columns
  const columns = useMemo(() => [
    { header: 'Time', accessorKey: 'time' },
    { header: 'Strike', accessorKey: 'strike' },
    { 
      header: 'Type', 
      accessorKey: 'type',
      cell: (info) => (
        <span className={info.getValue() === 'CE' ? 'text-green-400 font-bold' : 'text-red-400 font-bold'}>
          {info.getValue()}
        </span>
      )
    },
    { 
      header: 'Buy/Sell', 
      accessorKey: 'side',
      cell: (info) => (
        <span className={info.getValue() === 'Buy' ? 'text-blue-400 font-medium' : 'text-orange-400 font-medium'}>
          {info.getValue()}
        </span>
      )
    },
    { header: 'Qty', accessorKey: 'qty' },
    { 
      header: 'Entry (₹)', 
      accessorKey: 'entry',
      cell: (info) => {
        const val = info.getValue();
        return !isNaN(val) ? Number(val).toFixed(2) : val;
      }
    },
    { 
      header: 'Exit (₹)', 
      accessorKey: 'exit',
      cell: (info) => {
        const val = info.getValue();
        return val === "-" ? "-" : Number(val).toFixed(2);
      }
    },
    { 
      header: 'PnL (₹)', 
      accessorKey: 'pnl',
      cell: (info) => {
        const val = info.getValue();
        if (val === "-") {
          return <span className="text-slate-400">-</span>;
        }
        const num = Number(val);
        return (
          <span className={`font-medium ${num >= 0 ? 'text-profit' : 'text-loss'}`}>
            {num >= 0 ? '+' : ''}{num.toFixed(2)}
          </span>
        );
      }
    },
  ], []);

  // Initialize TanStack Table
  const table = useReactTable({
    data,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageSize: 10 },
    },
  });

  const handleExportCSV = () => {
    if (data.length === 0) {
      toast.error('No records available to export.');
      return;
    }
    toast.success('Exporting trade records to CSV...');
    
    // Simple CSV Export Logic
    const headers = ["Time", "Strike", "Type", "Buy/Sell", "Qty", "Entry", "Exit", "PnL"];
    const csvRows = [headers.join(",")];
    
    data.forEach(row => {
      const values = [
        row.time,
        row.strike,
        row.type,
        row.side,
        row.qty,
        row.entry,
        row.exit,
        row.pnl
      ];
      csvRows.push(values.join(","));
    });

    const csvString = csvRows.join("\n");
    const blob = new Blob([csvString], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Trade_Records_${new Date().toISOString().slice(0,10)}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto flex flex-col h-full px-2 sm:px-0">
      
      {/* Page Header */}
      <div className="flex items-center justify-between border-b border-slate-700/50 pb-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/20 text-primary rounded-lg">
            <List size={24} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-wide">Trade Records</h1>
            <p className="text-xs sm:text-sm text-slate-400">Today's completed trades</p>
          </div>
        </div>
        
        <button 
          onClick={handleExportCSV}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white px-3 sm:px-4 py-2 rounded-lg transition-colors text-xs sm:text-sm border border-slate-700"
        >
          <Download size={16} /> <span className="hidden sm:inline">Export CSV</span>
        </button>
      </div>

      {/* Toolbar / Search */}
      <div className="bg-card border border-slate-700 rounded-xl p-3 sm:p-4 shadow-lg shrink-0 flex justify-between items-center">
        <div className="relative w-full max-w-sm">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={18} className="text-slate-400" />
          </div>
          <input
            type="text"
            value={globalFilter ?? ''}
            onChange={e => setGlobalFilter(e.target.value)}
            placeholder="Search strikes, types..."
            className="w-full bg-background border border-slate-600 rounded-lg pl-10 pr-4 py-2 text-white focus:outline-none focus:border-primary transition-colors text-sm"
          />
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-card border border-slate-700 rounded-xl shadow-lg flex-1 overflow-hidden flex flex-col">
        <div className="overflow-x-auto flex-1">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-slate-800/50 border-b border-slate-700 text-slate-300">
              {table.getHeaderGroups().map(headerGroup => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map(header => (
                    <th key={header.id} className="py-3 px-4 font-medium">
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {table.getRowModel().rows.length > 0 ? (
                table.getRowModel().rows.map(row => (
                  <tr key={row.id} className="hover:bg-slate-800/30 transition-colors">
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id} className="py-3 px-4 text-slate-200">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={columns.length} className="py-8 text-center text-slate-500">
                    No matching trades found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-700 p-4 shrink-0 bg-slate-900/30">
          <span className="text-xs sm:text-sm text-slate-400">
            Showing Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount() || 1}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className="px-3 py-1.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-xs sm:text-sm"
            >
              Previous
            </button>
            <button
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className="px-3 py-1.5 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-xs sm:text-sm"
            >
              Next
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}