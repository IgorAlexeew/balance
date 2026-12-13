export function Characters() {
  return <div className="nb-characters" aria-hidden="true" />
}

export function Sparks() {
  return (
    <svg
      viewBox="0 0 48 51"
      className="nb-sparks"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.3"
      strokeLinecap="round"
    >
      <path d="M4 26Q10 12 17 4M19 34q12-7 24-10M24 46l17 1" />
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
        <h1 tabIndex={-1}>{title}</h1>
        {scope && <p>{scope}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  )
}

/** Separate windows onto the v7 drawing. A long page leaves both stains at their original scale. */
export function PaperCorners() {
  return (
    <div aria-hidden="true" className="paper-corners">
      <svg viewBox="0 0 580 260" preserveAspectRatio="none">
        <use href="#corners" width="580" height="800" filter="url(#brushwash)" />
      </svg>
      <svg viewBox="0 0 580 110" preserveAspectRatio="none">
        <use href="#corners" width="580" height="800" y="-690" filter="url(#brushwash)" />
      </svg>
    </div>
  )
}
