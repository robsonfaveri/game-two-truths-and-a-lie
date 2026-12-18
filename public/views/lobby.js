import { action, esc, field, panel } from './components.js'

function stories(editing){
  return panel('Conte suas histórias',`<p>Use frases curtas. Vamos embaralhar as três antes de mostrar ao grupo.</p>
  <form id="stories">${field('Primeira verdade','one',160,'Algo que pouca gente sabe…')}${field('Segunda verdade','two',160,'Uma história improvável, mas real…')}${field('Sua mentira','three',160,'Capriche no blefe…')}
  <button class="primary">Guardar histórias →</button> ${editing?action('cancel','Cancelar','quiet'):''}</form>`,'SEU TURNO • CADASTRO')
}
export function lobby(s, me, { screenMode, editing, code, invite }){
  if(!screenMode && !me && !s.host) return panel('Como te chamamos?',`<form id="join">${field('Seu nome','name',40,'Nome ou apelido')}<p>Use este mesmo navegador para voltar no dia da partida.</p><button class="primary">Entrar na sala →</button></form>`,'SALA '+esc(code))
  if(me && (!me.ready || editing)) return stories(editing)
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
