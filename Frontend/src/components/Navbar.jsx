import { NavLink, Link } from "react-router-dom";

export default function Navbar() {
  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand">ECA<span>Finder</span></Link>
        <nav className="nav-links" aria-label="Main">
          <NavLink to="/" end>Events</NavLink>
          <NavLink to="/saved">My Events</NavLink>
          <NavLink to="/admin">Club Admin</NavLink>
        </nav>
      </div>
    </header>
  );
}
