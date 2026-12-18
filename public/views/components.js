export const esc = v => String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const action = (id,label,cls='primary') => `<button type="button" class="${cls}" data-do="${id}">${label}</button>`
export const field = (label,name,max,placeholder) => `<label>${label}<input autocomplete="off" required maxlength="${max}" name="${name}" placeholder="${placeholder}"></label>`
export function panel(title,body,tag='CAÔ! • NOVA PARTIDA'){
  return `<section class="panel"><div class="eyebrow">${tag}</div><h2>${title}</h2>${body}</section>`
}
