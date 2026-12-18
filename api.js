export async function sendAction(code, key, action, extra) {
  const response = await fetch('https://cao-pages-api.reassuringcocoa32.chatgpt.site/api', {
    credentials: 'omit',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, key, action, ...extra }),
    signal: AbortSignal.timeout(8000)
  })
  return response.json()
}
