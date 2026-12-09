const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export const getToken = () => localStorage.getItem("pkmall_token");
export const saveToken = token => localStorage.setItem("pkmall_token", token);
export const removeToken = () => localStorage.removeItem("pkmall_token");

export const apiRequest = async (endpoint, options = {}) => {
  const token = getToken();
  const headers = { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, { ...options, headers });
  } catch {
    throw new Error(`Tidak dapat terhubung ke backend (${API_BASE_URL}). Pastikan server backend berjalan di port 5000.`);
  }

  const contentType = response.headers.get("content-type") || "";
  const result = contentType.includes("application/json") ? await response.json() : null;
  if (!response.ok) {
    if (response.status === 401) {
      removeToken();
      window.dispatchEvent(new Event("pkmall-session-expired"));
    }
    throw new Error(result?.msg || result?.message || `Permintaan gagal (${response.status}).`);
  }
  return result;
};

export const decodeToken = token => {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const decoded = atob(payload);
    const json = decodeURIComponent(Array.from(decoded).map(c => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join(""));
    return JSON.parse(json);
  } catch {
    return null;
  }
};
