/** Francés: tipos, bloques de la sesión diaria (1 h, programa DALF C1) y sesión de ejemplo. */

export type Block = "noticias" | "teoria" | "gramatica" | "vocabulario" | "escritura";
export const BLOCKS: { key: Block; label: string; min: number }[] = [
  { key: "noticias", label: "Noticias", min: 10 },
  { key: "teoria", label: "Teoría", min: 10 },
  { key: "gramatica", label: "Gramática", min: 15 },
  { key: "vocabulario", label: "Vocabulario", min: 10 },
  { key: "escritura", label: "Producción escrita", min: 15 },
];
export const GOAL_MIN = 60;

export type Article = { title: string; source: string; url: string | null; text: string; questions: string[] };
export type Exercise = { prompt: string; options: string[]; answer: number; explanation: string };
export type Word = { word: string; translation: string; example: string };
export type FrContent = {
  level: string;
  articles: Article[];
  theory: { title: string; body: string; examples: string[] };
  exercises: Exercise[];
  vocab: Word[];
  writing: { task: string; type: "synthese" | "essai" | "libre"; words: number };
  sample?: boolean;
};

export type FrSession = {
  date: string;
  content: FrContent;
  done: Block[];
  answers: Record<number, number>; // índice ejercicio → opción elegida
  minutes: number;
};

export type Correction = {
  corrected: string;
  errors: { original: string; fix: string; why: string }[];
  strengths: string;
  score: number; // sobre 25 (criterios DALF)
  advice: string;
};
export type Writing = { id: string; date: string; task: string; text: string; correction: Correction | null; created_at: string };
export type VocabItem = Word & { id: string; known: boolean; added: string };

export const minutesOf = (done: Block[]) => BLOCKS.filter((b) => done.includes(b.key)).reduce((n, b) => n + b.min, 0);

/** Días seguidos con la sesión completa (hoy cuenta si ya está hecha; si no, no rompe la racha). */
export function streak(sessions: FrSession[], today: string) {
  const full = new Set(sessions.filter((s) => s.minutes >= GOAL_MIN).map((s) => s.date));
  let n = 0;
  const d = new Date(`${today}T12:00:00`);
  if (!full.has(today)) d.setDate(d.getDate() - 1);
  while (full.has(d.toLocaleDateString("sv-SE"))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Sesión de ejemplo para el modo local (Claude generará una nueva cada mañana a las 9:00). */
export const SAMPLE: FrContent = {
  sample: true,
  level: "C1",
  articles: [
    {
      title: "La semaine de quatre jours séduit de plus en plus d'entreprises françaises",
      source: "Texte d'exemple",
      url: null,
      text:
        "Longtemps cantonnée à quelques start-up audacieuses, la semaine de quatre jours gagne du terrain dans l'Hexagone. " +
        "Plusieurs PME affirment avoir constaté une baisse de l'absentéisme et une meilleure fidélisation de leurs salariés. " +
        "Pour autant, les sceptiques soulignent que ce modèle, s'il convient aux métiers de bureau, demeure difficilement " +
        "transposable aux secteurs soumis à une continuité de service, comme la santé ou la logistique. " +
        "Les syndicats, quant à eux, réclament des garanties : il ne s'agirait pas de compresser cinq jours de travail en quatre " +
        "au détriment de la santé des employés. Le débat, loin d'être tranché, met en lumière une question de fond : " +
        "comment concilier performance économique et qualité de vie au travail ?",
      questions: [
        "Quels avantages les PME mettent-elles en avant ?",
        "Pourquoi certains secteurs seraient-ils réticents ?",
        "Reformulez la « question de fond » soulevée en conclusion.",
      ],
    },
  ],
  theory: {
    title: "Exprimer la concession : bien que, quoique, même si, pour autant",
    body:
      "La concession reconnaît un fait tout en affirmant qu'il n'empêche pas le reste. « Bien que » et « quoique » " +
      "sont suivis du SUBJONCTIF. « Même si » est suivi de l'INDICATIF. « Pour autant » et « néanmoins » sont des " +
      "connecteurs qui s'utilisent en début de phrase ou après le verbe. Au C1, variez-les pour nuancer votre argumentation.",
    examples: [
      "Bien que le modèle soit séduisant, il reste coûteux.",
      "Même si le modèle est séduisant, il reste coûteux.",
      "Le modèle est séduisant. Il n'est pas pour autant applicable partout.",
    ],
  },
  exercises: [
    {
      prompt: "Bien que les résultats ___ encourageants, la direction reste prudente.",
      options: ["sont", "soient", "seront"],
      answer: 1,
      explanation: "« Bien que » exige le subjonctif : soient.",
    },
    {
      prompt: "Même si l'entreprise ___ ses objectifs, elle devra recruter.",
      options: ["atteigne", "atteint", "atteindrait"],
      answer: 1,
      explanation: "« Même si » est suivi de l'indicatif : atteint.",
    },
    {
      prompt: "Le projet est ambitieux ; il n'est ___ irréaliste.",
      options: ["pour autant", "pourtant que", "bien que"],
      answer: 0,
      explanation: "« pour autant » se place après le verbe dans une phrase négative.",
    },
    {
      prompt: "___ il fasse beau, nous resterons travailler.",
      options: ["Même si", "Quoique", "Malgré"],
      answer: 1,
      explanation: "« Quoique » + subjonctif (fasse). « Malgré » se construit avec un nom.",
    },
    {
      prompt: "___ la crise, les ventes ont progressé.",
      options: ["Bien que", "Malgré", "Même si"],
      answer: 1,
      explanation: "« Malgré » + nom. Les autres introduisent une proposition avec un verbe.",
    },
  ],
  vocab: [
    { word: "gagner du terrain", translation: "ganar terreno", example: "Le télétravail gagne du terrain." },
    { word: "la fidélisation", translation: "la fidelización", example: "La fidélisation des clients est prioritaire." },
    { word: "transposable", translation: "trasladable, aplicable", example: "Ce modèle n'est pas transposable partout." },
    { word: "au détriment de", translation: "en detrimento de", example: "Produire vite, au détriment de la qualité." },
    { word: "trancher un débat", translation: "zanjar un debate", example: "Le gouvernement doit trancher." },
    { word: "concilier", translation: "conciliar", example: "Concilier vie privée et ambition." },
    { word: "réticent", translation: "reacio", example: "Les investisseurs restent réticents." },
    { word: "la continuité de service", translation: "la continuidad del servicio", example: "Assurer la continuité de service." },
  ],
  writing: {
    type: "essai",
    words: 250,
    task:
      "Essai argumenté (250 mots) : « La semaine de quatre jours est-elle une solution d'avenir pour les petites entreprises ? » " +
      "Prenez position en vous appuyant sur des exemples concrets, et utilisez au moins trois connecteurs de concession.",
  },
};
