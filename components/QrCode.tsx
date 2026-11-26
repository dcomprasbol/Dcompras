// QR como SVG, sin hooks: sirve igual en el servidor (seguimiento, ticket)
// que en el navegador (panel del punto). Se dibuja un solo <path> con un
// cuadrito por módulo, así se imprime nítido a cualquier tamaño.
import QRCode from "qrcode";

export default function QrCode({
  value,
  size = 160,
  className = "",
  label = "Código QR",
}: {
  value: string;
  size?: number;
  className?: string;
  label?: string;
}) {
  const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
  const n = qr.modules.size;
  const margin = 2;
  let d = "";
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (qr.modules.get(y, x)) d += `M${x + margin} ${y + margin}h1v1h-1z`;
    }
  }
  const total = n + margin * 2;
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${total} ${total}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className={className}
    >
      <rect width={total} height={total} fill="#fff" />
      <path d={d} fill="#14102A" />
    </svg>
  );
}
