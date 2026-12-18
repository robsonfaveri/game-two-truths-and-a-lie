import { sendAction } from './api.js'
import { action, esc, field, panel } from './views/components.js'
import { home, setup, enter } from './views/home.js'
import { lobby } from './views/lobby.js'
import { round, podium } from './views/match.js'

const $ = id => document.getElementById(id)
const params = new URLSearchParams(location.search)
const screenMode = params.has('tela')
let code = (params.get('sala')||'').trim().toUpperCase()
let state, last, busy=false, offset=0, editing=false, toastTimer
const invite = () => location.origin+'/game-two-truths-and-a-lie/?sala='+encodeURIComponent(code)
const keyName = () => 'cao:'+code
function toast(msg){
  $('toast').textContent=msg
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>$('toast').textContent='',4200)
}
$('how').onclick=()=>$('rules').showModal()

function clock(){
  if($('clock')) $('clock').textContent=Math.max(0,Math.ceil((state.until-Date.now()-offset)/1000))+'s'
}
function show(s){
  state=s
  offset=s.now-Date.now()
  const sig=JSON.stringify({...s,now:0,key:0})
  if(sig===last) return
  last=sig
  $('room').textContent=(screenMode?'TELÃO · ':'SALA ')+code
  const me=s.players.find(p=>p.id===s.me)
  $('main').innerHTML=(s.phase==='lobby'?lobby(s, me, { screenMode, editing, code, invite }):s.phase==='end'?podium(s):round(s))+
    (s.host?'<footer>'+action('delete','Excluir sala e dados','quiet')+'</footer>':'')
  clock()
}
async function request(action,extra={}){
  if(busy && action==='state') return
  while(busy) await busy
  let release
  busy=new Promise(resolve=>{release=resolve})
  try{
    const key=screenMode?'':localStorage.getItem(keyName())||''
    const s = await sendAction(code, key, action, extra)
    if(s.error){
      if(s.error==='Sala inexistente ou expirada.') {
        if(localStorage.getItem('cao:recent')===code) localStorage.removeItem('cao:recent')
        localStorage.removeItem(keyName())
        state=null
      }
      if(!state && code){
        $('main').innerHTML=panel('Confira o convite','<p>'+esc(s.error)+'</p><a href="./">Voltar ao início</a>')
        code=''
      }
      return toast(s.error)
    }
    if(s.deleted){
      localStorage.removeItem(keyName())
      localStorage.removeItem('cao:recent')
      return location.replace('./')
    }
    if(s.key){
      code=s.code
      localStorage.setItem(keyName(),s.key)
      localStorage.setItem('cao:recent',code)
      history.replaceState(null,'',invite())
    }
    if(action==='stories') editing=false
    if(action!=='state') last=null
    show(s)
  }catch{toast('Conexão interrompida. Confira a internet e tente novamente.')}
  finally{busy=false;release()}
}
$('main').onsubmit=e=>{
  e.preventDefault()
  const {id}=e.target
  const d=Object.fromEntries(new FormData(e.target))
  if(id==='enter') return location.assign('./?sala='+encodeURIComponent(d.code.trim().toUpperCase()))
  if(id==='create') return request(id,{seconds:Number(d.seconds)})
  if(id==='join') return request(id,{name:d.name})
  if(id==='stories') return request(id,{values:[d.one,d.two,d.three]})
}
$('main').onclick=async e=>{
  const a=e.target.closest('[data-do]')?.dataset.do
  if(!a) return
  const [op,id]=a.split(':')
  if(op==='setup') $('main').innerHTML = setup()
  if(op==='enter') $('main').innerHTML = enter()
  if(op==='copy'){
    try{await navigator.clipboard.writeText(invite());toast('Link da sala copiado!')}
    catch{prompt('Copie o convite',invite())}
  }
  if(op==='participate') $('main').innerHTML=panel('Entre como jogador',`<form id="join">${field('Seu nome','name',40,'Nome ou apelido')}<button class="primary">Continuar →</button></form>`)
  if(op==='edit'||op==='cancel'){editing=op==='edit';last=null;show(state)}
  if(op==='start' && !confirm('Fechar inscrições e começar a leitura?'+(!state.me?' Você ficará apenas como organizador.':''))) return
  if(op==='start'||op==='next') request('next',{round:state.round})
  if(op==='openVoting') request('openVoting',{round:state.round})
  if(op==='vote') request('vote',{choice:Number(id),round:state.round})
  if(op==='remove' && confirm('Remover esta pessoa e suas histórias?')) request('remove',{id})
  if(op==='delete' && confirm('Excluir definitivamente a sala, os votos e todas as histórias?')) request('delete')
}
if(screenMode) document.querySelector('.brand').removeAttribute('href')
if(!code) $('main').innerHTML = home(localStorage.getItem('cao:recent'))
else {
  $('main').textContent='Entrando na sala…'
  request('state')
  setInterval(()=>{if(code && !document.querySelector('main form') && state?.phase!=='end') request('state')},1000)
  setInterval(clock,200)
}
