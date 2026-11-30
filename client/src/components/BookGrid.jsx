import { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import BookCard from './BookCard';

function BookGrid({ search, genreId, sortBy }) {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function fetchBooks() {
      setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams();

        if (genreId) {
          params.set('genreId', genreId);
        }

        if (search.trim()) {
          params.set('search', search.trim());
        }

        const query = params.toString();
        const endpoint = query ? `/books?${query}` : '/books';

        const response = await apiRequest(endpoint, {
          signal: controller.signal,
        });

        setBooks(response.data || []);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError('Unable to load books. Please try again.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchBooks();

    return () => controller.abort();
  }, [search, genreId]);

  const sortedBooks = [...books].sort((a, b) => {
    return String(a[sortBy] || '').localeCompare(
      String(b[sortBy] || '')
    );
  });

  if (loading) {
    return (
      <div className="book-grid">
        {Array.from({ length: 6 }).map((_, index) => (
          <div className="book-skeleton" key={index}>
            <div className="skeleton-title" />
            <div className="skeleton-line" />
            <div className="skeleton-line short" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return <p className="error-message">{error}</p>;
  }

  if (books.length === 0) {
    return <p className="empty-message">No books found</p>;
  }

  return (
    <div className="book-grid">
      {sortedBooks.map((book) => (
        <BookCard key={book.id} book={book} />
      ))}
    </div>
  );
}

export default BookGrid;
