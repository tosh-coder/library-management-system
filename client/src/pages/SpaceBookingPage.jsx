import { useState } from 'react';
import { apiRequest, authHeaders } from '../api';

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
      await apiRequest('/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify(formData),
      });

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
          submit: 'That slot is already booked',
        });
      } else if (err.status === 401) {
        setErrors({
          submit: 'Your session has expired. Please log in again.',
        });
      } else if (err.status === 404) {
        setErrors({
          submit:
            'Space booking is not available yet. The backend booking endpoint still needs to be implemented.',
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
    </main>
  );
}

export default SpaceBookingPage;
