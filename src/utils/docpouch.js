// =============================================================================
// DocPouch Service
// Datei: src/utils/docpouch.js
// Methoden-Referenz: docpouch-client v0.8.14 src/index.ts
// =============================================================================

import DocPouchClient from "docpouch-client";
import { resolveDocPouchUrl } from "./docpouchUrl.js";
import { loadOidcSetup, defaultRedirectUri } from "../services/oidcSetup.js";

// URL einmalig beim Start ermitteln (lokal oder remote)
export const DOCPOUCH_URL = await resolveDocPouchUrl();
const client = new DocPouchClient(DOCPOUCH_URL, 0);

// =============================================================================
// OIDC-Konfiguration
// client_id kommt aus der First-Run-Registrierung (SetupGate -> oidcSetup.js)
// oder – als letzter Fallback – aus der früheren fest eingebauten Registrierung.
// =============================================================================
const IS_LOCAL = DOCPOUCH_URL.startsWith("http://localhost");

// Reihenfolge: First-Run-Registrierung (SetupGate) → Umgebungsvariable
// (VITE_OIDC_CLIENT_ID / VITE_OIDC_CLIENT_ID_LOCAL) → bisherige Registrierung.
const FALLBACK_CLIENT_ID = IS_LOCAL
  ? import.meta.env.VITE_OIDC_CLIENT_ID_LOCAL ||
    "tKzxHjHwGVZQby_LYItBGEdse77YVv8Od01W8UNHBp_" // lokal registriert (localhost:3030)
  : import.meta.env.VITE_OIDC_CLIENT_ID ||
    "DEqgmCisexIsrPGFKZfcLqjUd9uCQcGgY9IJh3n2vXp"; // Produktions-Registrierung (docpouch.pantek.app)

const storedOidcSetup = loadOidcSetup();

export const OIDC_CONFIG = {
  issuer: `${DOCPOUCH_URL}/oidc`,
  clientId: storedOidcSetup?.clientId || FALLBACK_CLIENT_ID,

  redirectUri: storedOidcSetup?.redirectUri || defaultRedirectUri(),
  scope: "openid profile email offline_access",
};

// =============================================================================
// AUTH – OIDC
// =============================================================================

/** Gibt true zurück wenn ein gültiges Token vorhanden ist */
export function isLoggedIn() {
  return !!client.authToken;
}

/** Bestehende OIDC-Session wiederherstellen (z.B. nach Seitenreload) */
export async function restoreSession() {
  if (client.restoreOidcSession()) {
    await client.ensureValidOidcToken();
    return true;
  }
  return false;
}

/** Nach Redirect von DocPouch: ?code= verarbeiten */
export async function handleOidcCallback() {
  const ok = await client.handleOidcCallback();
  if (ok) {
    // URL sauber machen (code aus der Adresszeile entfernen)
    window.history.replaceState({}, "", window.location.pathname);
  }
  return ok;
}

/** Prüfen ob User gerade ausgeloggt wurde */
export function wasJustLoggedOut() {
  return client.wasJustLoggedOut();
}

/** Logout – leitet zu DocPouch /end_session weiter */
export async function logout() {
  await client.logout();
}

/** Liefert den aktuellen Bearer-Token */
export function getToken() {
  return client.authToken;
}

/**
 * Selbstheilung des Client-Tokens: docpouch-client setzt `authToken` bei jedem
 * 401 auf `null` (auch bei berechtigten Nicht-Admin-Requests wie admin-only
 * Strukturen). Hängt der Wrapper hier noch über ein gültiges gespeichertes
 * OIDC-Token, wird es sofort wieder angewendet, statt die Session aufzugeben.
 */
function ensureClientToken() {
  if (client.authToken) return;
  const token =
    localStorage.getItem("oidc_access_token") ||
    localStorage.getItem("authToken");
  if (token) client.setToken(token);
}

// Legacy JWT-Login (nicht mehr verwendet, bleibt für Kompatibilität)
export async function login(username, password) {
  const data = await client.login({ name: username, password: password });
  localStorage.setItem("authToken", data.token);
  client.setToken(data.token);
  return data;
}

