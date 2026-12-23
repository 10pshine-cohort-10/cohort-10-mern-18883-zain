import DOMPurify from 'dompurify'

const allowedTags = [
  'a',
  'b',
  'br',
  'em',
  'h1',
  'h2',
  'h3',
  'i',
  'li',
  'ol',
  'p',
  'strong',
  'ul',
]
const allowedAlignments = new Set(['left', 'center', 'right', 'justify'])
const supportedHtmlPattern =
  /<\/?(?:a|b|br|em|h[1-3]|i|li|ol|p|strong|ul)\b[^>]*>/i

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function sanitizeNoteContent(content: string): string {
  const source = supportedHtmlPattern.test(content)
    ? content
    : escapeHtml(content).replace(/\r\n?|\n/g, '<br>')
  const sanitized = DOMPurify.sanitize(source, {
    ALLOWED_TAGS: allowedTags,
    ALLOWED_ATTR: ['href', 'style'],
    ALLOW_DATA_ATTR: false,
  })
  const parsed = new DOMParser().parseFromString(sanitized, 'text/html')

  parsed.body.querySelectorAll<HTMLElement>('[style]').forEach((element) => {
    const alignment = element.style.textAlign.toLowerCase()

    if (allowedAlignments.has(alignment)) {
      element.setAttribute('style', `text-align: ${alignment}`)
    } else {
      element.removeAttribute('style')
    }
  })

  return parsed.body.innerHTML
}

export function getNoteContentText(content: string): string {
  const sanitized = sanitizeNoteContent(content)
  return new DOMParser().parseFromString(sanitized, 'text/html').body.textContent ?? ''
}
