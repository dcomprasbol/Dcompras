// Marco de celular para mostrar capturas reales de la plataforma.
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
      className={`relative mx-auto aspect-[390/844] w-full max-w-[280px] overflow-hidden rounded-[2.2rem] border-[7px] border-ink bg-white shadow-[0_30px_60px_-30px_rgba(20,16,42,0.45)] ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" className="h-full w-full object-cover object-top" />
    </div>
  );
}
