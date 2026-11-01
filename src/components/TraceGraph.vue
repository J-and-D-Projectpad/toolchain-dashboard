<template>
  <div class="trace-graph-wrap">
    <div class="trace-graph">
      <VueFlow
        :key="factorKey"
        v-model:nodes="nodes"
        v-model:edges="edges"
        :default-viewport="{ zoom: 0.9, x: 10, y: 10 }"
        fit-view-on-init
        :min-zoom="0.2"
        :max-zoom="2"
      >
        <template #node-lineage="nodeProps">
          <div class="lg-node" :style="{ borderColor: nodeProps.data.color }">
            <div class="lg-head">
              <span
                class="lg-code"
                :style="{ background: nodeProps.data.color }"
                >[{{ nodeProps.data.code }}]</span
              >
              <span class="lg-type">{{ nodeProps.data.tool }}</span>
            </div>
            <div class="lg-label" :title="nodeProps.data.label">
              {{ nodeProps.data.label }}
            </div>
          </div>
        </template>
      </VueFlow>
    </div>
    <div v-if="truncated" class="text-xs text-amber-600 mt-2">
      ⚠ Showing the first {{ nodes.length }} nodes of the lineage (chain
      continues further up).
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from "vue";
import { VueFlow } from "@vue-flow/core";
import "@vue-flow/core/dist/style.css";
import "@vue-flow/core/dist/theme-default.css";

const props = defineProps({
  report: { type: Object, default: null },
  factorKey: { type: String, default: "" },
});

const MAX_NODES = 12;
const TOOL_COLORS = [
  "#7c3aed",
  "#2b6cb0",
  "#10b981",
  "#d97706",
  "#db2777",
  "#0d9488",
  "#4f46e5",
  "#b45309",
  "#059669",
  "#c026d3",
];

function colorOf(r, instanceId) {
  const i = r.chain.indexOf(instanceId);
  return TOOL_COLORS[Math.max(0, i) % TOOL_COLORS.length];
}

function factorSources(r, t, f) {
  const incoming = r.flow.filter((m) => m.targetInstanceId === t.instanceId);
  const out = [];
  const push = (ref) => {
    if (ref && !out.some((o) => o.factor === ref.factor)) out.push(ref);
  };
  if (f._from && f._from.docId) {
    r.tools.forEach((x) =>
      x.groups.forEach((g) =>
        g.factors.forEach((fx) => {
          if (fx.id === f._from.id || fx.code === f._from.code)
            push({ tool: x, factor: fx });
        }),
      ),
    );
  }
  if (!out.length && f.links && f.links.length) {
    incoming.forEach((m) => {
      const src = r.byId[m.sourceInstanceId];
      if (!src) return;
      f.links.forEach((needle) =>
        src.groups.forEach((g) =>
          g.factors.forEach((fx) => {
            if (fx.id === needle || fx.code === needle || fx.label === needle)
              push({ tool: src, factor: fx });
          }),
        ),
      );
    });
  }
  if (!out.length) {
    incoming.forEach((m) => {
      const src = r.byId[m.sourceInstanceId];
      if (!src) return;
      const srcFields = (m.fieldMappings || [])
        .filter((fm) => fm.target === f.field)
        .map((fm) => fm.source);
      srcFields.forEach((sf) => {
        const g = src.groups.find((x) => x.field === sf);
        (g?.factors || []).forEach((fx) => push({ tool: src, factor: fx }));
      });
    });
  }
  if (!out.length) {
    const m = incoming[0];
    const src = m ? r.byId[m.sourceInstanceId] : null;
    if (src) {
      const srcFields = new Set((m.fieldMappings || []).map((fm) => fm.source));
      const mapped = src.groups.filter((g) => srcFields.has(g.field));
      const groups = mapped.length ? mapped : src.groups;
      groups.forEach((g) =>
        g.factors.forEach((fx) => push({ tool: src, factor: fx })),
      );
    }
  }
  return out;
}

