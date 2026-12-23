export type Moment = "dia" | "tarde" | "noche";

type Sky = Moment | "espera";

const SKY: Record<Sky, { far: string; mid: string; near: string; snow: string; roof: string; wall: string; light: string; sun: string }> = {
  // Mientras se carga la hora: grises, sin sol ni luna.
  espera: { far: "#c9d5df", mid: "#b3c2cf", near: "#9fb0bf", snow: "#e9eff4", roof: "#a9b8c6", wall: "#dbe4ec", light: "#c9d5df", sun: "none" },
  dia: { far: "#9cc3e0", mid: "#5f94bd", near: "#2f7a68", snow: "#ffffff", roof: "#e2553a", wall: "#fdf3e3", light: "#9fd0e8", sun: "#ffd25e" },
  tarde: { far: "#e59a86", mid: "#a85f7c", near: "#4d3f6b", snow: "#ffe6d6", roof: "#8f3a45", wall: "#f3c9a5", light: "#ffe08a", sun: "#fff0b8" },
  noche: { far: "#33507f", mid: "#243d68", near: "#152846", snow: "#c9d8ee", roof: "#0f1d36", wall: "#2c4470", light: "#ffd25e", sun: "#fdf3d0" },
};

const HOUSES = [[24, 34, 30], [66, 28, 42], [102, 40, 28], [390, 34, 30], [432, 28, 44], [468, 42, 32], [518, 32, 40]];

/** Paisaje de la portada: los Alpes de Grenoble y sus "bulles". Cambia con la hora del día (null: aún no se sabe). */
export default function Landscape({ moment }: { moment: Moment | null }) {
  const c = SKY[moment ?? "espera"];
  return (
    <svg className="landscape" viewBox="0 0 560 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {moment === "noche" && [[60, 120], [130, 40], [196, 104], [250, 30], [330, 70], [382, 24], [500, 100], [530, 40], [300, 118]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={1.8} fill="#fff" />
      ))}
      <circle cx={430} cy={moment === "tarde" ? 142 : 130} r={24} fill={c.sun} />
      {moment === "noche" && <circle cx={420} cy={123} r={21} fill="#1b2d53" />}
      <path d="M-10 300V214l62-52 38 26 74-66 52 48 40-28 66 60 58-72 44 34 50-44 100 92v88z" fill={c.far} />
      <path d="M164 122l-28 25 16-3 12 12 12-10 16 3zM380 130l-23 29 13-3 12 10 14-12 14 2zM474 120l-24 21 14-1 10 9 12-8 14 2z" fill={c.snow} />
      <path d="M-10 300v-46l70-36 60 28 70-58 78 66 74-40 64 30 66-52 98 60v48z" fill={c.mid} />
      <path d="M190 188l-24 20 14-2 10 8 12-8 12 2zM472 192l-20 16 12-1 10 8 12-9 10 1z" fill={c.snow} />
      <path d="M-10 300v-26q90-24 190-6t200-6 190 2v36z" fill={c.near} />
      {HOUSES.map(([x, w, h]) => (
        <g key={x}>
          <rect x={x} y={296 - h} width={w} height={h + 4} fill={c.wall} />
          <path d={`M${x - 4} ${297 - h}l${w / 2 + 4}-14 ${w / 2 + 4} 14z`} fill={c.roof} />
          <rect x={x + 6} y={303 - h} width={6} height={8} fill={c.light} /><rect x={x + w - 12} y={303 - h} width={6} height={8} fill={c.light} />
        </g>
      ))}
      <path d="M120 300Q330 236 570 150" fill="none" stroke={moment === "noche" ? "#8ea4c8" : "#22304a"} strokeWidth={1.6} />
      {moment && <g className="bulles">
        {[[330, 233.0], [362, 222.3], [394, 211.5]].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path d="M0 0v7" stroke="#22304a" strokeWidth={2} />
            <circle cy={17} r={11} fill={moment === "noche" ? "#ffe6a3" : "#d9eef8"} />
            <path d="M-11 17a11 11 0 0 0 22 0z" fill="#e2553a" /><path d="M-11 17h22" stroke="#22304a" strokeWidth={2} /><circle cy={17} r={11} fill="none" stroke="#22304a" strokeWidth={2} />
          </g>
        ))}
      </g>}
    </svg>
  );
}
