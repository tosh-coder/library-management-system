import { useState } from 'react';

function BookCover({
  isbn,
  title,
  author,
  size = 'medium',
  className = '',
}) {
  const [failed, setFailed] = useState(!isbn);

  const imageSize = {
    small: 'S',
    medium: 'M',
    large: 'L',
  }[size] || 'M';

  const imageUrl = isbn
    ? `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(isbn)}-${imageSize}.jpg?default=false`
    : '';

  if (failed || !imageUrl) {
    return (
      <div
        className={`book-cover book-cover-fallback ${className}`}
        role="img"
        aria-label={`Cover unavailable for ${title}`}
      >
        <div className="book-cover-fallback-inner">
          <span className="book-cover-eyebrow">LIBRARY COLLECTION</span>
          <span className="book-cover-fallback-title">{title}</span>
          <span className="book-cover-fallback-divider" />
          <span className="book-cover-fallback-author">{author}</span>
          <span className="book-cover-fallback-mark">BOOK</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`book-cover ${className}`}>
      <img
        src={imageUrl}
        alt={`Cover of ${title} by ${author}`}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    </div>
  );
}

export default BookCover;
