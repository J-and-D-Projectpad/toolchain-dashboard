// Cache-Buster für externe Tool-URLs.
// Die Tools werden mit Cache-Control: max-age=86400 ausgeliefert; nach einem
// Deploy sind die alten gehashten Assets weg, aber der Browser hält noch das
// alte index.html im Cache -> leerer Tab. Ein Zeitstempel erzwingt das
// frische index.html beim Öffnen.
import { canonicalToolUrl } from "./toolBase.js";
export const openToolUrl = (tool) => {
  let url = canonicalToolUrl(tool?.toolUrl || tool?.link);
  if (!url || !/^https?:\/\//i.test(url)) return url;
  // Deploy-Migration: Registrierungen mit altem /Tools/<Tool>/ auf /tc/<Tool>/ umbiegen
  url = url.replace("/Tools/", "/tc/");
  const sep = url.includes("?") ? "&" : "?";
  return url + sep + "cb=" + Date.now();
};
