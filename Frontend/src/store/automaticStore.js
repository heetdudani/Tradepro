import { create } from 'zustand';
import toast from 'react-hot-toast';
import { useAuthStore } from './authStore';

export const useAutomaticStore = create(() => ({
  startAlgo: async () => {
    const apiUrl = useAuthStore.getState().apiUrl;
    if (!apiUrl) return toast.error('API URL not configured');
    try {
      const res = await fetch(`${apiUrl}/auto/Autoflag/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify('start'),
      });
      if (res.ok) toast.success('Algorithm Started');
      else toast.error('Failed to start algorithm');
    } catch (e) {
      toast.error('Server connection error');
    }
  },

  killAlgo: async () => {
    const apiUrl = useAuthStore.getState().apiUrl;
    if (!apiUrl) return toast.error('API URL not configured');
    try {
      const res = await fetch(`${apiUrl}/auto/Autoflag/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify('kill'),
      });
      if (res.ok) toast.success('Algorithm Killed');
      else toast.error('Failed to kill algorithm');
    } catch (e) {
      toast.error('Server connection error');
    }
  },

  saveSettings: async (settingsPayload) => {
    const apiUrl = useAuthStore.getState().apiUrl;
    if (!apiUrl) return toast.error('API URL not configured');
    try {
      const res = await fetch(`${apiUrl}/auto/setting/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settingsPayload),
      });
      const data = await res.json();
      if (res.ok && data.status !== 'error') {
        toast.success('Settings Saved Successfully');
      } else {
        toast.error(data.msg || 'Failed to update settings');
      }
    } catch (e) {
      toast.error('Failed to save settings');
    }
  },
}));