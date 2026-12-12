import { useState, useEffect, useRef } from 'react'

import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Timer,
  X,
  Headphones
} from 'lucide-react'

import './App.css'

function App() {
  const [books, setBooks] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState(null)
  const [chapters, setChapters] = useState([])
  const [chapter, setChapter] = useState(0)

  const audioRef = useRef(null)
  const resumeTimeRef = useRef(0)

  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [speed, setSpeed] = useState(1)
  const [sleepTimer, setSleepTimer] = useState(0)
  const [audioLoading, setAudioLoading] = useState(false)
  const [audioError, setAudioError] = useState('')
  const [favorites, setFavorites] = useState(() => {
  try {
    return JSON.parse(
      localStorage.getItem('bookecho-favorites')
    ) || []
  } catch {
    return []
  }
})
  const [library, setLibrary] = useState(false)
  const [lastPlayed, setLastPlayed] = useState(() => {
  try {
    return JSON.parse(
      localStorage.getItem('bookecho-last-played')
    ) || null
  } catch {
    return null
  }
})

  
async function fetchBooks(title = '') {
  setLoading(true)
  setError('')

  try {
    const query = title.trim()

    const url =
      '/api/librivox/audiobooks/?format=json&limit=30' +
      (query ? `&title=${encodeURIComponent('^' + query)}` : '')

    const response = await fetch(url)

    if (!response.ok) {
      throw new Error('API error')
    }

    const data = await response.json()
     
    console.log('Book data:', data.books?.[0])

    setBooks(data.books || [])
    setLibrary(false)

  } catch (err) {
    console.error(err)
    setError('Unable to load audiobooks.')
  } finally {
    setLoading(false)
  }
}


  useEffect(() => {
    fetchBooks()
  }, [])
  useEffect(() => {
  localStorage.setItem(
    'bookecho-favorites',
    JSON.stringify(favorites)
  )
}, [favorites])


function getCover(book) {
  const archiveId = book.url_zip_file?.match(
    /archive\.org\/(?:compress|details|download)\/([^/?#]+)/
  )?.[1]

  if (archiveId) {
    return `https://archive.org/services/img/${archiveId}`
  }

  return null
}


  function getAuthor(book) {
    return book.authors?.map(author =>
      `${author.first_name || ''} ${author.last_name || ''}`.trim()
    ).join(', ') || 'Unknown author'
  }

  async function playBook(book) {
    setSelected(book)
    setChapters([])
    const saved = lastPlayed?.book?.id === book.id
  ? lastPlayed
  : null

setChapter(saved?.chapter || 0)
resumeTimeRef.current = saved?.time || 0

setCurrentTime(0)
setDuration(0)
setIsPlaying(false)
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
useEffect(() => {
  if (sleepTimer <= 0) return

  const timer = setTimeout(() => {
    audioRef.current?.pause()
    setSleepTimer(0)
  }, sleepTimer * 60 * 1000)

  return () => clearTimeout(timer)
}, [sleepTimer])
useEffect(() => {
  if (!selected || !isPlaying || currentTime <= 0) return

  const progress = {
    book: selected,
    chapter: chapter,
    time: currentTime
  }

  localStorage.setItem(
    'bookecho-last-played',
    JSON.stringify(progress)
  )

  setLastPlayed(progress)
}, [selected, chapter, currentTime, isPlaying])
function togglePlay() {
  const audio = audioRef.current

  if (!audio) return

  if (audio.paused) {
    audio.play().catch(console.error)
  } else {
    audio.pause()
  }
}

function skipTime(seconds) {
  const audio = audioRef.current

  if (!audio || !Number.isFinite(audio.duration)) return

  audio.currentTime = Math.max(
    0,
    Math.min(audio.duration, audio.currentTime + seconds)
  )
}

function changeProgress(value) {
  if (audioRef.current) {
    audioRef.current.currentTime = Number(value)
    setCurrentTime(Number(value))
  }
}

function changeVolume(value) {
  const newVolume = Number(value)
  setVolume(newVolume)

  if (audioRef.current) {
    audioRef.current.volume = newVolume
  }
}

function changeSpeed(value) {
  const newSpeed = Number(value)
  setSpeed(newSpeed)

  if (audioRef.current) {
    audioRef.current.playbackRate = newSpeed
  }
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '0:00'

  const minutes = Math.floor(seconds / 60)
  const remaining = Math.floor(seconds % 60)

  return `${minutes}:${String(remaining).padStart(2, '0')}`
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

          
<div className="hero-visual">
  <div className="orbit orbit-one"></div>
  <div className="orbit orbit-two"></div>
  <div className="orbit orbit-three"></div>

  <div className="headphone-art">
    <Headphones size={180} strokeWidth={1.2} />
  </div>

  <div className="sound-wave">
    {Array.from({ length: 15 }, (_, i) => (
      <span
        key={i}
        style={{ animationDelay: `${i * 0.1}s` }}
      />
    ))}
  </div>
</div>

        </section>
        
{lastPlayed && (
  <section className="continue-section">

    <h2>Continue Listening</h2>

    <div className="continue-card">

      <div className="continue-cover">
        {getCover(lastPlayed.book) ? (
          <img
            src={getCover(lastPlayed.book)}
            alt={lastPlayed.book.title}
          />
        ) : (
          <Headphones size={40} />
        )}
      </div>

      <div className="continue-info">
        <span>YOUR LAST SESSION</span>

        <h3>{lastPlayed.book.title}</h3>

        <p>{getAuthor(lastPlayed.book)}</p>

        <p>
          Chapter {lastPlayed.chapter + 1}
          {' · '}
          {formatTime(lastPlayed.time)} elapsed
        </p>

        <button
          className="resume-btn"
          disabled={audioLoading}
          onClick={() => playBook(lastPlayed.book)}
        >
          <Play size={18} />
          Resume Listening
        </button>

      </div>

    </div>

  </section>
)}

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

                  {getCover(book) && (
  <img
    className="cover-image"
    src={getCover(book)}
    alt={book.title}
    loading="lazy"
    onError={e => {
      e.currentTarget.style.display = 'none'
    }}
  />
)}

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
  ref={audioRef}
  key={`${selected.id}-${chapter}`}
  src={chapters[chapter]?.listen_url}

  onTimeUpdate={e =>
    setCurrentTime(e.currentTarget.currentTime)
  }

 
onLoadedMetadata={e => {
  const audio = e.currentTarget

  setDuration(audio.duration)

  audio.volume = volume
  audio.playbackRate = speed

  if (resumeTimeRef.current > 0) {
    audio.currentTime = Math.min(
      resumeTimeRef.current,
      audio.duration
    )

    resumeTimeRef.current = 0
  }

  setCurrentTime(audio.currentTime)
}}


  onPlay={() => setIsPlaying(true)}

  onPause={() => setIsPlaying(false)}

  onEnded={() => {
    setIsPlaying(false)

    if (chapter < chapters.length - 1) {
      setChapter(chapter + 1)
    }
  }}

/>

<div className="custom-player">

  <div className="player-controls">

    <button
      onClick={() => setChapter(c => Math.max(0, c - 1))}
      disabled={chapter === 0}
      title="Previous chapter"
    >
      <SkipBack size={22} />
    </button>

    <button onClick={() => skipTime(-15)}>
      <RotateCcw size={22} />
      <span>15s</span>
    </button>

    <button className="main-play" onClick={togglePlay}>
      {isPlaying ? <Pause size={28} /> : <Play size={28} />}
    </button>

    <button onClick={() => skipTime(15)}>
      <RotateCw size={22} />
      <span>15s</span>
    </button>

    <button
      onClick={() => setChapter(c =>
        Math.min(chapters.length - 1, c + 1)
      )}
      disabled={chapter >= chapters.length - 1}
      title="Next chapter"
    >
      <SkipForward size={22} />
    </button>

  </div>

  <div className="player-progress">
    <span>{formatTime(currentTime)}</span>

    <input
      type="range"
      min="0"
      max={Number.isFinite(duration) ? duration : 0}
      value={currentTime}
      onChange={e => changeProgress(e.target.value)}
    />

    <span>{formatTime(duration)}</span>
  </div>

  <div className="player-settings">

    <div className="volume-control">
      <Volume2 size={20} />
      <input
        type="range"
        min="0"
        max="1"
        step="0.01"
        value={volume}
        onChange={e => changeVolume(e.target.value)}
      />
    </div>

    <select
      value={speed}
      onChange={e => changeSpeed(e.target.value)}
    >
      <option value="0.75">0.75x</option>
      <option value="1">1x</option>
      <option value="1.25">1.25x</option>
      <option value="1.5">1.5x</option>
      <option value="2">2x</option>
    </select>
    <div className="sleep-control">
  <Timer size={20} />

  <select
    value={sleepTimer}
    onChange={e => setSleepTimer(Number(e.target.value))}
  >
    <option value="0">Timer Off</option>
    <option value="1">1 min</option>
    <option value="5">5 min</option>
    <option value="15">15 min</option>
    <option value="30">30 min</option>
    <option value="45">45 min</option>
    <option value="60">60 min</option>
  </select>
</div>
  </div>

</div>
               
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
