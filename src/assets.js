import { readFileSync } from 'node:fs'

// Apenas os arquivos públicos listados aqui podem ser servidos.
export function loadAssets() {
  const assets = new Map()
  function add(file, type) {
    const path = file === 'index.html' ? '/' : '/' + file
    assets.set(path, [readFileSync(new URL('../public/' + file, import.meta.url), 'utf8'), type])
  }
  add('index.html', 'text/html')
  add('style.css', 'text/css')
  for (const file of ['app', 'api', 'views/components', 'views/home', 'views/lobby', 'views/match']) {
    add(file + '.js', 'text/javascript')
  }
  return assets
}
