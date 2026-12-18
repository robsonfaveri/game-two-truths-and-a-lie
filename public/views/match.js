import { action, esc } from './components.js'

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
export function round(s){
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
export function podium(s){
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
