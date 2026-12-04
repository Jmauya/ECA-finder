// All calls to the Flask back-end live here (Vite proxies /api to port 5000).
const TOKEN_KEY = "eca_token";

// The login token is kept in the browser so you stay logged in after a refresh.
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) =>
  token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY);

const authHeader = () => (getToken() ? { Authorization: `Bearer ${getToken()}` } : {});

async function handle(res) {
  if (!res.ok) {
    let message = "Request failed";
    try { message = (await res.json()).error || message; } catch { /* no JSON body */ }
    throw new Error(message);
  }
  return res.status === 204 ? null : res.json();
}

// every request carries the token, so the server knows who is asking
const request = (path, options = {}) =>
  fetch("/api" + path, {
    ...options,
    headers: { "Content-Type": "application/json", ...authHeader() },
  }).then(handle);

const send = (method, body) => ({ method, body: body ? JSON.stringify(body) : undefined });

export const api = {
  // accounts
  register: (form) => request("/auth/register", send("POST", form)),
  login: (form) => request("/auth/login", send("POST", form)),
  me: () => request("/auth/me"),

  // events
  getEvents: (query = "", category = "All") =>
    request(`/events?q=${encodeURIComponent(query)}&category=${encodeURIComponent(category)}`),
  createEvent: (event) => request("/events", send("POST", event)),
  deleteEvent: (id) => request(`/events/${id}`, send("DELETE")),
  postUpdate: (id, message) => request(`/events/${id}/updates`, send("POST", { message })),
  getRegistrations: (id) => request(`/events/${id}/registrations`),

    // password reset and profile
  forgotPassword: (email) => request("/auth/forgot", send("POST", { email })),
  resetPassword: (token, password) => request("/auth/reset", send("POST", { token, password })),
  updateProfile: (data) => request("/auth/profile", send("PATCH", data)),
  changePassword: (current_password, new_password) => request("/auth/password", send("POST", { current_password, new_password })),
    // admin analytics, advanced search and notifications
  getAdminAnalytics: (days = 14) => request(`/admin/analytics?days=${days}`),
  searchEvents: (params) => {
    const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== "" && v != null));
    return request(`/events/search?${new URLSearchParams(clean)}`);
  },
  getNotifications: () => request("/notifications"),
  markNotificationsRead: (ids = []) => request("/notifications/read", send("POST", { ids })),
  sendNotification: (data) => request("/admin/notifications", send("POST", data)),
  getSentNotifications: () => request("/admin/notifications"),

  // registering for and saving events
    // comments, community posts and the assistant
  getComments: (eventId) => request(`/events/${eventId}/comments`),
  getCommunity: (kind = "") => request(`/community?kind=${encodeURIComponent(kind)}`),
  createPost: (post) => request("/posts", send("POST", post)),
  deletePost: (id) => request(`/posts/${id}`, send("DELETE")),
  sendChat: (message, history = []) => request("/chat", send("POST", { message, history })),
  
  registerForEvent: (id) => request(`/events/${id}/register`, send("POST")),
  cancelRegistration: (id) => request(`/events/${id}/register`, send("DELETE")),
  saveEvent: (id) => request(`/events/${id}/save`, send("POST")),
  unsaveEvent: (id) => request(`/events/${id}/save`, send("DELETE")),

  // pictures are sent as a file (FormData), so no JSON header here
  uploadImage: (id, file) => {
    const form = new FormData();
    form.append("image", file);
    return fetch(`/api/events/${id}/image`, { method: "POST", headers: authHeader(), body: form }).then(handle);
  },
};