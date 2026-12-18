import { randomBytes, randomInt } from 'node:crypto'

export const token = () => randomBytes(24).toString('hex')
export function check(ok, message = 'Ação indisponível nesta etapa.') {
  if (!ok) throw new Error(message)
}
function shuffle(values) {
  const a = [...values]
  for (let i = a.length - 1; i; i--) {
    const j = randomInt(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
// Distribui as posições por partida, sem associar a sobra a uma letra fixa.
function liePositions(size) {
  const letters = shuffle([0, 1, 2])
  const bag = Array.from({length:size}, (_, i) => letters[i % 3])
  // Rejeitar sequências longas sem impor um ciclo A/B/C.
  for (let attempt = 0; attempt < 64; attempt++) {
    const positions = shuffle(bag)
    if (!positions.some((x,i) => x === positions[i-1] && x === positions[i-2])) return positions
  }
  // Limita o trabalho em salas grandes. Cada trio contém três letras distintas.
  const fallback = []
  for (let i = 0; i < size; i += 3) fallback.push(...shuffle(bag.slice(i,i+3)))
  return fallback
}

function prepareRounds(g) {
  const players = shuffle(g.players)
  const positions = liePositions(players.length)
  g.order = players.map(p => p.id)
  players.forEach((p,i) => {
    // Identifica a mentira pelo texto para aceitar cadastros da versão anterior.
    const options = shuffle(p.options.filter(text => text !== p.lie))
    options.splice(positions[i], 0, p.lie)
    p.options = options
    p.misses = 0
  })
}

export function create(seconds) {
  check([30, 45, 60, 90].includes(seconds), 'Escolha o tempo de votação.')
  return { host: token(), phase: 'lobby', seconds, players: [], round: 0, order: [] }
}
const author = g => g.players.find(p => p.id === g.order[g.round - 1])
const player = (g, key) => g.players.find(p => p.key === key)
const normalize = s => s.normalize('NFC').toLocaleLowerCase('pt-BR')
function clean(s, max) {
  check(typeof s === 'string' && s.trim() && s.length <= max, 'Confira os campos e seus tamanhos.')
  return s.trim().replace(/\s+/g, ' ')
}

// A transição só ocorre uma vez, mesmo com várias consultas simultâneas.
export function tick(g, now) {
  if (g.phase !== 'vote' || (now < g.until && Object.keys(g.votes).length < g.players.length - 1)) return false
  g.phase = 'result'
  const a = author(g)
  const lie = a.options.indexOf(a.lie)
  // Só votos enviados contam. Salas antigas não registravam quem errou.
  for (const [id, choice] of Object.entries(g.votes)) {
    const voter = g.players.find(p => p.id === id)
    if (choice === lie) voter.hits++
    else {
      a.fooled++
      if (voter.misses !== undefined) voter.misses++
    }
  }
  return true
}

export function act(g, key, input, now) {
  const { action } = input
  const me = player(g, key)
  if (action === 'join') {
    check(g.phase === 'lobby' && !me && g.players.length < 50, 'Inscrições encerradas ou dispositivo já inscrito.')
    const name = clean(input.name, 40)
    check(!g.players.some(p => normalize(p.name) === normalize(name)), 'Esse nome já está em uso. Use um sobrenome ou volte ao navegador do cadastro.')
    const next = key === g.host ? key : token()
    g.players.push({ key: next, id: token().slice(0,12), name, hits: 0, fooled: 0, misses: 0 })
    return next
  }
  if (action === 'stories') {
    check(g.phase === 'lobby' && me)
    check(Array.isArray(input.values) && input.values.length === 3)
    const v = input.values.map(x => clean(x, 160))
    check(new Set(v.map(normalize)).size === 3, 'Escreva três frases diferentes.')
    me.options = v
    me.lie = v[2]
  } else if (action === 'vote') {
    check(g.phase === 'vote' && input.round === g.round && now < g.until, 'Votação encerrada.')
    check(me && me !== author(g) && !Object.hasOwn(g.votes, me.id), 'Você não pode votar nesta rodada.')
    check([0, 1, 2].includes(input.choice))
    g.votes[me.id] = input.choice
    tick(g, now)
  } else {
    check(key === g.host, 'Apenas o organizador pode fazer isso.')
    if (action === 'remove') {
      check(g.phase === 'lobby' && input.id !== me?.id)
      g.players = g.players.filter(p => p.id !== input.id)
    } else if (action === 'openVoting') {
      check(g.phase === 'reading' && input.round === g.round, 'A leitura desta rodada já terminou.')
      g.until = now + g.seconds * 1000
      g.phase = 'vote'
    } else if (action === 'next') {
      check(input.round === g.round && ['lobby','result'].includes(g.phase))
      if (!g.round) {
        check(g.players.length >= 2 && g.players.every(p => p.options), 'Precisamos de pelo menos duas pessoas e todas devem estar prontas.')
        prepareRounds(g)
      }
      if (g.round === g.players.length) {
        g.phase = 'end'
      } else {
        g.phase = 'reading'
        g.round++
        delete g.until
        g.votes = {}
      }
    } else check(false)
  }
  return key
}

// Lista explícita dos campos visíveis. Nem o organizador recebe as histórias futuras.
export function view(g, key, now) {
  const me = player(g, key)
  // O denominador é fixo durante a partida. Cada habilidade vale até 50.
  const opportunities = Math.max(1, g.players.length - 1)
  const v = { phase:g.phase, seconds:g.seconds, round:g.round, now, host:key === g.host,
    me:me?.id, players:g.players.map(p=>({id:p.id,name:p.name,ready:!!p.options,
      hits:p.hits,fooled:p.fooled,misses:p.misses,
      score:Math.round(5000 * (p.hits + p.fooled) / opportunities) / 100})) }
  if (['reading','vote','result'].includes(g.phase)) {
    const a = author(g)
    const votes = Object.values(g.votes)
    Object.assign(v, { author:a.id, options:a.options, until:g.until, count:votes.length, choice:g.votes[me?.id] })
    if (g.phase === 'result') {
      v.lie = a.options.indexOf(a.lie)
      v.totals = [0,1,2].map(i=>votes.filter(x=>x===i).length)
    }
  }
  return v
}
