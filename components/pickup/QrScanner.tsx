"use client";

// Lector de QR con la cámara trasera del celular. Usa el BarcodeDetector del
// navegador si existe (Chrome en Android) y si no, jsQR cuadro por cuadro
// (Safari en iPhone). Si no hay cámara o el encargado no da permiso, puede
// escribir el código del pedido a mano.

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import Icon from "@/components/Icon";

type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };

export default function QrScanner({
  title,
  hint,
  onResult,
  onClose,
  manualPlaceholder = "O escribe el código del pedido: #A1B2C3",
}: {
  title: string;
  hint: string;
  onResult: (text: string) => void;
  onClose: () => void;
  manualPlaceholder?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState("");
  const done = useRef(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let stopped = false;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Este navegador no deja usar la cámara. Escribe el código abajo.");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      } catch {
        setError("No pudimos abrir la cámara. Dale permiso en el navegador o escribe el código abajo.");
        return;
      }
      if (stopped) return stream.getTracks().forEach((t) => t.stop());
      const video = videoRef.current!;
      video.srcObject = stream;
      await video.play().catch(() => {});

      const BD = (window as unknown as { BarcodeDetector?: new (o: object) => Detector }).BarcodeDetector;
      const detector: Detector | null = BD ? new BD({ formats: ["qr_code"] }) : null;
      const jsQR = detector ? null : (await import("jsqr")).default;
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d", { willReadFrequently: true });

      const tick = async () => {
        if (stopped || done.current) return;
        if (video.readyState >= 2 && video.videoWidth) {
          let text: string | null = null;
          if (detector) {
            const codes = await detector.detect(video).catch(() => []);
            text = codes[0]?.rawValue ?? null;
          } else if (jsQR && ctx) {
            const w = 480;
            const h = Math.round((video.videoHeight / video.videoWidth) * w);
            canvas.width = w;
            canvas.height = h;
            ctx.drawImage(video, 0, 0, w, h);
            const img = ctx.getImageData(0, 0, w, h);
            text = jsQR(img.data, w, h, { inversionAttempts: "dontInvert" })?.data ?? null;
          }
          if (text && !done.current) {
            done.current = true;
            navigator.vibrate?.(80);
            onResult(text);
            return;
          }
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    start();
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onResult]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex flex-col bg-ink text-white"
    >
      <div className="flex items-center justify-between px-4 py-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-jade-400">Escanear QR</p>
          <p className="text-base font-bold">{title}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Cerrar" className="rounded-full bg-white/10 p-2">
          <Icon name="x" mono className="h-5 w-5" />
        </button>
      </div>

      <div className="relative mx-4 flex-1 overflow-hidden rounded-3xl bg-black">
        <video ref={videoRef} playsInline muted className="h-full w-full object-cover" />
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="relative h-60 w-60 rounded-3xl border-4 border-white/90 shadow-[0_0_0_9999px_rgba(20,16,42,0.55)]">
            <div className="absolute inset-x-4 top-1/2 h-0.5 animate-pulse bg-jade-400" />
          </div>
        </div>
        {error && (
          <p className="absolute inset-x-4 top-4 rounded-xl bg-coral-500 px-3 py-2 text-center text-sm font-semibold">{error}</p>
        )}
      </div>

      <div className="px-4 pb-6 pt-3">
        <p className="mb-2 text-center text-xs text-white/60">{hint}</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (manual.trim()) onResult(manual.trim());
          }}
          className="flex gap-2"
        >
          <input
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            placeholder={manualPlaceholder}
            className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-3 text-sm text-white placeholder:text-white/40"
          />
          <button type="submit" className="rounded-xl bg-jade-500 px-4 text-sm font-bold">
            Buscar
          </button>
        </form>
      </div>
    </motion.div>
  );
}
