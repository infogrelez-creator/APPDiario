"use client";
import type { ReactNode } from "react";
import { useProfile } from "@/lib/profile";

export type SceneKey = "grelez" | "calendario" | "personal" | "gym" | "frances";

/*
 * Una escena por sección. Lienzo de 300×200 con el suelo en y=164 (82 %): el contenedor
 * (.scene) pinta cielo y suelo con esa misma proporción, así el dibujo encaja en cualquier ancho.
 */
const INK = "#22304a", W = "#fff", RED = "#e2553a", YEL = "#f6b73c", SKIN = "#e5a37a";

const Grelez = () => (
  <>
    <path d="M20 164V96h46v68zM234 164V78h50v86z" fill="#a9d2c2" />
    <path d="M30 108h10v12H30zM48 108h10v12H48zM30 130h10v12H30zM48 130h10v12H48zM246 92h10v14h-10zM264 92h10v14h-10zM246 118h10v14h-10zM264 118h10v14h-10z" fill="#cfe6dc" />
    <path d="M72 30h156v136H72z" fill="#2d6a5d" />
    <path d="M66 24h168v10H66z" fill="#1f4e45" />
    {[88, 134, 180].map((x) => (
      <g key={x}><rect x={x} y={44} width={32} height={34} rx={2} fill="#ffe3a0" /><path d={`M${x + 16} 44v34M${x} 60h32`} stroke="#1f4e45" strokeWidth={2.5} /></g>
    ))}
    <rect x={82} y={84} width={136} height={20} rx={3} fill={W} />
    <text x={150} y={99.5} textAnchor="middle" fontSize={16} fontWeight={700} fill="#1f4e45" style={{ fontFamily: "var(--display)" }}>Grelez</text>
    <rect x={86} y={118} width={56} height={46} fill="#ffe9b8" />
    <path d="M94 164v-20h16v20zM114 164v-28h20v28z" fill="#c08345" /><path d="M100 144h4v7h-4zM121 136h6v9h-6z" fill={W} opacity={0.8} />
    <rect x={158} y={118} width={34} height={46} fill="#163a33" /><rect x={163} y={123} width={24} height={26} fill="#9fd0e8" /><circle cx={186} cy={155} r={2} fill={YEL} />
    <path d="M80 106h140l6 14H74z" fill={W} />
    {[74, 112, 150, 188].map((x) => <path key={x} d={`M${x + 3 + (150 - x) * 0.04} 106h17l-1 14h-19z`} fill={RED} />)}
    <path d="M203 164l-3-16h18l-3 16z" fill={RED} /><circle cx={203} cy={141} r={8} fill="#3a9d7c" /><circle cx={214} cy={139} r={9} fill="#46b18d" /><circle cx={208} cy={131} r={7} fill="#3a9d7c" />
    <g fill="none" stroke={INK} strokeWidth={2.5}><circle cx={246} cy={167} r={11} /><circle cx={278} cy={167} r={11} /><path d="M246 167l8-17h17l7 17M254 150l9 17 8-17M263 167h-17M271 150l-2-6h7M250 148h8" stroke={RED} strokeLinejoin="round" /></g>
  </>
);

