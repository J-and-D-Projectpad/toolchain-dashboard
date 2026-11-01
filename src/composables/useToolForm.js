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
import { DOC_TYPES } from "../services/setupDocPouch.js";

export function useToolForm(structureName) {
  const route = useRoute();
  useLogbookEntry();

  const docType = DOC_TYPES[structureName];
  if (!docType)
    throw new Error(`useToolForm: unknown structure "${structureName}"`);

  const structure = ref(null);
  const fields = ref([]);
  const showForm = ref(false);
  const editingId = ref(null);
  const documents = ref([]);
  const form = ref({ title: "" });
  const loading = ref(false);
  const saveMsg = ref("");
  const saveMsgType = ref("ok");

  async function loadStructure() {
    try {
      const all = await listStructures();
      const s = all.find(
        (s) =>
          s.name === structureName ||
          s.title === structureName ||
          s.name?.toLowerCase() === structureName.toLowerCase() ||
          s.title?.toLowerCase() === structureName.toLowerCase(),
      );
      if (s && s.fields?.length) {
        structure.value = s;
        fields.value = s.fields.map((f) => ({
          name: f.name,
          label: f.label ?? f.name,
          type: f.type ?? "string",
          multi: f.multi ?? false,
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
        await saveDocument(
          form.value.title,
          docType.type,
          docType.subType,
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
    loading.value = true;
    try {
      documents.value = await loadDocuments(docType.type, docType.subType);
    } catch (e) {
      console.warn("useToolForm: Laden fehlgeschlagen:", e.message);
    } finally {
      loading.value = false;
    }
  }

  onMounted(async () => {
    await loadStructure();
    if (!fields.value.length) {
      console.warn(
        "useToolForm: Keine Felder für",
        structureName,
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
