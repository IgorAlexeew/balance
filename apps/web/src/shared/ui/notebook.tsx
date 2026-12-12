export function Characters() {
  return <div className="nb-characters" aria-hidden="true" />
}

export function Sparks() {
  return (
    <svg
      viewBox="0 0 42 36"
      className="nb-sparks"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.3"
      strokeLinecap="round"
    >
      <path d="M5 19Q7 11 11 4 M16 24Q22 18 30 15 M22 32L38 30" />
    </svg>
  )
}

export function Brand() {
  return (
    <span className="nb-brand">
      <img src="/favicon.svg" width="38" height="38" alt="" />
      Баланс
    </span>
  )
}

export function PageHeading({
  title,
  scope,
  children,
}: {
  title: string
  scope?: string
  children?: React.ReactNode
}) {
  return (
    <header className="page-heading">
      <div>
        <h1>{title}</h1>
        {scope && <p>{scope}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  )
}
