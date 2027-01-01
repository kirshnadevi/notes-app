const API_BASE = "http://localhost:5000/api";

export function getToken() {
  return localStorage.getItem("notes_token");
}

export function setToken(token) {
  localStorage.setItem("notes_token", token);
}

export function clearToken() {
  localStorage.removeItem("notes_token");
}

async function request(path, { method = "GET", body, auth = false } = {}) {
  const isFormData = body instanceof FormData;
  const headers = isFormData ? {} : { "Content-Type": "application/json" };
  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = "Bearer " + token;
  }

  const res = await fetch(API_BASE + path, {
    method,
    headers,
    body: isFormData ? body : body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "Request failed");
  }
  return data;
}

export const authApi = {
  signup: (payload) => request("/auth/signup", { method: "POST", body: payload }),
  login: (payload) => request("/auth/login", { method: "POST", body: payload }),
  me: () => request("/auth/me", { auth: true }),
  logout: () => request("/auth/logout", { method: "POST", auth: true })
};

export const notesApi = {
  list: () => request("/notes", { auth: true }),
  create: (payload) => request("/notes", { method: "POST", body: payload, auth: true }),
  update: (id, payload) => request("/notes/" + id, { method: "PUT", body: payload, auth: true }),
  remove: (id) => request("/notes/" + id, { method: "DELETE", auth: true })
};
