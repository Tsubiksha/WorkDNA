import { io } from "socket.io-client";

const socketUrl =
  import.meta.env.VITE_SOCKET_URL || `${window.location.protocol}//${window.location.hostname}:8080`;

const socket = io(socketUrl, {
  transports: ["websocket", "polling"],
  autoConnect: false,
});

export const ensureSocketConnected = () => {
  if (!socket.connected) socket.connect();
  return socket;
};

export const appendUniqueMessage = (messages, message) => {
  if (!message) return messages;
  if (message.id && messages.some((item) => item.id === message.id)) return messages;
  return [...messages, message];
};

export default socket;
