import { BUDGET_CATEGORIES } from '@balance/contracts'

const symbols = {
  Продукты: 'groceries',
  'Кафе и рестораны': 'coffee',
  Транспорт: 'car',
  'Жильё и ЖКХ': 'house',
  Здоровье: 'health',
  Развлечения: 'film',
  Одежда: 'shirt',
  'Связь и интернет': 'phone',
  Образование: 'book',
  Спорт: 'ball',
  Подарки: 'gift',
  'Дом и быт': 'home',
  'Прочие расходы': 'box',
  Зарплата: 'salary',
  Фриланс: 'freelance',
  Подработка: 'tools',
  'Подарки и переводы': 'transfer',
  Инвестиции: 'investment',
  'Прочие доходы': 'coin',
} as const

function category(name: (typeof BUDGET_CATEGORIES)[keyof typeof BUDGET_CATEGORIES][number]) {
  return { name, symbol: symbols[name] }
}

export const EXPENSE_CATEGORIES = BUDGET_CATEGORIES.expense.map(category)
export const INCOME_CATEGORIES = BUDGET_CATEGORIES.income.map(category)
export const ALL_CATEGORIES = [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]

export interface CategoryDef {
  name: string
  symbol: (typeof ALL_CATEGORIES)[number]['symbol']
}

// Название из сохранённой операции может отсутствовать в списке стандартных категорий.
export function getCategory(name: string): CategoryDef {
  return ALL_CATEGORIES.find((c) => c.name === name) ?? { name, symbol: 'box' }
}
