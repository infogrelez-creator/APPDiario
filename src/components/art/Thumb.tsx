import type { ReactNode } from "react";
import type { ArtKind } from "@/lib/illustrate";
import { FOOD_ART } from "./food";

const INK = "#22304a", W = "#fff", RED = "#e2553a", YEL = "#f6b73c", GRN = "#3a9d7c", BLU = "#3d7fc4", PUR = "#7a5bb0", SKIN = "#e5a37a", GREY = "#c3ccd6", BRN = "#a86b3c";

/* ── Figuras de los ejercicios: cabeza, torso, brazos y piernas como trazos gruesos ── */
function Figure({ head, torso, arms, legs, children }: { head: [number, number]; torso: string; arms: string; legs: string; children?: ReactNode }) {
  const [x, y] = head;
  return (
    <>
      {children}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={legs} stroke={INK} strokeWidth={6} />
        <path d={torso} stroke={RED} strokeWidth={10} />
        <path d={arms} stroke={SKIN} strokeWidth={4.5} />
      </g>
      <circle cx={x} cy={y} r={5.5} fill={SKIN} />
      <path d={`M${x - 5.7} ${y - 0.5}a5.7 5.7 0 0 1 11.4 0q-3-3.4-6-2.6t-5.4 2.6z`} fill="#4a2f22" />
    </>
  );
}
const Ground = () => <path d="M6 59.5h52" stroke={INK} strokeOpacity={0.25} strokeWidth={2.5} strokeLinecap="round" />;
const Plate = ({ x, y, r = 8 }: { x: number; y: number; r?: number }) => (
  <><circle cx={x} cy={y} r={r} fill={INK} /><circle cx={x} cy={y} r={r * 0.62} fill={BLU} /><circle cx={x} cy={y} r={2} fill={W} /></>
);
const Bell = ({ x, y }: { x: number; y: number }) => (
  <g fill={INK}><rect x={x - 6} y={y - 3.5} width={3.6} height={7} rx={1.2} /><rect x={x + 2.4} y={y - 3.5} width={3.6} height={7} rx={1.2} /><rect x={x - 3} y={y - 1} width={6} height={2} /></g>
);
const Bar = () => <path d="M8 60V9h48v51" fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />;
const LongBar = ({ y }: { y: number }) => (
  <g><path d={`M6 ${y}h52`} stroke={INK} strokeWidth={2.4} />{[[8, 14], [51, 57]].map(([a]) => <rect key={a} x={a} y={y - 7} width={5} height={14} rx={1.6} fill={BLU} />)}</g>
);

