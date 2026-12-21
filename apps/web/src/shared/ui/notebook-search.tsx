import { useRef } from 'react'
import { DrawnCross } from '@/shared/ui/pen-icons'
import { Input } from '@/shared/ui/input'

interface SearchProps {
  id: string
  value: string
  change: (value: string) => void
  placeholder: string
  label: string
}

export function NotebookSearch({ id, value, change, placeholder, label }: SearchProps) {
  const box = useRef<HTMLInputElement>(null)
  return (
    <div role="search" className="task-search">
      <svg
        viewBox="0 0 30 30"
        className="magnifier"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M19 18l8 6q2 2 0 4-2 2-4 0l-7-8" fill="#f3a5b9" />
        <path d="M7 3Q16.5-.5 21 8.5C26 21 8 27 3 16Q0 8 7 3Z" fill="#cdf2ff" />
        <path d="M6 11q.5-5 5.5-5" stroke="#fff" />
        <path d="m11 18 5-6m-1 5 3-4" stroke="#67bbd9" strokeWidth="1.4" />
      </svg>
      <Input
        id={id}
        ref={box}
        type="text"
        role="searchbox"
        inputMode="search"
        spellCheck={false}
        enterKeyHint="search"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        onChange={(event) => change(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && value && !event.nativeEvent.isComposing) {
            event.preventDefault()
            change('')
          }
        }}
      />
      {value && (
        <button
          type="button"
          aria-label="Очистить поиск"
          onClick={() => {
            change('')
            box.current?.focus()
          }}
        >
          <DrawnCross />
        </button>
      )}
    </div>
  )
}
