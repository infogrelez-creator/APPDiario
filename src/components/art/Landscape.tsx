export type Moment = "dia" | "tarde" | "noche";

type Sky = Moment | "espera";
type Point = [number, number];

const SKY: Record<Sky, { far: string; mid: string; near: string; snow: string; roof: string; wall: string; light: string; sun: string; cable: string }> = {
  // Mientras se carga la hora: sin sol ni luna.
  espera: { far: "#a9bdc7", mid: "#93aab6", near: "#7d96a3", snow: "#e4ecef", roof: "#7d96a3", wall: "#dce6ea", light: "#c3d1d7", sun: "none", cable: "#4a5f69" },
  dia: { far: "#8aa7b7", mid: "#638497", near: "#426171", snow: "#f5f9fa", roof: "#a0533c", wall: "#f5f9fa", light: "#8aa7b7", sun: "#f4c768", cable: "#14222b" },
  tarde: { far: "#97a0b2", mid: "#6c7b91", near: "#475a6e", snow: "#f9ebe2", roof: "#8a4636", wall: "#f2dfd2", light: "#f4c768", sun: "#f7d9a0", cable: "#14222b" },
  noche: { far: "#2d4858", mid: "#243b49", near: "#1b2f3b", snow: "#9fb5bf", roof: "#0d171d", wall: "#33505e", light: "#f4c768", sun: "#f2ead2", cable: "#8aa7b7" },
};

// Lienzo de 1440×300 centrado: el móvil ve los 360-600 del centro y la pantalla grande, todo.
const FAR: Point[] = [[0, 232], [70, 194], [120, 214], [200, 164], [262, 204], [320, 186], [400, 236], [470, 198], [540, 224], [600, 168], [628, 190], [664, 156], [706, 198], [737, 178], [772, 202], [820, 152], [860, 188], [892, 172], [950, 222], [1030, 170], [1090, 206], [1170, 154], [1240, 210], [1310, 180], [1380, 214], [1440, 190]];
const MID: Point[] = [[0, 262], [90, 234], [170, 258], [260, 218], [350, 254], [450, 226], [520, 252], [590, 224], [650, 248], [730, 212], [800, 246], [870, 222], [960, 256], [1050, 224], [1140, 252], [1250, 216], [1340, 250], [1440, 230]];
const HOUSES = [[92, 30, 22], [126, 24, 30], [300, 34, 20], [556, 30, 22], [590, 22, 30], [618, 32, 18], [846, 30, 20], [880, 22, 30], [906, 34, 22], [1150, 30, 24], [1290, 24, 30], [1318, 32, 20]];

const range = (p: Point[]) => `M-10 310V${p[0][1]}L${p.map((q) => q.join(" ")).join(" ")} 1450 ${p[p.length - 1][1]}V310Z`;

/** Nieve en las cumbres: sigue las dos laderas y acaba en zigzag. */
function caps(p: Point[], depth: number) {
  return p.slice(1, -1).flatMap((top, i) => {
    const [l, r] = [p[i], p[i + 2]];
    if (l[1] <= top[1] || r[1] <= top[1]) return [];
    const along = (q: Point): Point => {
      const k = Math.min(1, depth / (q[1] - top[1]));
      return [top[0] + (q[0] - top[0]) * k, top[1] + (q[1] - top[1]) * k];
    };
    const a = along(l), b = along(r);
    const at = (k: number, dy: number) => `${a[0] + (b[0] - a[0]) * k} ${a[1] + (b[1] - a[1]) * k + dy}`;
    return [`M${top.join(" ")}L${a.join(" ")} ${at(0.3, -4)} ${at(0.5, 3)} ${at(0.72, -4)} ${b.join(" ")}Z`];
  }).join("");
}

/** Banco de niebla: borde de ondas y cuerpo plano hasta abajo. */
const bank = (top: number, start: number) => `M${start} ${top}q55-14 110 0${"t110 0".repeat(15)}V600H${start}Z`;
const BANKS = [{ d: bank(176, -60), o: 0.55 }, { d: bank(204, -115), o: 0.75 }, { d: bank(236, -30), o: 0.95 }];

/** Cuánto baja la niebla cuando no queda nada: el banco más alto sale del dibujo. */
const DROP = 136;

/**
 * Paisaje de la portada: Belledonne, el teleférico de Grenoble y la niebla.
 * `fog` va de 0 (despejado) a 1 (todo por hacer); `moment` es null hasta saber la hora.
 */
export default function Landscape({ moment, fog }: { moment: Moment | null; fog: number | null }) {
  const c = SKY[moment ?? "espera"];
  return (
    <svg className="landscape" viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      {moment === "noche" && [[40, 140], [90, 60], [150, 120], [330, 18], [520, 12], [760, 16], [905, 46], [975, 110], [1010, 40], [1120, 36], [1260, 118], [1370, 52]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r={1.6} fill="#f5f9fa" />
      ))}
      {moment && <circle cx={872} cy={138} r={18} fill={c.sun} />}
      {moment === "noche" && <circle cx={863} cy={132} r={16} fill="#14222b" />}
      <path d={range(FAR)} fill={c.far} />
      <path d={caps(FAR, 15)} fill={c.snow} />
      <path d={range(MID)} fill={c.mid} />
      <path d="M-10 310V278q130-20 250-4t240-2 240-2 240 4 240-4 250 2v38Z" fill={c.near} />
      {HOUSES.map(([x, w, h]) => (
        <g key={x}>
          <rect x={x} y={296 - h} width={w} height={h + 8} fill={c.wall} />
          <path d={`M${x - 4} ${297 - h}l${w / 2 + 4}-13 ${w / 2 + 4} 13z`} fill={c.roof} />
          <rect x={x + 5} y={302 - h} width={5} height={7} fill={c.light} /><rect x={x + w - 10} y={302 - h} width={5} height={7} fill={c.light} />
        </g>
      ))}
      {fog !== null && (
        <g className="fog" data-fog={fog.toFixed(3)} style={{ transform: `translateY(${(1 - fog) * DROP}px)` }}>
          {BANKS.map((b) => <path key={b.o} d={b.d} opacity={b.o} />)}
        </g>
      )}
      <path d="M300 340 1450 83" fill="none" stroke={c.cable} strokeWidth={1.6} />
      {moment && [724, 764, 804].map((x) => (
        <g key={x} transform={`translate(${x} ${340 - (x - 300) * (257 / 1150)})`}>
          <path d="M0 0v7" stroke={c.cable} strokeWidth={2} />
          <circle cy={17} r={11} fill={moment === "noche" ? "#f4c768" : "#dce6ea"} />
          <path d="M-11 17a11 11 0 0 0 22 0z" fill="#b8460f" />
          <path d="M-11 17h22" stroke="#14222b" strokeWidth={2} />
          <circle cy={17} r={11} fill="none" stroke="#14222b" strokeWidth={2} />
        </g>
      ))}
    </svg>
  );
}
