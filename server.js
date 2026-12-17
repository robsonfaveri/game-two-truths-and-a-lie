import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { act, check, create, tick, view } from './game.js'

const folder = process.env.DATA_DIR || './data'
mkdirSync(folder, {recursive:true,mode:0o700})
const db = new DatabaseSync(folder+'/rooms.sqlite')
db.exec('CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, value TEXT, expires INTEGER)')
const find = db.prepare('SELECT * FROM rooms WHERE code=?')
const save = db.prepare('INSERT OR REPLACE INTO rooms VALUES (?,?,?)')
function purge(){ db.prepare('DELETE FROM rooms WHERE expires<=?').run(Date.now()) }
purge()
setInterval(purge, 3600000).unref()
const files = new Map(['index.html','app.js','style.css'].map((f,i)=>[
  i ? '/'+f : '/', [readFileSync('./public/'+f), ['text/html','text/javascript','text/css'][i]]
]))
const rates = new Map()
setInterval(()=>rates.clear(),60000).unref()
const server = createServer(async (req,res)=>{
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
    let {code,key,action}=input
    const now=Date.now()
    let g,expires
    if(action==='create') {
      const ip=req.socket.remoteAddress
      rates.set(ip,(rates.get(ip)||0)+1)
      check(rates.get(ip)<=30,'Muitas salas criadas. Aguarde um minuto.')
      do {code=randomBytes(5).toString('hex').toUpperCase()} while(find.get(code))
      g=create(input.seconds)
      key=g.host
      expires=now+30*86400000
      save.run(code,JSON.stringify(g),expires)
    } else {
      check(typeof code==='string' && typeof key==='string')
      const row=find.get(code)
      check(row && row.expires>now,'Sala inexistente ou expirada.')
      expires=row.expires
      g=JSON.parse(row.value)
      if(tick(g,now)) save.run(code,JSON.stringify(g),expires)
      if(action==='delete' && g.host===key) {
        db.prepare('DELETE FROM rooms WHERE code=?').run(code)
        return res.end('{"deleted":true}')
      }
      if(action!=='state') {
        key=act(g,key,input,now)
        save.run(code,JSON.stringify(g),expires)
      }
    }
    res.end(JSON.stringify({code,expires,...view(g,key,now),...(['create','join'].includes(action)?{key}:{})}))
  } catch(e) {
    res.writeHead(400)
    res.end(JSON.stringify({error:e.constructor===Error && !e.code ? e.message : 'Não foi possível processar o pedido.'}))
  }
}).listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('Jogo disponível na porta',server.address().port))
