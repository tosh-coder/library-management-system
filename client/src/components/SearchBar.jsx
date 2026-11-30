import { useEffect, useState } from 'react';

function SearchBar({ onSearch }) {
  const [search, setSearch] = useState('');

  useEffect(() => {
    const timeout = setTimeout(() => {
      onSearch(search);
    }, 400);

    return () => {
      clearTimeout(timeout);
    };
  }, [search, onSearch]);

  return (
    <div className="search-bar">
      <input
        type="text"
        placeholder="Search books by title or author..."
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        aria-label="Search books"
      />
    </div>
  );
}

export default SearchBar;
