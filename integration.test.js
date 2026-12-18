import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

test('HTTP: reconexão, 14 sessões, telão, voto simultâneo e exclusão', async t=>{
  const folder=mkdtempSync(join(tmpdir(),'cao-'))
  let server,base
  async function stop(){
    if(server && server.exitCode===null && !server.signalCode){
      const exit=once(server,'exit')
      server.kill()
      await exit
    }
  }
  t.after(async()=>{await stop();rmSync(folder,{recursive:true,force:true})})
  async function start(){
    server=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0',DATA_DIR:folder},stdio:['ignore','pipe','inherit']})
    const [out]=await once(server.stdout,'data')
    base='http://127.0.0.1:'+String(out).trim().split(' ').at(-1)
  }
  await start()
  let code
  async function api(action,key='',data={},status=200){
    const res=await fetch(base+'/api',{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({action,key,code,...data})})
    assert.equal(res.status,status)
    return res.json()
  }
  for(const file of ['/','/app.js','/style.css']) assert.equal((await fetch(base+file)).status,200)
  const host=await api('create','',{seconds:60})
  code=host.code
  const players=await Promise.all(Array.from({length:14},async(_,i)=>{
    const p=await api('join',i?'':host.key,{name:'Pessoa '+i})
    await api('stories',p.key,{values:['T1 '+i,'T2 '+i,'F '+i]})
    return p
  }))
  await stop()
  await start()
  const lobby=await api('state',host.key)
  assert.equal(lobby.players.filter(p=>p.ready).length,14)
  assert.equal(lobby.host,true)
  assert.ok(!JSON.stringify(lobby).includes('T1'))
  await api('delete',players[1].key,{},400)
  for(let round=0;round<14;round++){
    const reading=await api('next',host.key,{round})
    assert.equal(reading.phase,'reading')
    assert.equal(reading.until,undefined)
    assert.deepEqual((await api('state')).options,reading.options)
    const s=await api('openVoting',host.key,{round:reading.round})
    assert.deepEqual(s.options,reading.options)
    assert.equal(s.phase,'vote')
    const tv=await api('state')
    assert.equal(tv.host,false)
    assert.equal(tv.me,undefined)
    assert.equal(tv.lie,undefined)
    assert.deepEqual(tv.options,s.options)
    const choice=tv.options.findIndex(x=>x.startsWith('F '))
    await Promise.all(players.filter(p=>p.me!==tv.author).map(p=>api('vote',p.key,{choice,round:s.round})))
    const result=await api('state')
    assert.equal(result.phase,'result')
    assert.equal(result.lie,choice)
    assert.equal(result.totals[choice],13)
  }
  const end=await api('next',host.key,{round:14})
  assert.ok(end.players.every(p=>p.score===50 && p.hits===13 && p.misses===0 && p.fooled===0))
  await api('delete',host.key)
  await api('state','',{},400)
})
