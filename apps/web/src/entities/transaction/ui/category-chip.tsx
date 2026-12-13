import { getCategory } from '../model/categories'

export function CategoryIcon({ category }: { category: string }) {
  return (
    <svg
      className="category-symbol"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={getCategory(category).iconPath} />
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