/** El taller de Nuiblanche: percha con ropa, maniquí con un vestido y máquina de coser. */
const Nuiblanche = () => (
  <>
    <path d="M196 24h76v74h-76z" fill={W} /><path d="M202 30h64v62h-64z" fill="#14222b" /><path d="M246 46a13 13 0 1 0 8 22 11 11 0 0 1-8-22z" fill="#ffe3a0" />
    {[[214, 42], [222, 74], [258, 82], [212, 60]].map(([x, y]) => <circle key={x} cx={x} cy={y} r={1.8} fill={W} />)}
    <path d="M26 176V44h98v132" fill="none" stroke={INK} strokeWidth={5} strokeLinejoin="round" /><path d="M16 178h20M114 178h20" stroke={INK} strokeWidth={5} strokeLinecap="round" />
    {[46, 75, 104].map((x) => <path key={x} d={`M${x} 44v8M${x - 11} 60l11-8 11 8`} fill="none" stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />)}
    <path d="M35 60h22l4 10v44H31V70z" fill="#2d6a5d" /><path d="M46 60v54" stroke="#1f4e45" strokeWidth={2.5} />
    <path d="M67 60h16l-2 16 9 58H60l9-58z" fill={W} /><path d="M69 76h12" stroke="#a9d2c2" strokeWidth={3} />
    <path d="M93 60h22l8 18-8 4-1-5v33H94V77l-1 5-8-4z" fill={RED} /><path d="M99 60q5 7 10 0" fill="none" stroke="#b83e27" strokeWidth={2.5} />
    <path d="M164 138v36M148 178l16-8 16 8" fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M159 50h10v12h-10z" fill="#c08345" /><path d="M159 62h10l12 7-3 27h-28l-3-27z" fill="#f3dcc2" /><path d="M150 76q14 10 28 0l-1 20 12 46h-50l12-46z" fill={YEL} /><path d="M151 96h26" stroke="#c9821b" strokeWidth={4} /><path d="M158 104l-5 34M170 104l5 34" stroke="#dd9f2c" strokeWidth={2.5} />
    <path d="M200 140h88v7h-88z" fill="#c08345" /><path d="M208 147v31M280 147v31" stroke="#8a5a2c" strokeWidth={5} />
    <path d="M214 132h62v8h-62z" fill="#163a33" /><path d="M222 104h48q5 0 5 5v23h-16v-14h-24v8h-13z" fill="#2d6a5d" /><path d="M228 126v11" stroke={INK} strokeWidth={2.5} /><circle cx={276} cy={113} r={6} fill={YEL} /><path d="M244 104v-8h8v8z" fill={RED} />
    <path d="M214 138q-12 2-14 20 8 6 18 2 0-14 8-22z" fill={W} />
  </>
);

const Calendario = ({ day }: { day?: number }) => (
  <>
    <path d="M84 176l10-14h112l10 14z" fill="#7ba7d0" />
    <rect x={90} y={30} width={120} height={136} rx={10} fill="#1f4a77" />
    <rect x={90} y={26} width={120} height={134} rx={10} fill={W} />
    <path d="M90 60V36q0-10 10-10h100q10 0 10 10v24z" fill={RED} />
    {[114, 138, 162, 186].map((x) => <rect key={x} x={x - 3} y={16} width={6} height={22} rx={3} fill={INK} />)}
    <text x={150} y={130} textAnchor="middle" fontSize={68} fontWeight={700} fill="#1f4a77" style={{ fontFamily: "var(--display)" }}>{day ?? ""}</text>
    <path d="M112 146h76" stroke="#cfe1f3" strokeWidth={6} strokeLinecap="round" /><path d="M112 146h46" stroke="#3a9d7c" strokeWidth={6} strokeLinecap="round" />
    <circle cx={248} cy={74} r={27} fill="#1f4a77" /><circle cx={248} cy={74} r={21} fill={W} /><path d="M248 60v14l10 6" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /><circle cx={248} cy={74} r={3} fill={RED} />
    <g><path d="M30 166v-34h36v34q0 6-6 6H36q-6 0-6-6z" fill="#2a5a8c" /><path d="M38 132l-6-34 7-2 6 36z" fill={YEL} /><path d="M32 98l2-9 5 7z" fill={INK} /><path d="M47 132V90h8v42z" fill={RED} /><path d="M47 90l4-9 4 9z" fill="#f3dcc2" /><path d="M58 132l8-30 5 1-7 29z" fill="#3a9d7c" /></g>
    <path d="M232 172v-24h30v24q0 3-3 3h-24q-3 0-3-3z" fill={W} /><path d="M262 153q10 0 10 8t-10 8" fill="none" stroke={W} strokeWidth={4} /><path d="M241 142q-4-5 0-10M251 142q-4-5 0-10" fill="none" stroke={W} strokeWidth={3} strokeLinecap="round" />
  </>
);

