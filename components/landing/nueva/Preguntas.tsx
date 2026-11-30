import Aparecer from "./Aparecer";
import Accordion from "@/components/Accordion";
import { FAQS } from "@/components/landing/FAQ";
import { enlace, etiqueta, texto, titulo } from "./estilo";

export default function Preguntas() {
  return (
    <section id="preguntas" className="scroll-mt-20 bg-noche px-5 py-20 md:px-8 md:py-28">
      <div className="mx-auto grid max-w-[1280px] gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-24">
        <Aparecer>
          <p className={etiqueta}>Ayuda</p>
          <h2 className={`mt-3 ${titulo}`}>Preguntas frecuentes</h2>
          <p className={`mt-5 ${texto}`}>
            ¿Otra duda?{" "}
            <a href="mailto:dcomprasbol@gmail.com" className={enlace}>
              Escríbenos
            </a>
          </p>
        </Aparecer>
        <Aparecer delay={0.1}>
          <div className="border-t border-white/15">
            {FAQS().map((item) => (
              <Accordion key={item.q} question={item.q} answer={item.a} dark />
            ))}
          </div>
        </Aparecer>
      </div>
    </section>
  );
}
