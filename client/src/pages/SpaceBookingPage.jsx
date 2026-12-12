
import { useEffect, useState } from 'react';
import { apiRequest, authHeaders } from '../api';

function formatBookingDate(value) {
  return new Intl.DateTimeFormat('en-KE', {
    dateStyle: 'medium',
    timeZone: 'Africa/Nairobi',
  }).format(new Date(value));
}

function formatBookingTime(value) {
  return new Intl.DateTimeFormat('en-KE', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Africa/Nairobi',
  }).format(new Date(value));
}

function SpaceBookingPage() {
  const [formData, setFormData] = useState({
    space: '',
    date: '',
    startTime: '',
    endTime: '',
  });

  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Patron booking history and cancellation state.
  const [bookings, setBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(true);
  const [bookingsError, setBookingsError] = useState('');
  const [bookingActionMessage, setBookingActionMessage] = useState('');
  const [bookingActionError, setBookingActionError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    let active = true;

    async function fetchMyBookings() {
      try {
        const data = await apiRequest('/bookings/mine', {
          headers: authHeaders(),
        });

        if (active) {
          setBookings(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (active) {
          setBookingsError(
            err.message || 'Unable to load your bookings.'
          );
        }
      } finally {
        if (active) {
          setBookingsLoading(false);
        }
      }
    }

    fetchMyBookings();

    return () => {
      active = false;
    };
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: '',
      submit: '',
    }));

    setMessage('');
  }

  function validateForm() {
    const newErrors = {};

    if (!formData.space) {
      newErrors.space = 'Please select a space.';
    }

    if (!formData.date) {
      newErrors.date = 'Please select a booking date.';
    } else {
      const selectedDate = new Date(`${formData.date}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (selectedDate < today) {
        newErrors.date = 'The booking date cannot be in the past.';
      }
    }

    if (!formData.startTime) {
      newErrors.startTime = 'Please select a start time.';
    }

    if (!formData.endTime) {
      newErrors.endTime = 'Please select an end time.';
    }

    if (
      formData.startTime &&
      formData.endTime &&
      formData.endTime <= formData.startTime
    ) {
      newErrors.endTime = 'End time must be later than start time.';
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const createdBooking = await apiRequest('/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify(formData),
      });

      setBookings((currentBookings) =>
        [...currentBookings, createdBooking].sort(
          (a, b) => new Date(a.startTime) - new Date(b.startTime)
        )
      );

      setMessage('Your space booking was submitted successfully.');

      setFormData({
        space: '',
        date: '',
        startTime: '',
        endTime: '',
      });

      setErrors({});
    } catch (err) {
      if (err.status === 409) {
        setErrors({
          submit: 'That slot is already booked. Please choose another time.',
        });
      } else if (err.status === 401) {
        setErrors({
          submit: 'Your session has expired. Please log in again.',
        });
      } else if (err.status === 404) {
        setErrors({
          submit: 'The selected library space could not be found.',
        });
      } else {
        setErrors({
          submit:
            err.message || 'Unable to submit your booking. Please try again.',
        });
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleCancelBooking(booking) {
    const confirmed = window.confirm(
      `Are you sure you want to cancel your booking for ${booking.space?.name || 'this space'}?`
    );

    if (!confirmed) {
      return;
    }

    setCancellingId(booking.id);
    setBookingActionMessage('');
    setBookingActionError('');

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
          item.id === booking.id ? updatedBooking : item
        )
      );

      setBookingActionMessage(
        'Your booking was cancelled successfully.'
      );
    } catch (err) {
      setBookingActionError(
        err.message || 'Unable to cancel this booking. Please try again.'
      );
    } finally {
      setCancellingId(null);
    }
  }

  async function refreshMyBookings() {
    setBookingsLoading(true);
    setBookingsError('');

    try {
      const data = await apiRequest('/bookings/mine', {
        headers: authHeaders(),
      });

      setBookings(Array.isArray(data) ? data : []);
    } catch (err) {
      setBookingsError(
        err.message || 'Unable to refresh your bookings.'
      );
    } finally {
      setBookingsLoading(false);
    }
  }

  return (
    <main className="booking-page">
      <section className="booking-container">
        <h1>Book a Library Space</h1>

        <p>
          Select your preferred study space, date and booking time.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="space">Choose a Space</label>

            <select
              id="space"
              name="space"
              value={formData.space}
              onChange={handleChange}
            >
              <option value="">Select a space</option>
              <option value="Study Room A">Study Room A</option>
              <option value="Study Room B">Study Room B</option>
              <option value="Quiet Zone">Quiet Zone</option>
              <option value="Computer Lab">Computer Lab</option>
            </select>

            {errors.space && (
              <p className="field-error">{errors.space}</p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="date">Booking Date</label>

            <input
              id="date"
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
            />

            {errors.date && (
              <p className="field-error">{errors.date}</p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="startTime">Start Time</label>

            <input
              id="startTime"
              type="time"
              name="startTime"
              value={formData.startTime}
              onChange={handleChange}
            />

            {errors.startTime && (
              <p className="field-error">{errors.startTime}</p>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="endTime">End Time</label>

            <input
              id="endTime"
              type="time"
              name="endTime"
              value={formData.endTime}
              onChange={handleChange}
            />

            {errors.endTime && (
              <p className="field-error">{errors.endTime}</p>
            )}
          </div>

          {errors.submit && (
            <p className="form-error">{errors.submit}</p>
          )}

          {message && (
            <p className="success-message">{message}</p>
          )}

          <button type="submit" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Booking'}
          </button>
        </form>
      </section>

      <section className="booking-history-section">
        <div className="booking-history-heading">
          <div>
            <h2>My Bookings</h2>
            <p>View and manage your library space reservations.</p>
          </div>

          <button
            type="button"
            onClick={refreshMyBookings}
            disabled={bookingsLoading}
          >
            {bookingsLoading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {bookingsError && (
          <p className="form-error" role="alert">
            {bookingsError}
          </p>
        )}

        {bookingActionError && (
          <p className="form-error" role="alert">
            {bookingActionError}
          </p>
        )}

        {bookingActionMessage && (
          <p className="success-message" role="status">
            {bookingActionMessage}
          </p>
        )}

        {bookingsLoading ? (
          <p>Loading your bookings...</p>
        ) : bookings.length === 0 ? (
          <div className="booking-empty-state">
            <h3>No bookings yet</h3>
            <p>Your reservations will appear here after you book a space.</p>
          </div>
        ) : (
          <div className="booking-history-list">
            {bookings.map((booking) => (
              <article
                className="booking-history-card"
                key={booking.id}
              >
                <div className="booking-history-card-heading">
                  <div>
                    <h3>{booking.space?.name || 'Library space'}</h3>
                    <small>Booking #{booking.id}</small>
                  </div>

                  <span
                    className={`booking-status-pill booking-status-${booking.status.toLowerCase()}`}
                  >
                    {booking.status}
                  </span>
                </div>

                <p>
                  <strong>Date:</strong>{' '}
                  {formatBookingDate(booking.date)}
                </p>

                <p>
                  <strong>Time:</strong>{' '}
                  {formatBookingTime(booking.startTime)}
                  {' – '}
                  {formatBookingTime(booking.endTime)}
                </p>

                {booking.status === 'CONFIRMED' ? (
                  <button
                    type="button"
                    className="booking-cancel-button"
                    onClick={() => handleCancelBooking(booking)}
                    disabled={cancellingId === booking.id}
                  >
                    {cancellingId === booking.id
                      ? 'Cancelling...'
                      : 'Cancel booking'}
                  </button>
                ) : (
                  <span className="booking-final-label">
                    No further actions
                  </span>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default SpaceBookingPage;
