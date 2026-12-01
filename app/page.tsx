// Landing: 6 secciones, cada una con una sola idea (ver rama
// rediseno-landing). Los componentes de la landing anterior siguen en
// components/landing/ por si hay que volver atrás.
import Nav from "@/components/landing/nueva/Nav";
import Portada from "@/components/landing/nueva/Portada";
import Pasos from "@/components/landing/nueva/Pasos";
import Rubros from "@/components/landing/nueva/Rubros";
import Compradores from "@/components/landing/nueva/Compradores";
import Precio from "@/components/landing/nueva/Precio";
import Preguntas from "@/components/landing/nueva/Preguntas";
import Cierre from "@/components/landing/nueva/Cierre";
import Pie from "@/components/landing/nueva/Pie";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-noche text-white antialiased">
      <Nav />
      <main>
        <Portada />
        <Pasos />
        <Rubros />
        <Compradores />
        <Precio />
        <Preguntas />
        <Cierre />
      </main>
      <Pie />
    </div>
  );
}
