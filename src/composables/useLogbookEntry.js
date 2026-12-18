// src/composables/useLogbookEntry.js
// Schreibt beim Öffnen einer Tool-Seite einen Logbuch-Eintrag.
// Der Tool-Name kommt dynamisch aus dem toolsStore (DocPouch), nicht aus
// einer festen Liste.

import { onMounted } from "vue";
import { useRoute } from "vue-router";
import { useLogbookStore } from "../stores/logbookStore.js";
import { useToolsStore } from "../stores/toolsStore.js";
import { findTool } from "../utils/toolLookup.js";

// resolveName (optional): Funktion, die den Tool-Namen liefert – z.B. wenn
// der Aufrufer das Tool selbst schon aufgelöst hat. Wird erst NACH dem
// Mounten abgefragt, deshalb darf sie asynchron befüllte Werte lesen.
export function useLogbookEntry(resolveName) {
  const route = useRoute();
  const logbook = useLogbookStore();
  const toolsStore = useToolsStore();

  onMounted(async () => {
    // Kurz warten, damit der Aufrufer sein Tool auflösen kann.
    await Promise.resolve();
    if (!toolsStore.tools.length) {
      try {
        await toolsStore.loadTools();
      } catch {
        /* Logbuch ist optional */
      }
    }
    const fromCaller = typeof resolveName === "function" ? resolveName() : null;
    const tool =
      findTool(toolsStore.tools, route.params?.toolKey) ||
      toolsStore.tools.find((t) => t.link === route.path) ||
      null;
    const toolName = fromCaller ?? tool?.name ?? route.name ?? "Unknown";
    logbook.addEntry(toolName, route.query.docId ?? null);
  });
}
