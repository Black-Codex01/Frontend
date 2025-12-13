import { create } from 'zustand';
import { deviceAPI, alertAPI, quarantineAPI, auditAPI } from './api';

// Device Store
export const useDeviceStore = create((set, get) => ({
  devices: [],
  selectedDevice: null,
  stats: null,
  filters: {
    status: null,
    type: null,
    riskLevel: null,
    search: '',
  },

  fetchDevices: async () => {
    try {
      const { data } = await deviceAPI.getAll();
      set({ devices: data });
    } catch (error) {
      console.error('Failed to fetch devices:', error);
    }
  },

  fetchDeviceStats: async () => {
    try {
      const { data } = await deviceAPI.getStats();
      set({ stats: data });
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  },

  selectDevice: (device) => set({ selectedDevice: device }),

  setFilters: (filters) => set({ filters }),
}));

// Alert Store
export const useAlertStore = create((set) => ({
  alerts: [],
  unreadCount: 0,

  fetchAlerts: async () => {
    try {
      const { data } = await alertAPI.getAll();
      // API returns object with alerts array and pagination
      const alerts = data.alerts || [];
      const unreadCount = alerts.filter((a: any) => !a.acknowledged).length;
      set({ alerts: alerts, unreadCount });
    } catch (error) {
      console.error('Failed to fetch alerts:', error);
    }
  },

  addAlert: (alert) =>
    set((state) => ({
      alerts: [alert, ...state.alerts],
      unreadCount: state.unreadCount + 1,
    })),

  acknowledgeAlert: async (id: string) => {
    try {
      await alertAPI.acknowledge(id);
      set((state) => ({
        alerts: state.alerts.map((a: any) =>
          a.id === id ? { ...a, acknowledged: true } : a
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
    } catch (error) {
      console.error('Failed to acknowledge alert:', error);
    }
  },
}));

// Quarantine Store
export const useQuarantineStore = create((set) => ({
  quarantinedDevices: [],
  logs: [],
  stats: null,

  fetchQuarantinedDevices: async () => {
    try {
      const { data } = await quarantineAPI.getAll();
      set({ quarantinedDevices: data.data || [] });
    } catch (error) {
      console.error('Failed to fetch quarantined devices:', error);
    }
  },

  fetchLogs: async () => {
    try {
      const { data } = await auditAPI.getLogs({ limit: 10 });
      set({ logs: data.logs || [] });
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
    }
  },

  quarantineDevice: async (id: string, reason: string) => {
    try {
      await quarantineAPI.quarantineDevice(id, reason);
      const { data } = await quarantineAPI.getAll();
      set({ quarantinedDevices: data.data || [] });
    } catch (error) {
      console.error('Failed to quarantine device:', error);
      throw error;
    }
  },

  releaseDevice: async (id: string) => {
    try {
      await quarantineAPI.releaseDevice(id);
      const { data } = await quarantineAPI.getAll();
      set({ quarantinedDevices: data.data || [] });
    } catch (error) {
      console.error('Failed to release device:', error);
      throw error;
    }
  },
}));
