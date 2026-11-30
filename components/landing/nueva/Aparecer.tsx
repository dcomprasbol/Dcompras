"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

// Aparición suave al bajar: un fundido corto con poco desplazamiento, sin
// rebote. Si la persona pidió menos movimiento en su teléfono, se muestra
// directo.
const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function Aparecer({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.6, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}
