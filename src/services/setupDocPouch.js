// =============================================================================
// src/services/setupDocPouch.js
// Erst-Einrichtung (nur Admins): legt ausschliesslich die reservierten
// Dashboard-Strukturen 0/0–0/3 an (Tool-Definition, Data Import Template,
// Data Import String, Documents Flow Recommendation).
//
// Bewusst NICHT mehr:
// - Tool-Strukturen an selbst berechneten type/subType-Stellen anlegen
//   (kollidierte mit den belegten Stellen im laufenden DocPouch),
// - Tool-Definitionen aus dem lokalen Katalog seeden (umging Manifest und
//   Rollen-Review des Tool Managers),
// - bestehende Strukturen per Namensvergleich migrieren.
// Tools werden im Tool Manager registriert; dort entstehen auch die
// Rollen-Zuordnungen (assignments), über die das Dashboard Dokumente findet.
// =============================================================================

import { listStructures, createStructure } from "./docpouchService.js";
import { SEED_STRUCTURES, REF_PREFIX } from "../utils/seedStructures.js";

async function seedReservedStructures() {
  let existing = [];
  try {
    existing = (await listStructures()) || [];
  } catch (e) {
    console.warn("listStructures fehlgeschlagen:", e.message);
    return [];
  }

  const all = [...existing];
  const taken = (type, subType) =>
    all.some(
      (s) =>
        Number(s.type) === Number(type) &&
        Number(s.subType) === Number(subType),
    );

  // In Array-Reihenfolge, damit __REF__-Ziele schon existieren.
  for (const seed of SEED_STRUCTURES) {
    if (all.some((e) => e.name === seed.name || e.title === seed.name))
      continue;
    if (taken(seed.type, seed.subType)) {
      console.warn(
        `Reservierte Stelle ${seed.type}/${seed.subType} ist belegt – "${seed.name}" nicht angelegt.`,
      );
      continue;
    }
    const fields = seed.fields.map((field) => {
      if (!field.items?.startsWith(REF_PREFIX)) return field;
      const refName = field.items.slice(REF_PREFIX.length);
      const target = all.find((s) => s.name === refName || s.title === refName);
      return target?._id ? { ...field, items: target._id } : field;
    });
    try {
      const created = await createStructure(
        seed.name,
        fields,
        seed.type,
        seed.subType,
        seed.description,
      );
      if (created) all.push(created);
      console.log("Struktur angelegt:", seed.name);
    } catch (e) {
      console.warn("Struktur", seed.name, "nicht angelegt:", e.message);
    }
  }
  return all;
}

export async function setupDocPouch() {
  console.log("setupDocPouch startet…");
  await seedReservedStructures();
  console.log("setupDocPouch abgeschlossen");
}
