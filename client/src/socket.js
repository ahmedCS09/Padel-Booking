import { io } from "socket.io-client";

const rawUrl = import.meta.env.VITE_API_URL
const URL = rawUrl.replace(/\/api\/?$/, "");

export const socket = io(URL, {
    autoConnect: false,
    withCredentials: true,
});
