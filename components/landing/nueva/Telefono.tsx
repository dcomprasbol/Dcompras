// Marco de celular para mostrar capturas reales de la plataforma. Sobre el
// fondo oscuro, la pantalla clara es la que "ilumina" (contenido del
// vendedor), y el marco casi no se nota.
export default function Telefono({
  src,
  alt,
  className = "",
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <div
      className={`relative mx-auto aspect-[390/844] w-full max-w-[260px] overflow-hidden rounded-[2rem] border-[6px] border-[#0d2226] bg-white shadow-[0_20px_60px_rgba(0,0,0,0.35),0_0_0_1px_#1e2c31] ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover object-top" />
    </div>
  );
}
