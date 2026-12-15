import { Link } from 'react-router-dom'

interface PagePlaceholderProps {
  title: string
  description: string
}

export function PagePlaceholder({
  title,
  description,
}: PagePlaceholderProps) {
  return (
    <section className="placeholder-page">
      <p className="eyebrow">Coming up next</p>
      <h1>{title}</h1>
      <p className="placeholder-description">{description}</p>
      <Link className="button button-secondary" to="/">
        Back to home
      </Link>
    </section>
  )
}