const ART: Record<ArtKind, ReactNode> = {
  ...FOOD_ART,
  /* ── Trabajo ── */
  phone: <><rect x={19} y={7} width={26} height={50} rx={6} fill={INK} /><rect x={22} y={13} width={20} height={36} rx={2} fill={W} /><circle cx={32} cy={31} r={8} fill={GRN} /><path d="M28.6 28q0 6 6.6 6.6l1-2-2.4-1.3-1 .9q-1.5-.7-1.9-1.9l.9-1-1.2-2.4z" fill={W} /><path d="M48 21q5 5 0 11M52 16q9 10 0 21" fill="none" stroke={GRN} strokeWidth={2.6} strokeLinecap="round" /></>,
  mail: <><rect x={8} y={17} width={48} height={33} rx={4} fill={W} /><path d="M8 47l17-14h14l17 14q-1 3-4 3H12q-3 0-4-3z" fill="#dfe7ef" /><path d="M9 19l23 19 23-19q-1-2-3-2H12q-2 0-3 2z" fill={YEL} /><circle cx={52} cy={17} r={6.5} fill={RED} /></>,
  invoice: <><path d="M14 7h30v50l-5-4-5 4-5-4-5 4-5-4-5 4z" fill={W} /><path d="M20 17h18M20 24h12M20 31h15" stroke={GREY} strokeWidth={3} strokeLinecap="round" /><circle cx={44} cy={42} r={12} fill={GRN} /><path d="M49 37q-7-4-9 2-1 3 0 6 2 6 9 2M37 40.5h8M37 44h8" fill="none" stroke={W} strokeWidth={2.3} strokeLinecap="round" /></>,
  meeting: <><circle cx={20} cy={31} r={7} fill={SKIN} /><path d="M13 30a7 7 0 0 1 14 0q-6-4-14 0z" fill={INK} /><path d="M7 57q0-16 13-16t13 16z" fill={BLU} /><circle cx={45} cy={31} r={7} fill="#b9764f" /><path d="M37.5 36v-6a7.5 7.5 0 0 1 15 0v6l-3-7h-9z" fill="#4a2f22" /><path d="M32 57q0-16 13-16t13 16z" fill={YEL} /><path d="M20 6h25q4 0 4 4v5q0 4-4 4H34l-4 4-1-4h-9q-4 0-4-4v-5q0-4 4-4z" fill={W} /><path d="M23 12.5h19" stroke={GREY} strokeWidth={3} strokeLinecap="round" strokeDasharray="0.1 6" /></>,
  parcel: <><path d="M8 22l24-11 24 11v25L32 58 8 47z" fill="#d79a5c" /><path d="M8 22l24 11v25L8 47z" fill="#c08345" /><path d="M8 22l24-11 24 11-24 11z" fill="#ecb87c" /><path d="M19 17l24 11v9l-6 2.7v-9L13.5 19.5z" fill={W} opacity={0.9} /><path d="M13 41l8 3.6" stroke={INK} strokeWidth={2.5} strokeLinecap="round" /></>,
  card: <><rect x={12} y={12} width={44} height={29} rx={5} fill={PUR} transform="rotate(8 34 26)" /><rect x={7} y={22} width={46} height={31} rx={5} fill={BLU} /><path d="M7 29h46v7H7z" fill={INK} /><rect x={12} y={42} width={11} height={5} rx={1.5} fill={YEL} /><path d="M36 45h12" stroke={W} strokeWidth={3} strokeLinecap="round" /></>,
  laptop: <><rect x={12} y={12} width={40} height={30} rx={4} fill={INK} /><rect x={15} y={15} width={34} height={24} rx={1.5} fill={W} /><path d="M19 34v-6M25 34V23M31 34v-9M37 34V19" stroke={GRN} strokeWidth={4} /><circle cx={43.5} cy={21} r={2.5} fill={YEL} /><path d="M5 44h54l-3 7q-1 2-3 2H11q-2 0-3-2z" fill="#8f9db0" /><path d="M26 44h12l-1 3H27z" fill={INK} /></>,
  megaphone: <><path d="M12 27l30-15v32L12 36z" fill={RED} /><path d="M42 12v32q6-3 6-16t-6-16z" fill="#b83e27" /><rect x={7} y={26} width={9} height={11} rx={3} fill={INK} /><path d="M17 37l4 15h7l-4-13z" fill={INK} /><path d="M52 18l5-4M54 28h6M52 38l5 4" stroke={YEL} strokeWidth={3} strokeLinecap="round" /></>,
  shirt: <><path d="M23 10L7 19l6 12 6-3v28h26V28l6 3 6-12-16-9q-2 7-9 7t-9-7z" fill={GRN} /><path d="M23 10q2 7 9 7t9-7l-3-1.5q-1 5-6 5t-6-5z" fill="#2c7a60" /><path d="M36 28h6v7l-3 2-3-2z" fill={W} /></>,
  idea: <><path d="M32 7a18 18 0 0 0-10 33q2 2 2 6h16q0-4 2-6A18 18 0 0 0 32 7z" fill={YEL} /><path d="M27 45V32l5 3 5-3v13" fill="none" stroke={W} strokeWidth={2.5} strokeLinejoin="round" /><rect x={24} y={46} width={16} height={5} rx={2} fill={INK} /><rect x={27} y={52} width={10} height={5} rx={2.5} fill={INK} /></>,
  person: <><circle cx={32} cy={24} r={11} fill={SKIN} /><path d="M20.5 24a11.5 11.5 0 0 1 23 0q-3-6-10-6-6 4-13 6z" fill="#4a2f22" /><path d="M11 58q0-20 21-20t21 20z" fill={INK} /><path d="M26 38.5l6 8 6-8z" fill={W} /><path d="M32 44l3 4-3 10-3-10z" fill={RED} /></>,
  skill: <><rect x={10} y={8} width={36} height={48} rx={4} fill={W} /><path d="M10 12q0-4 4-4h28q4 0 4 4v7H10z" fill={GRN} /><path d="M17 29h16M17 37h11M17 45h8" stroke={GREY} strokeWidth={3} strokeLinecap="round" /><path d="M28 56L46 33" stroke={INK} strokeWidth={5} strokeLinecap="round" /><path d="M43 37l3-4" stroke={W} strokeWidth={5} strokeLinecap="round" /><path d="M50 15l2.6 7.4L60 25l-7.4 2.6L50 35l-2.6-7.4L40 25l7.4-2.6z" fill={YEL} /></>,
  fault: <><path d="M29 9q3-5 6 0l23 41q3 6-4 6H10q-7 0-4-6z" fill={YEL} /><path d="M32 23v14" stroke={INK} strokeWidth={6} strokeLinecap="round" /><circle cx={32} cy={47} r={3.6} fill={INK} /></>,

  /* ── Personal ── */
  cart: <><path d="M21 7l-1 15h9l2-13zM33 6l-2 16h10l3-13z" fill={GRN} /><circle cx={45} cy={18} r={6} fill={RED} /><path d="M12 22h42l-5 22H18z" fill={YEL} /><path d="M24 27l1 12M33 27v12M42 27l-1 12" stroke={W} strokeWidth={2.6} strokeLinecap="round" /><path d="M5 14h5l8 34h32" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /><circle cx={23} cy={54} r={4} fill={INK} /><circle cx={45} cy={54} r={4} fill={INK} /></>,
  gift: <><rect x={11} y={27} width={42} height={30} rx={3} fill={RED} /><rect x={8} y={20} width={48} height={11} rx={3} fill="#c4412a" /><path d="M28 20h8v37h-8z" fill={YEL} /><path d="M32 20q-14 0-14-7t7-5q5 2 7 12 2-10 7-12 7-2 7 5t-14 7z" fill="none" stroke={YEL} strokeWidth={4} strokeLinejoin="round" /></>,
  tooth: <><path d="M32 14q-7-5-13-3-8 3-6 15 1 7 4 11 2 5 3 13 1 7 5 6 3-1 4-9 1-6 3-6t3 6q1 8 4 9 4 1 5-6 1-8 3-13 3-4 4-11 2-12-6-15-6-2-13 3z" fill={W} /><path d="M19 17q-2 3-1 8" fill="none" stroke="#cfdbe6" strokeWidth={3.5} strokeLinecap="round" /><path d="M52 8l1.5 4 4 1.5-4 1.5L52 19l-1.5-4-4-1.5 4-1.5z" fill={YEL} /></>,
  health: <><path d="M32 56Q8 40 8 24q0-13 12-13 8 0 12 8 4-8 12-8 12 0 12 13 0 16-24 32z" fill={RED} /><path d="M28 22h8v7h7v8h-7v7h-8v-7h-7v-8h7z" fill={W} /></>,
  meal: <><circle cx={32} cy={34} r={19} fill={W} /><circle cx={32} cy={34} r={13} fill="#e8eef3" /><path d="M23 35q9-9 18-1-2 9-10 9-7 0-8-8z" fill={RED} /><circle cx={29} cy={30} r={4} fill={GRN} /><circle cx={36} cy={29} r={3} fill={YEL} /><path d="M7 14v9q0 4 3 4v26M13 14v9q0 4-3 4M10 14v10M56 53V14q-6 4-5 20h5" fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" /></>,
  coffee: <><path d="M23 18q-4-4 0-8M32 18q-4-4 0-8M41 18q-4-4 0-8" fill="none" stroke={W} strokeWidth={3} strokeLinecap="round" /><path d="M45 28h5q7 0 7 7t-7 7h-6" fill="none" stroke={RED} strokeWidth={4.5} /><path d="M13 24h34v14q0 13-13 13h-8q-13 0-13-13z" fill={RED} /><ellipse cx={30} cy={24} rx={17} ry={4} fill="#5b3524" /><path d="M8 55h44" stroke={INK} strokeWidth={4} strokeLinecap="round" /></>,
  washing: <><rect x={11} y={7} width={42} height={50} rx={5} fill={W} /><path d="M11 18V12q0-5 5-5h32q5 0 5 5v6z" fill="#dbe4ec" /><circle cx={45} cy={12.5} r={2.6} fill={RED} /><path d="M16 12.5h11" stroke={INK} strokeWidth={3} strokeLinecap="round" /><circle cx={32} cy={37} r={14.5} fill={INK} /><circle cx={32} cy={37} r={11} fill="#a9d3ee" /><path d="M21 38q6-5 11 0t11 0q-1 10-11 10T21 38z" fill={BLU} /><circle cx={29} cy={32} r={2} fill={W} /><circle cx={36} cy={30} r={1.5} fill={W} /></>,
  key: <><path d="M10 32L32 12l22 20v23H10z" fill={W} /><path d="M5 33L32 8l27 25" fill="none" stroke={RED} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" /><circle cx={32} cy={33} r={6.5} fill="none" stroke={YEL} strokeWidth={4.5} /><path d="M32 40v13M32 46h6M32 52h5" stroke={YEL} strokeWidth={4} strokeLinecap="round" /></>,
  train: <><rect x={14} y={7} width={36} height={42} rx={9} fill={BLU} /><rect x={19} y={14} width={26} height={15} rx={3} fill={W} /><path d="M32 14v15" stroke={BLU} strokeWidth={2.5} /><path d="M14 34h36v5H14z" fill={YEL} /><circle cx={22} cy={43.5} r={2.6} fill={W} /><circle cx={42} cy={43.5} r={2.6} fill={W} /><path d="M20 50l-6 8M44 50l6 8M17 54h30" stroke={INK} strokeWidth={3} strokeLinecap="round" /></>,
  plane: <><path d="M8 50q9-5 18 0t18 0 14 0" fill="none" stroke={W} strokeWidth={4} strokeLinecap="round" /><g transform="rotate(-22 32 28)"><path d="M8 28q0-5 7-5h34q8 0 8 5t-8 5H15q-7 0-7-5z" fill={W} /><path d="M28 27h11L27 46h-6zM30 23h9L30 9h-5z" fill={BLU} /><path d="M9 26L6 13h6l8 10z" fill={RED} /><path d="M43 26.5h7" stroke={INK} strokeWidth={2.5} strokeLinecap="round" /></g></>,
  car: <><path d="M17 17h27q3 0 4 3l5 12H11z" fill={INK} /><path d="M20 21h10v10H15zM34 21h9l5 10H34z" fill="#bfe0f3" /><rect x={5} y={30} width={54} height={17} rx={6} fill={RED} /><path d="M52 36h7M5 36h5" stroke={YEL} strokeWidth={4} /><circle cx={18} cy={47} r={7} fill={INK} /><circle cx={46} cy={47} r={7} fill={INK} /><circle cx={18} cy={47} r={2.6} fill={W} /><circle cx={46} cy={47} r={2.6} fill={W} /></>,
  book: <><path d="M32 17Q21 9 7 13v38q14-4 25 4z" fill={W} /><path d="M32 17q11-8 25-4v38q-14-4-25 4z" fill="#e3eaf1" /><path d="M13 22q7-1 13 2M13 30q7-1 13 2M13 38q7-1 13 2" stroke={GREY} strokeWidth={2.6} strokeLinecap="round" fill="none" /><path d="M43 11h8v20l-4-4-4 4z" fill={RED} /><path d="M7 51q14-4 25 4 11-8 25-4v4q-14-4-25 4-11-8-25-4z" fill={BLU} /></>,
  ticket: <g transform="rotate(-14 32 32)"><path d="M7 19h50v8q-5 1-5 5.5t5 5.5v8H7v-8q5-1 5-5.5T7 27z" fill={YEL} /><path d="M42 21v23" stroke={W} strokeWidth={2.6} strokeDasharray="3 3.5" /><path d="M26 24l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9-4.3-4.1 5.9-.8z" fill={RED} /></g>,
  scissors: <><path d="M20 8l17 32M44 8L27 40" stroke="#8f9db0" strokeWidth={5.5} strokeLinecap="round" /><circle cx={32} cy={30} r={2.5} fill={INK} /><circle cx={22} cy={47} r={7.5} fill="none" stroke={RED} strokeWidth={5} /><circle cx={42} cy={47} r={7.5} fill="none" stroke={RED} strokeWidth={5} /></>,
  pet: <><path d="M15 27L11 9l13 8h16l13-8-4 18z" fill={BRN} /><ellipse cx={32} cy={34} rx={20} ry={19} fill={BRN} /><ellipse cx={32} cy={42} rx={11} ry={9} fill="#f3dcc2" /><circle cx={24} cy={31} r={2.8} fill={INK} /><circle cx={40} cy={31} r={2.8} fill={INK} /><path d="M28 38h8l-4 4.5z" fill={INK} /><path d="M32 42v2q-3 4-6 1M32 44q3 4 6 1" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" /></>,
  papers: <><rect x={18} y={7} width={34} height={44} rx={3} fill="#dbe4ec" transform="rotate(7 35 29)" /><rect x={11} y={11} width={35} height={46} rx={3} fill={W} /><path d="M17 20h23M17 27h23M17 34h13" stroke={GREY} strokeWidth={3} strokeLinecap="round" /><circle cx={36} cy={45} r={8} fill="none" stroke={RED} strokeWidth={3} /><path d="M32.5 45l2.6 2.6 4.5-5" fill="none" stroke={RED} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" /></>,
  friends: <><circle cx={18} cy={26} r={8} fill={SKIN} /><path d="M9.5 26a8.5 8.5 0 0 1 17 0q-8-4-17 0z" fill={BRN} /><path d="M5 56q0-19 13-19t13 19z" fill={GRN} /><circle cx={46} cy={26} r={8} fill="#b9764f" /><path d="M37.5 27a8.5 8.5 0 0 1 17 0l-5-5h-7z" fill={INK} /><path d="M33 56q0-19 13-19t13 19z" fill={PUR} /><path d="M32 19q-8-5-8-9.5T28 5q3 0 4 3 1-3 4-3 4 0 4 4.5T32 19z" fill={RED} /></>,
  mountain: <><circle cx={47} cy={16} r={7} fill={YEL} /><path d="M4 53L25 16l21 37z" fill={BLU} /><path d="M25 16l-8 14 5-2 4 4 4-4 4 2z" fill={W} /><path d="M27 53l15-24 18 24z" fill="#2c5f96" /><path d="M42 29l-6 9.5 5-2 3 3 4-2.5z" fill={W} /><path d="M3 52h58v4q0 3-3 3H6q-3 0-3-3z" fill={GRN} /><path d="M30 59q-5-4 3-7" fill="none" stroke={W} strokeWidth={2.5} /></>,
  plant: <><path d="M32 40V20" stroke="#2c7a60" strokeWidth={3} /><path d="M32 30Q12 31 11 13q20 0 21 17zM32 24Q33 7 51 7q1 18-19 17zM32 37q4-13 19-10-2 13-19 10z" fill={GRN} /><path d="M17 38h30l-4 20H21z" fill={RED} /><rect x={15} y={36} width={34} height={7} rx={2} fill="#c4412a" /></>,
  bed: <><path d="M44 7a10 10 0 1 0 11 13A9.5 9.5 0 0 1 44 7z" fill={YEL} /><path d="M7 22v35M57 38v19" stroke={INK} strokeWidth={4.5} strokeLinecap="round" /><rect x={7} y={40} width={50} height={11} fill={W} /><rect x={11} y={31} width={15} height={10} rx={4} fill={W} /><path d="M22 51V41q0-6 6-6h23q6 0 6 6v10z" fill={PUR} /></>,
  water: <><path d="M16 10h32l-5 44q0 4-4 4H25q-4 0-4-4z" fill={W} /><path d="M18.3 26q7-4 14 0t13.5 0l-3.3 27q0 2-3 2h-15q-3 0-3-2z" fill="#6bb3e6" /><circle cx={28} cy={38} r={2.2} fill={W} /><circle cx={36} cy={45} r={1.8} fill={W} /><path d="M35 20L42 5h7" fill="none" stroke={RED} strokeWidth={3} strokeLinecap="round" /></>,
  star: <><path d="M32 6l8 16.5 18 2.5-13 12.7 3 18L32 47.2 16 55.7l3-18L6 25l18-2.5z" fill={YEL} /><path d="M24 32l6 6 11-12" fill="none" stroke={W} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" /></>,
  clock: <><circle cx={32} cy={32} r={25} fill={BLU} /><circle cx={32} cy={32} r={19} fill={W} /><path d="M32 20v12l8 5" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" /><circle cx={32} cy={32} r={2.5} fill={RED} /></>,

  /* ── Gym ── */
  pullup: <Figure head={[32, 14]} torso="M32 25v13" arms="M29 24l-9-5 1-9M35 24l9-5-1-9" legs="M31 41l-2 8 5 6M34 41l1 8 4 5"><Bar /></Figure>,
  dips: <Figure head={[32, 12]} torso="M32 23v12" arms="M28 22l-9 2-2 8M36 22l9 2 2 8" legs="M31 38l-1 9 4 7M34 38l2 9 4 5"><path d="M17 60V34M47 60V34M11 34h12M41 34h12" stroke={INK} strokeWidth={3.5} strokeLinecap="round" /></Figure>,
  press: <Figure head={[32, 21]} torso="M32 32v9" arms="M28 31l-9-5 1-14M36 31l9-5-1-14" legs="M31 44l-5 13M33 44l5 13"><Ground /><LongBar y={11} /></Figure>,
  row: <><Figure head={[12, 25]} torso="M22 29l16 1" legs="M42 32l-5 11 5 14" arms="M22 29l12-9-4 20"><Ground /></Figure><Bell x={30} y={41} /><path d="M50 44V26M45 31l5-6 5 6" fill="none" stroke={YEL} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" /></>,
  curl: <><Figure head={[32, 14]} torso="M32 25v13" arms="M28 24l-6 10-5-9M36 24l6 10 5-9" legs="M31 42l-4 15M33 42l4 15"><Ground /></Figure><Bell x={16} y={23} /><Bell x={48} y={23} /></>,
  squat: <Figure head={[37, 14]} torso="M32 25l-7 13" arms="M32 25l8 5-7-10" legs="M24 42l15 1-5 14"><Ground /><Plate x={30} y={20} r={9.5} /></Figure>,
  deadlift: <><Figure head={[32, 12]} torso="M32 23v12" arms="M27 22l-4 18M37 22l4 18" legs="M31 39l-4 18M33 39l4 18"><Ground /></Figure><path d="M4 41h56" stroke={INK} strokeWidth={2.6} /><rect x={7} y={29} width={6} height={24} rx={2} fill={BLU} /><rect x={51} y={29} width={6} height={24} rx={2} fill={BLU} /></>,
  lunge: <><Figure head={[32, 13]} torso="M32 24v11" arms="M32 24l2 16" legs="M33 39l13 3v15M31 39l-6 12-12 5"><Ground /></Figure><Bell x={34} y={42} /></>,
  plank: <Figure head={[11, 31]} torso="M20 36l15 4" arms="M19 38v17h-9" legs="M38 41l17 13"><Ground /></Figure>,
  raise: <><Figure head={[32, 14]} torso="M32 25v13" arms="M28 24l-17 1M36 24l17 1" legs="M31 42l-4 15M33 42l4 15"><Ground /></Figure><Bell x={9} y={25} /><Bell x={55} y={25} /></>,
  bridge: <><Figure head={[12, 27]} torso="M20 33l13 2" arms="M20 33l5 6 8-9" legs="M37 36l12-1v22"><Ground /><rect x={6} y={38} width={18} height={20} rx={3} fill={GRN} /></Figure><Plate x={35} y={27} r={8} /></>,
  legraise: <Figure head={[25, 14]} torso="M25 25v12" arms="M22 24l-5-5 1-9M28 24l5-5-1-9" legs="M27 40l12-1 10-4"><Bar /></Figure>,
  pushup: <Figure head={[11, 31]} torso="M20 36l15 5" arms="M20 36l6 8-6 12" legs="M38 42l17 13"><Ground /></Figure>,
  floorpress: <><Figure head={[12, 49]} torso="M22 51h15" arms="M22 50l3-14M26 50l3-14" legs="M40 51l9-11 4 17"><Ground /></Figure><Bell x={27} y={32} /></>,
  jump: <Figure head={[32, 15]} torso="M32 26v10" arms="M28 25l-9-6-3-10M36 25l9-6 3-10" legs="M31 40l-9 5 1 7M33 40l9 5-1 7"><Ground /><path d="M8 30v8M56 30v8M13 42v6M51 42v6" stroke={YEL} strokeWidth={3} strokeLinecap="round" /></Figure>,
  run: <Figure head={[39, 11]} torso="M35 22l-4 12" arms="M36 21l8 8 7-4M34 21l-10 4-2 9" legs="M31 38l11 5-3 13M30 38l-7 10-12-2"><Ground /><path d="M5 22h10M3 31h9" stroke={YEL} strokeWidth={3} strokeLinecap="round" /></Figure>,
  climb: <Figure head={[30, 19]} torso="M31 30l1 10" arms="M27 29l-9-6 1-11M35 29l8-8 3-12" legs="M31 43l-11 1-2 10M33 43l10-1 3 7"><path d="M8 4h48v56H8z" fill="#aeb9c6" /><g><circle cx={19} cy={10} r={4} fill={YEL} /><circle cx={46} cy={8} r={4} fill={GRN} /><circle cx={18} cy={57} r={4} fill={PUR} /><circle cx={47} cy={53} r={4} fill={YEL} /><circle cx={50} cy={27} r={3.5} fill={PUR} /><circle cx={13} cy={34} r={3} fill={GRN} /></g></Figure>,
  stopwatch: <><rect x={27} y={4} width={10} height={8} rx={2} fill={INK} /><path d="M49 15l4 4" stroke={INK} strokeWidth={5} strokeLinecap="round" /><circle cx={32} cy={35} r={23} fill={RED} /><circle cx={32} cy={35} r={17} fill={W} /><path d="M32 35V18a17 17 0 0 1 14.7 25.5z" fill={YEL} /><circle cx={32} cy={35} r={3} fill={INK} /></>,
  dumbbell: <g transform="rotate(-20 32 32)"><path d="M16 32h32" stroke="#8f9db0" strokeWidth={6} /><rect x={12} y={17} width={9} height={30} rx={3} fill={INK} /><rect x={43} y={17} width={9} height={30} rx={3} fill={INK} /><rect x={5} y={22} width={8} height={20} rx={3} fill={RED} /><rect x={51} y={22} width={8} height={20} rx={3} fill={RED} /></g>,

  /* ── Francés ── */
  news: <><path d="M49 20h8v31q0 5-4.5 5T48 51z" fill={GREY} /><path d="M7 9h42v42q0 5 4 5H12q-5 0-5-5z" fill={W} /><path d="M13 17h30" stroke={INK} strokeWidth={5} /><rect x={13} y={25} width={14} height={13} fill={BLU} /><path d="M13 38l5-6 4 4 2-2 3 4z" fill={W} /><path d="M32 27h11M32 32h11M32 37h11M13 44h30M13 49h22" stroke={GREY} strokeWidth={2.6} /></>,
  grammar: <><rect x={6} y={26} width={30} height={30} rx={5} fill={PUR} transform="rotate(-6 21 41)" /><rect x={30} y={9} width={27} height={27} rx={5} fill={YEL} transform="rotate(8 43 22)" /><g fill="none" stroke={W} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round"><path d="M16 44h10.5q0-7-5.5-7t-5.5 7 6 6.5q3 0 4.5-2M21 33l4-3" /><path d="M48 19q-9-3-9 4t9 4M43.5 28.5l2 1.5-2.5 2.5" /></g><rect x={40} y={41} width={17} height={16} rx={4} fill={RED} /><path d="M44.5 49l3 3 5-6" fill="none" stroke={W} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" /></>,
  vocab: <><rect x={20} y={8} width={32} height={42} rx={5} fill={PUR} transform="rotate(12 36 29)" /><rect x={10} y={13} width={33} height={43} rx={5} fill={W} transform="rotate(-6 26 34)" /><path d="M18 31q8-10 17-1-1 9-8 9t-9-8z" fill={RED} /><path d="M27 25q1-5 6-5" fill="none" stroke={GRN} strokeWidth={3} strokeLinecap="round" /><path d="M20 47.5l14-1.5" stroke={GREY} strokeWidth={3.5} strokeLinecap="round" /></>,
  writing: <><rect x={8} y={12} width={38} height={46} rx={3} fill={W} /><path d="M15 23h22M15 31h16M15 39h10" stroke={GREY} strokeWidth={3} strokeLinecap="round" /><path d="M29 50l2-10L52 13q3-3 6 0t1 6L38 46z" fill={BLU} /><path d="M29 50l2-10 7 6z" fill={INK} /><path d="M49 17l7 5.5" stroke={W} strokeWidth={2} /><path d="M14 51q4-4 7 0t6 0" fill="none" stroke={PUR} strokeWidth={2.6} strokeLinecap="round" /></>,
  cafe: <><path d="M32 7L17 57M32 7l15 50" stroke={INK} strokeWidth={5} strokeLinecap="round" fill="none" /><path d="M25 32h14M21 44h22" stroke={INK} strokeWidth={4.5} /><path d="M24 57q8-12 16 0" fill="none" stroke={INK} strokeWidth={3.5} /><path d="M10 17h9v6h-9z" fill={BLU} /><path d="M19 17h6v6h-6z" fill={W} /><path d="M25 17h6v6h-6z" fill={RED} /></>,
};

/** Miniatura ilustrada. Es decorativa: el texto al lado ya dice qué es. */
export default function Thumb({ kind, area, size = "md" }: { kind: ArtKind; area?: string | null; size?: "sm" | "md" | "lg" }) {
  return (
    <span className={`thumb ${size} a-${area ?? "calendario"}`} aria-hidden="true">
      <svg viewBox="0 0 64 64">{ART[kind]}</svg>
    </span>
  );
}

/** Lista vacía con dibujo. */
export function Empty({ kind, area, children }: { kind: ArtKind; area: string; children: ReactNode }) {
  return (
    <div className="empty art">
      <Thumb kind={kind} area={area} size="lg" />
      <div>{children}</div>
    </div>
  );
}
