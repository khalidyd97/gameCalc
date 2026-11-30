// Renders the app icon (two fanned playing cards on the carpet ground with a sadu band)
// into every size the web app, Android and iOS need.
// Run: node scripts/make-icons.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const C = {
  carpet: '#2b1814',
  carpet2: '#3d2119',
  paper: '#f5eedc',
  ink: '#2c2119',
  red: '#b4352c',
  green: '#17463f',
  saffron: '#e3aa45',
  cream: '#f4e8cd',
};

const HEART =
  'M50 88 C20 66 4 47 16 28 C26 13 44 15 50 31 C56 15 74 13 84 28 C96 47 80 66 50 88 Z';
const SPADE =
  'M50 8 C20 34 4 51 16 68 C26 81 43 77 47 66 C46 79 41 87 32 91 L68 91 C59 87 54 79 53 66 C57 77 74 81 84 68 C96 51 80 34 50 8 Z';

/** One playing card, drawn around its centre. */
function card({ cx, cy, rot, pip, pipColor, pipAt }) {
  const w = 360;
  const h = 500;
  const [px, py, ps] = pipAt;
  return `
  <g transform="translate(${cx} ${cy}) rotate(${rot})">
    <rect x="${-w / 2}" y="${-h / 2 + 10}" width="${w}" height="${h}" rx="40" fill="#000" opacity="0.45" filter="url(#soft)"/>
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="40" fill="${C.paper}"/>
    <rect x="${-w / 2 + 22}" y="${-h / 2 + 22}" width="${w - 44}" height="${h - 44}" rx="24" fill="none" stroke="${C.saffron}" stroke-width="6" opacity="0.9"/>
    <g transform="translate(${px} ${py}) scale(${ps / 100}) translate(-50 -50)">
      <path d="${pip}" fill="${pipColor}"/>
    </g>
  </g>`;
}

/** Woven sadu band: repeating stripes and diamonds. */
function sadu(y, height) {
  const stripes = [];
  const unit = 64;
  for (let x = 0; x < 1024; x += unit) {
    stripes.push(`<rect x="${x}" y="${y}" width="${unit / 2}" height="${height}" fill="${C.red}"/>`);
    stripes.push(`<rect x="${x + unit / 2}" y="${y}" width="${unit / 2}" height="${height}" fill="${C.ink}"/>`);
    const cx = x + unit / 2;
    const cy = y + height / 2;
    const d = height * 0.34;
    stripes.push(`<path d="M${cx} ${cy - d} L${cx + d} ${cy} L${cx} ${cy + d} L${cx - d} ${cy} Z" fill="${C.cream}"/>`);
  }
  return `
  <rect x="0" y="${y - 10}" width="1024" height="10" fill="${C.saffron}"/>
  ${stripes.join('')}
  <rect x="0" y="${y + height}" width="1024" height="10" fill="${C.saffron}"/>`;
}

function background(withBand = true) {
  return `
  <defs>
    <radialGradient id="g" cx="50%" cy="38%" r="75%">
      <stop offset="0" stop-color="${C.carpet2}"/>
      <stop offset="1" stop-color="${C.carpet}"/>
    </radialGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#g)"/>
  ${withBand ? sadu(860, 72) : ''}`;
}

/** The two cards. `scale` shrinks them around the icon centre (for safe zones). */
function cards(scale = 1, dy = -30) {
  return `
  <g transform="translate(512 ${512 + dy}) scale(${scale}) translate(-512 -512)">
    ${card({ cx: 425, cy: 505, rot: -13, pip: HEART, pipColor: C.red, pipAt: [-62, -118, 150] })}
    ${card({ cx: 600, cy: 520, rot: 11, pip: SPADE, pipColor: C.ink, pipAt: [0, 0, 250] })}
  </g>`;
}

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">` +
  `<defs><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter></defs>` +
  `${body}</svg>`;

const full = svg(background(true) + cards(0.92));
const maskable = svg(background(true) + cards(0.72, -20));
const foreground = svg(cards(0.6, -10));
const bgOnly = svg(background(true));

const png = (s, size, out) => sharp(Buffer.from(s)).resize(size, size).png().toFile(out);

mkdirSync('assets', { recursive: true });
mkdirSync('public/icons', { recursive: true });
writeFileSync('assets/icon.svg', full);

// Capacitor native sources (@capacitor/assets reads these)
await png(full, 1024, 'assets/icon-only.png');
await png(foreground, 1024, 'assets/icon-foreground.png');
await png(bgOnly, 1024, 'assets/icon-background.png');

// Splash: icon centred on the carpet colour
const splashSize = 2732;
const splashIcon = await sharp(Buffer.from(svg(cards(0.92, 0)))).resize(900, 900).png().toBuffer();
for (const name of ['splash.png', 'splash-dark.png']) {
  await sharp({ create: { width: splashSize, height: splashSize, channels: 4, background: C.carpet } })
    .composite([{ input: splashIcon, gravity: 'center' }])
    .png()
    .toFile(`assets/${name}`);
}

// Web / PWA
await png(full, 192, 'public/icons/icon-192.png');
await png(full, 512, 'public/icons/icon-512.png');
await png(maskable, 512, 'public/icons/maskable-512.png');
await png(full, 180, 'public/icons/apple-touch-icon.png');
await png(full, 64, 'public/favicon.png');
writeFileSync('public/icons/icon.svg', full);

console.log('icons written');
