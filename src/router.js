import { createRouter, createWebHashHistory } from "vue-router";
import ToolchainView from "./views/ToolchainView.vue";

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
    path: "/distancecore",
    name: "distancecore",
    component: () => import("./views/tools/DistanceCoreView.vue"),
  },
  {
    path: "/pestel",
    name: "pestel",
    component: () => import("./views/tools/PestelView.vue"),
  },
  {
    path: "/scoring",
    name: "scoring",
    component: () => import("./views/tools/ScoringView.vue"),
  },
  {
    path: "/swot",
    name: "swot",
    component: () => import("./views/tools/SwotView.vue"),
  },
  {
    path: "/sysconsens",
    name: "sysconsens",
    component: () => import("./views/tools/SysConsensView.vue"),
  },
  {
    path: "/tows",
    name: "tows",
    component: () => import("./views/tools/TowsView.vue"),
  },
  {
    path: "/vision",
    name: "vision",
    component: () => import("./views/tools/VisionMissionValuesView.vue"),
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
];

export default createRouter({
  history: createWebHashHistory("/tc/Dashboard/"),
  routes,
});
