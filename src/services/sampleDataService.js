import {
  saveDocument,
  loadDocuments,
  listStructures,
} from "./docpouchService.js";
import { pawcamSamples } from "./pawcamSampleData.js";
import { findTool, pickRole } from "../utils/toolLookup.js";

// Schreibt die Beispieldokumente nach DocPouch – jeweils an den Ort, den die
// Rollen-Zuordnung (assignments) des Tools vorgibt. Ohne eindeutige Zuordnung
// wird das Beispiel übersprungen (nichts wird geraten).
// Bereits vorhandene Dokumente (gleicher Titel am selben Ort) bleiben unberührt.
export const loadPawcamSamples = async (tools = []) => {
  const results = [];
  let structures = [];
  try {
    structures = (await listStructures()) || [];
  } catch {
    /* ohne Strukturliste: nur eindeutige Rollen */
  }

  for (const sample of pawcamSamples) {
    const tool = findTool(tools, sample.tool);
    const role = pickRole(tool, {
      roleKey: sample.role,
      structureName: sample.structure,
      structures,
    });
    if (!role) {
      console.warn(
        `⏭️ ${sample.title}: Tool "${sample.tool}" hat keine eindeutige Rollen-Zuordnung`,
      );
      results.push({
        title: sample.title,
        success: false,
        reason: "unassigned",
      });
      continue;
    }
    try {
      const existing = await loadDocuments(role.type, role.subType);
      if (existing.some((d) => d.title === sample.title)) {
        results.push({ title: sample.title, success: false, reason: "exists" });
        continue;
      }
      await saveDocument(sample.title, role.type, role.subType, sample.content);
      results.push({ title: sample.title, success: true });
      console.log(
        `✅ Uploaded: ${sample.title} → ${role.type}/${role.subType}`,
      );
    } catch (error) {
      results.push({ title: sample.title, success: false, error });
    }
  }
  return results;
};
