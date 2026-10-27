import { useCallback, useEffect, useState } from "react";
import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import Home from "./pages/Home.jsx";
import EventDetails from "./pages/EventDetails.jsx";
import SavedEvents from "./pages/SavedEvents.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import { api } from "./api.js";

// state that survives page refresh (saved/registered until Update 4 adds users)
function useStored(key, initial) {
  const [value, setValue] = useState(() => {
    try { return JSON.parse(localStorage.getItem(key)) ?? initial; } catch { return initial; }
  });
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value]);
  return [value, setValue];
}

export default function App() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saved, setSaved] = useStored("eca_saved", []);
  const [registered, setRegistered] = useStored("eca_registered", []);

  const loadEvents = useCallback(async () => {
    try {
      setEvents(await api.getEvents());
      setError("");
    } catch {
      setError("Could not load events. Is the Flask server running on port 5000?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadEvents(); }, [loadEvents]);

  const toggle = (setter) => (id) =>
    setter((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  const addEvent = async (event) => { await api.createEvent(event); await loadEvents(); };
  const deleteEvent = async (id) => { await api.deleteEvent(id); await loadEvents(); };
  const postUpdate = async (id, message) => { await api.postUpdate(id, message); await loadEvents(); };

  const shared = {
    events, loading, error, saved, registered,
    toggleSave: toggle(setSaved),
    toggleRegister: toggle(setRegistered),
  };

  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home {...shared} />} />
          <Route path="/event/:id" element={<EventDetails {...shared} />} />
          <Route path="/saved" element={<SavedEvents {...shared} />} />
          <Route
            path="/admin"
            element={<AdminDashboard events={events} addEvent={addEvent} deleteEvent={deleteEvent} postUpdate={postUpdate} />}
          />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
      <footer className="footer">ECA Finder · Web Lab Project · Metropolitan University</footer>
    </>
  );
}
