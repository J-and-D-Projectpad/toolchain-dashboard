import { ref, computed, onMounted } from "vue";
import { useRoute } from "vue-router";
import { useLogbookEntry } from "./useLogbookEntry.js";
import {
  saveDocument,
  loadDocuments,
  deleteDocument,
  updateDocument,
  listStructures,
} from "../services/docpouchService.js";
import { useToolsStore } from "../stores/toolsStore.js";
import { findTool, writableRoles, pickRole } from "../utils/toolLookup.js";

const PRIMITIVE_ITEMS = new Set(["string", "number", "boolean", "", undefined]);

// Wie ein Strukturfeld im Formular bearbeitet wird.
export function fieldKind(f) {
  const type = f?.type ?? "string";
  if (type === "boolean") return "boolean";
  if (type === "number") return "number";
  if (type === "array") return PRIMITIVE_ITEMS.has(f.items) ? "list" : "json";
  if (type === "object" || type === "structure") return "json";
  if (f?.multi) return "list";
  return "text";
}

// toolKey = Slug, Name oder Link eines Tools (z.B. "SWOT", "vision").
// Ablageort (type/subType) und Felder kommen NUR aus den Rollen-Zuordnungen
// (assignments) der Tool-Definition in DocPouch – keine eigenen Nummern.
export function useToolForm(toolKey) {
  const route = useRoute();
  const toolsStore = useToolsStore();

  const tool = ref(null);
  const notFound = ref(false);
  const roles = ref([]); // beschreibbare Rollen (provides/both)
  const activeRole = ref(null);
  const structure = ref(null);
  const fields = ref([]);
  const showForm = ref(false);
  const editingId = ref(null);
  // Pflicht-Provenienz (Source-Tracking-Vertrag): beim Bearbeiten aus dem
  // geladenen Dokument übernommen, damit ein Update die Werte nicht verwirft.
  const provenance = ref({ sourceDocs: [], inheritedData: {} });
  const documents = ref([]);
  const form = ref({ title: "" });
  const loading = ref(false);
  const saveMsg = ref("");
  const saveMsgType = ref("ok");
  let allStructures = [];

  const notAssigned = computed(
    () => !!tool.value && !notFound.value && !roles.value.length,
  );
  const docType = computed(() =>
    activeRole.value
      ? { type: activeRole.value.type, subType: activeRole.value.subType }
      : null,
  );

  useLogbookEntry(() => tool.value?.name);

  async function resolveTool() {
    if (!toolsStore.tools.length) await toolsStore.loadTools();
    tool.value = findTool(toolsStore.tools, toolKey);
    notFound.value = !tool.value;
    if (notFound.value) {
      console.warn("useToolForm: unbekanntes Tool", toolKey);
      return;
    }
    roles.value = writableRoles(tool.value);
    activeRole.value =
      pickRole(tool.value, { roleKey: route.query.role }) ||
      roles.value[0] ||
      null;
  }

  function loadStructure() {
    structure.value = null;
    fields.value = [];
    const s = allStructures.find(
      (x) => x?._id === activeRole.value?.structureId,
    );
    if (!s) return;
    structure.value = s;
    fields.value = (s.fields || [])
      .filter((f) => f?.name && f.name !== "title")
      .map((f) => ({
        name: f.name,
        label: f.label ?? f.displayName ?? f.name,
        type: f.type ?? "string",
        kind: fieldKind(f),
        multi: fieldKind(f) === "list",
        icon: f.icon ?? "",
        placeholder: f.placeholder ?? "",
        bgColor: f.bgColor ?? "bg-gray-50",
      }));
  }

  function emptyValue(field) {
    if (field.kind === "list") return [];
    if (field.kind === "boolean") return false;
    return "";
  }

  function emptyForm() {
    const f = { title: "" };
    for (const field of fields.value) f[field.name] = emptyValue(field);
    return f;
  }

  function addItem(key) {
    form.value[key].push("");
  }

  function removeItem(key, idx) {
    form.value[key].splice(idx, 1);
  }

  function toggleForm() {
    showForm.value = !showForm.value;
    if (!showForm.value) {
      form.value = emptyForm();
      editingId.value = null;
      provenance.value = { sourceDocs: [], inheritedData: {} };
    }
  }

  // Formularwerte → Dokumentinhalt (flach, wie die eigenständigen Tools).
  function buildContent(preserve = null) {
    const content = { title: form.value.title };
    for (const field of fields.value) {
      const v = form.value[field.name];
      if (field.kind === "json") {
        if (v === "" || v == null) continue;
        try {
          content[field.name] = JSON.parse(v);
        } catch {
          throw new Error(`"${field.label}": invalid JSON`);
        }
      } else if (field.kind === "number") {
        if (v !== "" && v != null) content[field.name] = Number(v);
      } else if (field.kind === "list") {
        content[field.name] = (v || []).filter((x) => x !== "");
      } else {
        content[field.name] = v;
      }
    }
    // Pflicht-Provenienz (Source-Tracking-Vertrag): sourceDocs (Array) und
    // inheritedData (Objekt) sind in jedem über das Embedded-View erzeugten
    // Dokument vorhanden — das Formular gewinnt nur bei korrektem Typ, sonst
    // gelten die beim Bearbeiten geladenen Werte, für neue Dokumente die
    // Leerform. (Dashboard-Issue #28)
    const source = preserve || { sourceDocs: [], inheritedData: {} };
    if (!Array.isArray(content.sourceDocs)) {
      content.sourceDocs = Array.isArray(source.sourceDocs) ? source.sourceDocs : [];
    }
    if (
      !content.inheritedData ||
      typeof content.inheritedData !== "object" ||
      Array.isArray(content.inheritedData)
    ) {
      content.inheritedData =
        source.inheritedData &&
        typeof source.inheritedData === "object" &&
        !Array.isArray(source.inheritedData)
          ? source.inheritedData
          : {};
    }
    return content;
  }

  async function save() {
    try {
      saveMsg.value = "Saving…";
      saveMsgType.value = "ok";
      if (!docType.value) throw new Error("No data structure assigned");
      // Update: die beim Bearbeiten geladenen Provenienz-Werte erhalten;
      // Create: Leerform (sourceDocs: [], inheritedData: {}).
      const content = buildContent(editingId.value ? provenance.value : null);
      if (editingId.value) {
        await updateDocument(editingId.value, {
          title: form.value.title,
          content,
        });
        editingId.value = null;
      } else {
        await saveDocument(
          form.value.title,
          docType.value.type,
          docType.value.subType,
          content,
        );
      }
      form.value = emptyForm();
      showForm.value = false;
      await loadAll();
      saveMsg.value = "✅ Saved";
    } catch (e) {
      saveMsg.value = "❌ " + e.message;
      saveMsgType.value = "error";
    }
    setTimeout(() => (saveMsg.value = ""), 4000);
  }

  function editDocument(doc) {
    // Ältere Dashboard-Dokumente lagen unter content.structuredData.
    const data = doc.content?.structuredData ?? doc.content ?? {};
    form.value = { ...emptyForm(), title: data.title ?? doc.title ?? "" };
    for (const field of fields.value) {
      const v = data[field.name];
      if (v === undefined) continue;
      form.value[field.name] =
        field.kind === "json"
          ? JSON.stringify(v, null, 2)
          : JSON.parse(JSON.stringify(v));
    }
    // Provenienz für das Update übernehmen (nicht verlieren, Dashboard-#28).
    provenance.value = {
      sourceDocs: Array.isArray(doc.content?.sourceDocs) ? doc.content.sourceDocs : [],
      inheritedData:
        doc.content?.inheritedData &&
        typeof doc.content.inheritedData === "object" &&
        !Array.isArray(doc.content.inheritedData)
          ? doc.content.inheritedData
          : {},
    };
    editingId.value = doc._id;
    showForm.value = true;
    window.scrollTo(0, 0);
  }

  async function deleteDocument_(id) {
    await deleteDocument(id);
    await loadAll();
  }

  async function loadAll() {
    if (!docType.value) {
      documents.value = [];
      return;
    }
    loading.value = true;
    try {
      documents.value = await loadDocuments(
        docType.value.type,
        docType.value.subType,
      );
    } catch (e) {
      console.warn("useToolForm: Laden fehlgeschlagen:", e.message);
    } finally {
      loading.value = false;
    }
  }

  // Bei Tools mit mehreren Rollen: zwischen den Rollen umschalten.
  async function selectRole(key) {
    const r = roles.value.find((x) => x.key === key);
    if (!r) return;
    activeRole.value = r;
    showForm.value = false;
    editingId.value = null;
    loadStructure();
    form.value = emptyForm();
    await loadAll();
  }

  onMounted(async () => {
    await resolveTool();
    if (!activeRole.value) return;
    try {
      allStructures = (await listStructures()) || [];
    } catch (e) {
      console.warn("useToolForm: Strukturen nicht geladen:", e.message);
    }
    loadStructure();
    form.value = emptyForm();
    await loadAll();
    if (route.query.docId) {
      const target = documents.value.find((d) => d._id === route.query.docId);
      if (target) editDocument(target);
    }
  });

  return {
    fields,
    showForm,
    editingId,
    documents,
    form,
    loading,
    saveMsg,
    saveMsgType,
    structure,
    tool,
    notFound,
    notAssigned,
    roles,
    activeRole,
    selectRole,
    docType,
    addItem,
    removeItem,
    toggleForm,
    save,
    editDocument,
    deleteDocument_,
    loadAll,
    emptyForm,
  };
}
