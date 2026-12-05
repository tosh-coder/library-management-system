
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../api';
import { useReadingList } from '../context/useReadingList';

function BookDetail() {
  const { id } = useParams();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const { books, addBook, removeBook } = useReadingList();

  useEffect(() => {
    const controller = new AbortController();

    async function fetchBook() {
      try {
        setLoading(true);
        setError('');

        const data = await apiRequest(`/books/${id}`, {
          signal: controller.signal,
        });

        setBook(data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message || 'Unable to load book details.');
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

  const isSaved = books.some(
    (savedBook) => savedBook.id === book.id
  );

  function handleReadingList() {
    if (isSaved) {
      removeBook(book.id);
    } else {
      addBook(book);
    }
  }

  return (
    <main className="detail-page">
      <Link to="/" className="back-link">
        &larr; Back to catalog
      </Link>

      <div className="book-detail-card">
        <div className="book-detail-info">
          <h1>{book.title}</h1>

          <p>
            <strong>Author:</strong> {book.author}
          </p>

          <p>
            <strong>ISBN:</strong> {book.isbn || 'Not available'}
          </p>

          <p>
            <strong>Published Year:</strong>{' '}
            {book.publishedYear || 'Not available'}
          </p>

          <p>
            <strong>Genre:</strong>{' '}
            {book.genre?.name || book.genre || 'Not specified'}
          </p>

          <p>
            <strong>Total Copies:</strong>{' '}
            {book.totalCopies ?? 'Not available'}
          </p>

          <p>
            <strong>Available Copies:</strong>{' '}
            {book.availableCopies ?? 'Not available'}
          </p>

          <button
            type="button"
            className="reading-list-button"
            onClick={handleReadingList}
          >
            {isSaved
              ? 'Remove from Reading List'
              : 'Add to Reading List'}
          </button>
        </div>
      </div>
    </main>
  );
}

export default BookDetail;

