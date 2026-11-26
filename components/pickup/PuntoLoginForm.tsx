"use client";

import { useState } from "react";

// Entrada al panel del Punto Dcompras con usuario y contraseña.
export default function PuntoLoginForm({ next }: { next: string }) {
  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/punto/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user, password }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) return setError(d.error || "No se pudo entrar");
      window.location.href = next;
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label htmlFor="punto-user" className="mb-1 block text-xs font-semibold text-ink/70">
          Usuario
        </label>
        <input
          id="punto-user"
          value={user}
          onChange={(e) => setUser(e.target.value)}
          autoComplete="username"
          autoCapitalize="none"
          required
          className="w-full rounded-xl border border-ink/15 bg-white px-3 py-3 text-base"
        />
      </div>
      <div>
        <label htmlFor="punto-pass" className="mb-1 block text-xs font-semibold text-ink/70">
          Contraseña
        </label>
        <div className="relative">
          <input
            id="punto-pass"
            type={show ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
            className="w-full rounded-xl border border-ink/15 bg-white px-3 py-3 pr-20 text-base"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute inset-y-0 right-2 my-auto h-8 rounded-lg px-2 text-xs font-semibold text-ink/50"
          >
            {show ? "Ocultar" : "Ver"}
          </button>
        </div>
      </div>
      {error && <p className="text-center text-sm font-semibold text-coral-600">{error}</p>}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-xl bg-jade-500 px-4 py-3.5 text-base font-bold text-white disabled:opacity-50"
      >
        {busy ? "Entrando..." : "Entrar al panel"}
      </button>
    </form>
  );
}