// =============================================================================
// DOCUMENTS
// client-Methoden: createDocument, listDocuments, fetchDocuments, updateDocument, removeDocument
// =============================================================================
export async function listDocuments() {
  ensureClientToken();
  return client.listDocuments();
}
export async function fetchDocuments(type, subType) {
  ensureClientToken();
  return client.fetchDocuments({ type, subType });
}
export async function createDocument(title, content) {
  ensureClientToken();
  return client.createDocument({ title, content });
}
export async function updateDocument(id, data) {
  ensureClientToken();
  return client.updateDocument(id, data);
}
export async function removeDocument(id) {
  ensureClientToken();
  return client.removeDocument(id);
}
export async function deleteDocument(id) {
  ensureClientToken();
  return client.removeDocument(id);
}

// loadDocuments: filtert serverseitig über fetchDocuments
export async function loadDocuments(type, subType) {
  ensureClientToken();
  return client.fetchDocuments({
    type: Number(type),
    subType: Number(subType),
  });
}
export async function saveDocument(title, type, subType, content) {
  ensureClientToken();
  return client.createDocument({
    title,
    type: Number(type),
    subType: Number(subType),
    content,
    shareWithGroup: false,
    shareWithDepartment: false,
    public: true,
  });
}

// =============================================================================
// STRUCTURES
// client-Methoden: createStructure, getStructures, updateStructure, removeStructure
// =============================================================================
export async function listStructures() {
  ensureClientToken();
  return client.getStructures();
}
// Server speichert als 'name', API erwartet 'title' – beide senden.
// type/subType are required by the server schema (docpouch-client 1.3.x);
// every structure must be placed explicitly.
function structurePlacement(type, subType) {
  const t = Number(type);
  const st = Number(subType);
  if (!Number.isFinite(t) || !Number.isFinite(st)) {
    throw new Error("Structure type and subType are required");
  }
  return { type: t, subType: st };
}

export async function createStructure(
  title,
  fields,
  type,
  subType,
  description = "",
) {
  return client.createStructure({
    title,
    name: title,
    description,
    fields,
    ...structurePlacement(type, subType),
  });
}
export async function updateStructure(
  id,
  title,
  fields,
  type,
  subType,
  description = "",
) {
  return client.updateStructure(id, {
    _id: id,
    title,
    name: title,
    description,
    fields,
    ...structurePlacement(type, subType),
  });
}
export async function deleteStructure(id) {
  return client.removeStructure(id);
}

// =============================================================================
// DOCUMENT TYPES (v1.2.1: kein eigener Client-Methoden – direkt via request)
// =============================================================================
export async function getTypes() {
  const base = client.baseUrl || "";
  const resp = await fetch(`${base}/types/list`, {
    headers: client.authToken
      ? { Authorization: `Bearer ${client.authToken}` }
      : {},
  });
  if (!resp.ok) throw new Error(`getTypes HTTP ${resp.status}`);
  return resp.json();
}
export async function createType(data) {
  const base = client.baseUrl || "";
  const resp = await fetch(`${base}/types/write`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(client.authToken
        ? { Authorization: `Bearer ${client.authToken}` }
        : {}),
    },
    body: JSON.stringify(data),
  });
  if (!resp.ok) throw new Error(`createType HTTP ${resp.status}`);
  return resp.json();
}
export async function updateType(data) {
  return createType(data);
}
export async function removeType() {
  /* nicht mehr unterstützt */
}

// =============================================================================
// JSON EXPORT / IMPORT (lokal)
// =============================================================================
export function exportToJSON(data, filename = "export.json") {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
export function importFromJSON() {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = (e) => {
      const reader = new FileReader();
      reader.onload = (ev) => resolve(JSON.parse(ev.target.result));
      reader.onerror = reject;
      reader.readAsText(e.target.files[0]);
    };
    input.click();
  });
}

// Default export: roher Client (für setupDocPouch.js)
export default client;
