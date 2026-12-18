import { createRouter, createWebHashHistory } from "vue-router";
import ToolchainView from "./views/ToolchainView.vue";

// Feste Seiten des Dashboards. Tools haben KEINE eigenen Einträge mehr:
// jedes in DocPouch registrierte Tool wird über die generischen Routen
// unten geöffnet – per /tool/<slug> oder über seinen Link (z.B. /swot).
const routes = [
  { path: "/", name: "home", component: ToolchainView },
  { path: "/toolchain", name: "toolchain", component: ToolchainView },
  {
    path: "/library",
    name: "library",
    component: () => import("./views/HomeView.vue"),
  },
  {
    path: "/dataflow",
    name: "dataflow",
    component: () => import("./views/DataFlowView.vue"),
  },
  {
    path: "/documents",
    name: "documents",
    component: () => import("./views/DocPouchView.vue"),
  },
  {
    path: "/logbook",
    name: "logbook",
    component: () => import("./views/LogbookView.vue"),
  },
  {
    path: "/admin/tools",
    name: "toolManager",
    component: () => import("./views/ToolManagerView.vue"),
    meta: { requiresAdmin: true },
  },
  // ── Generische Tool-Routen ──
  {
    path: "/tool/:toolKey",
    name: "tool",
    component: () => import("./views/tools/GenericToolView.vue"),
    props: true,
  },
  {
    // Kurzform über den Link des Tools (z.B. /swot, /vision). Feste Seiten
    // oben haben Vorrang, weil statische Pfade vor Parametern gewinnen.
    path: "/:toolKey",
    name: "toolByLink",
    component: () => import("./views/tools/GenericToolView.vue"),
    props: true,
  },
];

export default createRouter({
  // Basis-Pfad kommt aus vite.config.js (base) – nicht doppelt eintragen.
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes,
});
