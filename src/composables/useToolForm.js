import { ref, onMounted } from "vue";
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
import {
  findTool,
  docTypeFor,
  findStructureForTool,
} from "../utils/toolLookup.js";

// toolKey = Slug, Name oder Link eines Tools (z.B. "SWOT", "vision").
// Tool, Platzierung (type/subType) und Felder kommen dynamisch aus DocPouch.
export function useToolForm(toolKey) {
  const route = useRoute();
  const toolsStore = useToolsStore();

  const tool = ref(null);
  const docType = ref(null);
  const notFound = ref(false);
  const structure = ref(null);
  const fields = ref([]);
  const showForm = ref(false);
  const editingId = ref(null);
  const documents = ref([]);
  const form = ref({ title: "" });
  const loading = ref(false);
  const saveMsg = ref("");
  const saveMsgType = ref("ok");

  useLogbookEntry(() => tool.value?.name);

  async function resolveTool() {
    if (!toolsStore.tools.length) await toolsStore.loadTools();
    tool.value = findTool(toolsStore.tools, toolKey);
    docType.value = docTypeFor(tool.value);
    notFound.value = !docType.value;
    if (notFound.value) console.warn("useToolForm: unbekanntes Tool", toolKey);
  }

  async function loadStructure() {
    try {
      const all = await listStructures();
      const s = findStructureForTool(all, tool.value, toolKey);
      if (s && s.fields?.length) {
        structure.value = s;
        fields.value = s.fields.map((f) => ({
          name: f.name,
          label: f.label ?? f.displayName ?? f.name,
          type: f.type ?? "string",
          multi: f.multi ?? f.type === "array",
          icon: f.icon ?? "📝",
          placeholder: f.placeholder ?? "",
          bgColor: f.bgColor ?? "bg-gray-50",
        }));
      }
    } catch (e) {
      console.warn("useToolForm: Struktur nicht geladen:", e.message);
    }
  }

  function emptyForm() {
    const f = { title: "" };
    for (const field of fields.value) {
      f[field.name] = field.multi ? [] : "";
    }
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
    }
  }

  async function save() {
    try {
      saveMsg.value = "Saving…";
      saveMsgType.value = "ok";
      const content = {
        structureID: structure.value?._id ?? null,
        structuredData: { ...form.value },
      };
      if (editingId.value) {
        await updateDocument(editingId.value, {
          title: form.value.title,
          content,
        });
        editingId.value = null;
      } else {
        if (!docType.value) throw new Error("Unknown tool: " + toolKey);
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
    const data = doc.content?.structuredData ?? doc.content ?? {};
    form.value = { title: data.title ?? "", ...emptyForm() };
    for (const field of fields.value) {
      if (data[field.name] !== undefined)
        form.value[field.name] = JSON.parse(JSON.stringify(data[field.name]));
    }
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

  onMounted(async () => {
    await resolveTool();
    if (notFound.value) return;
    await loadStructure();
    if (!fields.value.length) {
      console.warn(
        "useToolForm: Keine Felder für",
        toolKey,
        "- verwende Standard-Felder",
      );
    }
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
