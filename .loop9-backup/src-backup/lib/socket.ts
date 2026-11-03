import { io, Socket } from "socket.io-client";
import { getToken } from "./storage";

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(process.env.EXPO_PUBLIC_API_URL as string, {
      transports: ["websocket"],
      autoConnect: false,
      auth: (cb) => {
        getToken().then((token) => cb({ token: token ?? "" }));
      },
    });

    socket.on("connect_error", (err) => console.warn("Socket connect error:", err.message));
  }
  return socket;
}

export function connectSocket() {
  const s = getSocket();
  if (!s.connected) s.connect();
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
