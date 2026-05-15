import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8080/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("workdna_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("workdna_token");
      localStorage.removeItem("workdna_user");
    }
    return Promise.reject(error);
  },
);

export const getStoredUser = () => {
  const token = localStorage.getItem("workdna_token");
  if (!token) return null;
  const raw = localStorage.getItem("workdna_user");
  if (!raw) return null;
  try {
    const user = JSON.parse(raw);
    return { ...user, role: (user.role || "employee").toLowerCase() };
  } catch {
    clearSession();
    return null;
  }
};

export const saveSession = (token, user) => {
  localStorage.setItem("workdna_token", token);
  localStorage.setItem("workdna_user", JSON.stringify({ ...user, role: (user.role || "employee").toLowerCase() }));
};

export const updateStoredUser = (updates) => {
  const current = getStoredUser();
  if (!current) return null;
  const next = { ...current, ...updates, role: (updates.role || current.role || "employee").toLowerCase() };
  localStorage.setItem("workdna_user", JSON.stringify(next));
  return next;
};

export const clearSession = () => {
  localStorage.removeItem("workdna_token");
  localStorage.removeItem("workdna_user");
};

export default api;
