"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import Icon from "@/components/Icon";
import "./carousel.css";

/** Título de un carrusel con sus flechas: con el dedo se desliza, con ratón o teclado se usan ellas. */
export function CarouselHead({ title, prevLabel, nextLabel, onPrev, onNext, arrows = true, children }: {
  title: ReactNode; prevLabel: string; nextLabel: string; onPrev?: () => void; onNext?: () => void; arrows?: boolean; children?: ReactNode;
}) {
  return (
    <div className="car-head">
      <h2 className="section" aria-live="polite">{title}</h2>
      {children}
      {arrows && (
        <div className="car-arrows">
          <button type="button" className="iconbtn" aria-label={prevLabel} disabled={!onPrev} onClick={onPrev}><Icon name="back" /></button>
          <button type="button" className="iconbtn" aria-label={nextLabel} disabled={!onNext} onClick={onNext}><Icon name="next" /></button>
        </div>
      )}
    </div>
  );
}

/** Desplazamiento suave, salvo que el sistema pida menos movimiento. */
export const scrollMode = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";

/** Carrusel horizontal: asoma el siguiente elemento para que se vea que hay más. `resetKey` lo devuelve al principio. */
export default function Carousel({ title, action, className, resetKey, children }: {
  title: string; action?: ReactNode; className?: string; resetKey?: unknown; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  useEffect(() => {
    const el = ref.current!;
    const measure = () => {
      const start = el.scrollLeft < 4;
      const end = el.scrollLeft + el.clientWidth > el.scrollWidth - 4;
      setEdge((e) => (e.start === start && e.end === end ? e : { start, end }));
    };
    const ro = new ResizeObserver(measure);
    const watch = () => {
      ro.disconnect();
      ro.observe(el);
      for (const c of el.children) ro.observe(c);
      measure();
    };
    const mo = new MutationObserver(watch);
    mo.observe(el, { childList: true });
    el.addEventListener("scroll", measure, { passive: true });
    watch();
    return () => {
      ro.disconnect();
      mo.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, []);

  useEffect(() => {
    ref.current!.scrollTo({ left: 0, behavior: scrollMode() });
  }, [resetKey]);

  const move = (dir: number) => {
    const el = ref.current!;
    const step = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth;
    el.scrollBy({ left: dir * step, behavior: scrollMode() });
  };

  return (
    <section aria-label={title}>
      <CarouselHead title={title} prevLabel={`${title}: anteriores`} nextLabel={`${title}: siguientes`} arrows={!(edge.start && edge.end)}
        onPrev={edge.start ? undefined : () => move(-1)} onNext={edge.end ? undefined : () => move(1)}>
        {action}
      </CarouselHead>
      <div ref={ref} className={`car ${className ?? ""}`}>{children}</div>
    </section>
  );
}