function factorRef(r, key) {
  if (!key) return null;
  const [iid, code] = key.split("::");
  const t = r.byId[Number(iid)];
  if (!t) return null;
  for (const g of t.groups)
    for (const f of g.factors) {
      if (f.code === code || f.id === code)
        return { tool: t, factor: f, field: g.field };
    }
  return null;
}

const NODE_W = 230;
const NODE_H = 64;
const GAP_X = 90;
const GAP_Y = 26;

const nodes = ref([]);
const edges = ref([]);
const truncated = ref(false);

watch(
  () => [props.report, props.factorKey],
  () => {
    const r = props.report;
    const key = props.factorKey;
    nodes.value = [];
    edges.value = [];
    truncated.value = false;
    if (!r || !key) return;
    const start = factorRef(r, key);
    if (!start) return;

    const nodesMap = {};
    const edgeList = [];
    const queue = [{ key, ref: start }];
    while (queue.length && Object.keys(nodesMap).length < MAX_NODES) {
      const cur = queue.shift();
      const fkey = cur.key;
      if (nodesMap[fkey]) continue;
      nodesMap[fkey] = cur.ref;
      const srcs = factorSources(r, cur.ref.tool, cur.ref.factor);
      srcs.forEach((s) => {
        const sk = s.tool.instanceId + "::" + s.factor.code;
        edgeList.push({ source: sk, target: fkey });
        queue.push({ key: sk, ref: { tool: s.tool, factor: s.factor } });
      });
    }
    const kept = edgeList.filter(
      (e) => nodesMap[e.source] && nodesMap[e.target],
    );
    truncated.value = Object.keys(nodesMap).length >= MAX_NODES;

    const depth = {};
    depth[key] = 0;
    let changed = true;
    while (changed) {
      changed = false;
      kept.forEach((e) => {
        if (depth[e.source] == null && depth[e.target] != null) {
          depth[e.source] = depth[e.target] + 1;
          changed = true;
        }
      });
    }
    const maxDepth = Math.max(0, ...Object.values(depth));

    const byCol = {};
    Object.keys(nodesMap).forEach((k) => {
      const col = maxDepth - (depth[k] ?? 0);
      (byCol[col] = byCol[col] || []).push(k);
    });
    const rows = {};
    const nodeArr = [];
    Object.keys(byCol).forEach((col) => {
      byCol[col].sort((a, b) => a.localeCompare(b));
      byCol[col].forEach((k, i) => {
        rows[k] = i;
        const ref = nodesMap[k];
        nodeArr.push({
          id: k,
          type: "lineage",
          position: {
            x: Number(col) * (NODE_W + GAP_X),
            y: i * (NODE_H + GAP_Y),
          },
          data: {
            code: ref.factor.code,
            label: ref.factor.label,
            tool: ref.tool.name,
            color: colorOf(r, ref.tool.instanceId),
          },
        });
      });
    });

    nodes.value = nodeArr;
    edges.value = kept.map((e) => ({
      id: e.source + "->" + e.target,
      source: e.source,
      target: e.target,
      animated: true,
      style: { stroke: "#94a3b8", strokeWidth: 1.5 },
    }));
  },
  { immediate: true },
);
</script>

<style scoped>
.trace-graph-wrap {
  width: 100%;
}
.trace-graph {
  width: 100%;
  height: 520px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #fbfcfe;
  overflow: hidden;
}
.lg-node {
  width: 230px;
  min-height: 64px;
  background: #ffffff;
  border: 2px solid;
  border-radius: 8px;
  padding: 6px 10px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}
.lg-head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 3px;
}
.lg-code {
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  font-family: ui-monospace, Menlo, monospace;
  border-radius: 4px;
  padding: 0 6px;
}
.lg-type {
  font-size: 10px;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.lg-label {
  font-size: 12px;
  color: #1a202c;
  line-height: 1.3;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
</style>
