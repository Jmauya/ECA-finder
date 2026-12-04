
import { useCallback, useEffect, useState } from "react";
import { Routes, Route, useLocation, useNavigate } from "react-router-dom";
import Navbar from "./components/Navbar.jsx";
import RequireAuth from "./components/RequireAuth.jsx";
import Home from "./pages/Home.jsx";
import EventDetails from "./pages/EventDetails.jsx";
import SavedEvents from "./pages/SavedEvents.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import Profile from "./pages/Profile.jsx";
import Community from "./pages/Community.jsx";
import ScrollBubbles from "./components/ScrollBubbles.jsx";
import ChatWidget from "./components/ChatWidget.jsx";
import { AuthProvider, useAuth } from "./AuthContext.jsx";
import { api } from "./api.js";
import "./extras.css";

function Shell() {
  const { user, saved, registered, toggleSave, toggleRegister } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

  // Going / Interested need a login. If nobody is logged in, send them to the login page first.
  // Returns true when the action worked, so the page can celebrate.
  const needLogin = (action) => async (id) => {
    if (!user) {
      navigate("/login", { state: { from: location.pathname } });
      return false;
    }
    try {
      await action(id);
      await loadEvents(); // refresh the "going" and "interested" numbers
      return true;
    } catch (err) {
      window.alert(err.message);
      return false;
    }
  };

  const addEvent = async (event, imageFile) => {
    const created = await api.createEvent(event);
    if (imageFile) await api.uploadImage(created.id, imageFile);
    await loadEvents();
  };
  const changeImage = async (id, file) => { await api.uploadImage(id, file); await loadEvents(); };
  const deleteEvent = async (id) => { await api.deleteEvent(id); await loadEvents(); };
  const postUpdate = async (id, message) => { await api.postUpdate(id, message); await loadEvents(); };

  const shared = {
    events, loading, error, saved, registered,
    toggleSave: needLogin(toggleSave),
    toggleRegister: needLogin(toggleRegister),
  };

  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/" element={<Home {...shared} />} />
          <Route path="/event/:id" element={<EventDetails {...shared} />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot" element={<ForgotPassword />} />
          <Route path="/reset" element={<ResetPassword />} />
          <Route path="/profile" element={<RequireAuth><Profile events={events} /></RequireAuth>} />
          <Route path="/saved" element={<RequireAuth><SavedEvents {...shared} /></RequireAuth>} />
          <Route path="/community" element={<Community events={events} />} />
          <Route
            path="/admin"
            element={
              <RequireAuth role="club_admin">
                <AdminDashboard
                  events={events}
                  addEvent={addEvent}
                  deleteEvent={deleteEvent}
                  postUpdate={postUpdate}
                  changeImage={changeImage}
                />
              </RequireAuth>
            }
          />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
      <ScrollBubbles events={events} />
      <ChatWidget />
      <footer className="footer"> Join a club.It looks good linkedin :D </footer>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}