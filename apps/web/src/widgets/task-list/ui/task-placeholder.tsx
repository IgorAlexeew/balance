import type { ReactNode } from 'react'
import { TaskSketch, type TaskScene } from './task-sketch'
import { Skeleton } from '@/shared/ui/skeleton'

export function LoadingTasks({ title }: { title?: string }) {
  return (
    <div className="loading-tasks" role="status">
      {title ? <p>{title}</p> : <span className="sr-only">Загружаем задачи…</span>}
      {[0, 1, 2].map((n) => (
        <Skeleton key={n} />
      ))}
    </div>
  )
}

/** A spare leaf from the same notebook, with room for the first entry. */
function BlankLeaf({ checked }: { checked: boolean }) {
  return (
    <svg viewBox="0 0 224 142" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path
        filter="url(#brushwash)"
        fill={checked ? '#ceeedd' : '#c3e8fa'}
        d="M12 91Q26 68 64 66C92 64 164 30 180 42Q214 47 211 84Q194 112 78 124Q4 128 12 91Z"
      />
      <g transform="rotate(-7,110,70)" stroke="#184968" strokeWidth="2.6">
        <path d="M66 23q-4 0-5 4l-3 93q0 7 6 6l83-3 5-94q0-5-7-5Z" fill="#85cbeb" />
        <path d="M57 18q-6 0-6 5l-2 89q0 6 6 6l70-1 16-17 4-77q0-5-5-5Q90 16 57 18Z" fill="white" />
        <path d="M125 117l.5-12q0-4 4-4l11.5-1" fill="#e1f4fe" />
        <path
          stroke="#388ab8"
          strokeWidth="1.55"
          d="m93 123 3-4m3 4 3-4m3 4 3-4m3 4 4-5m1 5 5-6m1 5 4-6m1 6 8-11m-2.5 10 5-7"
        />
        <path strokeWidth="5.6" d="M68 12l.7 13M88 12l-.4 13M108 12l.2 13M128 12l-.2 13" />
        <path
          className="pencil-lines"
          pathLength="1"
          strokeWidth="4.3"
          stroke="#f591a1"
          d="M66 41q18-1 40 .2"
        />
        {['M87 61l40-1.6', 'M87 79l31-1', 'M87 98l19-1'].map((d) => (
          <path key={d} d={d} className="pencil-lines" pathLength="1" strokeWidth="3" stroke="#85bbd1" />
        ))}
        <path strokeWidth="2" d="M66 57h9v8h-9ZM66 75h9l-.2 9-9-.2ZM66 94h9l-.2 8-9 .3Z" />
        {checked &&
          ['m66 59 5 5 12-15', 'M66 77l5 4.5L82 68', 'M66 96l5 5 10-13'].map((d) => (
            <path
              key={d}
              className="pencil-lines pencil-checks"
              pathLength="1"
              strokeWidth="3.7"
              stroke="#20955a"
              d={d}
            />
          ))}
      </g>
      <g transform="rotate(32,154,80)" stroke="#174566" strokeWidth="2.4">
        <path fill="#fc91a5" d="M148 32q0-4 4-4h7q4 0 4 4l-.7 72-7.5 18-7.1-18Z" />
        <path fill="#fdf1df" d="m147.7 104 7.3-3.5 7.3 3.5-7.5 18Z" />
        <path fill="#174566" d="m151.7 114.2 6.4-.2-3.3 8Z" />
        <path fill="#c6e8f4" d="M148 39h15v8h-15Z" />
        <path fill="#d94269" stroke="none" d="m161.9 48.4-.7 53.8-4.1-2q3-24 2.8-51.8Z" />
        <path stroke="#c6325c" strokeWidth="1.45" d="m155 98 6-7m-6 2 6-8m-5 1 4-5.6m-2-.7 2-3" />
        <path stroke="#fff9f7" d="m152 52-.4 42" />
      </g>
      <path stroke="#f0798d" strokeWidth="4" d="m38 20-7-10m1 18L15 21m15 17-11 1" />
    </svg>
  )
}

export function TaskPlaceholder({
  title,
  hint,
  scene = 'error',
  children,
}: {
  title: string
  hint: string
  scene?: TaskScene | 'all'
  children?: ReactNode
}) {
  return (
    <div className="blank-tasks">
      {scene === 'all' || scene === 'done' ? (
        <BlankLeaf checked={scene === 'done'} />
      ) : (
        <TaskSketch scene={scene} />
      )}
      <h2>
        <span role={scene === 'missing' || scene === 'error' ? 'status' : undefined}>{title}</span>
      </h2>
      <p>{hint}</p>
      {children}
    </div>
  )
}
