
import { useEffect, useState } from 'react';
import { apiRequest, authHeaders } from '../api';

function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    let active = true;

    async function fetchBookings() {
      setError('');

      try {
        const data = await apiRequest('/bookings', {
          headers: authHeaders(),
        });

        if (active) {
          setBookings(data);
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Unable to load bookings.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchBookings();

    return () => {
      active = false;
    };
  }, []);

  async function loadBookings() {
    setLoading(true);
    setError('');

    try {
      const data = await apiRequest('/bookings', {
        headers: authHeaders(),
      });

      setBookings(data);
    } catch (err) {
      setError(err.message || 'Unable to load bookings.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCancelBooking(booking) {
    const confirmed = window.confirm(
      `Cancel booking #${booking.id} for ${booking.space?.name || 'this space'}?`
    );

    if (!confirmed) {
      return;
    }

    setUpdatingId(booking.id);
    setError('');
    setMessage('');

    try {
      const updatedBooking = await apiRequest(
        `/bookings/${booking.id}/cancel`,
        {
          method: 'PATCH',
          headers: authHeaders(),
        }
      );

      setBookings((currentBookings) =>
        currentBookings.map((item) =>
          item.id === booking.id
            ? { ...item, ...updatedBooking, user: item.user }
            : item
        )
      );

      setMessage(`Booking #${booking.id} was cancelled successfully.`);
    } catch (err) {
      setError(
        err.message || 'Unable to cancel this booking. Please try again.'
      );
    } finally {
      setUpdatingId(null);
    }
  }

  if (loading) {
    return (
      <main className="catalog-page">
        <p>Loading bookings...</p>
      </main>
    );
  }

  return (
    <main className="catalog-page">
      <header className="catalog-header">
        <div>
          <h1>Space Bookings Management</h1>
          <p>View all library space reservations.</p>
        </div>

        <button type="button" onClick={loadBookings}>
          Refresh
        </button>
      </header>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {message && (
        <p className="success-message" role="status">
          {message}
        </p>
      )}

      {bookings.length === 0 ? (
        <p>No bookings found.</p>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Patron</th>
                <th>Space</th>
                <th>Date</th>
                <th>Start Time</th>
                <th>End Time</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td>{booking.id}</td>

                  <td>
                    {booking.user?.name}
                    <br />
                    <small>{booking.user?.email}</small>
                  </td>

                  <td>{booking.space?.name}</td>

                  <td>
                    {new Date(booking.date).toLocaleDateString()}
                  </td>

                  <td>
                    {new Date(booking.startTime).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>

                  <td>
                    {new Date(booking.endTime).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>

                  <td>{booking.status}</td>

                  <td>
                    {new Date(booking.createdAt).toLocaleDateString()}
                  </td>

                  <td>
                    {booking.status === 'CONFIRMED' ? (
                      <button
                        type="button"
                        className="booking-admin-cancel-button"
                        onClick={() => handleCancelBooking(booking)}
                        disabled={updatingId === booking.id}
                      >
                        {updatingId === booking.id
                          ? 'Cancelling...'
                          : 'Cancel booking'}
                      </button>
                    ) : (
                      <span className="booking-final-label">
                        No further actions
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

export default AdminBookingsPage;

