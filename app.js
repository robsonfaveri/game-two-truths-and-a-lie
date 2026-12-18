const $ = id => document.getElementById(id)
const params = new URLSearchParams(location.search)
const screenMode = params.has('tela')
let code = (params.get('sala')||'').trim().toUpperCase()
let state, last, busy=false, offset=0, editing=false, toastTimer
const esc = v => String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const invite = () => location.origin+'/game-two-truths-and-a-lie/?sala='+encodeURIComponent(code)
const keyName = () => 'cao:'+code
const action = (id,label,cls='primary') => `<button type="button" class="${cls}" data-do="${id}">${label}</button>`
const field = (label,name,max,placeholder) => `<label>${label}<input autocomplete="off" required maxlength="${max}" name="${name}" placeholder="${placeholder}"></label>`
function toast(msg){
  $('toast').textContent=msg
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>$('toast').textContent='',4200)
}
$('how').onclick=()=>$('rules').showModal()
function home(){
  const recent=localStorage.getItem('cao:recent')
  $('main').innerHTML=`<div class="hero"><section>
    <div class="eyebrow"><i></i> JOGO EM GRUPO &nbsp; / &nbsp; 2 A 50 PESSOAS</div>
    <h1>Duas verdades<br>e uma <em>mentira.</em></h1>
    <p>Quem tem a melhor cara de blefe? Conte três histórias e veja quem consegue descobrir a falsa.</p>
    <div class="row">${action('setup','Criar sala &nbsp; ↗')}${action('enter','Entrar com código','outline')}</div>
    ${recent && /^[A-F0-9]{10}$/.test(recent)?'<a class="recent" href="./?sala='+recent+'">Voltar à sala '+recent+' →</a>':''}
    </section>
    <div class="deck" aria-hidden="true">
    ${['A','B','C'].map((c,i)=>`<div class="card face${i}"><b>${c}</b><div class="eyes"><i></i><i></i></div><div class="mouth"></div><b>${c}</b></div>`).join('')}
    <span class="star">✳</span><span class="star small">✦</span></div></div>`
}
function panel(title,body,tag='CAÔ! • NOVA PARTIDA'){
  return `<section class="panel"><div class="eyebrow">${tag}</div><h2>${title}</h2>${body}</section>`
}
function setup(){
  $('main').innerHTML=panel('Criar uma sala',`<form id="create"><label>Tempo para votar em cada rodada<select name="seconds">
  ${[30,45,60,90].map(x=>`<option value="${x}" ${x===60?'selected':''}>${x} segundos</option>`).join('')}</select></label>
  <p>Convide a turma com antecedência. Você pode jogar ou só conduzir a partida.</p>
  <button class="primary">Criar sala →</button></form>`)
}
function enter(){
  $('main').innerHTML=panel('Entrar na sala',`<form id="enter">${field('Código da sala','code',10,'Ex. 9A7BC381FD')}<button class="primary">Entrar →</button></form>`)
}
function stories(){
  return panel('Conte suas histórias',`<p>Use frases curtas. Vamos embaralhar as três antes de mostrar ao grupo.</p>
  <form id="stories">${field('Primeira verdade','one',160,'Algo que pouca gente sabe…')}${field('Segunda verdade','two',160,'Uma história improvável, mas real…')}${field('Sua mentira','three',160,'Capriche no blefe…')}
  <button class="primary">Guardar histórias →</button> ${editing?action('cancel','Cancelar','quiet'):''}</form>`,'SEU TURNO • CADASTRO')
}
function lobby(s,me){
  if(!screenMode && !me && !s.host) return panel('Como te chamamos?',`<form id="join">${field('Seu nome','name',40,'Nome ou apelido')}<p>Use este mesmo navegador para voltar no dia da partida.</p><button class="primary">Entrar na sala →</button></form>`,'SALA '+esc(code))
  if(me && (!me.ready || editing)) return stories()
  const ready=s.players.filter(p=>p.ready).length
  const canStart=ready>=2 && ready===s.players.length
  return `<div class="grid"><section><div class="eyebrow">ANTES DA PARTIDA</div><h2>Sala de espera</h2>
  <div class="code">${esc(code)}</div>
  <div class="row">${action('copy','Copiar convite','outline')}${s.host?'<a class="outline" href="'+invite()+'&tela" target="_blank" rel="noopener">Abrir telão ↗</a>':''}</div>
  ${me?'<p>✓ Suas histórias estão guardadas, '+esc(me.name)+'.</p>'+action('edit','Substituir histórias','quiet'):''}
  ${s.host?`<p>Compartilhe só a aba do telão no Meet. Mantenha esta aba para votar e controlar o jogo.</p>
  ${!me?action('participate','Também quero jogar','outline'):''}
  <p>Ao iniciar, a lista fecha e as três frases aparecem. Você libera o cronômetro depois da leitura.</p>
  <button class="primary" data-do="start" ${canStart?'':'disabled'}>Iniciar partida</button>`:'<p>Aguardando o início da partida…</p>'}
  </section><section class="list"><h3>Prontos · ${ready}/${s.players.length}</h3>
  ${s.players.map(p=>`<div class="line"><strong>${esc(p.name)}${p.id===s.me?' (você)':''}</strong><span>${p.ready?'✓ Pronto':'Escrevendo…'}</span>${s.host && p.id!==s.me?action('remove:'+p.id,'Remover','quiet'):''}</div>`).join('')||'<p>Convide alguém para começar.</p>'}</section></div>`
}
const countLabel = (n,one,many) => n+' '+(n===1?one:many)
function ranking(s){
  const sorted=[...s.players].sort((a,b)=>b.score-a.score)
  return `<section class="list board">
    <h3>${s.phase==='end'?'Classificação final':'Parcial da partida'}</h3>
    <p>1 ponto por acerto e 1 por pessoa enganada.</p>
    <table aria-label="Classificação por pontos">
      <thead><tr><th scope="col">Jogador</th><th scope="col">Acertos</th><th scope="col">Enganados</th><th scope="col">Total</th></tr></thead>
      <tbody>${sorted.map(p=>`<tr>
        <th scope="row"><span>${sorted.findIndex(q=>p.score===q.score)+1}º</span> ${esc(p.name)}</th>
        <td>${p.hits}</td><td>${p.fooled}</td><td><strong>${p.score}</strong></td>
      </tr>`).join('')}</tbody>
    </table>
  </section>`
}
function round(s){
  const a=s.players.find(p=>p.id===s.author)
  const result=s.phase==='result'
  const self=s.author===s.me
  const reading=s.phase==='reading'
  const vote=s.phase==='vote' && s.choice===undefined && !self && s.me
  const message=reading
    ? (self?'Leia suas três frases em voz alta, sem revelar a mentira.':'Ouçam as três frases antes de votar.')
    : result?'A mentira era a '+ 'ABC'[s.lie]+'!':self?'É a sua vez de blefar!':s.choice!==undefined?'Palpite enviado. Aguarde a revelação.':!s.me?'Vote no seu dispositivo.':'Qual é a mentira? Seu voto é definitivo.'
  return `<div class="round"><div class="row between"><div class="eyebrow">RODADA ${s.round} / ${s.players.length} &nbsp; • &nbsp; ${reading?'LEITURA':s.count+'/'+(s.players.length-1)+' VOTOS'}</div>${result||reading?'':'<strong id="clock"></strong>'}</div>
  <h2>${esc(a.name)}</h2><p aria-live="polite">${message}</p>
  ${s.options.map((v,i)=>`<button class="choice c${i} ${result&&s.lie===i?'lie':''} ${s.choice===i?'picked':''}" data-do="vote:${i}" ${vote?'':'disabled'}><b>${'ABC'[i]}</b><span>${esc(v)}</span><small>${s.choice===i?'Seu voto ':''}${result?(s.lie===i?'Mentira':'Verdade')+' · '+s.totals[i]+' voto(s)':''}</small></button>`).join('')}
  ${reading ? (s.host
    ? `<div class="row between"><p>Terminou a leitura?</p>${action('openVoting','Iniciar votação · '+s.seconds+'s')}</div>`
    : '<p>Aguardando o organizador iniciar a votação.</p>') : ''}
  ${result?`<div class="row between"><p>${self?'Você ganhou '+countLabel(a.fooled,'ponto','pontos')+' nesta rodada!':s.choice===undefined?'Hora de ouvir as histórias!':s.choice===s.lie?'Acertou! +1 ponto':'Você caiu no caô!'}</p>${s.host?action('next',s.round===s.players.length?'Ver pódio →':'Próxima rodada →'):''}</div>`:''}
  ${ranking(s)}</div>`
}
function podium(s){
  const prizes=[
    ['score','🏆 Campeão da dinâmica',n=>countLabel(n,'ponto','pontos')],
    ['hits','🕵️ Sherlock Holmes',n=>countLabel(n,'acerto','acertos')],
    ['fooled','🤥 Mestre da Ilusão',n=>countLabel(n,'pessoa enganada','pessoas enganadas')],
    ['misses','🐣 Coração Puro',n=>countLabel(n,'vez que caiu no caô','vezes que caiu no caô')]
  ]
  return `<div class="eyebrow">FIM DE JOGO</div><h2>Hora dos troféus!</h2><div class="prizes">${prizes.map(([key,title,describe],i)=>{
    const tracked=s.players.every(p=>Number.isFinite(p[key]))
    const max=tracked?Math.max(...s.players.map(p=>p[key])):0
    const winners=s.players.filter(p=>p[key]===max && max>0)
    const names=winners.map(p=>esc(p.name)).join(' • ')
    const detail=tracked?describe(max):'Esta partida começou antes do registro de erros.'
    return `<section class="c${i}"><strong>${title}</strong><h3>${names||'Sem vencedor'}</h3>${detail}</section>`
  }).join('')}</div>${ranking(s)}`
}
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
  $('main').innerHTML=(s.phase==='lobby'?lobby(s,me):s.phase==='end'?podium(s):round(s))+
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
    const response=await fetch('https://cao-pages-api.reassuringcocoa32.chatgpt.site/api',{credentials:'omit',method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,key,action,...extra}),signal:AbortSignal.timeout(8000)})
    const s=await response.json()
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
  if(op==='setup') setup()
  if(op==='enter') enter()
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
if(!code) home()
else {
  $('main').textContent='Entrando na sala…'
  request('state')
  setInterval(()=>{if(code && !document.querySelector('main form') && state?.phase!=='end') request('state')},1000)
  setInterval(clock,200)
}
