import Aparecer from "./Aparecer";
import Accordion from "@/components/Accordion";
import { FAQS } from "@/components/landing/FAQ";

export default function Preguntas() {
  return (
    <section id="preguntas" className="scroll-mt-16 bg-white px-5 py-20 md:py-28">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <Aparecer>
          <h2 className="text-4xl font-semibold leading-[1.05] tracking-[-0.03em] text-ink md:text-5xl">
            Preguntas frecuentes
          </h2>
          <p className="mt-4 text-lg text-ink/60">
            ¿Otra duda?{" "}
            <a
              href="mailto:dcomprasbol@gmail.com"
              className="font-medium text-jade-600 underline underline-offset-4 hover:text-jade-700"
            >
              Escríbenos
            </a>
          </p>
        </Aparecer>
        <Aparecer delay={0.1}>
          <div className="border-t border-ink/10">
            {FAQS().map((item) => (
              <Accordion key={item.q} question={item.q} answer={item.a} />
            ))}
          </div>
        </Aparecer>
      </div>
    </section>
  );
}
