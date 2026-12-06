
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiRequest, authHeaders } from '../api';
import { useReadingList } from '../context/useReadingList';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { setAccount } = useReadingList();

  const navigate = useNavigate();
  const location = useLocation();

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      if (!data?.access_token) {
        throw new Error('Login succeeded, but no access token was returned.');
      }

      localStorage.setItem('token', data.access_token);

      try {
        const profile = await apiRequest('/users/profile', {
          headers: authHeaders(),
        });

        if (profile?.userId) {
          setAccount(profile.userId);
        }

        if (profile?.role) {
          localStorage.setItem('role', profile.role);
        }
      } catch (profileError) {
        console.error('Unable to load account profile:', profileError);
        localStorage.removeItem('role');
      }

      const destination = location.state?.from;

      navigate(
        destination
          ? `${destination.pathname}${destination.search || ''}${destination.hash || ''}`
          : '/',
        { replace: true }
      );
    } catch (err) {
      if (err.status === 401) {
        setError('Invalid email or password. Please try again.');
      } else {
        setError(err.message || 'Unable to log in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>Welcome Back</h1>
        <p>Log in to continue using your library account.</p>

        {location.state?.message && (
          <p className="success-message">
            {location.state.message}
          </p>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Enter your email"
              autoComplete="email"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
          </div>

          {error && <p className="form-error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/register">Register here</Link>
        </p>
      </section>
    </main>
  );
}

export default LoginPage;

