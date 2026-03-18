// =============================================================================
// src/services/docpouchService.js
//
// Einziger Einstiegspunkt für alle DocPouch-Operationen.
// Alle Funktionen kommen aus utils/docpouch.js – dort lebt der eine Client.
// Diese Datei existiert nur für Kompatibilität mit bestehenden Imports.
// =============================================================================

export {
    // Auth
    login,
    logout,
    isLoggedIn,

    // Dokumente
    listDocuments,
    loadDocuments,
    saveDocument,
    createDocument,
    updateDocument,
    removeDocument,
    fetchDocuments,
    deleteDocument,

    // Strukturen
    listStructures,
    createStructure,
    updateStructure,
    deleteStructure,

    // Document Types
    getTypes,
    createType,
    updateType,
    removeType,

    // JSON lokal
    exportToJSON,
    importFromJSON,

} from '../utils/docpouch.js'

// Default export: roher Client (für setupDocPouch.js und andere)
export { default } from '../utils/docpouch.js'