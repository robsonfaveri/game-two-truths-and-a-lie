import { randomBytes } from 'node:crypto'
import { act, check, create, tick, view } from '../game.js'

const lifetime = 30 * 86400000

export function createRoomService(rooms) {
  const rates = new Map()
  setInterval(() => rates.clear(), 60000).unref()

  // A leitura e a gravação permanecem síncronas para serializar os votos.
  return function handleRoom(input, ip) {
    let { code, key, action } = input
    const now = Date.now()
    let game, expires
    if (action === 'create') {
      rates.set(ip, (rates.get(ip) || 0) + 1)
      check(rates.get(ip) <= 30, 'Muitas salas criadas. Aguarde um minuto.')
      do {
        code = randomBytes(5).toString('hex').toUpperCase()
      } while (rooms.find(code))
      game = create(input.seconds)
      key = game.host
      expires = now + lifetime
      rooms.save(code, game, expires)
    } else {
      check(typeof code === 'string' && typeof key === 'string')
      const row = rooms.find(code)
      check(row && row.expires > now, 'Sala inexistente ou expirada.')
      expires = row.expires
      game = JSON.parse(row.value)
      // Uma ação inválida não deve desfazer o encerramento por tempo.
      if (tick(game, now)) rooms.save(code, game, expires)
      if (action === 'delete' && game.host === key) {
        rooms.remove(code)
        return { deleted: true }
      }
      if (action !== 'state') {
        key = act(game, key, input, now)
        rooms.save(code, game, expires)
      }
    }
    const result = { code, expires, ...view(game, key, now) }
    if (action === 'create' || action === 'join') result.key = key
    return result
  }
}
