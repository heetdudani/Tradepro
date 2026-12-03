import axios from "axios";
import { useAuthStore } from "../store/authStore";

const api = axios.create({
  timeout: 10000,
});

api.interceptors.request.use(
  (config) => {
    const { apiUrl, user } = useAuthStore.getState();
    if (apiUrl) {
      config.baseURL = apiUrl;
    }
    if (user && user.uid) {
      config.headers["Authorization"] = `Bearer ${user.uid}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

export default api;