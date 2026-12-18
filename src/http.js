import { check } from '../game.js'
import { loadAssets } from './assets.js'

const files = loadAssets()

export function createHandler(handleRoom) {
  return async (req, res) => {
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Security-Policy',"default-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Content-Type-Options','nosniff')
    const path = req.url.split('?')[0]
    if (files.has(path)) {
      const [body,type]=files.get(path)
      res.setHeader('Content-Type',type+'; charset=utf-8')
      return res.end(body)
    }
    if (path!=='/api' || req.method!=='POST' || req.headers['content-type']!=='application/json') {
      res.writeHead(404)
      return res.end()
    }
    res.setHeader('Content-Type','application/json')
    try {
      let raw=''
      req.setEncoding('utf8')
      for await (const part of req) {
        raw+=part
        check(raw.length<=5000,'Pedido muito grande.')
      }
      const input=JSON.parse(raw)
      res.end(JSON.stringify(handleRoom(input, req.socket.remoteAddress)))
    } catch(e) {
      res.writeHead(400)
      res.end(JSON.stringify({error:e.constructor===Error && !e.code ? e.message : 'Não foi possível processar o pedido.'}))
    }
  }
}
