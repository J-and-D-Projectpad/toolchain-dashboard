<template>
  <div
    class="fixed inset-0 z-[1002] flex items-center justify-center p-4"
    style="background: rgba(17, 24, 39, 0.72)"
  >
    <div class="bg-white rounded-xl shadow-lg p-6 w-full max-w-md">
      <h2 class="text-lg font-bold text-gray-900 mb-1">
        🔐 Connect this Dashboard to DocPouch
      </h2>
      <p class="text-sm text-gray-500 mb-4">
        First-run setup: register this Dashboard as an OIDC client. Ask the
        docPouch administrator for a registration token.
      </p>

      <form @submit.prevent="register" class="space-y-3">
        <label class="block text-xs font-medium text-gray-600">
          DocPouch
          <input
            :value="docpouchUrl"
            readonly
            class="mt-1 w-full border border-gray-200 bg-gray-50 rounded-lg px-3 py-2 text-sm text-gray-500"
          />
        </label>
        <label class="block text-xs font-medium text-gray-600">
          Registration token
          <input
            v-model="token"
            type="password"
            autocomplete="off"
            placeholder="Token issued by the docPouch admin"
            class="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
        </label>
        <p v-if="error" class="text-red-600 text-xs">{{ error }}</p>
        <button
          type="submit"
          :disabled="busy || !token.trim()"
          class="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium rounded-lg px-4 py-2"
        >
          {{ busy ? "Registering…" : "Register client" }}
        </button>
      </form>

      <div class="mt-4 pt-3 border-t border-gray-100">
        <p class="text-xs text-gray-400 mb-2">
          Already have a client ID? It can be configured by the administrator.
          Use the built-in configuration only when it matches this deployment.
        </p>
        <button
          @click="useBuiltIn"
          :disabled="busy"
          class="text-xs text-gray-500 underline hover:text-gray-700 disabled:opacity-50"
        >
          Use built-in client configuration
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { DOCPOUCH_URL, OIDC_CONFIG } from "../utils/docpouch.js";
import {
  defaultRedirectUri,
  registerClient,
  saveOidcSetup,
} from "../services/oidcSetup.js";

const emit = defineEmits(["configured"]);
const token = ref("");
const busy = ref(false);
const error = ref("");
const docpouchUrl = DOCPOUCH_URL;

async function register() {
  error.value = "";
  busy.value = true;
  try {
    await registerClient(token.value, {
      docpouchUrl: DOCPOUCH_URL,
      redirectUri: defaultRedirectUri(),
    });
    emit("configured");
    window.location.reload();
  } catch (e) {
    error.value = e?.message || "Registration failed";
  } finally {
    busy.value = false;
  }
}

function useBuiltIn() {
  try {
    saveOidcSetup({
      clientId: OIDC_CONFIG.clientId,
      redirectUri: OIDC_CONFIG.redirectUri,
    });
    emit("configured");
    window.location.reload();
  } catch (e) {
    error.value = e?.message || "Configuration could not be saved";
  }
}
</script>
