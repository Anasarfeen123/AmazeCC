import { installLocalStorage } from "./helpers/localStorage";
installLocalStorage();
import { webcrypto } from "node:crypto";
import { afterEach, expect, it } from "vitest";
import * as oldVault from "./fixtures/legacyCredentialVault";
import * as newVault from "../lib/credentialVault";

const subtle = webcrypto.subtle as unknown as SubtleCrypto;
afterEach(() => localStorage.clear());
it("opens credentials written by the previous vault after updating", async () => {
  let key: CryptoKey | null = null;
  const keyStore = {
    get: async () => key,
    put: async (value: CryptoKey) => {
      key = value;
    },
  };
  localStorage.setItem("IDs", JSON.stringify({ VtopUsername: "DEMO", VtopPassword: "fake-password" }));
  const oldHandle = await oldVault.installCredentialVault({ storage: localStorage, keyStore, subtle });
  await oldHandle!.flush();
  oldHandle!.uninstall();
  const newHandle = await newVault.installCredentialVault({ storage: localStorage, keyStore, subtle });
  try {
    expect(JSON.parse(localStorage.getItem("IDs")!).VtopUsername).toBe("DEMO");
    expect(JSON.parse(localStorage.getItem("IDs")!).VtopPassword).toBe("fake-password");
  } finally {
    newHandle?.uninstall();
  }
});
