import { defineStore } from "pinia";
import { ref, computed, watch } from "vue";
import {
  loadDocuments,
  saveDocument,
  updateDocument,
  removeDocument,
} from "../services/docpouchService.js";
import exampleCase from "../config/example-case.json";

const STORAGE_KEY = "toolchain-cases";
const CASE_DOC_TYPE = 98;
const CASE_DOC_SUBTYPE = 0;

// Standard-Case kommt aus der Beispiel-Konfiguration (keine Namen im Code).
const DEFAULT_CASE = {
  id: exampleCase.case?.id || "default",
  name: exampleCase.case?.name || "Default",
  description: exampleCase.case?.description || "",
  docId: null,
};

function saveToStorage(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {}
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const useCaseStore = defineStore("cases", () => {
  const cases = ref([]);
  const activeCaseId = ref(
    localStorage.getItem("activeCaseId") || DEFAULT_CASE.id,
  );
  const loading = ref(false);
  const error = ref(null);

  const activeCase = computed(
    () =>
      cases.value.find((c) => c.id === activeCaseId.value) ||
      cases.value[0] ||
      null,
  );

  watch(activeCaseId, (id) => {
    if (id) localStorage.setItem("activeCaseId", id);
    else localStorage.removeItem("activeCaseId");
  });

  function dedupeByName(list) {
    // Vereinigt gleichnamige Cases (Standard-Seed + DocPouch-Import) zu einem Eintrag.
    // Die Variante mit DocPouch-Verknüpfung gewinnt; die lokale id bleibt erhalten,
    // damit bestehende activeCaseId-Verweise funktionieren.
    const byName = new Map();
    const merged = [];
    for (const c of list) {
      const key = (c.name || "").trim().toLowerCase();
      if (!key) {
        merged.push(c);
        continue;
      }
      const existing = byName.get(key);
      if (!existing) {
        byName.set(key, c);
        merged.push(c);
        continue;
      }
      if (!existing.docId && c.docId)
        Object.assign(existing, { ...c, id: existing.id, docId: c.docId });
    }
    return merged;
  }

  function loadCases() {
    const stored = loadFromStorage();
    if (stored && stored.length) {
      cases.value = dedupeByName(stored);
      saveToStorage(cases.value);
    } else {
      cases.value = [DEFAULT_CASE];
      saveToStorage(cases.value);
    }
    if (!activeCaseId.value) {
      activeCaseId.value = cases.value[0]?.id || DEFAULT_CASE.id;
    }
    // DocPouch-Sync im Hintergrund
    syncWithDocPouch();
  }

  async function syncWithDocPouch() {
    loading.value = true;
    error.value = null;
    let docs = [];
    try {
      docs = await loadDocuments(CASE_DOC_TYPE, CASE_DOC_SUBTYPE);
    } catch (e) {
      console.warn(
        "caseStore: loadDocuments fehlgeschlagen, nur lokale Cases:",
        e.message,
      );
      loading.value = false;
      return;
    }

    const parsed = docs.map((doc) => {
      const content =
        typeof doc.content === "string" ? JSON.parse(doc.content) : doc.content;
      return { docId: doc._id, id: doc._id, ...content };
    });

    if (!parsed.length) {
      try {
        const doc = await saveDocument(
          DEFAULT_CASE.name,
          CASE_DOC_TYPE,
          CASE_DOC_SUBTYPE,
          {
            name: DEFAULT_CASE.name,
            description: DEFAULT_CASE.description,
            toolchain: null,
          },
        );
        const newCase = {
          docId: doc._id,
          id: doc._id,
          name: DEFAULT_CASE.name,
          description: DEFAULT_CASE.description,
          toolchain: null,
        };
        parsed.push(newCase);
      } catch (e) {
        console.warn(
          "caseStore: Standard-Case in DocPouch anlegen fehlgeschlagen:",
          e.message,
        );
      }
    }

    if (parsed.length) {
      // Merge: lokale Cases + DocPouch-Cases. Gleichnamige Cases werden zu
      // einem Eintrag vereint (docId verknüpft), nur echte neue bleiben.
      const nameKey = (c) => (c.name || "").trim().toLowerCase();
      for (const c of parsed) {
        const local = cases.value.find((l) => nameKey(l) === nameKey(c));
        if (local) {
          local.docId = c.docId || local.docId;
        } else {
          cases.value.push(c);
        }
      }
      cases.value = dedupeByName([...cases.value]);
      saveToStorage(cases.value);
    }

    loading.value = false;
  }

  async function createCase(name, description = "", toolchainData = null) {
    const newCase = {
      id: "case-" + Date.now(),
      name,
      description,
      toolchain: toolchainData,
      docId: null,
    };
    cases.value.push(newCase);
    activeCaseId.value = newCase.id;
    saveToStorage(cases.value);

    try {
      const doc = await saveDocument(name, CASE_DOC_TYPE, CASE_DOC_SUBTYPE, {
        name,
        description,
        toolchain: toolchainData,
      });
      newCase.docId = doc._id;
      newCase.id = doc._id;
      saveToStorage(cases.value);
    } catch (e) {
      console.warn(
        "caseStore: Case in DocPouch anlegen fehlgeschlagen:",
        e.message,
      );
    }
    return newCase;
  }

  async function updateCase(caseObj) {
    const idx = cases.value.findIndex((c) => c.id === caseObj.id);
    if (idx !== -1) cases.value[idx] = { ...cases.value[idx], ...caseObj };
    saveToStorage(cases.value);

    if (caseObj.docId) {
      try {
        await updateDocument(caseObj.docId, {
          _id: caseObj.docId,
          content: {
            name: caseObj.name,
            description: caseObj.description,
            toolchain: caseObj.toolchain,
          },
          type: CASE_DOC_TYPE,
          subType: CASE_DOC_SUBTYPE,
          title: `Case — ${caseObj.name}`,
          public: true,
        });
      } catch (e) {
        console.warn(
          "caseStore: Update in DocPouch fehlgeschlagen:",
          e.message,
        );
      }
    }
  }

  async function saveToolchain(toolchainData, caseId = null) {
    const c =
      (caseId ? cases.value.find((x) => x.id === caseId) : null) ||
      activeCase.value;
    if (!c) return;
    c.toolchain = toolchainData;
    await updateCase(c);
  }

  async function deleteCase(caseObj) {
    cases.value = cases.value.filter((c) => c.id !== caseObj.id);
    if (activeCaseId.value === caseObj.id) {
      activeCaseId.value = cases.value.length ? cases.value[0].id : null;
    }
    saveToStorage(cases.value);

    if (caseObj.docId) {
      try {
        await removeDocument(caseObj.docId);
      } catch {}
    }
  }

  return {
    cases,
    activeCaseId,
    activeCase,
    loading,
    error,
    loadCases,
    createCase,
    updateCase,
    saveToolchain,
    deleteCase,
  };
});
