import { createServer } from 'node:http'
import { createHandler } from './src/http.js'
import { createRoomService } from './src/rooms.js'
import { openRooms } from './src/sqlite.js'

const rooms = openRooms(process.env.DATA_DIR || './data')
const server = createServer(createHandler(createRoomService(rooms)))
server.listen(Number(process.env.PORT || 3000), '0.0.0.0', () => {
  console.log('Jogo disponível na porta', server.address().port)
})
