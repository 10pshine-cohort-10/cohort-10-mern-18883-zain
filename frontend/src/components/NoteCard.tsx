import type { Note } from '../types/note'

interface NoteCardProps {
  note: Note
  onEdit: (note: Note) => void
  onDelete: (note: Note) => void
}

export function NoteCard({ note, onEdit, onDelete }: NoteCardProps) {
  const formattedDate = new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(note.createdAt))

  return (
    <article className="note-card">
      <div className="note-card-top">
        <span className="note-card-icon" aria-hidden="true">
          N
        </span>
        <span className="note-date">{formattedDate}</span>
      </div>
      <h2>{note.title}</h2>
      <p className={note.content ? 'note-content' : 'note-content note-empty'}>
        {note.content || 'No additional details'}
      </p>
      <div className="note-card-actions">
        <button type="button" onClick={() => onEdit(note)}>
          Edit
        </button>
        <button
          className="delete-action"
          type="button"
          onClick={() => onDelete(note)}
          aria-label={`Delete ${note.title}`}
        >
          Delete
        </button>
      </div>
    </article>
  )
}
