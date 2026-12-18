import { action, field, panel } from './components.js'

export function home(recent){
  return `<div class="hero"><section>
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
export function setup(){
  return panel('Criar uma sala',`<form id="create"><label>Tempo para votar em cada rodada<select name="seconds">
  ${[30,45,60,90].map(x=>`<option value="${x}" ${x===60?'selected':''}>${x} segundos</option>`).join('')}</select></label>
  <p>Convide a turma com antecedência. Você pode jogar ou só conduzir a partida.</p>
  <button class="primary">Criar sala →</button></form>`)
}
export function enter(){
  return panel('Entrar na sala',`<form id="enter">${field('Código da sala','code',10,'Ex. 9A7BC381FD')}<button class="primary">Entrar →</button></form>`)
}
