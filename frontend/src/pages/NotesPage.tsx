import { useEffect, useMemo, useRef, useState } from 'react'
import { lazy, Suspense } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import './NotesDashboard.css'
import { DeleteNoteDialog } from '../components/DeleteNoteDialog'
import { NoteCard } from '../components/NoteCard'
import { useAuth } from '../context/AuthContext'
import {
  createNote as createNoteRequest,
  deleteNote as deleteNoteRequest,
  getNotes,
  updateNote as updateNoteRequest,
} from '../services/noteService'
import type { Note, NoteFormValues } from '../types/note'
import { getNoteContentText } from '../utils/noteContent'

const NoteEditorModal = lazy(() =>
  import('../components/NoteEditorModal').then((module) => ({
    default: module.NoteEditorModal,
  })),
)

export function NotesPage() {
  const { user, token, logout, isLoading: isAuthLoading } = useAuth()
  const navigate = useNavigate()
  const [notes, setNotes] = useState<Note[]>([])
  const [search, setSearch] = useState('')
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [isEditorOpen, setIsEditorOpen] = useState(false)
  const [deletingNote, setDeletingNote] = useState<Note | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isMutating, setIsMutating] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [operationError, setOperationError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const operationInProgress = useRef(false)

  useEffect(() => {
    let isActive = true

    if (isAuthLoading) {
      return () => {
        isActive = false
      }
    }

    if (!token) {
      setNotes([])
      setLoadError('Sign in to load your notes.')
      setIsLoading(false)
      return () => {
        isActive = false
      }
    }

    setNotes([])
    setLoadError('')
    setIsLoading(true)

    const loadNotes = async () => {
      try {
        const loadedNotes = await getNotes(token)
        if (isActive) {
          setNotes(loadedNotes)
        }
      } catch (error: unknown) {
        if (isActive) {
          setLoadError(
            error instanceof Error
              ? error.message
              : 'Unable to load your notes. Please try again.',
          )
        }
      } finally {
        if (isActive) {
          setIsLoading(false)
        }
      }
    }

    void loadNotes()

    return () => {
      isActive = false
    }
  }, [isAuthLoading, reloadKey, token])

  const filteredNotes = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()

    if (!query) {
      return notes
    }

    return notes.filter(
      (note) =>
        note.title.toLocaleLowerCase().includes(query) ||
        getNoteContentText(note.content).toLocaleLowerCase().includes(query),
    )
  }, [notes, search])

  const openNewNote = () => {
    if (!token) {
      setOperationError('Sign in to create a note.')
      return
    }

    setOperationError('')
    setEditingNote(null)
    setIsEditorOpen(true)
  }

  const openEditNote = (note: Note) => {
    if (!token) {
      setOperationError('Sign in to edit a note.')
      return
    }

    setOperationError('')
    setEditingNote(note)
    setIsEditorOpen(true)
  }

  const saveNote = async (values: NoteFormValues) => {
    if (!token) {
      setOperationError('Sign in to save a note.')
      return
    }

    if (operationInProgress.current) {
      return
    }

    operationInProgress.current = true
    setIsMutating(true)
    setOperationError('')

    try {
      if (editingNote) {
        const updatedNote = await updateNoteRequest(
          token,
          editingNote.id,
          values,
        )
        setNotes((currentNotes) =>
          currentNotes.map((note) =>
            note.id === updatedNote.id ? updatedNote : note,
          ),
        )
      } else {
        const createdNote = await createNoteRequest(token, values)
        setNotes((currentNotes) => [createdNote, ...currentNotes])
      }

      setIsEditorOpen(false)
      setEditingNote(null)
    } catch (error: unknown) {
      setOperationError(
        error instanceof Error
          ? error.message
          : 'Unable to save the note. Please try again.',
      )
    } finally {
      operationInProgress.current = false
      setIsMutating(false)
    }
  }

  const confirmDelete = async () => {
    if (!deletingNote) {
      return
    }

    if (!token) {
      setOperationError('Sign in to delete a note.')
      return
    }

    if (operationInProgress.current) {
      return
    }

    operationInProgress.current = true
    setIsMutating(true)
    setOperationError('')

    try {
      await deleteNoteRequest(token, deletingNote.id)
      setNotes((currentNotes) =>
        currentNotes.filter((note) => note.id !== deletingNote.id),
      )
      setDeletingNote(null)
    } catch (error: unknown) {
      setOperationError(
        error instanceof Error
          ? error.message
          : 'Unable to delete the note. Please try again.',
      )
    } finally {
      operationInProgress.current = false
      setIsMutating(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const userInitials =
    user?.name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || 'U'

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" to="/" aria-label="Notes App home">
          <span className="dashboard-brand-mark" aria-hidden="true">
            N
          </span>
          <span>Notes App</span>
        </Link>

        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="dashboard-nav" aria-label="Dashboard navigation">
          <NavLink className="dashboard-nav-item" to="/notes">
            <span className="dashboard-nav-icon" aria-hidden="true">
              ▤
            </span>
            All notes
            <span className="sidebar-note-count">{notes.length}</span>
          </NavLink>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span aria-hidden="true">✳</span>
            <p>Small thoughts can lead to big things.</p>
          </div>
          <Link className="sidebar-home-link" to="/">
            ← Back to home
          </Link>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <strong>All notes</strong>
          </div>
          <div className="profile-area">
            <div className="profile-info">
              <span className="profile-name">{user?.name ?? 'User'}</span>
              <span className="profile-caption">Personal workspace</span>
            </div>
            <span className="profile-avatar" aria-hidden="true">
              {userInitials}
            </span>
            <button className="logout-button" type="button" onClick={handleLogout}>
              Log out
            </button>
          </div>
        </header>

        <main className="dashboard-content">
          <section className="dashboard-heading">
            <div>
              <p className="dashboard-eyebrow">YOUR SPACE, AT YOUR PACE</p>
              <h1>All notes</h1>
              <p className="dashboard-subtitle">
                Keep the thoughts you want to come back to.
              </p>
            </div>
            <button
              className="create-note-button"
              type="button"
              onClick={openNewNote}
              disabled={!token || isLoading || isMutating}
            >
              <span aria-hidden="true">+</span> Create note
            </button>
          </section>

          {operationError && (
            <p className="field-error" role="alert">
              {operationError}
            </p>
          )}
          {isMutating && (
            <p className="form-notice" role="status">
              Saving your changes...
            </p>
          )}

          <section className="notes-toolbar" aria-label="Note tools">
            <label className="notes-search">
              <span aria-hidden="true">
                <svg viewBox="0 0 20 20" focusable="false">
                  <circle cx="8.8" cy="8.8" r="5.8" />
                  <path d="m13.2 13.2 4 4" />
                </svg>
              </span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search your notes..."
                aria-label="Search notes by title or content"
              />
              {search && (
                <button
                  type="button"
                  className="clear-search"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </label>
            <span className="notes-result-count">
              {filteredNotes.length}{' '}
              {filteredNotes.length === 1 ? 'note' : 'notes'}
            </span>
          </section>

          {isAuthLoading || isLoading ? (
            <section className="notes-empty-state" role="status">
              <p>Loading your notes...</p>
            </section>
          ) : !token ? (
            <section className="notes-empty-state">
              <h2>Sign in to see your notes</h2>
              <p>{loadError}</p>
              <Link className="button button-primary" to="/login">
                Go to login
              </Link>
            </section>
          ) : loadError ? (
            <section className="notes-empty-state">
              <h2>Could not load your notes</h2>
              <p>{loadError}</p>
              <button
                className="text-button"
                type="button"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Try again
              </button>
            </section>
          ) : filteredNotes.length > 0 ? (
            <section className="notes-grid" aria-label="Your notes">
              {filteredNotes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  onEdit={openEditNote}
                  onDelete={setDeletingNote}
                />
              ))}
            </section>
          ) : notes.length === 0 ? (
            <section className="notes-empty-state">
              <span className="empty-note-icon" aria-hidden="true">
                ✳
              </span>
              <h2>Your page is still blank.</h2>
              <p>
                Start with a thought, a reminder, or anything you want to
                remember.
              </p>
              <button
                className="create-note-button"
                type="button"
                onClick={openNewNote}
                disabled={!token || isMutating}
              >
                <span aria-hidden="true">+</span> Create your first note
              </button>
            </section>
          ) : (
            <section className="notes-empty-state search-empty-state">
              <span className="empty-note-icon" aria-hidden="true">
                ⌕
              </span>
              <h2>No notes found</h2>
              <p>Try a different title or phrase to find what you need.</p>
              <button
                className="text-button"
                type="button"
                onClick={() => setSearch('')}
              >
                Clear search
              </button>
            </section>
          )}
        </main>
      </div>

      {isEditorOpen && (
        <Suspense
          fallback={
            <div className="modal-backdrop" role="status">
              Loading editor...
            </div>
          }
        >
          <NoteEditorModal
            key={editingNote?.id ?? 'new-note'}
            note={editingNote}
            onSave={saveNote}
            onCancel={() => {
              setIsEditorOpen(false)
              setEditingNote(null)
            }}
          />
        </Suspense>
      )}
      {deletingNote && (
        <DeleteNoteDialog
          note={deletingNote}
          onConfirm={confirmDelete}
          onCancel={() => setDeletingNote(null)}
        />
      )}
    </div>
  )
}