const Personal = () => (
  <>
    <rect x={30} y={28} width={72} height={78} rx={4} fill={W} /><rect x={36} y={34} width={60} height={66} fill="#a9d3ee" />
    <path d="M36 100V84l16-22 14 18 10-12 20 26v6z" fill="#5d8fb8" /><path d="M52 62l-6 8.5 6-2 6 3z" fill={W} /><circle cx={82} cy={48} r={7} fill={YEL} /><path d="M66 34v66M36 67h60" stroke={W} strokeWidth={4} />
    <path d="M244 172V62" stroke={INK} strokeWidth={4} /><path d="M228 174h32" stroke={INK} strokeWidth={5} strokeLinecap="round" /><path d="M230 34h28l12 32h-52z" fill={RED} />
    <path d="M124 172v8M206 172v8" stroke={INK} strokeWidth={6} strokeLinecap="round" />
    <path d="M122 140V84q0-18 18-18h50q18 0 18 18v56z" fill="#c9821b" /><path d="M108 172v-50q0-12 11-12t11 12v24h70v-24q0-12 11-12t11 12v50q0 4-4 4H112q-4 0-4-4z" fill="#a26a12" /><rect x={128} y={132} width={74} height={20} rx={7} fill="#e09a34" />
    <path d="M140 133q-2-20 20-21 6 0 12 3 2-9 5-9l5 5h6l5-5q4 6 2 14-3 13-19 13z" fill="#43495a" /><path d="M141 131q-12 2-10-9" fill="none" stroke="#43495a" strokeWidth={6} strokeLinecap="round" /><path d="M178 118q2 2 4 0M187 118q2 2 4 0" fill="none" stroke={W} strokeWidth={1.8} strokeLinecap="round" />
    <path d="M52 178l-5-28h34l-5 28z" fill={W} /><path d="M64 150Q40 148 38 124q22 2 26 26zM64 150q-6-26 4-42 14 18-4 42zM64 150q4-20 26-22-2 20-26 22z" fill="#3a9d7c" />
    <rect x={264} y={160} width={28} height={7} rx={1.5} fill="#3d7fc4" /><rect x={267} y={167} width={26} height={7} rx={1.5} fill={RED} /><rect x={263} y={174} width={30} height={7} rx={1.5} fill={W} />
  </>
);

const Gym = () => (
  <>
    <path d="M210 0h76v164h-76z" fill="#e79c7a" /><path d="M210 60l30-60h46v90l-40 74h-36z" fill="#efae90" />
    {[[226, 34, YEL], [262, 22, "#7a5bb0"], [246, 66, "#3a9d7c"], [270, 92, YEL], [226, 104, "#3d7fc4"], [256, 128, RED], [232, 146, YEL]].map(([x, y, c]) => (
      <path key={`${x}-${y}`} d={`M${Number(x) - 8} ${y}q2-9 10-7t7 9-9 6-8-8z`} fill={c as string} />
    ))}
    <path d="M58 176V22h112v154" fill="none" stroke={INK} strokeWidth={7} strokeLinejoin="round" /><path d="M46 178h24M158 178h24" stroke={INK} strokeWidth={7} strokeLinecap="round" />
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M110 104l-5 24 12 18M118 104l3 24 11 14" stroke={INK} strokeWidth={13} /><path d="M117 146l8-1M132 142l8-2" stroke={W} strokeWidth={8} />
      <path d="M106 62q8 4 16 0l-2 38h-12z" stroke="#3d7fc4" fill="#3d7fc4" strokeWidth={13} />
      <path d="M102 60l-19-11 2-26M126 60l19-11-2-26" stroke={SKIN} strokeWidth={10} />
    </g>
    <path d="M109 48h10v10h-10z" fill="#d08e66" /><circle cx={114} cy={36} r={13} fill={SKIN} /><path d="M100.5 36a13.5 13.5 0 0 1 27 0q-6-8-13-6-6 3-14 6z" fill="#4a2f22" /><path d="M109 40q5 4 10 0" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
    <path d="M6 164h206" stroke="#8f9db0" strokeWidth={5} strokeLinecap="round" />
    {[14, 190].map((x) => <g key={x}><rect x={x} y={140} width={9} height={48} rx={4} fill={INK} /><rect x={x + 11} y={146} width={7} height={36} rx={3} fill={RED} /></g>)}
    <path d="M236 184q-8-4-6-14 2-8 12-8t12 8q2 10-6 14z" fill={INK} /><path d="M234 166q-3-16 8-16t8 16" fill="none" stroke={INK} strokeWidth={5} />
  </>
);

