"use client";

import { useEffect, useState } from "react";
import { authErrorMessage, isInAppBrowser } from "@/lib/authErrors";
import { createClient } from "@/lib/supabase/client";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 18 18" className="h-4 w-4">
      <path
        fill="#4285F4"
        d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62Z"
      />
      <path
        fill="#34A853"
        d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.81.54-1.85.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18Z"
      />
      <path
        fill="#FBBC05"
        d="M3.97 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.29-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05l3.01-2.33Z"
      />
      <path
        fill="#EA4335"
        d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.89 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58Z"
      />
    </svg>
  );
}

export default function GoogleButton({
  label = "Continuar con Google",
  next,
}: {
  label?: string;
  /** A dónde volver después del login — ej. el checkout desde el que vino
   * un comprador. Si no se pasa, el callback manda a /admin como siempre. */
  next?: string;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Dentro del navegador de Instagram, TikTok o Facebook, Google bloquea el
  // login (error 403 disallowed_useragent): avisamos antes en vez de mandar
  // al vendedor a una pantalla de error de Google.
  const [inApp, setInApp] = useState(false);
  useEffect(() => setInApp(isInAppBrowser(navigator.userAgent)), []);

  async function handleClick() {
    setError(null);
    if (inApp) {
      setError(
        "Google no deja entrar desde el navegador de esta app. Usa tu email abajo, o abre esta página en Chrome o Safari (menú ⋯ → «Abrir en el navegador»)."
      );
      return;
    }
    setLoading(true);
    const supabase = createClient();
    const callbackUrl = new URL("/auth/callback", window.location.origin);
    if (next) callbackUrl.searchParams.set("next", next);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl.toString() },
    });
    if (error) {
      setError(authErrorMessage(error));
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-ink/10 bg-white px-4 py-2.5 text-sm font-medium text-ink/80 transition hover:bg-paper disabled:opacity-60"
      >
        <GoogleIcon />
        {loading ? "Redirigiendo..." : label}
      </button>
      {error ? (
        <p className="mt-2 text-xs text-coral-600">{error}</p>
      ) : (
        inApp && (
          <p className="mt-2 text-xs text-ink/50">
            Estás en el navegador de una app (Instagram, TikTok…): ahí Google no funciona. Usa tu email.
          </p>
        )
      )}
    </div>
  );
}
