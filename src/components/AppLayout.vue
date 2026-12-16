<template>
  <div class="h-screen" style="background: #6472d6; padding: 20px">
    <!-- Lade-Anzeige während OIDC-Init -->
    <div
      v-if="!auth.initialized"
      class="fixed inset-0 bg-gray-900 bg-opacity-60 flex items-center justify-center z-50"
    >
      <div
        class="bg-white rounded-xl shadow-lg p-8 w-full max-w-sm text-center"
      >
        <div
          class="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto mb-4"
        ></div>
        <p class="text-gray-500 text-sm">Connecting to DocPouch…</p>
      </div>
    </div>

    <!-- First-run OIDC registration (D13) -->
    <SetupGate
      v-if="!oidcSetupReady && !auth.loggedIn"
      @configured="oidcSetupReady = true"
    />

    <!-- Login-Overlay (OIDC) -->
    <SignInModal
      v-if="auth.initialized && !auth.loggedIn && !loginDismissed"
      tool-name="Toolchain Dashboard"
      data-description="your toolchain configuration"
      @sign-in="auth.startLogin()"
      @continue-without-login="loginDismissed = true"
    />
    <div
      v-if="auth.errorMessage"
      class="fixed bottom-4 left-1/2 transform -translate-x-1/2 bg-red-600 text-white text-sm px-4 py-2 rounded-lg z-[1001]"
    >
      {{ auth.errorMessage }}
    </div>

    <!-- Schwebender Container -->
    <div
      class="max-w-5xl mx-auto bg-white rounded-2xl shadow-2xl h-full flex flex-col overflow-hidden"
      style="max-height: calc(100vh - 40px)"
    >
      <!-- Header: 3-zeilig, zentriert (SWOT-Stil) -->
      <header
        class="text-white text-center"
        style="
          background: linear-gradient(90deg, #2e4154 0%, #32465b 100%);
          padding: 20px 24px;
        "
      >
        <router-link
          to="/"
          class="flex items-center justify-center gap-2.5 hover:opacity-90 transition-opacity"
        >
          <span class="text-[26px] leading-none">🔗</span>
          <h1 class="text-[26px] font-bold leading-tight">
            Toolchain Dashboard
          </h1>
        </router-link>
        <p class="text-[14px] text-white/75 mt-1">
          Manage your strategic analysis toolchain
        </p>
        <p
          class="text-[12px] text-white/55 mt-1.5 flex items-center justify-center gap-2 flex-wrap"
        >
          <span
            >🛠️ {{ toolsStore.registeredTools.length }} Tools registered</span
          ><span>|</span
          ><span>🔗 {{ toolchain.placedTools.length }} Tools linked</span
          ><span>|</span>
          <a
            href="https://tapassio.pantek.ch/PawCam/index.html"
            target="_blank"
            class="hover:text-white transition-colors"
            >📁 1 Case</a
          ><span>|</span>
          <router-link
            v-if="auth.isAdmin"
            to="/admin/tools"
            class="hover:text-white transition-colors"
            >⚙️ Administration</router-link
          >
          <template v-if="auth.isAdmin"><span>|</span></template>
          <a
            :href="docpouchUrl"
            target="_blank"
            class="hover:text-white transition-colors"
            >🗄️ DocPouch</a
          >
        </p>
      </header>

      <!-- Menü-Leiste: Aktionen rechts (SWOT-Stil) -->
      <div
        class="flex items-center justify-between px-6 py-3"
        style="background: #f8f9fa; border-bottom: 1px solid #e9ecef"
      >
        <div class="flex items-center gap-2">
          <router-link
            v-if="route.path !== '/library'"
            to="/library"
            class="dash-btn"
            style="background: #4a5568; text-decoration: none"
            title="Library"
            >📚 Library</router-link
          >
          <router-link
            v-if="route.path !== '/' && route.path !== '/toolchain'"
            to="/"
            class="dash-btn"
            style="background: #4a5568; text-decoration: none"
            title="Workspace"
            >🧩 Workspace</router-link
          >
          <router-link
            v-if="route.path !== '/dataflow'"
            to="/dataflow"
            class="dash-btn"
            style="background: #2b6cb0; text-decoration: none"
            title="Data Flow"
            >🔀 Data Flow</router-link
          >
          <router-link
            to="/admin/tools"
            class="dash-btn"
            style="background: #6f42c1; text-decoration: none"
            title="Register, edit or delete tools"
            >➕ Add Tool</router-link
          >
        </div>
        <div class="flex items-center gap-3">
          <button
            @click="saveChain"
            class="dash-btn"
            style="background: #157347"
            title="Save the current toolchain"
          >
            💾 Save
          </button>
          <button
            @click="loadChain"
            class="dash-btn"
            style="background: #0d7377"
            title="📂 Load: verwndet die zuletzt für den aktiven Case gesicherte Toolchain aus dem Workspace (placedTools + connections) neu"
          >
            📂 Load
          </button>
          <button
            @click="loadExample"
            :disabled="exampleLoading"
            class="dash-btn"
            style="background: #e83e8c"
            title="🎬 Example: PawCam-Beispiel-Case laden – Creates the PawCam sample documents in DocPouch and links the PawCam example toolchain (PESTEL → SWOT → TOWS → Scoring → SysConsens) in the workspace"
          >
            🎬 Example
          </button>
          <button
            @click="clearChain"
            class="dash-btn"
            style="background: #c2410c"
            title="Clear the workspace"
          >
            🗑️ Clear
          </button>
          <span v-if="auth.loggedIn" class="user-pill">
            👤 {{ auth.username }}
            <button @click="auth.logout()" class="logout-btn" title="Logout">
              Logout
            </button>
          </span>
        </div>
      </div>

      <!-- Seiteninhalt -->
      <div class="flex-1 overflow-y-auto" style="background: #f8f9fa">
        <slot />
      </div>

      <footer class="bg-[#2c3e50] text-white text-center py-4 px-4 text-sm">
        © 2026 Toolchain Dashboard · Toolchain
      </footer>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useAuthStore } from "../stores/auth.js";
