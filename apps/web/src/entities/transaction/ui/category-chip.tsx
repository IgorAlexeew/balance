import { getCategory } from '../model/categories'
import { categoryDrawings } from './category-drawings'

export function CategoryIcon({ category }: { category: string }) {
  return (
    <svg
      className="category-symbol"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.86"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {categoryDrawings[getCategory(category).symbol]}
    </svg>
  )
}

export function CategoryChip({ category }: { category: string }) {
  return (
    <span className="category-chip">
      <CategoryIcon category={category} />
      {category}
    </span>
  )
}
