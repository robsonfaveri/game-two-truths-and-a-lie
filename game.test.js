import test from 'node:test'
import assert from 'node:assert/strict'
import {create,act,view,tick} from './game.js'

function setup(n=3) {
  const g=create(30)
  for(let i=0;i<n;i++){
    const key=act(g,i?'':g.host,{action:'join',name:'Jogador '+i},0)
    act(g,key,{action:'stories',values:['primeira '+i,'segunda '+i,'blefe '+i]},0)
  }
  return g
}
const read=g=>act(g,g.host,{action:'next',round:g.round},0)
const openVoting=(g,key=g.host,round=g.round,now=0)=>act(g,key,{action:'openVoting',round},now)
const next=g=>{
  read(g)
  if(g.phase==='reading') openVoting(g)
}
const vote=(g,p,choice)=>act(g,p.key,{action:'vote',round:g.round,choice},1)

test('organizador joga sem acesso antecipado e telão não recebe voto pessoal',()=>{
  const g=setup()
  for (const k of [g.host,'',g.players[1].key]) {
    const json=JSON.stringify(view(g,k,0))
    assert.doesNotMatch(json,/blefe|primeira|segunda/)
    for (const p of g.players) assert.ok(!json.includes(p.key))
  }
  next(g)
  const host=view(g,g.host,0)
  assert.equal(host.options.length,3)
  assert.equal(host.lie,undefined)
  const a=g.players.find(p=>p.id===host.author)
  const p=g.players.find(p=>p!==a)
  assert.throws(()=>vote(g,a,0))
  assert.throws(()=>vote(g,{key:''},0))
  assert.throws(()=>vote(g,p,3))
  vote(g,p,0)
  assert.throws(()=>vote(g,p,2))
  assert.equal(view(g,'',1).choice,undefined)
  assert.equal(view(g,p.key,1).choice,0)
  assert.equal(view(g,g.host,1).totals,undefined)
  assert.throws(()=>next(g))
  assert.throws(()=>act(g,g.host,{action:'join',name:'Intruso'},1))
})

test('tempo esgotado, abstenção, rodada antiga e apuração idempotente',()=>{
  const g=setup()
  next(g)
  const [a,b]=g.order.map(id=>g.players.find(p=>p.id===id))
  vote(g,b,(a.options.indexOf(a.lie)+1)%3)
  assert.equal(tick(g,29999),false)
  assert.equal(tick(g,30000),true)
  assert.equal(tick(g,30001),false)
  assert.equal(a.fooled,1)
  assert.equal(b.misses,1)
  assert.equal(g.players.reduce((n,p)=>n+p.misses,0),1)
  assert.equal(view(g,'',30001).players.find(p=>p.id===a.id).score,1)
  next(g)
  assert.throws(()=>act(g,a.key,{action:'vote',round:1,choice:0},1))
})

test('14 participantes, uma vez por pessoa, pontuação e classificação',()=>{
  const g=setup(14)
  const seen=new Set()
  for(let i=0;i<14;i++){
    next(g)
    const a=g.players.find(p=>p.id===view(g,'',0).author)
    seen.add(a.id)
    const lie=a.options.indexOf(a.lie)
    for(const p of g.players) if(a!==p) vote(g,p,i===0?(lie+1)%3:lie)
    assert.equal(g.phase,'result')
    assert.equal(view(g,'',1).totals[lie],i===0?0:13)
  }
  next(g)
  assert.equal(seen.size,14)
  assert.equal(g.phase,'end')
  assert.deepEqual(view(g,'',2).players.map(p=>p.score).sort((a,b)=>b-a),[26,...Array(13).fill(12)])
})

test('permissões, nomes duplicados e cadastro incompleto',()=>{
  const g=setup(2)
  assert.throws(()=>act(g,'',{action:'next',round:0},0))
  assert.throws(()=>act(g,'',{action:'join',name:' jogador  0 '},0))
  const key=act(g,'',{action:'join',name:'Teste'},0)
  assert.throws(()=>act(g,key,{action:'stories',values:['A','a','b']},0))
  assert.throws(()=>next(g))
  assert.throws(()=>act(g,key,{action:'remove',id:g.players[0].id},0))
  act(g,g.host,{action:'remove',id:g.players[2].id},0)
  next(g)
})

