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

const HEART = 'M50 88 C20 66 4 47 16 28 C26 13 44 15 50 31 C56 15 74 13 84 28 C96 47 80 66 50 88 Z';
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
const splashIcon = await sharp(Buffer.from(svg(cards(0.92, 0))))
  .resize(900, 900)
  .png()
  .toBuffer();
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

// iPhone / iPad launch screens for the home-screen app (portrait, the app's only orientation).
// [css width, css height, pixel ratio]
const DEVICES = [
  [440, 956, 3], // iPhone 16 Pro Max
  [402, 874, 3], // iPhone 16 Pro
  [430, 932, 3], // iPhone 16 Plus, 15/14 Pro Max, 15 Plus
  [393, 852, 3], // iPhone 16, 15, 15 Pro, 14 Pro
  [428, 926, 3], // iPhone 14 Plus, 13/12 Pro Max
  [390, 844, 3], // iPhone 14, 13, 13 Pro, 12, 12 Pro
  [375, 812, 3], // iPhone 13 mini, 12 mini, 11 Pro, XS, X
  [414, 896, 3], // iPhone 11 Pro Max, XS Max
  [414, 896, 2], // iPhone 11, XR
  [375, 667, 2], // iPhone SE (2nd/3rd), 8, 7, 6s
  [320, 568, 2], // iPhone SE (1st)
  [1024, 1366, 2], // iPad Pro 12.9"
  [834, 1194, 2], // iPad Pro 11", iPad Air 11"
  [820, 1180, 2], // iPad Air (4th/5th), iPad (10th)
  [810, 1080, 2], // iPad (7th–9th)
  [744, 1133, 2], // iPad mini (6th)
  [768, 1024, 2], // iPad mini, older iPads
];

function splashSvg(w, h) {
  const s = Math.min(w, h) * 0.62; // card art size
  const band = Math.round(h * 0.05);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs>
      <radialGradient id="g" cx="50%" cy="42%" r="70%">
        <stop offset="0" stop-color="${C.carpet2}"/><stop offset="1" stop-color="${C.carpet}"/>
      </radialGradient>
      <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
    </defs>
    <rect width="${w}" height="${h}" fill="url(#g)"/>
    <g transform="translate(${(w - s) / 2} ${h * 0.44 - s / 2}) scale(${s / 1024})">${cards(1, 0)}</g>
    <g transform="translate(0 ${h * 0.86}) scale(${w / 1024} ${band / 72})">${sadu(0, 72)}</g>
  </svg>`;
}

mkdirSync('public/splash', { recursive: true });
const links = [];
for (const [cw, ch, dpr] of DEVICES) {
  const w = cw * dpr;
  const h = ch * dpr;
  const file = `splash/ios-${w}x${h}.png`;
  await sharp(Buffer.from(splashSvg(w, h)))
    .png({ compressionLevel: 9, palette: true })
    .toFile(`public/${file}`);
  links.push({
    href: `/${file}`,
    media: `(device-width: ${cw}px) and (device-height: ${ch}px) and (-webkit-device-pixel-ratio: ${dpr}) and (orientation: portrait)`,
  });
}
writeFileSync('public/splash/links.json', JSON.stringify(links, null, 2));

console.log('icons and launch screens written');
