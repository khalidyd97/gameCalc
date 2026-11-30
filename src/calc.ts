/** Baloot hand scoring: turns card points, projects and doubling into abnat for each team. */

export type Mode = 'sun' | 'hokm';
export type Team = 'us' | 'them';
export type Mult = 1 | 2 | 3 | 4 | 'gahwa';

export interface Projects {
  sira: number;
  fifty: number;
  hundred: number;
  fourHundred: number;
  baloot: number;
}

export interface HandInput {
  mode: Mode;
  buyer: Team;
  /** Our card points including the last trick (الأرض). Ignored when kaboot is set. */
  rawUs: number | null;
  kaboot: Team | null;
  projects: { us: Projects; them: Projects };
  mult: Mult;
}

export type Outcome = 'made' | 'failed' | 'kaboot';

export interface HandResult {
  ok: true;
  us: number;
  them: number;
  outcome: Outcome;
  winner: Team;
  gahwa: boolean;
}
export interface HandError {
  ok: false;
  error: string;
}

export const EMPTY_PROJECTS: Projects = { sira: 0, fifty: 0, hundred: 0, fourHundred: 0, baloot: 0 };

export const cardTotal = (mode: Mode) => (mode === 'sun' ? 130 : 162);
export const handBase = (mode: Mode) => (mode === 'sun' ? 26 : 16);

/** Abnat a team gets for its projects (بلوت not included). */
export function projectAbnat(p: Projects, mode: Mode): number {
  if (mode === 'sun') return p.sira * 4 + p.fifty * 10 + p.hundred * 20 + p.fourHundred * 40;
  return p.sira * 2 + p.fifty * 5 + p.hundred * 10;
}
const balootAbnat = (p: Projects, mode: Mode) => (mode === 'hokm' ? p.baloot * 2 : 0);

/** Card points to abnat for the buying team: Sun ×2 ÷10, Hokm ÷10 with a 5 rounding down. */
export function cardAbnat(raw: number, mode: Mode): number {
  if (mode === 'sun') return Math.round(raw / 5);
  return Math.floor(raw / 10) + (raw % 10 > 5 ? 1 : 0);
}

export function scoreHand(h: HandInput): HandResult | HandError {
  const sun = h.mode === 'sun';
  const base = handBase(h.mode);
  const total = cardTotal(h.mode);
  const idx = (t: Team) => (t === 'us' ? 0 : 1);
  const bt = idx(h.buyer);
  const ot = 1 - bt;

  const proj = [projectAbnat(h.projects.us, h.mode), projectAbnat(h.projects.them, h.mode)];
  const bal = [balootAbnat(h.projects.us, h.mode), balootAbnat(h.projects.them, h.mode)];
  const ab = [0, 0];

  if (h.kaboot) {
    ab[idx(h.kaboot)] = sun ? 44 : 25;
  } else {
    if (h.rawUs === null || !Number.isFinite(h.rawUs)) return { ok: false, error: 'اكتب أكل أحد الفريقين' };
    if (h.rawUs < 0 || h.rawUs > total) return { ok: false, error: `الأكل لازم يكون بين 0 و ${total}` };
    const raw = [h.rawUs, total - h.rawUs];
    ab[bt] = cardAbnat(raw[bt], h.mode);
    ab[ot] = base - ab[bt];
  }

  const gahwa = h.mult === 'gahwa';
  const m = h.mult === 'gahwa' ? 1 : h.mult;
  const sumT = (t: number) => ab[t] + proj[t] + bal[t];
  const final = [0, 0];
  let outcome: Outcome;
  let w: number;

  if (h.kaboot) {
    w = idx(h.kaboot);
    final[w] = (ab[w] + proj[0] + proj[1]) * m;
    outcome = 'kaboot';
  } else if (m > 1 || gahwa) {
    w = sumT(bt) > sumT(ot) ? bt : ot;
    final[w] = (base + proj[0] + proj[1]) * m;
    outcome = w === bt ? 'made' : 'failed';
  } else if (sumT(bt) > sumT(ot)) {
    final[0] = ab[0] + proj[0];
    final[1] = ab[1] + proj[1];
    w = bt;
    outcome = 'made';
  } else {
    final[ot] = base + proj[0] + proj[1];
    w = ot;
    outcome = 'failed';
  }
  final[0] += bal[0];
  final[1] += bal[1];

  return { ok: true, us: final[0], them: final[1], outcome, winner: w === 0 ? 'us' : 'them', gahwa };
}
