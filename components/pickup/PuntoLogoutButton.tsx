"use client";

export default function PuntoLogoutButton() {
  return (
    <button
      type="button"
      onClick={async () => {
        await fetch("/api/punto/logout", { method: "POST" }).catch(() => {});
        window.location.href = "/punto/entrar";
      }}
      className="rounded-full border border-ink/15 px-3 py-1.5 text-xs font-semibold text-ink/70"
    >
      Salir
    </button>
  );
}
