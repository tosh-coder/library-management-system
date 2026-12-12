import { Link } from 'react-router-dom';
import { useReadingList } from '../context/useReadingList';
import BookCover from './BookCover';

function BookCard({ book }) {
  const { books, addBook, removeBook } = useReadingList();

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

  const genreName = book.genre?.name || 'General collection';

  return (
    <article className="book-card">
      <Link
        to={`/books/${book.id}`}
        className="book-card-cover-link"
        aria-label={`View details for ${book.title}`}
      >
        <BookCover
          key={book.isbn || book.id}
          isbn={book.isbn}
          title={book.title}
          author={book.author}
          size="medium"
          className="book-card-cover"
        />

        <span
          className={`availability-badge ${
            book.available ? 'is-available' : 'is-unavailable'
          }`}
        >
          <span className="availability-dot" />
          {book.available ? 'Available' : 'Currently borrowed'}
        </span>
      </Link>

      <div className="book-card-content">
        <span className="book-card-genre">{genreName}</span>

        <h3>
          <Link to={`/books/${book.id}`}>
            {book.title}
          </Link>
        </h3>

        <p className="book-card-author">
          By {book.author}
        </p>

        <div className="book-card-footer">
          <Link
            to={`/books/${book.id}`}
            className="details-link"
          >
            Explore book
            <span aria-hidden="true"> →</span>
          </Link>

          <button
            type="button"
            onClick={handleReadingList}
            className={`reading-list-button ${
              isSaved ? 'is-saved' : ''
            }`}
            aria-label={
              isSaved
                ? `Remove ${book.title} from reading list`
                : `Save ${book.title} to reading list`
            }
            aria-pressed={isSaved}
          >
            {isSaved ? 'Saved' : '＋ Save'}
          </button>
        </div>
      </div>
    </article>
  );
}

export default BookCard;
