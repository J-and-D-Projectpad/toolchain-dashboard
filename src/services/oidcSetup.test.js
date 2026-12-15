import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  clearOidcSetup,
  loadOidcSetup,
  registerClient,
  saveOidcSetup,
} from "./oidcSetup.js";

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("oidcSetup (D13)", () => {
  it("persistiert client_id und redirect_uri lokal", () => {
    expect(loadOidcSetup()).toBeNull();
    saveOidcSetup({
      clientId: "client-123",
      redirectUri: "https://example.test/tc/Dashboard/",
    });
    expect(loadOidcSetup()).toEqual({
      clientId: "client-123",
      redirectUri: "https://example.test/tc/Dashboard/",
    });
    clearOidcSetup();
    expect(loadOidcSetup()).toBeNull();
  });

  it("registriert einen Client über den discovery registration_endpoint", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          registration_endpoint: "https://docpouch.test/oidc/register",
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ client_id: "new-client-id" }),
      });
    vi.stubGlobal("fetch", fetchMock);

    const setup = await registerClient("token-abc", {
      docpouchUrl: "https://docpouch.test/",
      redirectUri: "https://example.test/tc/Dashboard/",
    });

    expect(setup.clientId).toBe("new-client-id");
    expect(loadOidcSetup()?.clientId).toBe("new-client-id");
    const [endpoint, init] = fetchMock.mock.calls[1];
    expect(endpoint).toBe("https://docpouch.test/oidc/register");
    expect(init.headers.Authorization).toBe("Bearer token-abc");
    const body = JSON.parse(init.body);
    expect(body.redirect_uris).toEqual(["https://example.test/tc/Dashboard/"]);
    expect(body.token_endpoint_auth_method).toBe("none");
  });

  it("verlangt einen Registration-Token", async () => {
    await expect(
      registerClient("", { docpouchUrl: "https://docpouch.test" }),
    ).rejects.toThrow(/registration token/i);
  });
});
