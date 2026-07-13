// register.mjs – einmalig ausführen
// Ausführen: node register.mjs
// Voraussetzung: DocPouch läuft auf http://localhost:3030

import DocPouchClient from 'docpouch-client'

const DOCPOUCH_URL        = 'http://localhost:3030'
const REDIRECT_URI        = 'http://localhost:5173/Dashboard/'  // Vite Dev
const REDIRECT_URI_PROD   = 'https://tapassio.pantek.ch/Dashboard/'
const REGISTRATION_TOKEN  = 'local-registration-token-change-me'  // aus docker-compose.yml

const client = new DocPouchClient(DOCPOUCH_URL)

const result = await client.registerOidcClient({
    client_name:                  'ToolChain-Dashboard',
    redirect_uris:                [REDIRECT_URI, REDIRECT_URI_PROD],
    post_logout_redirect_uris:    [REDIRECT_URI, REDIRECT_URI_PROD],
    grant_types:                  ['authorization_code'],
    response_types:               ['code'],
    token_endpoint_auth_method:   'none',  // PKCE
    application_type:             'web',
}, REGISTRATION_TOKEN)

console.log('\n✅ Registrierung erfolgreich!')
console.log('client_id:', result.client_id)
console.log('\n→ Diese client_id in src/utils/docpouch.js eintragen.')
