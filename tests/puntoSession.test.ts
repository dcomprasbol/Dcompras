import { beforeAll, describe, expect, it } from "vitest";
import { checkSharedCredentials, createSessionToken, verifySessionToken } from "@/lib/puntoSession";

beforeAll(() => {
  process.env.PUNTO_SESSION_SECRET = "secreto-de-prueba";
  delete process.env.PUNTO_SHARED_LOGIN;
});

describe("acceso temporal al Punto Dcompras", () => {
  it("acepta el usuario (sin importar mayúsculas) y la contraseña correcta", () => {
    expect(checkSharedCredentials("Dcompras1", "Dcompras.decompras")).toBe(true);
    expect(checkSharedCredentials(" dcompras1 ", "Dcompras.decompras")).toBe(true);
  });
  it("rechaza contraseña o usuario incorrectos", () => {
    expect(checkSharedCredentials("Dcompras1", "dcompras.decompras")).toBe(false);
    expect(checkSharedCredentials("Dcompras1", "Dcomras.decompras")).toBe(false);
    expect(checkSharedCredentials("otro", "Dcompras.decompras")).toBe(false);
  });
  it("la sesión firmada vale hasta que vence", () => {
    const now = Date.now();
    const { token, maxAge } = createSessionToken(now);
    expect(verifySessionToken(token, now)).toBe(true);
    expect(verifySessionToken(token, now + maxAge * 1000 + 1)).toBe(false);
  });
  it("rechaza una sesión alterada", () => {
    const { token } = createSessionToken();
    const [exp, sig] = token.split(".");
    expect(verifySessionToken(`${Number(exp) + 999999}.${sig}`)).toBe(false);
    expect(verifySessionToken("basura")).toBe(false);
    expect(verifySessionToken(undefined)).toBe(false);
  });
  it("se puede apagar con PUNTO_SHARED_LOGIN=off", () => {
    process.env.PUNTO_SHARED_LOGIN = "off";
    expect(checkSharedCredentials("Dcompras1", "Dcompras.decompras")).toBe(false);
    delete process.env.PUNTO_SHARED_LOGIN;
  });
});
