
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/useReadingList';

function Navbar() {
  const { count, setGuestAccount } = useReadingList();

  const isLoggedIn = Boolean(localStorage.getItem('token'));
  const role = localStorage.getItem('role');

  const location = useLocation();
  const navigate = useNavigate();

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    setGuestAccount();
    navigate('/');
  }

  return (
    <header className="navbar">
      <Link to="/" className="navbar-brand">
        Library System
      </Link>

      <nav className="navbar-links">
        <Link
          to="/"
          aria-current={location.pathname === '/' ? 'page' : undefined}
        >
          Catalog
        </Link>

        <Link to="/book-space">Book a Space</Link>

        <Link to="/borrow">
          Reading List ({count})
        </Link>

        {isLoggedIn && role === 'LIBRARIAN' && (
          <>
            <Link to="/admin/borrow-requests">
              Manage Borrow Requests
            </Link>

            <Link to="/admin/bookings">
              Manage Bookings
            </Link>
          </>
        )}

        {isLoggedIn ? (
          <button
            type="button"
            className="navbar-logout"
            onClick={handleLogout}
          >
            Logout
          </button>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register" className="navbar-register">
              Register
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}

export default Navbar;

