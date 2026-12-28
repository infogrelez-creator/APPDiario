import type { ReactNode } from "react";

const INK = "#22304a", W = "#fff", RED = "#e2553a", YEL = "#f6b73c", GRN = "#3a9d7c", BLU = "#3d7fc4", BRN = "#a86b3c";

/** Dibujos de alimentos (los usa Thumb.tsx). */
export const FOOD_ART = {
  egg: <><path d="M12 38q-5-10 5-15 3-9 14-8 10-5 16 4 11 3 8 14 4 11-7 14-6 9-16 5-14 2-20-14z" fill={W} /><circle cx={32} cy={33} r={10} fill={YEL} /><path d="M26 31q2-4 6-4" fill="none" stroke={W} strokeWidth={3} strokeLinecap="round" /></>,
  fish: <><path d="M44 32l14-12q-3 12 0 24z" fill="#2f66a0" /><path d="M5 33q17-19 41-1-23 20-41 1z" fill={BLU} /><path d="M24 23q6-9 14-6l-3 8z" fill="#2f66a0" /><circle cx={15} cy={31} r={2.6} fill={W} /><circle cx={15} cy={31} r={1.3} fill={INK} /><path d="M23 27q4 6 0 12M31 28q3 5 0 9" fill="none" stroke={W} strokeWidth={2.4} strokeLinecap="round" /></>,
  meat: <><path d="M40 40l9 9" stroke={W} strokeWidth={6} strokeLinecap="round" /><circle cx={49} cy={54} r={4.5} fill={W} /><circle cx={54} cy={49} r={4.5} fill={W} /><path d="M12 16q12-13 25-3 12 11 7 28-15 6-27-4Q5 28 12 16z" fill={BRN} /><path d="M17 20q6-7 13-5" fill="none" stroke="#d79a5c" strokeWidth={4} strokeLinecap="round" /></>,
  milk: <><path d="M20 20l5-9h14l5 9v35q0 3-3 3H23q-3 0-3-3z" fill={W} /><path d="M20 20l5-9h14l5 9z" fill="#cfdbe6" /><rect x={24} y={5} width={16} height={7} rx={2} fill={BLU} /><path d="M20 33q6-5 12 0t12 0v13H20z" fill={BLU} /></>,
  bowl: <><path d="M14 33q2-14 18-14t18 14z" fill={W} /><path d="M22 28l3-3M30 25l4 1M39 27l3 3M27 31h4" stroke="#c3ccd6" strokeWidth={2.6} strokeLinecap="round" /><circle cx={36} cy={22} r={4} fill={GRN} /><path d="M7 32h50q0 14-14 21H21Q7 46 7 32z" fill={RED} /><path d="M22 57h20" stroke={INK} strokeWidth={4} strokeLinecap="round" /></>,
  bread: <><path d="M10 26q0-13 14-13h17q14 0 14 13 0 5-5 7v18q0 3-3 3H18q-3 0-3-3V33q-5-2-5-7z" fill={BRN} /><path d="M15 26q0-8 10-8h15q10 0 10 8 0 3-5 4v19H20V30q-5-1-5-4z" fill="#f0cf9c" /><path d="M26 27l4 5M36 27l4 5" stroke={BRN} strokeWidth={3} strokeLinecap="round" /></>,
  fruit: <><path d="M32 22q-8-7-16-2-9 7-4 22 5 15 13 15 4 0 7-2 3 2 7 2 8 0 13-15 5-15-4-22-8-5-16 2z" fill={RED} /><path d="M32 22q0-9 5-14" fill="none" stroke={BRN} strokeWidth={3.6} strokeLinecap="round" /><path d="M36 15q5-9 15-6-4 9-15 6z" fill={GRN} /><path d="M17 28q-3 5-1 11" fill="none" stroke={W} strokeWidth={3.4} strokeLinecap="round" /></>,
  salad: <><path d="M12 33q-4-12 7-13 3-10 13-6 9-5 13 5 11 2 7 14z" fill={GRN} /><circle cx={24} cy={28} r={6} fill={RED} /><circle cx={41} cy={29} r={5} fill={YEL} /><path d="M32 18v10" stroke="#2c7a60" strokeWidth={3} strokeLinecap="round" /><path d="M7 33h50q0 14-14 20H21Q7 47 7 33z" fill={W} /><path d="M22 57h20" stroke={INK} strokeWidth={4} strokeLinecap="round" /></>,
} satisfies Record<string, ReactNode>;
