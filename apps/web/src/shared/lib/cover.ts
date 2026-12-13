import { createContext } from 'react'
import { plural } from './format'

export const couple = { id: 'couple', label: 'Вдвоём', children: 0 }
export const covers = [
  { id: 'boy', label: 'Мальчик', children: 0 },
  { id: 'girl', label: 'Девочка', children: 0 },
  couple,
  ...Array.from({ length: 11 }, (_, i) => {
    const n = i + 1
    return {
      id: 'family-' + n,
      label: 'Семья · ' + n + ' ' + plural(n, 'ребёнок', 'ребёнка', 'детей'),
      children: n,
    }
  }),
]
export type Cover = (typeof covers)[number]

export function findCover(id: string | null) {
  return covers.find((cover) => cover.id === id) ?? couple
}

export const CoverContext = createContext<{ cover: Cover; select: (cover: Cover) => void } | null>(null)
