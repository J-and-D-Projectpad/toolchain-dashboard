// Cache-Buster für externe Tool-URLs.
// Die Tools werden mit Cache-Control: max-age=86400 ausgeliefert; nach einem
// Deploy sind die alten gehashten Assets weg, aber der Browser hält noch das
// alte index.html im Cache -> leerer Tab. Ein Zeitstempel erzwingt das
// frische index.html beim Öffnen.
export const openToolUrl = (tool) => {
  const url = tool?.toolUrl || tool?.link
  if (!url || !/^https?:\/\//i.test(url)) return url
  const sep = url.includes('?') ? '&' : '?'
  return url + sep + 'cb=' + Date.now()
}
