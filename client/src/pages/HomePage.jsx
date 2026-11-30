import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api';
import SearchBar from '../components/SearchBar';
import BookGrid from '../components/BookGrid';

function HomePage() {
  const [search, setSearch] = useState('');
  const [genreId, setGenreId] = useState('');
  const [sortBy, setSortBy] = useState('title');
  const [genres, setGenres] = useState([]);
  const [genresLoading, setGenresLoading] = useState(true);
  const [genresError, setGenresError] = useState('');

  const handleSearch = useCallback((value) => {
    setSearch(value);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchGenres() {
      try {
        setGenresLoading(true);
        setGenresError('');

        const data = await apiRequest('/genres', {
          signal: controller.signal,
        });

        setGenres(data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setGenresError('Unable to load genres. Please refresh the page.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setGenresLoading(false);
        }
      }
    }

    fetchGenres();

    return () => controller.abort();
  }, []);

  return (
    <main className="catalog-page">
      <header className="catalog-header">
        <h1>Library Catalog</h1>
        <p>Discover and explore books in our collection.</p>
      </header>

      <section className="catalog-controls">
        <SearchBar onSearch={handleSearch} />

        <div className="filter-control">
          <label htmlFor="genre-filter">Filter by genre</label>

          <select
            id="genre-filter"
            value={genreId}
            onChange={(event) => setGenreId(event.target.value)}
            disabled={genresLoading}
          >
            <option value="">All genres</option>

            {genres.map((genre) => (
              <option key={genre.id} value={genre.id}>
                {genre.name}
              </option>
            ))}
          </select>

          {genresLoading && <small>Loading genres...</small>}
          {genresError && (
            <small className="error-message">{genresError}</small>
          )}
        </div>

        <div className="filter-control">
          <label htmlFor="sort-books">Sort by</label>

          <select
            id="sort-books"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
          >
            <option value="title">Title</option>
            <option value="author">Author</option>
          </select>
        </div>
      </section>

      <BookGrid
        search={search}
        genreId={genreId}
        sortBy={sortBy}
      />
    </main>
  );
}

export default HomePage;
