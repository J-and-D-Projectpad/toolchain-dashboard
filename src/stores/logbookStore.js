// src/stores/logbookStore.js
// Speichert automatisch einen Eintrag wenn ein Tool geöffnet wird.

import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

const STORAGE_KEY = 'toolchain-logbook'

export const useLogbookStore = defineStore('logbook', () => {

    const entries = ref([])

    // Laden
    const load = () => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY)
            if (raw) entries.value = JSON.parse(raw)
        } catch {}
    }

    // Auto-Save
    watch(entries, () => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.value))
    }, { deep: true })

    // Eintrag hinzufügen (wird aus Tool-Views aufgerufen)
    const addEntry = (toolName, docId = null) => {
        entries.value.unshift({
            id:         Date.now(),
            toolName,
            docId,
            timestamp:  new Date().toISOString(),
            reflection: ''
        })
    }

    // Reflexionstext aktualisieren
    const updateReflection = (id, text) => {
        const entry = entries.value.find(e => e.id === id)
        if (entry) entry.reflection = text
    }

    const clearAll = () => { entries.value = [] }

    load()

    return { entries, addEntry, updateReflection, clearAll }
})
