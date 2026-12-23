import Link from "next/link";
import Icon from "@/components/Icon";
import Scene, { type SceneKey } from "@/components/art/Scene";

/** Cabecera de sección. Con `stack`, el título va bajo el dibujo (para nombres largos). */
export default function Top({ title, back = "/", scene, day, stack, children }: {
  title: string; back?: string; scene: SceneKey; day?: number; stack?: boolean; children?: React.ReactNode;
}) {
  const heading = <h1>{title}</h1>;
  return (
    <>
      <header className={`banner a-${scene}`}>
        <Scene name={scene} day={day} />
        <Link href={back} className="back" aria-label="Volver"><Icon name="back" /></Link>
        {!stack && heading}
      </header>
      {(stack || children) && (
        <div className="top-title">
          {stack && heading}
          {children}
        </div>
      )}
    </>
  );
}
