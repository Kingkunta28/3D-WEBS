// Fallback product images (SVG), generated at seed time per garment type and colour.
// Real photography or 3D captures can replace them from the admin dashboard.

const LONG = 'M270 220 L335 195 Q400 235 465 195 L530 220 Q590 250 610 330 L660 690 L600 705 L545 400 L545 800 L255 800 L255 400 L200 705 L140 690 L190 330 Q210 250 270 220 Z';
const SHAPES = {
  tshirt: c => `<path d="M260 230 L330 200 Q400 245 470 200 L540 230 L640 330 L575 395 L540 365 L540 800 L260 800 L260 365 L225 395 L160 330 Z" fill="${c}"/>
    <path d="M330 200 Q400 245 470 200 Q400 268 330 200 Z" fill="#000" opacity=".18"/>`,
  sweatshirt: c => `<path d="${LONG}" fill="${c}"/><rect x="255" y="770" width="290" height="30" fill="#000" opacity=".12"/>
    <path d="M335 195 Q400 235 465 195 Q400 262 335 195 Z" fill="#000" opacity=".18"/>`,
  hoodie: c => `<path d="M300 240 Q285 105 400 95 Q515 105 500 240 Q400 205 300 240 Z" fill="${c}"/><path d="M300 240 Q285 105 400 95 Q515 105 500 240 Q400 205 300 240 Z" fill="#000" opacity=".22"/>
    <path d="${LONG}" fill="${c}"/><rect x="305" y="560" width="190" height="110" rx="26" fill="#000" opacity=".1"/>
    <path d="M380 250 L376 360 M420 250 L424 360" stroke="#000" stroke-opacity=".3" stroke-width="5" stroke-linecap="round"/>`,
  shirt: c => `<path d="${LONG}" fill="${c}"/><path d="M335 195 L400 280 L465 195 L440 190 L400 235 L360 190 Z" fill="#000" opacity=".14"/>
    <line x1="400" y1="280" x2="400" y2="800" stroke="#000" stroke-opacity=".15" stroke-width="4"/>
    ${[330, 410, 490, 570, 650, 730].map(y => `<circle cx="400" cy="${y}" r="6" fill="#000" opacity=".25"/>`).join('')}`,
  jacket: c => `<path d="M262 215 L335 190 Q400 228 465 190 L538 215 Q600 245 620 330 L665 680 L600 700 L552 410 L552 790 L248 790 L248 410 L200 700 L135 680 L180 330 Q200 245 262 215 Z" fill="${c}"/>
    <rect x="248" y="760" width="304" height="40" rx="8" fill="#000" opacity=".2"/><line x1="400" y1="215" x2="400" y2="790" stroke="#000" stroke-opacity=".35" stroke-width="5"/>`,
  coat: c => `<path d="M270 210 L335 190 Q400 225 465 190 L530 210 Q590 240 605 330 L650 720 L590 735 L548 420 L585 930 L215 930 L252 420 L210 735 L150 720 L195 330 Q210 240 270 210 Z" fill="${c}"/>
    <path d="M335 190 L400 420 L465 190 L440 186 L400 330 L360 186 Z" fill="#000" opacity=".16"/>
    ${[460, 560, 660].flatMap(y => [`<circle cx="370" cy="${y}" r="9" fill="#000" opacity=".3"/>`, `<circle cx="430" cy="${y}" r="9" fill="#000" opacity=".3"/>`]).join('')}`,
  jeans: c => `<path d="M285 165 L515 165 L548 880 L430 880 L400 400 L370 880 L252 880 Z" fill="${c}"/><rect x="285" y="165" width="230" height="38" fill="#000" opacity=".14"/>
    <path d="M300 210 Q330 270 380 250 M500 210 Q470 270 420 250" stroke="#000" stroke-opacity=".2" stroke-width="4" fill="none"/>`,
  trousers: c => `<path d="M285 165 L515 165 L545 880 L432 880 L400 400 L368 880 L255 880 Z" fill="${c}"/><rect x="285" y="165" width="230" height="34" fill="#000" opacity=".14"/>
    <path d="M340 205 L330 880 M460 205 L470 880" stroke="#000" stroke-opacity=".1" stroke-width="3"/>`,
  shorts: c => `<path d="M280 260 L520 260 L560 610 L420 630 L400 440 L380 630 L240 610 Z" fill="${c}"/><rect x="280" y="260" width="240" height="36" fill="#000" opacity=".14"/>
    <rect x="490" y="400" width="54" height="80" rx="8" fill="#000" opacity=".1"/>`,
  sneaker: c => `<path d="M140 640 Q150 520 255 500 L375 468 Q430 415 505 428 Q610 468 655 560 Q685 602 662 640 Z" fill="${c}"/>
    <rect x="128" y="632" width="548" height="58" rx="26" fill="#f4f4f2" stroke="#000" stroke-opacity=".12" stroke-width="3"/>
    <path d="M400 470 L520 520 M385 490 L505 545 M370 510 L490 570" stroke="#000" stroke-opacity=".3" stroke-width="7" stroke-linecap="round"/>
    <path d="M140 640 Q150 560 200 530 L230 640 Z" fill="#000" opacity=".12"/>`,
  cap: c => `<path d="M240 565 Q240 330 420 320 Q600 330 600 565 Z" fill="${c}"/><path d="M560 548 Q705 560 725 605 Q640 618 540 592 Z" fill="${c}"/>
    <path d="M560 548 Q705 560 725 605 Q640 618 540 592 Z" fill="#000" opacity=".2"/><circle cx="420" cy="322" r="12" fill="#000" opacity=".25"/>
    <path d="M420 322 L420 565 M330 340 Q300 450 300 565 M510 340 Q540 450 540 565" stroke="#000" stroke-opacity=".12" stroke-width="3" fill="none"/>`,
  beanie: c => `<circle cx="400" cy="300" r="58" fill="${c}"/><circle cx="400" cy="300" r="58" fill="#fff" opacity=".12"/>
    <path d="M262 620 Q252 335 400 325 Q548 335 538 620 Z" fill="${c}"/><rect x="250" y="560" width="300" height="100" rx="20" fill="${c}"/>
    <rect x="250" y="560" width="300" height="100" rx="20" fill="#000" opacity=".16"/>
    ${Array.from({ length: 11 }, (_, i) => `<line x1="${275 + i * 25}" y1="570" x2="${275 + i * 25}" y2="650" stroke="#000" stroke-opacity=".12" stroke-width="3"/>`).join('')}`,
  tote: c => `<path d="M320 390 Q320 250 400 250 Q480 250 480 390" fill="none" stroke="${c}" stroke-width="22"/>
    <path d="M320 390 Q320 250 400 250 Q480 250 480 390" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="22"/>
    <rect x="230" y="380" width="340" height="430" rx="14" fill="${c}"/>`,
};

export function productSvg(type, hex, { angle = 0 } = {}) {
  const shape = SHAPES[type] || SHAPES.tshirt;
  const flip = angle ? ' transform="translate(800 0) scale(-1 1)"' : '';
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f3f1"/><stop offset="1" stop-color="#e4e4e1"/></linearGradient>
    <linearGradient id="sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".14"/></linearGradient>
    <mask id="m"><g${flip}>${shape('#fff').replace(/\s(?:stroke-|fill-)?opacity="[^"]*"/g, '')}</g></mask>
  </defs>
  <rect width="800" height="1000" fill="url(#bg)"/>
  <ellipse cx="400" cy="935" rx="240" ry="20" fill="#000" opacity=".07"/>
  <g${flip}>${shape(hex)}</g>
  <rect width="800" height="1000" fill="url(#sh)" mask="url(#m)"/>
</svg>`);
}
