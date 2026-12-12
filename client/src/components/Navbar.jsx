import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/useReadingList';

function Navbar() {
  const { count, setGuestAccount } = useReadingList();
  const [menuOpen, setMenuOpen] = useState(false);

  const isLoggedIn = Boolean(localStorage.getItem('token'));
  const role = localStorage.getItem('role');

  const navigate = useNavigate();

  function closeMenu() {
    setMenuOpen(false);
  }

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    setGuestAccount();
    setMenuOpen(false);
    navigate('/');
  }

  const linkClassName = ({ isActive }) =>
    `navbar-link${isActive ? ' is-active' : ''}`;

  return (
    <header className="navbar">
      <Link to="/" className="navbar-brand" aria-label="The Library home">
        <span className="navbar-brand-mark" aria-hidden="true">
          L
        </span>

        <span className="navbar-brand-copy">
          <span className="navbar-brand-name">The Library</span>
          <span className="navbar-brand-tagline">
            A place for every story
          </span>
        </span>
      </Link>

      <button
        type="button"
        className="navbar-toggle"
        aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={menuOpen}
        aria-controls="primary-navigation"
        onClick={() => setMenuOpen((open) => !open)}
      >
        <span />
        <span />
        <span />
      </button>

      <nav
        id="primary-navigation"
        className={`navbar-links${menuOpen ? ' is-open' : ''}`}
        aria-label="Main navigation"
        onClick={closeMenu}
      >
        <NavLink to="/" end className={linkClassName}>
          Discover
        </NavLink>

        <NavLink to="/book-space" className={linkClassName}>
          Book a Space
        </NavLink>

        <NavLink to="/borrow" className={linkClassName}>
          Reading List
          <span className="navbar-count">{count}</span>
        </NavLink>

        {isLoggedIn && role === 'LIBRARIAN' && (
          <div className="navbar-admin-links">
            <span className="navbar-admin-label">Administration</span>

            <NavLink
              to="/admin/borrow-requests"
              className={linkClassName}
            >
              Borrow Requests
            </NavLink>

            <NavLink
              to="/admin/bookings"
              className={linkClassName}
            >
              Bookings
            </NavLink>
          </div>
        )}

        <div className="navbar-account">
          {isLoggedIn ? (
            <button
              type="button"
              className="navbar-account-button"
              onClick={handleLogout}
            >
              Sign out
            </button>
          ) : (
            <>
              <NavLink to="/login" className={linkClassName}>
                Sign in
              </NavLink>

              <NavLink
                to="/register"
                className="navbar-register"
              >
                Create account
              </NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
