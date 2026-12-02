const TOKEN_KEY = "pawcloud_token";
const USER_KEY = "pawcloud_user";

export function getApiBaseUrl() {
  if (window.PAWCLOUD_API_URL) return window.PAWCLOUD_API_URL;
  const host = window.location.hostname || "localhost";
  return `http://${host}:3001/api`;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || "";
}

export function getStoredUser() {
  const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveAuthSession(token, user, remember = true) {
  clearAuthSession();
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(TOKEN_KEY, token);
  storage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

async function request(method, endpoint, body = null) {
  const headers = { "Content-Type": "application/json" };
  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const options = { method, headers };
  if (body !== null) {
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${getApiBaseUrl()}${endpoint}`, options);
  } catch {
    throw new Error("Tidak dapat terhubung ke server backend (HTTP port 3001).");
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && endpoint !== "/login") {
      clearAuthSession();
    }
    const err = new Error(payload.message || `HTTP Error ${response.status}`);
    err.status = response.status;
    throw err;
  }
  return payload;
}

export const api = {
  register: (data) => request("POST", "/register", data),
  login: (data) => request("POST", "/login", data),
  logout: () => request("POST", "/logout", {}),
  getDashboard: () => request("GET", "/dashboard"),
  getHewan: (q = "", status = "") => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status && status !== "Semua Status") params.set("status", status);
    const qs = params.toString();
    return request("GET", `/hewan${qs ? `?${qs}` : ""}`);
  },
  createHewan: (data) => request("POST", "/hewan", data),
  updateHewan: (id, data) => request("PUT", `/hewan/${encodeURIComponent(id)}`, data),
  deleteHewan: (id) => request("DELETE", `/hewan/${encodeURIComponent(id)}`),
  getAdopter: (q = "") => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    const qs = params.toString();
    return request("GET", `/adopter${qs ? `?${qs}` : ""}`);
  },
  createAdopter: (data) => request("POST", "/adopter", data),
  updateAdopter: (id, data) => request("PUT", `/adopter/${encodeURIComponent(id)}`, data),
  deleteAdopter: (id) => request("DELETE", `/adopter/${encodeURIComponent(id)}`),
  getAdopsi: (q = "", status = "") => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (status && status !== "Semua Status") params.set("status", status);
    const qs = params.toString();
    return request("GET", `/adopsi${qs ? `?${qs}` : ""}`);
  },
  createAdopsi: (data) => request("POST", "/adopsi", data),
  updateAdopsiStatus: (id, status) =>
    request("PATCH", `/adopsi/${encodeURIComponent(id)}/status`, { status }),
};
