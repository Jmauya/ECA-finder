import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import { useTheme } from "../theme.js";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [theme, toggleTheme] = useTheme();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand">ECA<span>Finder</span></Link>

        <nav className="nav-links" aria-label="Main">
          <NavLink to="/" end>Events</NavLink>
                    <NavLink to="/community">Community</NavLink>
          {user && <NavLink to="/saved">My Events</NavLink>}
          {user && user.role === "club_admin" && <NavLink to="/admin">Club Admin</NavLink>}
        </nav>

        <div className="nav-user">
          <button
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {theme === "dark" ? (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" />
                </>
              ) : (
                <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
              )}
            </svg>
          </button>
          {user ? (
            <>
              <span>Hi, {user.name.split(" ")[0]}</span>
              <button className="btn btn-outline" onClick={handleLogout}>Log out</button>
            </>
          ) : (
            <>
              <Link className="btn btn-outline" to="/login">Log in</Link>
              <Link className="btn btn-accent" to="/register">Sign up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}