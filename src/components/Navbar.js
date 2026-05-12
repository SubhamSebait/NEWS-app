import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";

const navLinks = [
  { label: "National", path: "/" },
  { label: "International", path: "/International" },
  { label: "Sports", path: "/Sports" },
  { label: "Business", path: "/Business" },
  { label: "Science", path: "/Science" },
  { label: "Technology", path: "/Technology" },
  { label: "Health", path: "/Health" },
  { label: "Entertainment", path: "/Entertainment" },
];

export default function Navbar({ mode, toggleMode }) {
  const [input, setInput] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim()) {
      navigate(`/search?q=${encodeURIComponent(input)}`);
      setInput("");
    }
  };

  return (
    <nav className="news-navbar">
      <Link className="nav-brand" to="/">N·E·W·S</Link>

      <ul className="nav-links">
        {navLinks.map((link) => (
          <li key={link.path}>
            <Link
              to={link.path}
              className={location.pathname === link.path ? "active" : ""}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>

      <div className="nav-right">
        <button className="theme-toggle" onClick={toggleMode} title="Toggle theme">
          {mode === "dark" ? "☀" : "☾"}
        </button>
        <form className="nav-search" onSubmit={handleSubmit}>
          <input
            type="search"
            placeholder="Search news..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit">GO</button>
        </form>
      </div>
    </nav>
  );
}