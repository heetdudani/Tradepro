import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import MainLayout from "./layouts/MainLayout";
import Login from "./pages/Login/Login";
import Dashboard from "./pages/Dashboard/Dashboard";
import Automatic from "./pages/Automatic/Automatic";
import Manual from "./pages/Manual/Manual";
import Chart from "./pages/Chart/Chart";
import Records from "./pages/Records/Records";

import { useAuthStore } from "./store/authStore";
import { useWebSocketStore } from "./store/websocketStore";

// Protected Route Wrapper to guard authenticated pages
const ProtectedRoute = ({ children }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// WebSocket Controller Component: User login thay tyare background ma connect rakhe chhe
function WebSocketManager() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const apiUrl = useAuthStore((state) => state.apiUrl);
  const { connectWebSocket, disconnectWebSocket } = useWebSocketStore();

  useEffect(() => {
    if (isAuthenticated && apiUrl) {
      connectWebSocket(apiUrl);
    } else {
      disconnectWebSocket();
    }

    return () => {
      disconnectWebSocket();
    };
  }, [isAuthenticated, apiUrl, connectWebSocket, disconnectWebSocket]);

  return null;
}

export default function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <BrowserRouter>
      {/* Global WebSocket Connection Manager (Prevents disconnection on page switch) */}
      <WebSocketManager />

      {/* Global Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          className: "dark-toast",
          style: {
            background: "#1E293B",
            color: "#fff",
            border: "1px solid #334155",
          },
        }}
      />

      <Routes>
        {/* Root path redirects based on authentication status */}
        <Route
          path="/"
          element={
            <Navigate to={isAuthenticated ? "/dashboard" : "/login"} replace />
          }
        />

        {/* Public Route */}
        <Route path="/login" element={<Login />} />

        {/* Protected Routes inside the Global Layout */}
        <Route
          element={
            <ProtectedRoute>
              <MainLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/automatic" element={<Automatic />} />
          <Route path="/manual" element={<Manual />} />
          <Route path="/chart" element={<Chart />} />
          <Route path="/records" element={<Records />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
