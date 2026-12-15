// register.mjs – one-off OIDC client registration (optional CLI path).
// The Dashboard now performs first-run registration in the browser (D13);
// this script remains for administrators who prefer the command line.
//
//   REGISTRATION_TOKEN    required, issued by the docPouch admin
//   DOCPOUCH_URL          default http://localhost:3030
//   REDIRECT_URI          default http://localhost:5173/tc/Dashboard/
//   REDIRECT_URI_PROD     optional additional production redirect URI

const DOCPOUCH_URL = process.env.DOCPOUCH_URL || "http://localhost:3030";
const REDIRECT_URI =
  process.env.REDIRECT_URI || "http://localhost:5173/tc/Dashboard/";
const REDIRECT_URI_PROD = process.env.REDIRECT_URI_PROD || "";
const REGISTRATION_TOKEN = process.env.REGISTRATION_TOKEN || "";

async function register() {
  if (!REGISTRATION_TOKEN) {
    throw new Error("REGISTRATION_TOKEN environment variable is required");
  }
  // 1) Discovery abrufen um registration_endpoint zu finden
  const discovery = await fetch(
    `${DOCPOUCH_URL}/.well-known/openid-configuration`,
  );
  if (!discovery.ok)
    throw new Error(`Discovery fehlgeschlagen: ${discovery.status}`);
  const config = await discovery.json();
  const endpoint =
    config.registration_endpoint || `${DOCPOUCH_URL}/oidc/register`;
  console.log("registration_endpoint:", endpoint);

  const redirectUris = [REDIRECT_URI];
  if (REDIRECT_URI_PROD) redirectUris.push(REDIRECT_URI_PROD);

  // 2) Client registrieren
  const resp = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${REGISTRATION_TOKEN}`,
    },
    body: JSON.stringify({
      client_name: "toolchain-dashboard",
      redirect_uris: redirectUris,
      post_logout_redirect_uris: redirectUris,
      grant_types: ["authorization_code"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      application_type: "web",
    }),
  });

  if (!resp.ok) {
    const body = await resp.text();
    throw new Error(`Registration fehlgeschlagen (${resp.status}): ${body}`);
  }

  const result = await resp.json();
  console.log("\n✅ Registrierung erfolgreich!");
  console.log("client_id:", result.client_id);
  console.log(
    "\n→ Configure the Dashboard on first visit with the registration token, or store this client_id via src/services/oidcSetup.js.",
  );
  return result;
}

register().catch((e) => {
  console.error("❌ Fehler:", e.message);
  process.exit(1);
});
