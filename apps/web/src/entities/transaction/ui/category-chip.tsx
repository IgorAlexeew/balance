const paths: Record<string, string> = {
  Продукты: 'M2 4h3l3 12 11-.6L22 7 6 8M9 20h.3m8.7 0h.3M12 9v4m4-4v4',
  'Кафе и рестораны': 'M4 8h13l-1 7c-.8 5-10 5-11 0L4 8Zm13 1c6-1 6 6 0 5M3 21h16M8 5l1-3m4 3 1-3',
  Транспорт: 'M3 16v-5l3-6h12l3 6v6H3M4 11h16M6 17v3m12-3v3M7 14h.1m10 .1h.1',
  'Жильё и ЖКХ': 'M2 12 12 3l10 9m-17-2v11h14V10M10 21v-7h4v7',
  Здоровье: 'M3 9h6V3h6v6h6v6h-6v6H9v-6H3Z',
  Развлечения: 'M3 8h18v12H3ZM3 8l17-5M8 7l2-4m4 3 2-4M10 12l5 2-5 3Z',
  Одежда: 'M8 3Q12 8 16 3l6 4-2 5-3-1v10H7V11l-3 1-2-5Z',
  'Связь и интернет': 'M7 2h10q2 0 2 3v14q0 3-3 3H8q-3 0-3-3V5q0-3 2-3M11 18h2',
  Образование: 'M2 5q6-1 10 2 4-3 10-2v14q-5-1-10 2-4-3-10-2Zm10 2v14',
  Спорт: 'M3 12h18M3 9v6M7 6v12M17 6v12M21 9v6',
  Подарки: 'M3 8h18v4H3ZM5 12v9h14v-9m-7 9V8C0 8 7-4 12 8c5-12 12 0 0 0Z',
  'Дом и быт': 'M9 3h7v5l3 3v10H5V11l4-3zM10 7h5M9 14h6',
  Зарплата: 'M3 7h18v13H3Zm5 0V4h8v3M3 12q9 3 18 0m-9 0v3',
  Фриланс: 'M5 5h14v11H5ZM2 19h20',
  Подработка: 'M9 14 3 19l2 3 7-7C19 16 23 11 21 6l-4 4-4-4 4-4Q8 1 9 10Z',
  'Подарки и переводы': 'M12 21C-8 9 7-1 12 7c6-9 19 3 0 14Z',
  Инвестиции: 'M3 18 9 11l5 3 7-9m-7 0h7v7',
  'Прочие доходы': 'M12 4v16M4 12h16',
}
export function CategoryIcon({ category }: { category: string }) {
  return (
    <svg
      className="category-symbol"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={paths[category] ?? 'M4 7 12 3l8 3.5v10L12 21l-8-4ZM4 7l8 4 8-4m-8 4v10'} />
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
