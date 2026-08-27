// register.mjs – einmalig ausführen
// Ausführen: node register.mjs
// Voraussetzung: DocPouch läuft auf http://localhost:3030

const DOCPOUCH_URL        = 'http://localhost:3030'
const REDIRECT_URI        = 'http://localhost:5173/tc/Dashboard/'
const REDIRECT_URI_PROD   = 'https://tapassio.pantek.ch/tc/Dashboard/'
const REGISTRATION_TOKEN  = 'mein-lokales-test-token-123'

async function register() {
    // 1) Discovery abrufen um registration_endpoint zu finden
    const discovery = await fetch(`${DOCPOUCH_URL}/.well-known/openid-configuration`)
    if (!discovery.ok) throw new Error(`Discovery fehlgeschlagen: ${discovery.status}`)
    const config = await discovery.json()
    const endpoint = config.registration_endpoint || `${DOCPOUCH_URL}/oidc/register`
    console.log('registration_endpoint:', endpoint)

    // 2) Client registrieren
    const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${REGISTRATION_TOKEN}`
        },
        body: JSON.stringify({
            client_name:                'toolchain-dashboard',
            redirect_uris:              [REDIRECT_URI, REDIRECT_URI_PROD],
            post_logout_redirect_uris:  [REDIRECT_URI, REDIRECT_URI_PROD],
            grant_types:                ['authorization_code'],
            response_types:             ['code'],
            token_endpoint_auth_method: 'none',
            application_type:           'web',
        })
    })

    if (!resp.ok) {
        const body = await resp.text()
        throw new Error(`Registration fehlgeschlagen (${resp.status}): ${body}`)
    }

    const result = await resp.json()
    console.log('\n✅ Registrierung erfolgreich!')
    console.log('client_id:', result.client_id)
    console.log('\n→ Diese client_id in src/utils/docpouch.js eintragen.')
    return result
}

register().catch(e => {
    console.error('❌ Fehler:', e.message)
    process.exit(1)
})
