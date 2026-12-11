// import axios from 'axios';

// // Always use backend URL so request goes straight to backend (avoids proxy 404)
// const baseURL = import.meta.env.VITE_BASEURL || 'http://localhost:3000';

// const api = axios.create({
//   baseURL,
//   withCredentials: true,
// });

// export default api


import axios from "axios";

export const AUTH_TOKEN_KEY = "auth_session_token";

const baseURL = (
  import.meta.env.VITE_BASEURL || "http://localhost:3000"
).replace(/\/+$/, "");

const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token =
    typeof window !== "undefined" ? localStorage.getItem(AUTH_TOKEN_KEY) : null;
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
