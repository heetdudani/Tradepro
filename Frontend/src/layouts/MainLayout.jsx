import { useEffect, useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Activity, LayoutDashboard, Settings, BarChart2, List, LogOut, Menu, X } from 'lucide-react';
import { useWebSocketStore } from '../store/websocketStore';
import { useAuthStore } from '../store/authStore';
import { wsManager } from '../services/websocket';

export default function MainLayout() {
  const navigate = useNavigate();
  const { spotLTP, isConnected } = useWebSocketStore();
  const { logout } = useAuthStore();
  
  // State for mobile sidebar
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    wsManager.connect();
    return () => {
      wsManager.disconnect();
    };
  }, []);

  const handleLogout = () => {
    wsManager.disconnect();
    logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={20} /> },
    { name: 'Automatic', path: '/automatic', icon: <Activity size={20} /> },
    { name: 'Manual', path: '/manual', icon: <Settings size={20} /> },
    { name: 'Chart', path: '/chart', icon: <BarChart2 size={20} /> },
    { name: 'Records', path: '/records', icon: <List size={20} /> },
  ];

  return (
    <div className="flex h-screen bg-background text-slate-200 overflow-hidden relative">
      
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-20 lg:hidden backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar - Fixed on mobile, static on LG screens */}
      <aside className={`fixed lg:static top-0 left-0 h-full w-64 bg-card/95 lg:bg-card/80 border-r border-slate-800 flex flex-col backdrop-blur-md z-30 transform transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-6 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-primary tracking-wide">TradePro</h1>
          <button className="lg:hidden text-slate-400 hover:text-white" onClick={() => setIsSidebarOpen(false)}>
            <X size={24} />
          </button>
        </div>
        
        <nav className="flex-1 px-4 space-y-2 mt-4 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              onClick={() => setIsSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 p-3 rounded-lg transition-colors duration-200 ${
                  isActive 
                    ? 'bg-primary/20 text-primary font-medium' 
                    : 'hover:bg-slate-800 text-slate-400 hover:text-slate-200'
                }`
              }
            >
              {item.icon}
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 w-full p-3 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-loss transition-colors"
          >
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen min-w-0 relative">
        {/* Navbar */}
        <header className="h-16 bg-card/80 border-b border-slate-800 flex items-center justify-between px-4 sm:px-6 backdrop-blur-sm z-10 shrink-0">
          
          <div className="flex items-center gap-3 sm:gap-4">
            <button 
              className="lg:hidden p-2 bg-slate-800 rounded text-slate-300 hover:text-white"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2 sm:gap-3 bg-slate-900/50 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg border border-slate-700/50">
              <span className="text-xs sm:text-sm font-medium text-slate-400 hidden sm:inline">Spot LTP</span>
              <span className="text-sm sm:text-sm font-medium text-slate-400 sm:hidden">LTP</span>
              <span className="text-base sm:text-lg font-bold text-profit">{Number(spotLTP || 0).toFixed(2)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/50 border border-slate-700/50">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-profit animate-pulse' : 'bg-loss'}`} />
            <span className="text-xs font-medium text-slate-300 hidden sm:inline">
              {isConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </header>
        
        {/* Page Content */}
        <div className="flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 scroll-smooth">
          <Outlet />
        </div>
      </main>
    </div>
  );
}