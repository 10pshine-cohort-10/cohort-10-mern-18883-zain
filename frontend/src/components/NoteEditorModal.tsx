import { useState, type FormEvent } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import { Placeholder } from '@tiptap/extension-placeholder'
import { TextAlign } from '@tiptap/extension-text-align'
import StarterKit from '@tiptap/starter-kit'
import type { Note, NoteFormValues } from '../types/note'
import { sanitizeNoteContent } from '../utils/noteContent'

const headingLevels = [1, 2, 3] as const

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
  const [titleError, setTitleError] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [isLinkEditorOpen, setIsLinkEditorOpen] = useState(false)
  const [linkError, setLinkError] = useState('')
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: {
          openOnClick: false,
          isAllowedUri: (url, { defaultValidate }) => defaultValidate(url),
          HTMLAttributes: { rel: 'noopener noreferrer' },
        },
      }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({ placeholder: 'Write down the details...' }),
    ],
    content: sanitizeNoteContent(note?.content ?? ''),
    immediatelyRender: false,
    editorProps: {
      attributes: { 'aria-label': 'Note content' },
    },
  })

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!title.trim()) {
      setTitleError('Add a title before saving your note.')
      return
    }

    onSave({ title: title.trim(), content: editor?.getHTML() ?? '' })
  }

  const handleApplyLink = () => {
    const enteredUrl = linkUrl.trim()
    const normalizedUrl = /^[a-z][a-z\d+.-]*:/i.test(enteredUrl)
      ? enteredUrl
      : `https://${enteredUrl}`
    let parsedUrl: URL

    try {
      parsedUrl = new URL(normalizedUrl)
    } catch {
      setLinkError('Enter a valid http, https, or mailto link.')
      return
    }

    if (!['http:', 'https:', 'mailto:'].includes(parsedUrl.protocol)) {
      setLinkError('Enter a valid http, https, or mailto link.')
      return
    }

    editor
      ?.chain()
      .focus()
      .extendMarkRange('link')
      .setLink({ href: parsedUrl.href })
      .run()
    setLinkError('')
    setIsLinkEditorOpen(false)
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
            <label id="note-content-label">
              Content <span>Optional</span>
            </label>
            <div className="note-editor">
              <div className="note-editor-toolbar" role="toolbar" aria-label="Formatting options">
                <div className="note-editor-tool-group" role="group" aria-label="Text style">
                  <button
                    type="button"
                    aria-label="Bold"
                    aria-pressed={editor?.isActive('bold') ?? false}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => editor?.chain().focus().toggleBold().run()}
                  >
                    <strong>B</strong>
                  </button>
                  <button
                    type="button"
                    aria-label="Italic"
                    aria-pressed={editor?.isActive('italic') ?? false}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => editor?.chain().focus().toggleItalic().run()}
                  >
                    <em>I</em>
                  </button>
                </div>
                <div className="note-editor-tool-group" role="group" aria-label="Headings">
                  {headingLevels.map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-label={`Heading ${level}`}
                      aria-pressed={
                        editor?.isActive('heading', { level }) ?? false
                      }
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() =>
                        editor
                          ?.chain()
                          .focus()
                          .toggleHeading({ level })
                          .run()
                      }
                    >
                      H{level}
                    </button>
                  ))}
                </div>
                <div className="note-editor-tool-group" role="group" aria-label="Lists">
                  <button
                    type="button"
                    aria-label="Bullet list"
                    aria-pressed={editor?.isActive('bulletList') ?? false}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => editor?.chain().focus().toggleBulletList().run()}
                  >
                    • List
                  </button>
                  <button
                    type="button"
                    aria-label="Numbered list"
                    aria-pressed={editor?.isActive('orderedList') ?? false}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                  >
                    1. List
                  </button>
                </div>
                <div className="note-editor-tool-group" role="group" aria-label="Text alignment">
                  {(['left', 'center', 'right', 'justify'] as const).map(
                    (alignment) => (
                      <button
                        key={alignment}
                        type="button"
                        aria-label={`Align ${alignment}`}
                        aria-pressed={
                          editor?.isActive({ textAlign: alignment }) ?? false
                        }
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() =>
                          editor
                            ?.chain()
                            .focus()
                            .setTextAlign(alignment)
                            .run()
                        }
                      >
                        {alignment === 'justify'
                          ? 'Justify'
                          : alignment[0].toUpperCase()}
                      </button>
                    ),
                  )}
                </div>
                <div className="note-editor-tool-group" role="group" aria-label="Links and history">
                  <button
                    type="button"
                    aria-label="Add link"
                    aria-pressed={isLinkEditorOpen}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      setLinkError('')
                      setLinkUrl(editor?.getAttributes('link').href ?? '')
                      setIsLinkEditorOpen((isOpen) => !isOpen)
                    }}
                  >
                    Link
                  </button>
                  <button
                    type="button"
                    aria-label="Undo"
                    disabled={!editor?.can().undo()}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => editor?.chain().focus().undo().run()}
                  >
                    Undo
                  </button>
                  <button
                    type="button"
                    aria-label="Redo"
                    disabled={!editor?.can().redo()}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => editor?.chain().focus().redo().run()}
                  >
                    Redo
                  </button>
                </div>
              </div>
              {isLinkEditorOpen && (
                <div className="note-link-editor" role="group" aria-label="Link settings">
                  <input
                    type="url"
                    aria-label="Link URL"
                    value={linkUrl}
                    onChange={(event) => setLinkUrl(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        handleApplyLink()
                      }
                    }}
                    placeholder="https://example.com"
                  />
                  <button type="button" onClick={handleApplyLink}>
                    Apply link
                  </button>
                  {editor?.isActive('link') && (
                    <button
                      type="button"
                      onClick={() => {
                        editor.chain().focus().unsetLink().run()
                        setIsLinkEditorOpen(false)
                      }}
                    >
                      Remove link
                    </button>
                  )}
                  {linkError && (
                    <p className="field-error" role="alert">
                      {linkError}
                    </p>
                  )}
                </div>
              )}
              <EditorContent
                editor={editor}
                className="note-editor-content"
              />
            </div>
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
