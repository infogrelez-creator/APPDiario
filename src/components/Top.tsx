import Link from "next/link";
import Scene, { type SceneKey } from "@/components/art/Scene";

export default function Top({ title, back = "/", scene, day, children }: {
  title: string; back?: string; scene?: SceneKey; day?: number; children?: React.ReactNode;
}) {
  return (
    <div className={`top ${scene ? `banner a-${scene}` : ""}`}>
      {scene && <Scene name={scene} day={day} />}
      <Link href={back} className="back" aria-label="Volver">‹</Link>
      <h1>{title}</h1>
      {children}
    </div>
  );
}
