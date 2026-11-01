<template>
  <span class="tt" :class="'tt-' + position" tabindex="0">
    <slot />
    <span class="tt-bubble" role="tooltip">{{ text }}</span>
  </span>
</template>

<script setup>
defineProps({
  text: { type: String, required: true },
  position: { type: String, default: "top" }, // top | bottom
});
</script>

<style scoped>
.tt {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.tt-bubble {
  position: absolute;
  z-index: 50;
  left: 50%;
  transform: translateX(-50%);
  background: #1f2937;
  color: #fff;
  font-size: 11px;
  line-height: 1.35;
  font-weight: 500;
  padding: 6px 10px;
  border-radius: 6px;
  white-space: normal;
  min-width: 160px;
  max-width: 280px;
  text-align: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 0.15s ease,
    visibility 0.15s;
  pointer-events: none;
}
.tt-top .tt-bubble {
  bottom: calc(100% + 8px);
}
.tt-bottom .tt-bubble {
  top: calc(100% + 8px);
}
.tt:hover .tt-bubble,
.tt:focus .tt-bubble,
.tt:focus-within .tt-bubble {
  opacity: 1;
  visibility: visible;
}
.tt-bubble::after {
  content: "";
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  border: 5px solid transparent;
}
.tt-top .tt-bubble::after {
  top: 100%;
  border-top-color: #1f2937;
}
.tt-bottom .tt-bubble::after {
  bottom: 100%;
  border-bottom-color: #1f2937;
}
</style>
