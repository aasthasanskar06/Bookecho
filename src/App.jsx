

import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [books, setBooks] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [chapters, setChapters] = useState([])
  const [chapter, setChapter] = useState(0)
  const [audioLoading, setAudioLoading] = useState(false)
  const [audioError, setAudioError] = useState('')
  const [favorites, setFavorites] = useState([])
  const [library, setLibrary] = useState(false)

  async function fetchBooks(title = '') {
    setLoading(true)
    setError('')

    try {
      const response = await fetch(
        `/api/librivox/audiobooks/?format=json&limit=30&title=${encodeURIComponent(title)}`
      )

      if (!response.ok) {
        throw new Error('Unable to fetch books')
      }

      const data = await response.json()
      setBooks(data.books || [])
    } catch {
      setError('Unable to load audiobooks. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBooks()
  }, [])

  function getAuthor(book) {
    return book.authors?.map(author =>
      `${author.first_name || ''} ${author.last_name || ''}`.trim()
    ).join(', ') || 'Unknown author'
  }

  async function playBook(book) {
    setSelected(book)
    setChapters([])
    setChapter(0)
    setAudioLoading(true)
    setAudioError('')

    try {
      const response = await fetch(
        `/api/librivox/audiobooks/?id=${book.id}&format=json&extended=1`
      )

      if (!response.ok) {
        throw new Error('Audio unavailable')
      }

      const data = await response.json()

      const sections = (data.books?.[0]?.sections || [])
        .filter(section => section.listen_url)

      setChapters(sections)

      if (sections.length === 0) {
        setAudioError('No playable chapters found.')
      }
    } catch {
      setAudioError('Unable to load audio. Please try again.')
    } finally {
      setAudioLoading(false)
    }
  }

  function toggleFavorite(book) {
    setFavorites(previous =>
      previous.some(item => item.id === book.id)
        ? previous.filter(item => item.id !== book.id)
        : [...previous, book]
    )
  }

  const displayedBooks = library ? favorites : books

  const colors = [
    '#805565',
    '#682d38',
    '#786044',
    '#506b58',
    '#435e85',
    '#55506e'
  ]

  return (
    <div className="app">

      <nav className="navbar">
        <div className="logo">◉ BookEcho</div>

        <div className="nav-links">
          <button onClick={() => setLibrary(false)}>
            Discover
          </button>

          <button onClick={() => setLibrary(true)}>
            My Library
          </button>
        </div>

        <form onSubmit={e => {
          e.preventDefault()
          setLibrary(false)
          fetchBooks(search)
        }}>
          <input
            placeholder="Search audiobooks..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <button className="search-btn">
            Search
          </button>
        </form>
      </nav>

      <main>
        <section className="hero">
          <span className="eyebrow">
            STORIES WITHOUT BOUNDARIES
          </span>

          <h1>
            Every story deserves<br />
            <em>to be heard.</em>
          </h1>

          <p>
            Discover a world of free audiobooks.
            No subscriptions. Just you and your
            next favourite story.
          </p>

          <button
            className="primary"
            onClick={() => {
              setLibrary(false)
              document.getElementById('catalogue')
                .scrollIntoView({ behavior: 'smooth' })
            }}
          >
            Explore Audiobooks →
          </button>

          <div className="hero-art">♫</div>
        </section>

        <section id="catalogue">

          <div className="section-heading">
            <h2>
              {library ? 'My Library' : 'Discover Audiobooks'}
            </h2>

            <span>{displayedBooks.length} books</span>
          </div>

          {loading && <p>Loading audiobooks...</p>}

          {error && <p>{error}</p>}

          {!loading && !error &&
            displayedBooks.length === 0 && (
              <p>No audiobooks found.</p>
          )}

          <div className="book-grid">

            {displayedBooks.map((book, index) => (
              <article className="book-card" key={book.id}>

                <div
                  className="book-cover"
                  style={{
                    backgroundColor: colors[index % colors.length]
                  }}
                >
                  <small>{getAuthor(book)}</small>

                  <span className="symbol">♫</span>

                  <h3>{book.title}</h3>

                  <button
                    className="favorite"
                    aria-label="Toggle favourite"
                    onClick={() => toggleFavorite(book)}
                  >
                    {favorites.some(item => item.id === book.id)
                      ? '♥' : '♡'}
                  </button>
                </div>

                <h3>{book.title}</h3>

                <p>{getAuthor(book)}</p>

                <span className="genre-label">
                  {book.language || 'Audiobook'}
                </span>

                <button
                  className="listen-btn"
                  disabled={audioLoading}
                  onClick={() => playBook(book)}
                >
                  ▶ Listen Now
                </button>

              </article>
            ))}

          </div>
        </section>
      </main>

      {selected && (
        <div className="audio-player">

          <div className="playing-info">
            <span>NOW PLAYING</span>
            <h3>{selected.title}</h3>
            <p>{getAuthor(selected)}</p>
          </div>

          {audioLoading && <p>Loading chapters...</p>}
          {audioError && <p>{audioError}</p>}

          {chapters.length > 0 && (
            <div className="player-controls">

              <select
                value={chapter}
                onChange={e =>
                  setChapter(Number(e.target.value))
                }
              >
                {chapters.map((item, index) => (
                  <option key={index} value={index}>
                    {item.title || `Chapter ${index + 1}`}
                  </option>
                ))}
              </select>

              <audio
                key={`${selected.id}-${chapter}`}
                controls
                src={chapters[chapter]?.listen_url}
                onEnded={() => {
                  if (chapter < chapters.length - 1) {
                    setChapter(chapter + 1)
                  }
                }}
              />

              <button onClick={() =>
                setChapter(Math.max(0, chapter - 1))
              }>
                ⏮ Previous
              </button>

              <button onClick={() =>
                setChapter(
                  Math.min(chapters.length - 1, chapter + 1)
                )
              }>
                Next ⏭
              </button>

            </div>
          )}

          <button
            className="close-player"
            onClick={() => setSelected(null)}
          >
            ✕
          </button>

        </div>
      )}

      <footer>
        BookEcho © 2026 · Literature for everyone.
        <br />
        Audiobook recordings sourced from LibriVox.
      </footer>

    </div>
  )
}

export default App
