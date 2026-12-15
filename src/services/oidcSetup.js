// =============================================================================
// src/services/oidcSetup.js
// First-run OIDC client registration (D13).
//
// docPouch issues a registration token to the administrator. The administrator
// enters it once in the Dashboard; we register a public OIDC client against the
// discovered registration_endpoint and persist client_id + redirect_uri locally
// so later visits skip configuration.
// =============================================================================

const CLIENT_ID_KEY = "oidc_client_id";
const REDIRECT_URI_KEY = "oidc_redirect_uri";

export function defaultRedirectUri() {
  return window.location.origin + import.meta.env.BASE_URL;
}

export function loadOidcSetup() {
  try {
    const clientId = localStorage.getItem(CLIENT_ID_KEY);
    if (!clientId) return null;
    return {
      clientId,
      redirectUri:
        localStorage.getItem(REDIRECT_URI_KEY) || defaultRedirectUri(),
    };
  } catch {
    return null;
  }
}

export function saveOidcSetup({ clientId, redirectUri }) {
  if (!clientId) throw new Error("clientId is required");
  localStorage.setItem(CLIENT_ID_KEY, clientId);
  localStorage.setItem(REDIRECT_URI_KEY, redirectUri || defaultRedirectUri());
  return loadOidcSetup();
}

export function clearOidcSetup() {
  try {
    localStorage.removeItem(CLIENT_ID_KEY);
    localStorage.removeItem(REDIRECT_URI_KEY);
  } catch {
    /* storage unavailable */
  }
}

/**
 * Registers a public client using the docPouch registration token, mirroring
 * register.mjs. Persists the returned client_id/redirect_uri on success.
 */
export async function registerClient(
  registrationToken,
  { docpouchUrl, redirectUri } = {},
) {
  const token = (registrationToken || "").trim();
  if (!token) throw new Error("A registration token is required.");
  const base = (docpouchUrl || "").replace(/\/+$/, "");
  if (!base) throw new Error("The DocPouch URL is not configured.");
  const finalRedirect = redirectUri || defaultRedirectUri();

  const discoveryResp = await fetch(`${base}/.well-known/openid-configuration`);
  if (!discoveryResp.ok) {
    throw new Error(`Discovery failed (${discoveryResp.status})`);
  }
  const discovery = await discoveryResp.json();
  const endpoint = discovery.registration_endpoint || `${base}/oidc/register`;

  const resp = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      client_name: "toolchain-dashboard",
      redirect_uris: [finalRedirect],
      post_logout_redirect_uris: [finalRedirect],
      grant_types: ["authorization_code"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      application_type: "web",
    }),
  });

  if (!resp.ok) {
    const body = await resp.text();
    throw new Error(
      `Client registration failed (${resp.status}): ${body || "no details"}`,
    );
  }
  const result = await resp.json();
  if (!result?.client_id) {
    throw new Error("Registration response did not contain a client_id.");
  }
  return saveOidcSetup({
    clientId: result.client_id,
    redirectUri: finalRedirect,
  });
}
