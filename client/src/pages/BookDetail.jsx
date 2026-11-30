import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../api';

function BookDetail() {
  const { id } = useParams();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function fetchBook() {
      try {
        setLoading(true);
        setError('');
        setBook(null);

        const data = await apiRequest(`/books/${id}`, {
          signal: controller.signal,
        });

        setBook(data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          if (err.status === 404) {
            setError('Book not found.');
          } else {
            setError('Unable to load book details. Please try again.');
          }
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchBook();

    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <main className="detail-page">
        <p>Loading book details...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="detail-page">
        <p className="error-message">{error}</p>
        <Link to="/" className="back-link">
          Back to catalog
        </Link>
      </main>
    );
  }

  if (!book) {
    return (
      <main className="detail-page">
        <p>Book not found.</p>
        <Link to="/" className="back-link">
          Back to catalog
        </Link>
      </main>
    );
  }

  return (
    <main className="detail-page">
      <Link to="/" className="back-link">
        ← Back to catalog
      </Link>

      <article className="book-detail-card">
        <h1>{book.title}</h1>

        <div className="book-detail-info">
          <p>
            <strong>Author:</strong> {book.author}
          </p>

          <p>
            <strong>ISBN:</strong> {book.isbn}
          </p>

          <p>
            <strong>Publication Year:</strong> {book.publishedYear}
          </p>

          <p>
            <strong>Genre:</strong> {book.genre?.name || 'Unknown'}
          </p>

          <p>
            <strong>Total Copies:</strong> {book.totalCopies}
          </p>

          <p>
            <strong>Availability:</strong>{' '}
            {book.available ? 'Available' : 'Not available'}
          </p>
        </div>
      </article>
    </main>
  );
}

export default BookDetail;
