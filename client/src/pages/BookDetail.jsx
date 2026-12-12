import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { apiRequest, authHeaders } from '../api';
import BookCover from '../components/BookCover';
import { useReadingList } from '../context/useReadingList';

function RatingStars({ rating, interactive = false, onChange, size = 'normal' }) {
  const roundedRating = Math.round(Number(rating) || 0);

  return (
    <div
      className={`rating-stars rating-stars-${size}`}
      role={interactive ? 'group' : 'img'}
      aria-label={
        interactive
          ? `Choose a rating. Current rating: ${rating} out of 5`
          : `${rating || 0} out of 5 stars`
      }
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`rating-star ${
            star <= (interactive ? rating : roundedRating) ? 'is-filled' : ''
          }`}
          disabled={!interactive}
          aria-label={`Rate ${star} out of 5`}
          aria-pressed={interactive ? rating === star : undefined}
          onClick={interactive ? () => onChange(star) : undefined}
        >
          ★
        </button>
      ))}
    </div>
  );
}

function formatReviewDate(value) {
  if (!value) return 'Recently';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Recently';

  return new Intl.DateTimeFormat('en-KE', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function BookDetail() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const { books, addBook, removeBook } = useReadingList();

  const [book, setBook] = useState(null);
  const [reviewsResult, setReviewsResult] = useState(null);
  const [profile, setProfile] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [editingReview, setEditingReview] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState(null);
  const [reviewError, setReviewError] = useState('');
  const [reviewMessage, setReviewMessage] = useState('');

  const isLoggedIn = Boolean(localStorage.getItem('token'));

  useEffect(() => {
    const controller = new AbortController();

    async function loadPage() {
      try {
        setLoading(true);
        setError('');

        const [bookData, reviewData] = await Promise.all([
          apiRequest(`/books/${id}`, {
            signal: controller.signal,
          }),
          apiRequest(`/reviews/books/${id}?limit=50`, {
            signal: controller.signal,
          }),
        ]);

        if (controller.signal.aborted) return;

        setBook(bookData);
        setReviewsResult(reviewData);

        if (localStorage.getItem('token')) {
          try {
            const account = await apiRequest('/users/profile', {
              headers: authHeaders(),
              signal: controller.signal,
            });

            if (!controller.signal.aborted) {
              setProfile(account);
            }
          } catch {
            if (!controller.signal.aborted) {
              setProfile(null);
            }
          }
        } else {
          setProfile(null);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message || 'Unable to load book details.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadPage();

    return () => controller.abort();
  }, [id]);

  const reviews = reviewsResult?.data || [];
  const summary = reviewsResult?.summary || {
    averageRating: null,
    totalReviews: 0,
  };

  const ownReview = reviews.find(
    (review) => review.userId === profile?.userId,
  );

  const isLibrarian = profile?.role === 'LIBRARIAN';

  const isSaved = book
    ? books.some((savedBook) => savedBook.id === book.id)
    : false;

  function handleReadingList() {
    if (!book) return;

    if (isSaved) {
      removeBook(book.id);
    } else {
      addBook(book);
    }
  }

  async function refreshReviews() {
    const result = await apiRequest(`/reviews/books/${id}?limit=50`);
    setReviewsResult(result);
  }

  function beginEditing(review) {
    setRating(review.rating);
    setComment(review.comment || '');
    setEditingReview(true);
    setReviewError('');
    setReviewMessage('');
  }

  function cancelEditing() {
    setEditingReview(false);
    setRating(5);
    setComment('');
    setReviewError('');
  }

  async function handleReviewSubmit(event) {
    event.preventDefault();
    setReviewError('');
    setReviewMessage('');

    if (!isLoggedIn) {
      navigate('/login', {
        state: {
          from: location,
          message: 'Sign in to share your review.',
        },
      });
      return;
    }

    if (!profile) {
      setReviewError('Please sign in again to submit a review.');
      return;
    }

    setSubmitting(true);

    try {
      const isUpdating = Boolean(ownReview && editingReview);

      await apiRequest(
        isUpdating
          ? `/reviews/${ownReview.id}`
          : `/reviews/books/${id}`,
        {
          method: isUpdating ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders(),
          },
          body: JSON.stringify({
            rating,
            comment: comment.trim(),
          }),
        },
      );

      await refreshReviews();

      setEditingReview(false);
      setRating(5);
      setComment('');
      setReviewMessage(
        isUpdating
          ? 'Your review has been updated successfully.'
          : 'Thank you! Your review has been published.',
      );
    } catch (err) {
      setReviewError(
        err.message || 'Unable to submit your review. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteReview(reviewId) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this review? This action cannot be undone.',
    );

    if (!confirmed) return;

    setDeletingReviewId(reviewId);
    setReviewError('');
    setReviewMessage('');

    try {
      await apiRequest(`/reviews/${reviewId}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });

      if (ownReview?.id === reviewId) {
        setEditingReview(false);
        setRating(5);
        setComment('');
      }

      await refreshReviews();
      setReviewMessage('The review has been removed.');
    } catch (err) {
      setReviewError(
        err.message || 'Unable to delete the review. Please try again.',
      );
    } finally {
      setDeletingReviewId(null);
    }
  }

  if (loading) {
    return (
      <main className="detail-page">
        <div className="detail-loading">
          <div className="skeleton-title" />
          <div className="skeleton-line" />
          <div className="skeleton-line short" />
        </div>
      </main>
    );
  }

  if (error || !book) {
    return (
      <main className="detail-page">
        <div className="detail-error">
          <h1>Book unavailable</h1>
          <p className="error-message">{error || 'Book not found.'}</p>
          <Link to="/" className="detail-primary-link">
            Return to catalogue
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="detail-page">
      <div className="detail-breadcrumb">
        <Link to="/">Discover</Link>
        <span>/</span>
        <span>{book.title}</span>
      </div>

      <section className="book-detail-hero">
        <div className="book-detail-cover-panel">
          <BookCover
            key={book.isbn || book.id}
            isbn={book.isbn}
            title={book.title}
            author={book.author}
            size="large"
            className="book-detail-cover"
          />

          <span className="book-detail-cover-caption">
            THE LIBRARY COLLECTION
          </span>
        </div>

        <div className="book-detail-info">
          <span className="detail-eyebrow">
            {book.genre?.name || 'LIBRARY COLLECTION'}
          </span>

          <h1>{book.title}</h1>

          <p className="detail-author">
            Written by <strong>{book.author}</strong>
          </p>

          <div className="detail-rating-summary">
            <RatingStars rating={summary.averageRating || 0} />

            <span className="detail-rating-number">
              {summary.averageRating === null
                ? 'Not yet rated'
                : `${Number(summary.averageRating).toFixed(1)} / 5`}
            </span>

            <span className="detail-rating-count">
              ({summary.totalReviews}{' '}
              {summary.totalReviews === 1 ? 'review' : 'reviews'})
            </span>
          </div>

          <p className="book-detail-description">
            Discover this title from our library collection. Explore its
            details, save it to your reading list, and share your thoughts
            with fellow readers.
          </p>

          <div className="book-detail-meta">
            <div>
              <span>Published</span>
              <strong>{book.publishedYear || 'Not specified'}</strong>
            </div>

            <div>
              <span>ISBN</span>
              <strong>{book.isbn || 'Not available'}</strong>
            </div>

            <div>
              <span>Total copies</span>
              <strong>{book.totalCopies ?? 'Not specified'}</strong>
            </div>

            <div>
              <span>Availability</span>
              <strong className={book.available ? 'detail-available' : 'detail-unavailable'}>
                {book.available ? 'Available' : 'Currently borrowed'}
              </strong>
            </div>
          </div>

          <div className="book-detail-actions">
            <button
              type="button"
              className="detail-primary-button"
              onClick={handleReadingList}
            >
              {isSaved ? '✓ Saved to reading list' : '+ Add to reading list'}
            </button>

            <Link to="/borrow" className="detail-secondary-button">
              View reading list
            </Link>
          </div>

          <p className="detail-action-note">
            Save this title to your reading list before submitting a borrow request.
          </p>
        </div>
      </section>

      <section className="reviews-section" id="reader-reviews">
        <div className="reviews-heading">
          <div>
            <span className="detail-eyebrow">READER COMMUNITY</span>
            <h2>What readers are saying</h2>
            <p>Thoughts and impressions shared by our library community.</p>
          </div>

          <div className="reviews-heading-count">
            <strong>{summary.totalReviews}</strong>
            <span>{summary.totalReviews === 1 ? 'Review' : 'Reviews'}</span>
          </div>
        </div>

        <div className="reviews-layout">
          <div className="reviews-main">
            {reviews.length === 0 ? (
              <div className="reviews-empty">
                <span className="reviews-empty-mark">★</span>
                <h3>Be the first to share your thoughts</h3>
                <p>
                  This title has no reviews yet. Your perspective could help
                  another reader discover their next favourite book.
                </p>
              </div>
            ) : (
              <div className="review-list">
                {reviews.map((review) => {
                  const isOwner = profile?.userId === review.userId;
                  const canDelete = isOwner || isLibrarian;

                  return (
                    <article className="review-card" key={review.id}>
                      <div className="review-card-header">
                        <div className="review-avatar" aria-hidden="true">
                          {(review.user?.name || 'R')
                            .trim()
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div className="review-author">
                          <strong>{review.user?.name || 'Library reader'}</strong>
                          <span>{formatReviewDate(review.createdAt)}</span>
                        </div>

                        <RatingStars rating={review.rating} size="small" />
                      </div>

                      {review.comment ? (
                        <p className="review-comment">{review.comment}</p>
                      ) : (
                        <p className="review-comment review-no-comment">
                          Shared a rating without a written comment.
                        </p>
                      )}

                      {(isOwner || canDelete) && (
                        <div className="review-card-actions">
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => beginEditing(review)}
                              className="review-text-button"
                            >
                              Edit review
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              className="review-delete-button"
                              disabled={deletingReviewId === review.id}
                              onClick={() => handleDeleteReview(review.id)}
                            >
                              {deletingReviewId === review.id
                                ? 'Removing...'
                                : 'Delete'}
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          <aside className="review-form-panel">
            <span className="detail-eyebrow">
              {editingReview ? 'UPDATE YOUR REVIEW' : 'YOUR PERSPECTIVE'}
            </span>

            <h3>
              {editingReview
                ? 'Edit your thoughts'
                : ownReview
                  ? 'Your review'
                  : 'Have you read this book?'}
            </h3>

            {!isLoggedIn ? (
              <>
                <p>Sign in to rate this title and share your reading experience.</p>

                <Link
                  to="/login"
                  state={{
                    from: location,
                    message: 'Sign in to share your review.',
                  }}
                  className="detail-primary-link"
                >
                  Sign in to review
                </Link>
              </>
            ) : ownReview && !editingReview ? (
              <>
                <p>
                  You've already reviewed this book. Thank you for sharing
                  your experience with other readers.
                </p>

                <button
                  type="button"
                  className="detail-primary-button review-form-action"
                  onClick={() => beginEditing(ownReview)}
                >
                  Edit your review
                </button>
              </>
            ) : !profile ? (
              <p>Please sign in again to submit a review.</p>
            ) : (
              <form className="review-form" onSubmit={handleReviewSubmit}>
                <label className="review-rating-label">
                  Your rating
                </label>

                <RatingStars
                  rating={rating}
                  interactive
                  onChange={setRating}
                />

                <span className="review-rating-hint">
                  {rating === 5
                    ? 'Excellent'
                    : rating === 4
                      ? 'Very good'
                      : rating === 3
                        ? 'Good'
                        : rating === 2
                          ? 'Fair'
                          : 'Needs improvement'}
                </span>

                <label htmlFor="review-comment">
                  Your thoughts <span>(optional)</span>
                </label>

                <textarea
                  id="review-comment"
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="What did you think about this book?"
                  maxLength={1000}
                  rows={5}
                />

                <div className="review-character-count">
                  {comment.length}/1000 characters
                </div>

                <button
                  type="submit"
                  className="detail-primary-button review-form-action"
                  disabled={submitting}
                >
                  {submitting
                    ? 'Saving...'
                    : editingReview
                      ? 'Save changes'
                      : 'Publish review'}
                </button>

                {editingReview && (
                  <button
                    type="button"
                    className="review-cancel-button"
                    onClick={cancelEditing}
                    disabled={submitting}
                  >
                    Cancel editing
                  </button>
                )}
              </form>
            )}

            {reviewMessage && (
              <p className="success-message review-feedback" role="status">
                {reviewMessage}
              </p>
            )}

            {reviewError && (
              <p className="form-error review-feedback" role="alert">
                {reviewError}
              </p>
            )}

            <p className="review-guidelines">
              Please keep reviews respectful, constructive and relevant to the book.
            </p>
          </aside>
        </div>
      </section>

      <div className="detail-back-footer">
        <Link to="/">← Return to the catalogue</Link>
      </div>
    </main>
  );
}

export default BookDetail;
