import { useEffect, useRef } from 'react';

interface Props {
  /** Winning team colour, used for most of the pieces. */
  color: string;
  /** Element the first burst shoots out of (the winning total). */
  origin: HTMLElement | null;
  onDone: () => void;
}

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  glyph: string | null;
  color: string;
  sway: number;
  delay: number;
}

const SUITS = ['♠', '♥', '♦', '♣'];
const DURATION = 4200;

/** Card-suit confetti: one burst from the winning score, then a short rain from the top. */
const Celebration: React.FC<Props> = ({ color, origin, onDone }) => {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onDone();
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    const palette = [color, color, color, '#e3aa45', '#e3aa45', '#f5eedc', '#2c2119'];
    const pick = () => palette[Math.floor(Math.random() * palette.length)];
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const pieces: Piece[] = [];

    const r = origin?.getBoundingClientRect();
    const ox = r ? r.left + r.width / 2 : W / 2;
    const oy = r ? r.top + r.height / 2 : H / 3;

    // burst from the winning total
    for (let i = 0; i < 70; i++) {
      const angle = rnd(-Math.PI * 0.95, -Math.PI * 0.05);
      const speed = rnd(5, 13);
      pieces.push({
        x: ox,
        y: oy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        rot: rnd(0, Math.PI * 2),
        vr: rnd(-0.25, 0.25),
        size: rnd(14, 26),
        glyph: Math.random() < 0.6 ? SUITS[i % 4] : null,
        color: pick(),
        sway: rnd(0, Math.PI * 2),
        delay: 0,
      });
    }
    // rain from the top
    for (let i = 0; i < 90; i++) {
      pieces.push({
        x: rnd(0, W),
        y: rnd(-60, -20),
        vx: rnd(-1, 1),
        vy: rnd(1.5, 4),
        rot: rnd(0, Math.PI * 2),
        vr: rnd(-0.15, 0.15),
        size: rnd(12, 22),
        glyph: Math.random() < 0.55 ? SUITS[i % 4] : null,
        color: pick(),
        sway: rnd(0, Math.PI * 2),
        delay: rnd(250, 1600),
      });
    }

    const start = performance.now();
    let raf = 0;

    const frame = (now: number) => {
      const t = now - start;
      ctx.clearRect(0, 0, W, H);
      const fade = t > DURATION - 900 ? Math.max(0, (DURATION - t) / 900) : 1;

      for (const p of pieces) {
        if (t < p.delay) continue;
        p.vy += 0.22;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.sway += 0.08;
        p.x += p.vx + Math.sin(p.sway) * 0.6;
        p.y += p.vy;
        p.rot += p.vr;
        if (p.y > H + 40) continue;

        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.glyph) {
          ctx.font = `700 ${p.size}px "Readex Pro", system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.glyph, 0, 0);
        } else {
          // flat paper strip that flips as it falls
          const w = p.size * 0.5;
          const h = p.size * 0.9 * Math.abs(Math.cos(p.sway));
          ctx.fillRect(-w / 2, -h / 2, w, Math.max(2, h));
        }
        ctx.restore();
      }

      if (t < DURATION) raf = requestAnimationFrame(frame);
      else onDone();
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // run once per mount; a new celebration remounts with a new key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <canvas ref={ref} slot="fixed" className="celebration" aria-hidden="true" />;
};

export default Celebration;
