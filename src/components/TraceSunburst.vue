<template>
  <div class="trace-sunburst-wrap">
    <div class="sunburst-toolbar">
      <span class="sunburst-hint">
        Click a segment to zoom into it · click the center to zoom out
      </span>
      <button
        class="sunburst-reset"
        @click="resetZoom"
        title="Reset the zoom to the full overview"
      >
        ⟲ Reset zoom
      </button>
    </div>
    <v-chart
      :key="chartKey"
      class="trace-sunburst"
      :option="option"
      autoresize
      @click="onClick"
    />
    <div v-if="detail" class="sunburst-detail">
      <div class="flex items-center gap-2 mb-1">
        <span class="sunburst-level">{{ detail.tool }}</span>
        <span class="sunburst-code">[{{ detail.code }}]</span>
        <span class="sunburst-cat" v-if="detail.field">{{ detail.field }}</span>
      </div>
      <div class="sunburst-label">{{ detail.label }}</div>
      <div v-if="detail.desc" class="sunburst-desc">{{ detail.desc }}</div>
      <div v-if="detail.sources.length" class="sunburst-sources">
        ← {{ detail.sources.map((s) => `[${s.code}] ${s.tool}`).join("; ") }}
      </div>
      <button
        v-if="detail.key"
        class="sunburst-trace-btn"
        @click="emit('show-trace', detail.key)"
      >
        🪜 Show trace path for this factor
      </button>
    </div>
    <div v-else class="text-xs text-gray-400 mt-2">
      Click a segment to see the full factor.
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { use } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { SunburstChart } from "echarts/charts";
import { TooltipComponent } from "echarts/components";
import VChart from "vue-echarts";

use([CanvasRenderer, SunburstChart, TooltipComponent]);

const props = defineProps({
  report: { type: Object, default: null },
});
const emit = defineEmits(["select"]);

// Tool-basierte Farbpalette (wird über die Kettenreihenfolge vergeben)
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

