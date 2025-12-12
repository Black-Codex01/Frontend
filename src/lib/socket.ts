import io, { Socket } from 'socket.io-client';
import { useDeviceStore, useAlertStore } from './store';

const WS_URL = import.meta.env.VITE_WS_URL || 'http://localhost:3001';

let socket: Socket | null = null;

export const connectSocket = (token: string) => {
  if (socket?.connected) return socket;

  socket = io(WS_URL, {
    auth: { token },
  });

  socket.on('connect', () => {
    console.log('WebSocket connected');
    socket?.emit('subscribe:devices');
    socket?.emit('subscribe:alerts');
    socket?.emit('subscribe:scan');
  });

  socket.on('device_connected', (device) => {
    console.log('New device connected:', device);
    useDeviceStore.setState((state) => ({
      devices: [...state.devices.filter(d => d.id !== device.id), device]
    }));
  });

  socket.on('alert_created', (alert) => {
    console.log('New alert:', alert);
    (useAlertStore.getState() as any).addAlert(alert);
  });

  socket.on('device_updated', (device) => {
    console.log('Device updated:', device);
    useDeviceStore.setState((state) => ({
      devices: state.devices.map((d) => (d.id === device.id ? device : d)),
    }));
  });

  return socket;
};

export const disconnectSocket = () => {
  socket?.disconnect();
  socket = null;
};

export const getSocket = () => socket;

// React hook for socket
export const useSocket = () => {
  return socket;
};
