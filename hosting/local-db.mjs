// SQLite substitute for the two D1 methods used by the Worker, only for local tests.
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
export function localDb() {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('./drizzle/0000_notebooks.sql', import.meta.url), 'utf8'))
  return {
    prepare(sql) {
      const stmt = db.prepare(sql)
      return {
        bind(...args) {
          return { first: async () => stmt.get(...args), run: async () => ({ meta: stmt.run(...args) }) }
        },
      }
    },
  }
}
