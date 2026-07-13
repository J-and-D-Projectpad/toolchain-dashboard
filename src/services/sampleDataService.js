import { saveDocument, loadDocuments } from './docpouchService.js'
import { pawcamSamples } from './pawcamSampleData.js'

export const loadPawcamSamples = async () => {
    const results = []

    for (const sample of pawcamSamples) {
        try {
            // Prüfen ob bereits vorhanden
            const existing = await loadDocuments(sample.type, sample.subType)
            if (existing.length > 0) {
                console.log(`⏭️ Bereits vorhanden: ${sample.title}`)
                results.push({ title: sample.title, success: false, reason: 'exists' })
                continue
            }
            await saveDocument(sample.title, sample.type, sample.subType, sample.content)
            results.push({ title: sample.title, success: true })
            console.log(`✅ Uploaded: ${sample.title}`)
        } catch (error) {
            results.push({ title: sample.title, success: false, error })
        }
    }
    return results
}