const Frances = () => (
  <>
    <path d="M14 164V54h76v110z" fill="#cdbfe6" /><path d="M10 54l14-24h56l14 24z" fill="#8e78b8" /><path d="M26 66h16v26H26zM60 66h16v26H60zM26 108h16v26H26zM60 108h16v26H60z" fill="#ffe9b8" /><path d="M24 92h20M58 92h20M24 134h20M58 134h20" stroke="#6a4c93" strokeWidth={3} />
    <g stroke="#9a86c4" fill="none" strokeLinecap="round"><path d="M262 34l-26 130M262 34l26 130" strokeWidth={6} /><path d="M253 82h18M246 116h32M262 34V18" strokeWidth={4.5} /><path d="M243 164q19-32 38 0" strokeWidth={4} /></g>
    <ellipse cx={156} cy={180} rx={34} ry={6} fill={INK} /><path d="M156 112v66" stroke={INK} strokeWidth={7} />
    <ellipse cx={156} cy={114} rx={74} ry={13} fill="#4c3570" /><ellipse cx={156} cy={109} rx={74} ry={13} fill={W} />
    <path d="M168 104l12-34 40 8-10 30z" fill="#f4f1fa" /><path d="M168 104l12-34 6 1-11 34z" fill="#d6cde6" /><path d="M191 78l22 4.5" stroke={INK} strokeWidth={5} /><path d="M189 87l10 2M187 93l10 2M185 99l10 2" stroke="#b9adcf" strokeWidth={2.5} /><path d="M203 90l10 2-4 12-10-2z" fill="#3d7fc4" />
    <ellipse cx={122} cy={108} rx={25} ry={5} fill="#d6cde6" /><path d="M103 80h38v10q0 16-14 16h-10q-14 0-14-16z" fill={RED} /><ellipse cx={122} cy={80} rx={19} ry={4.5} fill="#5b3524" /><path d="M141 84q11-1 10 7t-13 7" fill="none" stroke={RED} strokeWidth={4.5} />
    <path d="M114 70q-6-7 0-14t0-14M127 70q-6-7 0-14t0-14" fill="none" stroke={W} strokeWidth={4} strokeLinecap="round" />
    <path d="M144 112q1-12 13-13 12 0 15 12-4 4-7-1-7-5-13 1-3 5-8 1z" fill="#dc9540" /><path d="M152 101l1 7M160 100l-1 6M166 103l-2 5" stroke="#b06f25" strokeWidth={2} strokeLinecap="round" />
  </>
);

export default function Scene({ name, day }: { name: SceneKey; day?: number }) {
  const { business } = useProfile();
  const art: Record<SceneKey, ReactNode> = {
    grelez: business === "nuiblanche" ? <Nuiblanche /> : <Grelez />, calendario: <Calendario day={day} />, personal: <Personal />, gym: <Gym />, frances: <Frances />,
  };
  return (
    <span className={`scene a-${name}`} aria-hidden="true">
      <svg viewBox="0 0 300 200">{art[name]}</svg>
    </span>
  );
}
