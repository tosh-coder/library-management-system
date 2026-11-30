import { Link } from 'react-router-dom';

function BookCard({ book }) {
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
      </div>
    </article>
  );
}

export default BookCard;