test('leitura sem prazo, sem votos e sem reinício por clique duplo',()=>{
  const g=setup()
  read(g)
  const later=3600000
  const guest=g.players[1]
  assert.equal(tick(g,later),false)
  for(const key of ['',guest.key,g.host]){
    const s=view(g,key,later)
    assert.equal(s.phase,'reading')
    assert.equal(s.until,undefined)
    assert.equal(s.options.length,3)
    assert.equal(s.lie,undefined)
  }
  assert.throws(()=>vote(g,g.players.find(p=>p.id!==g.order[0]),1))
  assert.throws(()=>openVoting(g,guest.key))
  assert.throws(()=>openVoting(g,''))
  assert.throws(()=>read(g))
  openVoting(g,g.host,1,later)
  assert.throws(()=>openVoting(g,g.host,1,later+1000))
  assert.equal(g.until,later+30000)
  tick(g,g.until)
  read(g)
  assert.throws(()=>openVoting(g,g.host,1,later+40000))
  assert.equal(view(g,g.host,later+40000).until,undefined)
  assert.equal(g.phase,'reading')
})

test('distribui a mentira de forma equilibrada para 2 a 50 jogadores, inclusive com cadastros antigos',()=>{
  for(let n=2;n<=50;n++){
    const g=setup(n)
    for(const p of g.players) p.options.reverse()
    read(g)
    const positions=g.order.map(id=>{
      const p=g.players.find(person=>person.id===id)
      const i=g.players.indexOf(p)
      assert.deepEqual([...p.options].sort(),['blefe '+i,'primeira '+i,'segunda '+i])
      return p.options.indexOf(p.lie)
    })
    const counts=[0,1,2].map(k=>positions.filter(x=>x===k).length)
    assert.ok(Math.max(...counts)-Math.min(...counts)<=1)
    assert.ok(!positions.some((x,i)=>x===positions[i-1] && x===positions[i-2]))
  }
})

test('a mesma ordem sobrevive a recarregamento, leitura, votação e revelação',()=>{
  const g=setup(14)
  for(let i=0;i<14;i++){
    read(g)
    const {options,author}=view(g,'',0)
    const lie=options.findIndex(s=>s.startsWith('blefe '))
    openVoting(g)
    for(const p of g.players){
      const v=view(JSON.parse(JSON.stringify(g)),p.key,0)
      assert.deepEqual(v.options,options)
      assert.equal(v.lie,undefined)
    }
    for(const p of g.players) if(p.id!==author) vote(g,p,lie)
    const result=view(g,'',2)
    assert.deepEqual(result.options,options)
    assert.equal(result.lie,lie)
    assert.equal(result.totals[lie],13)
  }
})

test('cada acerto e cada pessoa enganada valem um ponto, sem bônus',()=>{
  const g=setup(14)
  assert.ok(view(g,'',0).players.every(p=>p.score===0))
  const pairs=[[12,4],[10,10],[5,13],[13,0],[0,13],[13,13]]
  pairs.forEach(([hits,fooled],i)=>Object.assign(g.players[i],{hits,fooled}))
  assert.deepEqual(view(g,'',0).players.slice(0,6).map(p=>p.score),[16,20,18,13,13,26])
})

test('Coração Puro registra apenas palpites incorretos, inclusive em salas de espera antigas',()=>{
  const g=setup(4)
  g.players.forEach(p=>{delete p.misses})
  for(let i=0;i<4;i++){
    next(g)
    const a=g.players.find(p=>p.id===g.order[i])
    const lie=a.options.indexOf(a.lie)
    for(const [j,p] of g.players.entries()){
      if(p===a || j===3) continue
      vote(g,p,j<2?(lie+1)%3:lie)
    }
    tick(g,31000)
  }
  next(g)
  const players=view(g,'',32000).players
  assert.deepEqual(players.map(p=>p.misses),[3,3,0,0])
  assert.deepEqual(players.map(p=>p.hits),[0,0,3,0])
  assert.deepEqual(players.map(p=>p.fooled),[1,1,2,2])
})

test('a cada revelação, cada voto vale um ponto para o autor ou para quem acertou',()=>{
  const g=setup(4)
  for(let i=0;i<4;i++){
    next(g)
    const a=g.players.find(p=>p.id===g.order[i])
    const [right,wrong,absent]=g.players.filter(p=>p!==a)
    const previous=view(g,'',0).players
    const lie=a.options.indexOf(a.lie)
    vote(g,right,lie)
    vote(g,wrong,(lie+1)%3)
    assert.deepEqual(view(g,'',2).players,previous)
    tick(g,30000)
    for(const p of view(g,'',30000).players){
      const gain=p.score-previous.find(q=>q.id===p.id).score
      assert.equal(gain,[wrong.id,absent.id].includes(p.id)?0:1)
      assert.equal(p.score,p.hits+p.fooled)
    }
  }
})
