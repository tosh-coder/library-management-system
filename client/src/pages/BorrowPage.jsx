
import { useState } from 'react';
import { useReadingList } from '../context/useReadingList';
import { apiRequest, authHeaders } from '../api';

function BorrowPage() {
  const { books, removeBook, clearList } = useReadingList();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function handleBorrowRequest() {
    setMessage('');
    setError('');

    if (books.length === 0) {
      setError('Your reading list is empty. Add some books first.');
      return;
    }

    setLoading(true);

    try {
      await apiRequest('/borrow-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({
          bookIds: books.map((book) => book.id),
        }),
      });

      setMessage('Your borrow request was submitted successfully.');
    } catch (err) {
      if (err.status === 404) {
        setError(
          'Borrow requests are not available yet. The backend endpoint still needs to be implemented.'
        );
      } else if (err.status === 401) {
        setError('Your session has expired. Please log in again.');
      } else {
        setError(
          err.message || 'Unable to submit your borrow request. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="reading-list-page">
      <section className="reading-list-container">
        <h1>My Reading List</h1>

        <p>
          Review the books you have saved before submitting a borrow request.
        </p>

        <div className="reading-list-summary">
          <strong>{books.length}</strong>{' '}
          {books.length === 1 ? 'book saved' : 'books saved'}
        </div>

        {books.length === 0 ? (
          <div className="empty-reading-list">
            <h2>Your reading list is empty</h2>
            <p>Visit the catalogue and add books you would like to borrow.</p>
          </div>
        ) : (
          <>
            <div className="reading-list-books">
              {books.map((book) => (
                <article className="reading-list-book" key={book.id}>
                  <div>
                    <h3>{book.title}</h3>
                    <p>Author: {book.author}</p>
                    <p>
                      Genre: {book.genre?.name || 'Unknown'}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="remove-book-button"
                    onClick={() => removeBook(book.id)}
                  >
                    Remove
                  </button>
                </article>
              ))}
            </div>

            <div className="reading-list-actions">
              <button
                type="button"
                className="clear-list-button"
                onClick={clearList}
                disabled={loading}
              >
                Clear Reading List
              </button>

              <button
                type="button"
                className="borrow-button"
                onClick={handleBorrowRequest}
                disabled={loading}
              >
                {loading ? 'Submitting...' : 'Submit Borrow Request'}
              </button>
            </div>
          </>
        )}

        {message && <p className="success-message">{message}</p>}
        {error && <p className="form-error">{error}</p>}
      </section>
    </main>
  );
}

export default BorrowPage;

