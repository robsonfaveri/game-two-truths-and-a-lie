import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'

export function openRooms(folder) {
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(folder + '/rooms.sqlite')
  db.exec('CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, value TEXT, expires INTEGER)')
  const find = db.prepare('SELECT * FROM rooms WHERE code=?')
  const save = db.prepare('INSERT OR REPLACE INTO rooms VALUES (?,?,?)')
  const remove = db.prepare('DELETE FROM rooms WHERE code=?')
  const expired = db.prepare('DELETE FROM rooms WHERE expires<=?')
  const purge = () => expired.run(Date.now())
  purge()
  setInterval(purge, 3600000).unref()

  return {
    find: code => find.get(code),
    save: (code, game, expires) => save.run(code, JSON.stringify(game), expires),
    remove: code => remove.run(code)
  }
}
