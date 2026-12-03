import { create } from "zustand";
import { persist } from "zustand/middleware";

export const BASE_IP = "168.220.248.69";
// export const BASE_IP = "10.81.245.84";
// export const BASE_IP = "127.0.0.1";

export const useAuthStore = create(
  persist(
    (set) => ({
      isAuthenticated: false,
      user: null, // { uid, name, balance }
      port: null,
      apiUrl: null,

      // Login success thay tyare backend mathi aavel user data store thase
      login: (userData, selectedPort) =>
        set({
          isAuthenticated: true,
          user: userData,
          port: selectedPort,
          apiUrl: `http://${BASE_IP}:${selectedPort}`,
        }),

      // Logout par badhu reset
      logout: () =>
        set({
          isAuthenticated: false,
          user: null,
          port: null,
          apiUrl: null,
        }),
    }),
    {
      name: "tradepro-auth",
    },
  ),
);
