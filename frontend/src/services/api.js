
const API_BASE_URL = "http://localhost:5000";

export const getToken = () => {
  return localStorage.getItem("pkmall_token");
};

export const saveToken = (token) => {
  localStorage.setItem("pkmall_token", token);
};

export const removeToken = () => {
  localStorage.removeItem("pkmall_token");
};

export const apiRequest = async (endpoint, options = {}) => {
  const token = getToken();

  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get("content-type");

  const result = contentType?.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    throw new Error(
      result?.msg ||
      result?.message ||
      `Request gagal (${response.status})`
    );
  }

  return result;
};

export const decodeToken = (token) => {
  try {
    const payload = token.split(".")[1];

    const base64 = payload
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const decoded = atob(base64);

    const json = decodeURIComponent(
      Array.from(decoded)
        .map(char =>
          "%" + char.charCodeAt(0).toString(16).padStart(2, "0")
        )
        .join("")
    );

    return JSON.parse(json);
  } catch (error) {
    console.error("Gagal membaca token:", error);
    return null;
  }
};
