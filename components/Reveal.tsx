"use client";

import { type ReactNode, useEffect, useRef } from "react";

type RevealProps = {
  className: string;
  children: ReactNode;
};

/** Sección que aparece al entrar en pantalla (estilos .reveal en globals.css). */
export default function Reveal({ className, children }: RevealProps) {
  const ref = useRef<HTMLElement>(null);

  // Con cacheComponents la página se oculta al navegar sin desmontarse:
  // React ejecuta la limpieza al ocultarla y este efecto otra vez al volver.
  useEffect(() => {
    const element = ref.current;
    if (!element || element.classList.contains("in")) return;

    if (!("IntersectionObserver" in window)) {
      element.classList.add("in");
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        element.classList.add("in");
        observer.disconnect();
      },
      { threshold: 0.12 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={ref} className={`${className} reveal`}>
      {children}
    </section>
  );
}
