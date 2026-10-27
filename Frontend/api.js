// All calls to the Flask back-end live here (Vite proxies /api to port 5000).
async function request(path, options = {}) {
  const res = await fetch("/api" + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    let message = "Request failed";
    try { message = (await res.json()).error || message; } catch { /* no JSON body */ }
    throw new Error(message);
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  getEvents: (query = "", category = "All") =>
    request(`/events?q=${encodeURIComponent(query)}&category=${encodeURIComponent(category)}`),
  getEvent: (id) => request(`/events/${id}`),
  createEvent: (event) => request("/events", { method: "POST", body: JSON.stringify(event) }),
  deleteEvent: (id) => request(`/events/${id}`, { method: "DELETE" }),
  postUpdate: (id, message) =>
    request(`/events/${id}/updates`, { method: "POST", body: JSON.stringify({ message }) }),
};
