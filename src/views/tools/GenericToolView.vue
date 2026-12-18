<template>
  <!-- :key sorgt dafür, dass beim Wechsel zwischen Tools neu geladen wird -->
  <ToolForm :key="toolKey" :tool-key="toolKey" />
</template>

<script setup>
// Eine Route für alle Tools: /tool/<slug> oder der Link des Tools (z.B. /swot).
import ToolForm from "../../components/ToolForm.vue";

defineProps({
  toolKey: { type: String, required: true },
});
</script>
