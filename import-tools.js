// =============================================================================
// Import Script: Management Tools → DocPouch
// Datei: import-tools.js  (im Projekt-Root, NICHT in src/)
//
// Ausführen:  node import-tools.js
// Vorher:     npm install docpouch-client node-fetch
// =============================================================================

import DocPouchClient from 'docpouch-client'
import { readFileSync } from 'fs'

// --- Konfiguration -----------------------------------------------------------
const SERVER   = process.env.DOCPOUCH_SERVER ?? 'https://docpouch.pantek.app'
const PORT     = 443
const USERNAME = process.env.DOCPOUCH_USER ?? 'admin'
const PASSWORD = process.env.DOCPOUCH_PASSWORD // Zugangsdaten über ENV bereitstellen
const JSON_FILE = './management-tools.json'
// -----------------------------------------------------------------------------

if (!PASSWORD) {
    console.error('❌ DOCPOUCH_PASSWORD nicht gesetzt (Umgebungsvariable)')
    process.exit(1)
}

const client = new DocPouchClient(SERVER, PORT)

async function run() {
    // 1. Login
    console.log('🔐 Login...')
    await client.login(USERNAME, PASSWORD)
    console.log('   ✅ Eingeloggt\n')

    // 2. JSON laden
    const raw = readFileSync(JSON_FILE, 'utf-8')
    const { tools } = JSON.parse(raw)
    console.log(`📦 ${tools.length} Tools gefunden\n`)

    // 3. Bestehende Tool-Dokumente laden (um Duplikate zu vermeiden)
    const existing = await client.listDocuments()
    const existingTitles = existing
        .filter(d => d.type === 'tool')
        .map(d => d.title)

    // 4. Tools hochladen
    for (const tool of tools) {
        if (existingTitles.includes(tool.title)) {
            console.log(`   ⏭️  Übersprungen (existiert bereits): ${tool.title}`)
            continue
        }
        await client.createDocument(tool)
        console.log(`   ✅ Hochgeladen: ${tool.title}`)
    }

    console.log('\n🎉 Fertig!')
}

run().catch(err => {
    console.error('❌ Fehler:', err.message)
    process.exit(1)
})