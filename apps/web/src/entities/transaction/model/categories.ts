export const EXPENSE_CATEGORIES = [
  { name: 'Продукты', symbol: 'groceries' },
  { name: 'Кафе и рестораны', symbol: 'coffee' },
  { name: 'Транспорт', symbol: 'car' },
  { name: 'Жильё и ЖКХ', symbol: 'house' },
  { name: 'Здоровье', symbol: 'health' },
  { name: 'Развлечения', symbol: 'film' },
  { name: 'Одежда', symbol: 'shirt' },
  { name: 'Связь и интернет', symbol: 'phone' },
  { name: 'Образование', symbol: 'book' },
  { name: 'Спорт', symbol: 'ball' },
  { name: 'Подарки', symbol: 'gift' },
  { name: 'Дом и быт', symbol: 'home' },
  { name: 'Прочие расходы', symbol: 'box' },
] as const

export const INCOME_CATEGORIES = [
  { name: 'Зарплата', symbol: 'salary' },
  { name: 'Фриланс', symbol: 'freelance' },
  { name: 'Подработка', symbol: 'tools' },
  { name: 'Подарки и переводы', symbol: 'transfer' },
  { name: 'Инвестиции', symbol: 'investment' },
  { name: 'Прочие доходы', symbol: 'coin' },
] as const

export const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]

export interface CategoryDef {
  name: string
  symbol: (typeof ALL_CATEGORIES)[number]['symbol']
}

// Название из сохранённой операции может отсутствовать в списке стандартных категорий.
export function getCategory(name: string): CategoryDef {
  return ALL_CATEGORIES.find((c) => c.name === name) ?? { name, symbol: 'box' }
}
