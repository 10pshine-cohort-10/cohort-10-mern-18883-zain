import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { NoteEditorModal } from '../src/components/NoteEditorModal'
import type { Note } from '../src/types/note'

const existingNote: Note = {
  id: 'note-1',
  title: 'Existing note',
  content: '',
  createdAt: '2026-12-20T10:00:00.000Z',
}

function renderEditor(note: Note | null = null) {
  const onSave = jest.fn()

  render(
    <NoteEditorModal note={note} onSave={onSave} onCancel={jest.fn()} />,
  )

  return onSave
}

describe('NoteEditorModal rich-text editing', () => {
  it('saves heading, bold, italic, and aligned content as HTML', async () => {
    const user = userEvent.setup()
    const onSave = renderEditor()
    const editor = await screen.findByRole('textbox', { name: 'Note content' })

    await user.type(screen.getByLabelText('Title'), 'Formatted note')
    await user.type(editor, 'Rich text')
    await user.keyboard('{Control>}a{/Control}')
    await user.click(screen.getByRole('button', { name: 'Heading 2' }))
    await user.click(screen.getByRole('button', { name: 'Bold' }))
    await user.click(screen.getByRole('button', { name: 'Italic' }))
    await user.click(screen.getByRole('button', { name: 'Align center' }))
    await user.click(screen.getByRole('button', { name: 'Save note' }))

    const savedContent = onSave.mock.calls[0][0].content
    const savedMarkup = new DOMParser().parseFromString(
      savedContent,
      'text/html',
    )
    const heading = savedMarkup.querySelector('h2')

    expect(heading?.textContent).toBe('Rich text')
    expect(heading?.getAttribute('style')).toContain('text-align: center')
    expect(
      heading?.querySelector('strong em, em strong')?.textContent,
    ).toBe('Rich text')
  })

  it('applies safe hyperlinks to selected text', async () => {
    const user = userEvent.setup()
    const onSave = renderEditor()
    const editor = await screen.findByRole('textbox', { name: 'Note content' })

    await user.type(screen.getByLabelText('Title'), 'Linked note')
    await user.type(editor, 'Visit site')
    await user.keyboard('{Control>}a{/Control}')
    await user.click(screen.getByRole('button', { name: 'Add link' }))
    const urlInput = screen.getByRole('textbox', { name: 'Link URL' })
    await user.type(urlInput, 'javascript:alert(1)')
    await user.click(screen.getByRole('button', { name: 'Apply link' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Enter a valid http, https, or mailto link.',
    )
    await user.clear(urlInput)
    await user.type(urlInput, 'https://example.com')
    await user.click(screen.getByRole('button', { name: 'Apply link' }))
    await user.click(screen.getByRole('button', { name: 'Save note' }))

    const savedContent = onSave.mock.calls[0][0].content
    const savedMarkup = new DOMParser().parseFromString(
      savedContent,
      'text/html',
    )

    expect(savedMarkup.querySelector('a')?.getAttribute('href')).toBe(
      'https://example.com/',
    )
    expect(savedMarkup.querySelector('a')?.textContent).toBe('Visit site')
  })

  it('supports bullet and numbered lists with undo and redo controls', async () => {
    const user = userEvent.setup()
    const onSave = renderEditor()
    const editor = await screen.findByRole('textbox', { name: 'Note content' })

    await user.type(screen.getByLabelText('Title'), 'List note')
    await user.type(editor, 'First task')
    await user.keyboard('{Control>}a{/Control}')
    await user.click(screen.getByRole('button', { name: 'Bullet list' }))
    expect(editor.querySelector('ul > li')).toHaveTextContent('First task')
    await user.click(screen.getByRole('button', { name: 'Numbered list' }))
    expect(editor.querySelector('ol > li')).toHaveTextContent('First task')
    await user.click(screen.getByRole('button', { name: 'Undo' }))
    await user.click(screen.getByRole('button', { name: 'Redo' }))
    expect(
      screen.getByRole('button', { name: 'Numbered list' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Save note' }))

    const savedMarkup = new DOMParser().parseFromString(
      onSave.mock.calls[0][0].content,
      'text/html',
    )

    expect(savedMarkup.querySelector('ol > li')?.textContent).toBe('First task')
  })

  it('sanitizes stored HTML before loading it into the editor', async () => {
    const note: Note = {
      ...existingNote,
      content:
        '<p><strong>Safe text</strong><img src="x" onerror="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)">Unsafe link</a></p>',
    }

    renderEditor(note)

    const editor = await screen.findByRole('textbox', { name: 'Note content' })

    expect(editor.querySelector('strong')?.textContent).toBe('Safe text')
    expect(editor.querySelector('img, script, [onerror]')).toBeNull()
    expect(editor.querySelector('a[href^="javascript:"]')).toBeNull()
  })
})
