import { NavLink, Outlet } from 'react-router-dom'

export function PublicLayout() {
  return (
    <div className="app-shell">
      <header className="site-header">
        <NavLink className="brand" to="/" aria-label="Notes home">
          <span className="brand-mark" aria-hidden="true">
            N
          </span>
          <span>noted</span>
        </NavLink>

        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/notes">Notes</NavLink>
          <NavLink to="/login">Log in</NavLink>
          <NavLink className="nav-signup" to="/signup">
            Get started
          </NavLink>
        </nav>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="site-footer">
        <span>Make room for what matters.</span>
        <span>Notes · Tasks · Ideas</span>
      </footer>
    </div>
  )
}
