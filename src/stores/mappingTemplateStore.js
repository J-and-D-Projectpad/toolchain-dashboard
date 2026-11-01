import { defineStore } from "pinia";
import { ref } from "vue";

export const useMappingTemplateStore = defineStore("mappingTemplate", () => {
  const templates = ref([]);

  async function loadAll() {
    templates.value = [];
  }

  return { templates, loadAll };
});