function esc(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildTree(r) {
  const colorOf = {};
  r.chain.forEach((iid, i) => {
    colorOf[iid] = TOOL_COLORS[i % TOOL_COLORS.length];
  });
  // Flache, einheitliche Struktur: Root -> je Tool ein Knoten -> dessen Faktoren.
  // So hat jede Ebene konsistente Kinder (kein Mischen von Blättern und Unterringen),
  // was ECharts-Sunburst zuverlässig rendert. Die Reihenfolge = Kettenreihenfolge,
  // Vision zuerst = innerster Ring.
  const toolNodes = r.chain
    .map((iid) => {
      const t = r.byId[iid];
      if (!t) return null;
      const segs = (t.groups || []).flatMap((g) =>
        (g.factors || []).map((f) => ({
          name: f.code,
          value: 1,
          itemStyle: { color: colorOf[t.instanceId] },
          _tool: t.name,
          _field: g.field,
          _label: f.label,
          _desc: f.desc,
          _key: t.instanceId + "::" + f.code,
        })),
      );
      if (!segs.length) return null;
      return {
        name: t.name,
        children: segs,
        itemStyle: { color: colorOf[t.instanceId] },
      };
    })
    .filter(Boolean);
  return { tree: { name: "Toolchain", children: toolNodes }, colorOf };
}

function factorSources(r, t, f) {
  const incoming = r.flow.filter((m) => m.targetInstanceId === t.instanceId);
  const out = [];
  if (f._from && f._from.docId) {
    r.tools.forEach((x) =>
      x.groups.forEach((g) =>
        g.factors.forEach((fx) => {
          if (fx.id === f._from.id || fx.code === f._from.code)
            out.push({ code: fx.code, tool: x.name });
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
              out.push({ code: fx.code, tool: src.name });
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
        (g?.factors || []).forEach((fx) =>
          out.push({ code: fx.code, tool: src.name }),
        );
      });
    });
  }
  return [...new Map(out.map((o) => [o.code + "|" + o.tool, o])).values()];
}

const option = computed(() => {
  const r = props.report;
  if (!r || !r.tools?.length) return {};
  const { tree } = buildTree(r);
  // levels: konsistente Darstellung über alle Ebenen (root = Ebene 0 = Toolchain)
  const levels = [
    { itemStyle: { color: "#e2e8f0" }, label: { show: false } }, // Root (Toolchain)
    {
      itemStyle: { color: "#cbd5e1" },
      label: { fontSize: 11, fontWeight: 600 },
    }, // Tools
    { label: { fontSize: 9 } }, // Faktoren
  ];
  return {
    tooltip: {
      trigger: "item",
      backgroundColor: "#ffffff",
      borderColor: "#e2e8f0",
      textStyle: { color: "#1a202c", fontSize: 12 },
      formatter: (p) => {
        const d = p.data || {};
        const c = d.itemStyle?.color;
        let html = `<b style="color:${c || "#1a202c"}">[${esc(p.name)}]</b>`;
        if (d._tool && d._tool !== p.name) html += ` · ${esc(d._tool)}`;
        if (d._label && d._label !== p.name) html += `<br/>${esc(d._label)}`;
        if (d._desc)
          html += `<br/><i style="color:#718096">${esc(d._desc)}</i>`;
        return html;
      },
    },
    series: [
      {
        type: "sunburst",
        data: [tree],
        radius: ["10%", "95%"],
        center: ["50%", "50%"],
        nodeClick: "rootToNode",
        emphasis: { focus: "ancestor" },
        itemStyle: { borderColor: "#ffffff", borderWidth: 1.5 },
        levels,
        label: {
          rotate: "radial",
          minAngle: 5,
          color: "#1a202c",
          fontSize: 10,
          fontWeight: 600,
          formatter: (p) => {
            const name = p.name || "";
            const d = p.data || {};
            if (name === "Toolchain") return "";
            return d._tool === name ? name : `[${name}]`;
          },
        },
      },
    ],
  };
});

const detail = ref(null);
const chartKey = ref(0);

function resetZoom() {
  chartKey.value++; // Chart neu mounten -> Zoom zurück auf die Gesamtansicht
  detail.value = null;
}

function onClick(params) {
  const name = params?.name;
  const r = props.report;
  if (!r) return;
  // Faktor-Segment oder Tool-Ring?
  if (params?.data?._key) {
    const d = params.data;
    detail.value = {
      code: d.name,
      tool: d._tool,
      field: d._field,
      label: d._label,
      desc: d._desc,
      sources: [],
      key: d._key,
    };
    const t = r.byId[Number(d._key.split("::")[0])];
    if (t) {
      for (const g of t.groups)
        for (const f of g.factors) {
          if (f.code === d.name) {
            detail.value.sources = factorSources(r, t, f);
            break;
          }
        }
    }
    emit("select", d._key);
  } else if (name) {
    const r = props.report;
    const isTool =
      name === "Toolchain"
        ? false
        : (() => {
            for (const iid of r.chain)
              if (r.byId[iid] && r.byId[iid].name === name) return true;
            return false;
          })();
    detail.value = {
      code: name,
      tool: name,
      field: "",
      label: isTool
        ? "Tool ring — click a factor segment in the outer ring to see its provenance"
        : name,
      desc: "",
      sources: [],
      key: "",
    };
  }
}
</script>

<style scoped>
.trace-sunburst-wrap {
  display: flex;
  flex-direction: column;
}
.sunburst-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.sunburst-hint {
  font-size: 11px;
  color: #718096;
}
.sunburst-reset {
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #4a5568;
  font-size: 11px;
  border-radius: 6px;
  padding: 4px 10px;
  cursor: pointer;
}
.sunburst-reset:hover {
  background: #f7fafc;
}
.trace-sunburst {
  width: 100%;
  height: 520px;
}
.sunburst-detail {
  margin-top: 10px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px 12px;
  background: #f8fafc;
}
.sunburst-level {
  background: #6366f1;
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  border-radius: 9999px;
  padding: 1px 8px;
}
.sunburst-code {
  font-family: ui-monospace, Menlo, monospace;
  font-weight: 700;
  color: #6366f1;
  font-size: 13px;
}
.sunburst-cat {
  font-size: 10px;
  color: #475569;
  background: #e2e8f0;
  border-radius: 9999px;
  padding: 1px 8px;
}
.sunburst-label {
  font-weight: 600;
  color: #1a202c;
  font-size: 14px;
  margin-top: 4px;
}
.sunburst-desc {
  color: #4a5568;
  font-size: 12px;
  margin-top: 2px;
}
.sunburst-sources {
  color: #7c3aed;
  font-size: 12px;
  margin-top: 4px;
}
.sunburst-trace-btn {
  margin-top: 8px;
  border: 1px solid #c7d2fe;
  background: #eef2ff;
  color: #4338ca;
  font-size: 12px;
  font-weight: 600;
  border-radius: 6px;
  padding: 5px 12px;
  cursor: pointer;
}
.sunburst-trace-btn:hover {
  background: #e0e7ff;
}
</style>
