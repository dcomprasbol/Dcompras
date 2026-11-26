import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getPickupAccess } from "@/lib/auth";
import { sharedLoginEnabled } from "@/lib/puntoSession";
import PuntoLoginForm from "@/components/pickup/PuntoLoginForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Entrar · Punto Dcompras", robots: { index: false, follow: false } };

// Entrada al panel del encargado del Punto Dcompras: con usuario y
// contraseña (acceso temporal) o con la cuenta de correo del encargado.
export default async function PuntoEntrarPage({ searchParams }: { searchParams: { next?: string } }) {
  const next = searchParams.next?.startsWith("/punto") ? searchParams.next : "/punto";
  const access = await getPickupAccess();
  if (access && access.points.length > 0) redirect(next);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Dcompras" className="mx-auto h-8 w-auto" />
          <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-jade-600">Punto Dcompras</p>
          <h1 className="mt-1 text-xl font-bold text-ink">Panel del encargado</h1>
          <p className="mt-1 text-sm text-ink/55">Recibe y entrega paquetes escaneando su QR.</p>
        </div>
        <div className="rounded-3xl border border-ink/5 bg-white p-5 shadow-sm">
          {sharedLoginEnabled() ? (
            <PuntoLoginForm next={next} />
          ) : (
            <p className="text-center text-sm text-ink/60">Entra con la cuenta de correo que te asignó Dcompras.</p>
          )}
        </div>
        <p className="mt-4 text-center text-xs text-ink/50">
          ¿Tienes cuenta de encargado con tu correo?{" "}
          <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-ink underline underline-offset-2">
            Entra aquí
          </Link>
        </p>
      </div>
    </div>
  );
}
