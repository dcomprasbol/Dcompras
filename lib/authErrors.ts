// Errores de Supabase Auth → mensajes en español para el vendedor o el
// comprador. Supabase responde en inglés ("Email rate limit exceeded",
// "Unable to validate email address: invalid format"...), y mostrarlos tal
// cual confunde justo en el momento de crear la cuenta.

type AuthLikeError = { message?: string; code?: string; status?: number } | null | undefined;

export function authErrorMessage(err: AuthLikeError | string): string {
  const code = typeof err === "string" ? "" : err?.code ?? "";
  const msg = (typeof err === "string" ? err : err?.message ?? "").toLowerCase();
  const has = (s: string) => msg.includes(s);

  if (code === "user_already_exists" || has("already registered") || has("already been registered"))
    return "Ya existe una cuenta con ese email, inicia sesión en vez de crear una nueva";
  if (code === "invalid_credentials" || has("invalid login credentials"))
    return "Email o contraseña incorrectos";
  if (code === "weak_password" || has("password should") || has("password is known"))
    return "Esa contraseña es muy débil: usa al menos 8 caracteres, con letras y números";
  if (code.startsWith("over_") || has("rate limit") || has("too many"))
    return "Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.";
  if (code === "email_address_invalid" || code === "validation_failed" || has("invalid format") || has("validate email"))
    return "Ese email no es válido. Revisa que esté bien escrito.";
  if (code === "email_not_confirmed" || has("not confirmed"))
    return "Primero confirma tu email con el link que te enviamos.";
  if (code === "signup_disabled" || has("signups not allowed"))
    return "Por ahora no se pueden crear cuentas nuevas. Escríbenos y te ayudamos.";
  if (has("failed to fetch") || has("network") || has("load failed"))
    return "No hay conexión. Revisa tu internet y vuelve a probar.";
  if (has("access_denied") || has("cancel"))
    return "Se canceló el inicio de sesión con Google. Puedes intentarlo de nuevo o usar tu email.";
  return "No pudimos completar el paso. Intenta de nuevo en un momento.";
}

/** ¿Se abrió dentro del navegador de una app (Instagram, TikTok, Facebook...)? Ahí Google bloquea el login. */
export function isInAppBrowser(ua: string): boolean {
  return /Instagram|FBAN|FBAV|FB_IAB|FBIOS|TikTok|musical_ly|BytedanceWebview|Snapchat|Line\/|Twitter|LinkedInApp/i.test(ua);
}
