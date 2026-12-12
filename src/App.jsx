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
  const [modernBooks, setModernBooks] = useState([])
  const [modernLoading, setModernLoading] = useState(false)
  const [youtubeBooks, setYoutubeBooks] = useState([])
  const [youtubeLoading, setYoutubeLoading] = useState(false)
  const [selectedVideo, setSelectedVideo] = useState(null)
  const [youtubeError, setYoutubeError] = useState('')
  const [search, setSearch] = useState('')
  const [language, setLanguage] = useState('All')
  const [genre, setGenre] = useState('All')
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

  


async function fetchAudiobooks(title, author = '') {
  setYoutubeLoading(true)
  setYoutubeError('')
  setYoutubeBooks([])
  setSelectedVideo(null)

  setTimeout(() => {
    document.getElementById('audiobook-results')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    })
  }, 300)

  const apiKey = import.meta.env.VITE_GOOGLE_BOOKS_API_KEY

  try {
    const query = `${title} ${author} official audiobook`

    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&videoSyndicated=true&regionCode=IN&maxResults=10&q=${encodeURIComponent(query)}&key=${apiKey}`
    )

    if (!response.ok) {
      throw new Error(`YouTube API error: ${response.status}`)
    }

    const data = await response.json()

    setYoutubeBooks(data.items || [])

    console.log('YouTube audiobooks:', data.items)

    if (!data.items?.length) {
      setYoutubeError('No recordings found.')
    }

  } catch (error) {
    setYoutubeError(error.message)
  } finally {
    setYoutubeLoading(false)
  }
}


async function fetchModernBooks(query = 'Freida McFadden') {
  setModernLoading(true)

  try {
    const apiKey = import.meta.env.VITE_GOOGLE_BOOKS_API_KEY

const response = await fetch(
  `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=20&key=${apiKey}`
)

    if (!response.ok) {
      throw new Error('Google Books API error')
    }

    const data = await response.json()

    setModernBooks(data.items || [])

    console.log('Modern books:', data.items)

  } catch (err) {
    console.error(err)
  } finally {
    setModernLoading(false)
  }
}

async function fetchBooks(title = '') {
  setLoading(true)
  setError('')

  try {
    const query = title.trim()

    const url =
      '/api/librivox/audiobooks/?format=json&limit=30&extended=1' +
      (query ? `&title=${encodeURIComponent('^' + query)}` : '')

    const response = await fetch(url)

    if (!response.ok) {
      throw new Error('API error')
    }

    const data = await response.json()

    console.log(
      'Genre details:',
      JSON.stringify(data.books?.[0]?.genres, null, 2)
    )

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
  fetchModernBooks()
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

 const availableBooks = library ? favorites : books

const languages = [
  'All',
  ...new Set(
    availableBooks.map(book => book.language).filter(Boolean)
  )
]

const genres = [
  'All',
  ...new Set(
    availableBooks.flatMap(book =>
      (book.genres || []).map(g => g.name)
    ).filter(Boolean)
  )
]

const displayedBooks = availableBooks.filter(book =>
  (language === 'All' || book.language === language) &&
  (genre === 'All' ||
    book.genres?.some(g => g.name === genre))
)
const featuredAuthors = [
  { name: 'Freida McFadden', genre: 'Thriller' },
  { name: 'Colleen Hoover', genre: 'Romance' },
  { name: 'Stephenie Meyer', genre: 'Fantasy' },
  { name: 'Agatha Christie', genre: 'Mystery' },
  { name: 'Stephen King', genre: 'Horror' },
  { name: 'Taylor Jenkins Reid', genre: 'Fiction' },
  { name: 'Dan Brown', genre: 'Thriller' },
  { name: 'James Clear', genre: 'Self Help' }
]
const categories = [
  { name: 'Thriller', emoji: '🔪' },
  { name: 'Romance', emoji: '💗' },
  { name: 'Fantasy', emoji: '✨' },
  { name: 'Mystery', emoji: '🔍' },
  { name: 'Horror', emoji: '👻' },
  { name: 'Self Help', emoji: '🌱' },
  { name: 'Science Fiction', emoji: '🚀' },
  { name: 'Classics', emoji: '📚' },
  { name: 'Biography', emoji: '✍️' }
]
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
  setLanguage('All')
  setGenre('All')
  setYoutubeBooks([])
  setYoutubeError('')
  setSelectedVideo(null)

  fetchBooks(search)
  fetchModernBooks(search.trim() || 'Freida McFadden')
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
{!library && (
  <section className="authors-section">

    <h2>Featured Authors</h2>

    <p className="section-subtitle">
      Discover stories from your favourite writers.
    </p>

    <div className="authors-grid">

      {featuredAuthors.map(author => (
        <button
          key={author.name}
          className="author-card"
          onClick={() => {
            setSearch(author.name)
            setYoutubeBooks([])
            setYoutubeError('')
            setSelectedVideo(null)

            fetchModernBooks(`inauthor:"${author.name}"`)

            document.getElementById('modern-books')
              ?.scrollIntoView({ behavior: 'smooth' })
          }}
        >

          <div className="author-avatar">
            {author.name.split(' ').map(word =>
              word[0]
            ).slice(0, 2).join('')}
          </div>

          <h3>{author.name}</h3>

          <span>{author.genre}</span>

        </button>
      ))}

    </div>

  </section>
)}
{!library && (
  <section className="category-section">
    <h2>Explore by Category</h2>

    <p className="section-subtitle">
      Find a story that matches your mood.
    </p>

    <div className="category-grid">
      {categories.map(category => (
        <button
          key={category.name}
          className="category-card"
          onClick={() => {
            setYoutubeBooks([])
            setYoutubeError('')
            setSelectedVideo(null)
            fetchModernBooks(`subject:${category.name}`)
            document.getElementById('modern-books')
              ?.scrollIntoView({ behavior: 'smooth' })
          }}
        >
          <span className="category-icon">
            {category.emoji}
          </span>
          <h3>{category.name}</h3>
        </button>
      ))}
    </div>
  </section>
)}
{!library && (
  <section id="modern-books" className="modern-section">
    <h2>Discover Modern Books</h2>
    <p className="section-subtitle">
      Explore bestselling authors and contemporary stories.
    </p>

    {modernLoading && <p>Loading books...</p>}

    <div className="book-grid">
      {modernBooks.map(book => {
        const info = book.volumeInfo

        return (
          <div className="book-card" key={book.id}>
            <div className="modern-cover">
              {info.imageLinks?.thumbnail ? (
                <img
                  src={info.imageLinks.thumbnail.replace('http:', 'https:')}
                  alt={info.title}
                  loading="lazy"
                />
              ) : (
                <h3>{info.title}</h3>
              )}
            </div>

            <h3>{info.title}</h3>
            <p>{info.authors?.join(', ') || 'Unknown Author'}</p>

            <span className="genre-label">
              {info.categories?.[0] || 'Modern Book'}
            </span>

           <button
          className="discover-btn"
          disabled={youtubeLoading}
          onClick={() =>
          fetchAudiobooks(
          info.title,
          info.authors?.join(' ') || ''
    )
  }
>
  Find Audiobook
</button>
          </div>
        )
      })}
    </div>
  </section>
)} 

{(youtubeLoading || youtubeError || youtubeBooks.length > 0) && (
  <section id="audiobook-results" className="youtube-section">
    <h2>Audiobook Search Results</h2>

    <p className="section-subtitle">
      Discover available recordings and audiobook previews.
    </p>

    {youtubeLoading && <p>Searching for audiobooks...</p>}

    {youtubeError && <p>{youtubeError}</p>}

    {selectedVideo && (
      <div className="youtube-player">
        <button
          className="discover-btn"
          onClick={() => setSelectedVideo(null)}
        >
          Close Player
        </button>

        <iframe
          src={`https://www.youtube.com/embed/${selectedVideo}`}
          title="BookEcho Audiobook Player"
          allow="encrypted-media; fullscreen; autoplay"
          allowFullScreen
        />
      </div>
    )}

    <div className="youtube-grid">
      {youtubeBooks.map(video => (
        <div className="youtube-card" key={video.id.videoId}>
          <img
            src={video.snippet.thumbnails.high?.url ||
                 video.snippet.thumbnails.medium?.url}
            alt={video.snippet.title}
          />

          <h3>{video.snippet.title}</h3>
          <p>{video.snippet.channelTitle}</p>

          <span className="genre-label">
            Unverified recording
          </span>

          <button
            className="discover-btn"
            onClick={() => setSelectedVideo(video.id.videoId)}
          >
            Play Video
          </button>
        </div>
      ))}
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
          
<div className="filter-bar">

  <select
    value={language}
    onChange={e => setLanguage(e.target.value)}
  >
    {languages.map(lang => (
      <option key={lang} value={lang}>
        {lang === 'All' ? 'All Languages' : lang}
      </option>
    ))}
  </select>

  <select
    value={genre}
    onChange={e => setGenre(e.target.value)}
  >
    {genres.map(item => (
      <option key={item} value={item}>
        {item === 'All' ? 'All Genres' : item}
      </option>
    ))}
  </select>

</div>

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
