import { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import BookCard from './BookCard';

const PAGE_SIZE = 12;

function BookGrid({ search, genreId, sortBy }) {
  const [books, setBooks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function fetchBooks() {
      try {
        setLoading(true);
        setError('');

        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        });

        if (genreId) {
          params.set('genreId', genreId);
        }

        if (search.trim()) {
          params.set('search', search.trim());
        }

        const response = await apiRequest(
          `/books?${params.toString()}`,
          { signal: controller.signal },
        );

        setBooks(response.data || []);
        setMeta(response.meta || null);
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
  }, [search, genreId, page]);

  const sortedBooks = [...books].sort((a, b) =>
    String(a[sortBy] || '').localeCompare(
      String(b[sortBy] || ''),
    ),
  );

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
    return (
      <div className="empty-message">
        <h3>No books found</h3>
        <p>Try a different search term or genre.</p>
      </div>
    );
  }

  const totalPages = meta?.totalPages ?? 1;
  const totalBooks = meta?.total ?? books.length;
  const firstResult = (page - 1) * PAGE_SIZE + 1;
  const lastResult = Math.min(page * PAGE_SIZE, totalBooks);

  return (
    <>
      <div className="catalog-results-heading">
        <p>
          Showing <strong>{firstResult}–{lastResult}</strong> of{' '}
          <strong>{totalBooks}</strong> books
        </p>
      </div>

      <div className="book-grid">
        {sortedBooks.map((book) => (
          <BookCard key={book.id} book={book} />
        ))}
      </div>

      {totalPages > 1 && (
        <nav className="catalog-pagination" aria-label="Book pages">
          <button
            type="button"
            className="pagination-button"
            disabled={page === 1}
            onClick={() => setPage((current) => current - 1)}
          >
            ← Previous
          </button>

          <span className="pagination-status" aria-live="polite">
            Page {page} of {totalPages}
          </span>

          <button
            type="button"
            className="pagination-button"
            disabled={page >= totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next →
          </button>
        </nav>
      )}
    </>
  );
}

export default BookGrid;
