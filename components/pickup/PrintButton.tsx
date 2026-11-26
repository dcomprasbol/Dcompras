"use client";

export default function PrintButton({ label = "Imprimir ticket" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="w-full rounded-xl bg-ink px-4 py-3 text-sm font-bold text-white print:hidden"
    >
      {label}
    </button>
  );
}
