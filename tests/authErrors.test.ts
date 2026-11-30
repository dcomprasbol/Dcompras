import { describe, expect, it } from "vitest";
import { authErrorMessage, isInAppBrowser } from "@/lib/authErrors";

describe("errores de cuenta en español", () => {
  it("traduce los errores de Supabase", () => {
    expect(authErrorMessage({ code: "user_already_exists", message: "User already registered" })).toMatch(/Ya existe una cuenta/);
    expect(authErrorMessage({ code: "invalid_credentials", message: "Invalid login credentials" })).toBe("Email o contraseña incorrectos");
    expect(authErrorMessage({ code: "over_email_send_rate_limit", message: "Email rate limit exceeded" })).toMatch(/Demasiados intentos/);
    expect(authErrorMessage({ message: "Unable to validate email address: invalid format" })).toMatch(/no es válido/);
    expect(authErrorMessage({ code: "weak_password", message: "Password should be at least 6 characters." })).toMatch(/débil/);
    expect(authErrorMessage({ message: "Failed to fetch" })).toMatch(/conexión/);
  });
  it("nunca deja pasar un mensaje en inglés", () => {
    expect(authErrorMessage({ message: "Something unexpected happened" })).toMatch(/No pudimos/);
    expect(authErrorMessage("access_denied")).toMatch(/Google/);
  });
});

describe("navegador dentro de una app", () => {
  it("detecta Instagram, Facebook y TikTok", () => {
    expect(isInAppBrowser("Mozilla/5.0 (iPhone) AppleWebKit Instagram 300.0")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android) [FBAN/FB4A;FBAV/400.0]")).toBe(true);
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android) musical_ly_2023 BytedanceWebview")).toBe(true);
  });
  it("no confunde Chrome ni Safari", () => {
    expect(isInAppBrowser("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36")).toBe(false);
    expect(isInAppBrowser("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1")).toBe(false);
  });
});
