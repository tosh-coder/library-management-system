
import { Link } from 'react-router-dom';
import { useReadingList } from '../context/useReadingList';

function BookCard({ book }) {
  const { books, addBook, removeBook } = useReadingList();

  const isSaved = books.some((savedBook) => savedBook.id === book.id);

  function handleReadingList() {
    if (isSaved) {
      removeBook(book.id);
    } else {
      addBook(book);
    }
  }

  return (
    <article className="book-card">
      <div className="book-card-content">
        <h3>{book.title}</h3>

        <p>
          <strong>Author:</strong> {book.author}
        </p>

        <p>
          <strong>Genre:</strong> {book.genre?.name || 'Unknown'}
        </p>

        <p>
          <strong>Availability:</strong>{' '}
          {book.available ? 'Available' : 'Not available'}
        </p>

        <Link to={`/books/${book.id}`} className="details-link">
          View Details
        </Link>

        <button
          type="button"
          onClick={handleReadingList}
          className="reading-list-button"
        >
          {isSaved ? 'Remove from Reading List' : 'Add to Reading List'}
        </button>
      </div>
    </article>
  );
}

export default BookCard;