import { useToolchainStore } from "../stores/toolchainStore.js";
import { useToolsStore, isToolManager } from "../stores/toolsStore.js";
import { setupDocPouch } from "../services/setupDocPouch.js";
import { useCaseStore } from "../stores/caseStore.js";
import { loadPawcamSamples } from "../services/sampleDataService.js";
import SignInModal from "./SignInModal.vue";
import SetupGate from "./SetupGate.vue";
import { loadOidcSetup } from "../services/oidcSetup.js";

import { DOCPOUCH_URL } from "../utils/docpouch.js";

const route = useRoute();
const toolchain = useToolchainStore();
const auth = useAuthStore();
const toolsStore = useToolsStore();
const caseStore = useCaseStore();

const loginDismissed = ref(false);
const oidcSetupReady = ref(!!loadOidcSetup());

const docpouchUrl = DOCPOUCH_URL;

async function saveChain() {
  const content = {
    placedTools: JSON.parse(JSON.stringify(toolchain.placedTools.value)),
    connections: JSON.parse(JSON.stringify(toolchain.connections.value)),
    dataFlow: JSON.parse(JSON.stringify(toolchain.dataFlow.value)),
    documentsUsed: JSON.parse(JSON.stringify(toolchain.documentsUsed.value)),
    createdAt: new Date().toISOString(),
  };
  toolchain.setChainDoc(content);
  await caseStore.saveToolchain(content);
}

function loadChain() {
  if (caseStore.activeCaseId)
    toolchain.loadForCase(
      caseStore.activeCaseId,
      caseStore.activeCase?.toolchain,
    );
}

const exampleLoading = ref(false);

// Beispiel-Case PawCam: Beispieldokumente nach DocPouch schreiben
// (idempotent) und die PawCam-Beispielverkettung ins Workspace legen.
const PAWCAM_CHAIN = ["PESTEL", "SWOT", "TOWS", "Scoring", "SysConsens"];

async function loadExample() {
  if (exampleLoading.value) return;
  if (
    toolchain.placedTools.value.length &&
    !confirm("Beispiel-Case PawCam laden? Das aktuelle Workspace wird ersetzt.")
  )
    return;
  exampleLoading.value = true;
  try {
    try {
      await loadPawcamSamples();
    } catch (e) {
      console.warn("Example: DocPouch-Samples nicht ladbar:", e.message);
    }

    const byName = (n) =>
      toolsStore.tools.find(
        (t) =>
          !isToolManager(t) && (t.name || "").toLowerCase() === n.toLowerCase(),
      );

    toolchain.clearAll();
    const placed = [];
    for (const name of PAWCAM_CHAIN) {
      const tool = byName(name);
      if (tool) placed.push(toolchain.addTool(tool));
      else console.warn("Example: Tool nicht gefunden:", name);
    }
    for (let i = 0; i < placed.length - 1; i++) {
      toolchain.addConnection(placed[i], placed[i + 1]);
    }
    console.log("Example: PawCam-Kette aktiv:", placed.length, "Tools");
  } finally {
    exampleLoading.value = false;
  }
}

function clearChain() {
  if (
    toolchain.placedTools.value.length &&
    confirm("Workspace wirklich leeren?")
  ) {
    toolchain.clearAll();
  }
}

// Laden sobald eingeloggt
watch(
  () => auth.loggedIn,
  async (loggedIn) => {
    if (!loggedIn) return;
    // Daten zuerst laden – die Seed-Prozesse (nur für Admins) dürfen die
    // Nutzlast nie blockieren oder den Client-Token zerstören.
    try {
      await toolsStore.loadTools(); // Tools dynamisch aus DocPouch laden
      await caseStore.loadCases(); // Cases laden (inkl. ggf. frisch geseedetem PawCam)
    } catch (e) {
      console.warn("Erstes Laden trotz Login fehlgeschlagen:", e.message);
    }
    // Strukturen/Tools-TDD nur anlegen/seedieren, wenn die Rolle es darf
    // (structures/create ist admin-only → würde als Nutzer 401 auslösen).
    if (auth.isAdmin) {
      try {
        await setupDocPouch(); // Types anlegen + Tools seeden
      } catch (e) {
        console.warn("setupDocPouch (Seed) fehlgeschlagen:", e.message);
      }
    }
  },
  { immediate: true },
);
</script>

<style scoped>
.nav-link {
  @apply text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium;
}
.nav-link.active {
  @apply text-blue-600 bg-blue-50;
}

.dash-btn {
  color: white;
  border: none;
  border-radius: 6px;
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: filter 0.2s;
}

.dash-btn:hover {
  filter: brightness(0.92);
}

.user-pill {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #e9ecef;
  border-radius: 20px;
  padding: 4px 4px 4px 12px;
  font-size: 13px;
  font-weight: 600;
  color: #495057;
}

.user-pill .logout-btn {
  background: #6c757d;
  color: white;
  border: none;
  border-radius: 16px;
  padding: 5px 14px;
  font-size: 13px;
  cursor: pointer;
}

.user-pill .logout-btn:hover {
  filter: brightness(1.15);
}
</style>
