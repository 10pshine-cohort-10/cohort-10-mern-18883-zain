import type { Note } from '../types/note'

interface DeleteNoteDialogProps {
  note: Note
  onConfirm: () => void
  onCancel: () => void
}

export function DeleteNoteDialog({
  note,
  onConfirm,
  onCancel,
}: DeleteNoteDialogProps) {
  return (
    <div className="modal-backdrop">
      <section
        className="delete-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        <span className="delete-dialog-icon" aria-hidden="true">
          !
        </span>
        <h2 id="delete-dialog-title">Delete this note?</h2>
        <p id="delete-dialog-description">
          “{note.title}” will be removed from your notes.
        </p>
        <div className="note-form-actions">
          <button className="note-cancel-button" type="button" onClick={onCancel}>
            Keep note
          </button>
          <button
            className="confirm-delete-button"
            type="button"
            onClick={onConfirm}
          >
            Delete note
          </button>
        </div>
      </section>
    </div>
  )
}
