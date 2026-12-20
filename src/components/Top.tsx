import Link from "next/link";

export default function Top({ title, back = "/", children }: { title: string; back?: string; children?: React.ReactNode }) {
  return (
    <div className="top">
      <Link href={back} className="back" aria-label="Volver">‹</Link>
      <h1>{title}</h1>
      {children}
    </div>
  );
}
