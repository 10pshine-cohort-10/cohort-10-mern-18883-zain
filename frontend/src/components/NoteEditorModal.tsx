import { useState, type FormEvent } from 'react'
import type { Note, NoteFormValues } from '../types/note'

interface NoteEditorModalProps {
  note: Note | null
  onSave: (values: NoteFormValues) => void
  onCancel: () => void
}

export function NoteEditorModal({
  note,
  onSave,
  onCancel,
}: NoteEditorModalProps) {
  const [title, setTitle] = useState(note?.title ?? '')
  const [content, setContent] = useState(note?.content ?? '')
  const [titleError, setTitleError] = useState('')

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!title.trim()) {
      setTitleError('Add a title before saving your note.')
      return
    }

    onSave({ title: title.trim(), content })
  }

  return (
    <div className="modal-backdrop">
      <section
        className="note-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="note-modal-title"
      >
        <div className="modal-heading">
          <div>
            <p className="dashboard-eyebrow">
              {note ? 'REFINE YOUR THOUGHT' : 'A FRESH PAGE'}
            </p>
            <h2 id="note-modal-title">{note ? 'Edit note' : 'Create a note'}</h2>
          </div>
          <button
            className="modal-close"
            type="button"
            onClick={onCancel}
            aria-label="Close note form"
          >
            ×
          </button>
        </div>

        <form className="note-form" onSubmit={handleSubmit} noValidate>
          <div className="note-form-field">
            <label htmlFor="note-title">Title</label>
            <input
              autoFocus
              id="note-title"
              name="title"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value)
                setTitleError('')
              }}
              placeholder="Give your note a title"
              aria-invalid={Boolean(titleError)}
              aria-describedby={titleError ? 'note-title-error' : undefined}
            />
            {titleError && (
              <p className="field-error" id="note-title-error" role="alert">
                {titleError}
              </p>
            )}
          </div>
          <div className="note-form-field">
            <label htmlFor="note-content">
              Content <span>Optional</span>
            </label>
            <textarea
              id="note-content"
              name="content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="Write down the details..."
              rows={6}
            />
          </div>
          <div className="note-form-actions">
            <button className="note-cancel-button" type="button" onClick={onCancel}>
              Cancel
            </button>
            <button className="note-save-button" type="submit">
              {note ? 'Save changes' : 'Save note'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
