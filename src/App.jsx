
import { useState } from 'react'
import './App.css'

const books = [
  { id: 1, title: 'Pride and Prejudice', author: 'Jane Austen', genre: 'Romance', color: '#805565', symbol: '❦' },
  { id: 2, title: 'Dracula', author: 'Bram Stoker', genre: 'Horror', color: '#682d38', symbol: '☾' },
  { id: 3, title: 'Sherlock Holmes', author: 'Arthur Conan Doyle', genre: 'Mystery', color: '#786044', symbol: '⌕' },
  { id: 4, title: 'Little Women', author: 'Louisa May Alcott', genre: 'Classics', color: '#506b58', symbol: '✿' },
  { id: 5, title: 'Alice in Wonderland', author: 'Lewis Carroll', genre: 'Fantasy', color: '#435e85', symbol: '♠' },
  { id: 6, title: 'Frankenstein', author: 'Mary Shelley', genre: 'Horror', color: '#55506e', symbol: 'ϟ' },
]

const genres = [
  'All', 'Romance', 'Mystery', 'Horror', 'Classics', 'Fantasy'
]

function App() {
  const [search, setSearch] = useState('')
  const [genre, setGenre] = useState('All')
  const [favorites, setFavorites] = useState([])
  const [library, setLibrary] = useState(false)

  const filteredBooks = books.filter(book =>
    (genre === 'All' || book.genre === genre) &&
    `${book.title} ${book.author}`.toLowerCase()
      .includes(search.toLowerCase()) &&
    (!library || favorites.includes(book.id))
  )

  function toggleFavorite(id) {
    setFavorites(previous =>
      previous.includes(id)
        ? previous.filter(item => item !== id)
        : [...previous, id]
    )
  }

  function explore() {
    setLibrary(false)
    setGenre('All')
    setSearch('')
    document.getElementById('catalogue')
      .scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div className="app">
      <nav className="navbar">
        <div className="logo">◉ BookEcho</div>

        <div className="nav-links">
          <button onClick={explore}>Discover</button>
          <button onClick={() => {
            setLibrary(true)
            setGenre('All')
            setSearch('')
          }}>My Library</button>
        </div>

        <input
          type="search"
          placeholder="Search books or authors..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </nav>

      <main>
        <section className="hero">
          <span className="eyebrow">
            STORIES WITHOUT BOUNDARIES
          </span>

          <h1>Every story deserves<br />
            <em>to be heard.</em>
          </h1>

          <p>
            Discover timeless stories and explore a
            world of free audiobooks. No subscriptions.
            Just you and your next favourite story.
          </p>

          <button className="primary" onClick={explore}>
            Explore Audiobooks →
          </button>

          <div className="hero-art">♫</div>
        </section>

        <section id="catalogue">
          <div className="section-heading">
            <h2>{library ? 'My Library' : 'Discover Audiobooks'}</h2>
            <span>{filteredBooks.length} books</span>
          </div>

          <div className="genres">
            {genres.map(item => (
              <button
                key={item}
                className={genre === item ? 'active' : ''}
                onClick={() => setGenre(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="book-grid">
            {filteredBooks.map(book => (
              <article className="book-card" key={book.id}>
                <div
                  className="book-cover"
                  style={{ backgroundColor: book.color }}
                >
                  <small>{book.author}</small>
                  <span className="symbol">{book.symbol}</span>
                  <h3>{book.title}</h3>

                  <button
                    className="favorite"
                    aria-label="Toggle favourite"
                    onClick={() => toggleFavorite(book.id)}
                  >
                    {favorites.includes(book.id) ? '♥' : '♡'}
                  </button>
                </div>

                <h3>{book.title}</h3>
                <p>{book.author}</p>
                <span className="genre-label">{book.genre}</span>

                <a
                  className="listen"
                  href={`https://librivox.org/search?title=${encodeURIComponent(book.title)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  ▶ Find audiobook
                </a>
              </article>
            ))}
          </div>

          {filteredBooks.length === 0 && (
            <p>No books found.</p>
          )}
        </section>
      </main>

      <footer>
        BookEcho © 2026 · Literature for everyone.
      </footer>
    </div>
  )
}

export default App
