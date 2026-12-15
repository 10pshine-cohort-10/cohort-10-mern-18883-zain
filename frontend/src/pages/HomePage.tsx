import { Link } from 'react-router-dom'

export function HomePage() {
  return (
    <section className="home-page">
      <div className="hero-copy">
        <p className="eyebrow">A calmer way to keep track</p>
        <h1>
          Your thoughts,
          <br />
          <span>in good order.</span>
        </h1>
        <p className="hero-description">
          Capture notes, organize your tasks, and give your best ideas a place
          to grow.
        </p>
        <div className="hero-actions">
          <Link className="button button-primary" to="/signup">
            Create your space <span aria-hidden="true">→</span>
          </Link>
          <Link className="button button-secondary" to="/login">
            I already have an account
          </Link>
        </div>
      </div>

      <div className="hero-card" aria-label="A preview of an organized note">
        <div className="card-topline">
          <span className="status-dot" />
          <span>YOUR WORKSPACE</span>
          <span className="card-date">TODAY</span>
        </div>
        <div className="note-preview">
          <span className="note-icon" aria-hidden="true">
            ✳
          </span>
          <div>
            <p className="note-category">A LITTLE LIST</p>
            <h2>Things worth making time for</h2>
          </div>
        </div>
        <ul className="preview-list">
          <li>
            <span className="check-mark">✓</span>
            Start with a clear mind
          </li>
          <li>
            <span className="check-mark">✓</span>
            Write down the small ideas
          </li>
          <li>
            <span className="empty-check" />
            Make progress, not perfection
          </li>
        </ul>
        <div className="card-bottom">
          <span>One thought at a time.</span>
          <span className="bottom-sparkle" aria-hidden="true">
            ✳
          </span>
        </div>
      </div>
    </section>
  )
}
