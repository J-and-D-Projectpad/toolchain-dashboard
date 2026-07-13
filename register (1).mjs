// register.mjs – kein docpouch-client Import, nur fetch
// Ausführen: node register.mjs

const DOCPOUCH_URL       = 'http://localhost:3030'
const REDIRECT_URI_DEV   = 'http://localhost:5173/Dashboard/'
const REDIRECT_URI_PROD  = 'https://tapassio.pantek.ch/Dashboard/'
const REGISTRATION_TOKEN = 'local-registration-token-change-me'  // muss mit docker-compose.yml übereinstimmen

const resp = await fetch(`${DOCPOUCH_URL}/oidc/reg`, {
    method: 'POST',
    headers: {
        'Content-Type':  'application/json',
        'Authorization': `Bearer ${REGISTRATION_TOKEN}`
    },
    body: JSON.stringify({
        client_name:                'ToolChain-Dashboard',
        redirect_uris:              [REDIRECT_URI_DEV, REDIRECT_URI_PROD],
        post_logout_redirect_uris:  [REDIRECT_URI_DEV, REDIRECT_URI_PROD],
        grant_types:                ['authorization_code'],
        response_types:             ['code'],
        token_endpoint_auth_method: 'none',
        application_type:           'web',
    })
})

const data = await resp.json()

if (!resp.ok) {
    console.error('❌ Fehler:', resp.status, data)
    process.exit(1)
}

console.log('\n✅ Registrierung erfolgreich!')
console.log('client_id:', data.client_id)
console.log('\n→ Diese client_id in src/utils/docpouch.js eintragen:')
console.log(`   clientId: '${data.client_id}',`)
