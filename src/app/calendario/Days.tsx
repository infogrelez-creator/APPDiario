"use client";
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { CarouselHead, scrollMode } from "@/components/Carousel";
import DateLink from "./DateLink";
import DayPage from "./DayPage";

const at = (d: string) => new Date(`${d}T12:00:00`);

/** Las páginas de la agenda: tira de días arriba y, debajo, una página por día que se pasa con el dedo. */
export default function Days({ days, today, value, version, onChange, onJump, children }: {
  days: string[]; today: string; value: string; version: number;
  onChange: (d: string) => void; onJump: (d: string) => void;
  /** Lo que va entre la tira y las páginas (el campo de apuntar). */
  children: React.ReactNode;
}) {
  const strip = useRef<HTMLDivElement>(null);
  const pages = useRef<HTMLDivElement>(null);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const index = Math.max(0, days.indexOf(value));
  const shown = useRef({ index: -1, first: "" });

  // Lleva la página y la tira al día elegido. De un día al de al lado se desliza; más lejos, salta.
  useLayoutEffect(() => {
    const el = pages.current!;
    const before = shown.current;
    const near = before.first === days[0] && Math.abs(before.index - index) === 1;
    shown.current = { index, first: days[0] };
    const left = (el.children[index] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
    if (Math.abs(el.scrollLeft - left) > 2) el.scrollTo({ left, behavior: near ? scrollMode() : "instant" });

    const s = strip.current!;
    const day = s.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (day) s.scrollTo({ left: day.offsetLeft - s.offsetLeft - (s.clientWidth - day.offsetWidth) / 2, behavior: before.index < 0 ? "instant" : scrollMode() });
  }, [index, days]);

  // La altura es la de la página que se ve, no la de la más larga.
  useEffect(() => {
    const el = pages.current!;
    const page = el.children[index] as HTMLElement;
    const ro = new ResizeObserver(() => { el.style.height = `${page.offsetHeight}px`; });
    ro.observe(page);
    return () => ro.disconnect();
  }, [index, days]);

  useEffect(() => () => clearTimeout(settle.current), []);

  // Al girar el móvil o cambiar el ancho, sigue en el mismo día.
  const keep = useCallback(() => {
    const el = pages.current;
    const page = el?.children[shown.current.index] as HTMLElement | undefined;
    if (el && page) el.scrollTo({ left: page.offsetLeft - (el.children[0] as HTMLElement).offsetLeft, behavior: "instant" });
  }, []);
  useEffect(() => {
    window.addEventListener("resize", keep);
    return () => window.removeEventListener("resize", keep);
  }, [keep]);

  const onScroll = () => {
    clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const el = pages.current;
      if (!el || el.children.length < 2) return;
      const step = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft;
      const d = days[Math.round(el.scrollLeft / step)];
      if (d && d !== value) onChange(d);
    }, 100);
  };

  const long = at(value).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }).replace(",", "");
  return (
    <>
      <div className="strip" ref={strip}>
        {!days.includes(today) && <button type="button" className="day jump" onClick={() => onJump(today)}>Volver a hoy</button>}
        {days.map((k) => (
          <button key={k} type="button" className="day" aria-pressed={k === value} aria-current={k === today ? "date" : undefined}
            aria-label={at(k).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })} onClick={() => onChange(k)}>
            <span>{k === today ? "Hoy" : at(k).toLocaleDateString("es-ES", { weekday: "short" }).replace(".", "")}</span>
            <b>{at(k).getDate()}</b>
          </button>
        ))}
        <DateLink label="Otro día" aria="Ir a otro día" className="day jump" onPick={onJump} />
      </div>
      {children}
      <section aria-label="Agenda del día">
        <CarouselHead title={value === today ? `Hoy, ${long}` : long} prevLabel="Día anterior" nextLabel="Día siguiente"
          onPrev={index > 0 ? () => onChange(days[index - 1]) : undefined}
          onNext={index < days.length - 1 ? () => onChange(days[index + 1]) : undefined} />
        <div className="car days" ref={pages} onScroll={onScroll}>
          {days.map((d, i) => (
            <div key={d} className="page" inert={i !== index}>
              {Math.abs(i - index) <= 1 && <DayPage date={d} today={today} version={version} />}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
