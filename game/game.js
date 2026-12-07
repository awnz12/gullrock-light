'use strict';
/* ============================================================
   GULLROCK LIGHT — a tiny lighthouse mystery
   A hand-drawn point-and-click adventure in vanilla JS.
   No dependencies, no network, no external assets.

   Structure of this file:
     1. Item catalogue (with inline SVG icons)
     2. Game state
     3. Scene artwork (inline SVG painters, state-aware)
     4. Scene + hotspot definitions (the adventure itself)
     5. Engine: rendering, narration queue, inventory, combining
     6. Boot / title / win handling
   ============================================================ */

/* ------------------------------------------------------------
   1. ITEMS
   ------------------------------------------------------------ */
const ITEMS = {
  brassKey: {
    name: 'Brass Key',
    desc: 'A heavy brass key, warm from hanging by the stove all these years.',
    icon: `<svg viewBox="0 0 48 48"><circle cx="15" cy="15" r="8" fill="none" stroke="#f2c14e" stroke-width="4"/><path d="M21 21 L38 38 M32 32 l6-2 M36 36 l5-2" stroke="#f2c14e" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`
  },
  oilCan: {
    name: 'Oil Can (empty)',
    desc: 'The keeper\u2019s oil can. Bone dry — it rattles when you shake it.',
    icon: `<svg viewBox="0 0 48 48"><path d="M12 40 L16 22 L30 22 L34 40 Z" fill="#7d8ca3" stroke="#3c4b61" stroke-width="2"/><path d="M30 22 L40 8" stroke="#3c4b61" stroke-width="3" stroke-linecap="round"/><circle cx="41" cy="7" r="2.6" fill="#3c4b61"/><path d="M16 26 q-6 6 0 12" fill="none" stroke="#3c4b61" stroke-width="2.4"/></svg>`
  },
  oilCanFilled: {
    name: 'Oil Can (full)',
    desc: 'Full to the brim with lamp oil. It sloshes with every step.',
    icon: `<svg viewBox="0 0 48 48"><path d="M12 40 L16 22 L30 22 L34 40 Z" fill="#c98a2d" stroke="#6e4a12" stroke-width="2"/><path d="M30 22 L40 8" stroke="#6e4a12" stroke-width="3" stroke-linecap="round"/><circle cx="41" cy="7" r="2.6" fill="#6e4a12"/><path d="M23 30 q3 4 0 6 q-3-2 0-6" fill="#ffe9a8"/></svg>`
  },
  matches: {
    name: 'Matches',
    desc: 'A box of long ship\u2019s matches. "Strike on the rough side," says the lid.',
    icon: `<svg viewBox="0 0 48 48"><rect x="8" y="26" width="32" height="13" rx="2" fill="#b5462f" stroke="#6e2417" stroke-width="2"/><rect x="8" y="26" width="32" height="5" fill="#e8b04b"/><path d="M16 26 L13 10 M24 26 L24 8 M32 26 L35 10" stroke="#d9b380" stroke-width="3" stroke-linecap="round"/><circle cx="13" cy="9" r="3" fill="#d94f30"/><circle cx="24" cy="7" r="3" fill="#d94f30"/><circle cx="35" cy="9" r="3" fill="#d94f30"/></svg>`
  },
  knife: {
    name: 'Gutting Knife',
    desc: 'A fisherman\u2019s knife, kept wickedly sharp. Good for rope, wicks, and supper.',
    icon: `<svg viewBox="0 0 48 48"><path d="M6 36 Q20 34 34 16 L42 6 Q44 20 34 30 Q22 40 6 36 Z" fill="#cfd8e3" stroke="#5a6a7d" stroke-width="2"/><path d="M6 36 L14 42" stroke="#7a4a21" stroke-width="6" stroke-linecap="round"/></svg>`
  },
  fish: {
    name: 'Mackerel',
    desc: 'A fine fat mackerel, still glistening. Somebody in this harbour adores mackerel.',
    icon: `<svg viewBox="0 0 48 48"><path d="M4 24 Q16 10 30 14 Q42 17 44 24 Q42 31 30 34 Q16 38 4 24 Z" fill="#5f93a8" stroke="#2e5566" stroke-width="2"/><path d="M30 14 Q34 24 30 34" fill="none" stroke="#2e5566" stroke-width="2"/><circle cx="12" cy="21" r="2.4" fill="#10222b"/><path d="M18 16 q3 8 0 16 M24 15 q3 9 0 18" stroke="#2e5566" stroke-width="1.6" fill="none" opacity=".6"/></svg>`
  },
  lensCloth: {
    name: 'Lens Cloth',
    desc: 'A square of cloud-soft chamois, made for polishing great glass lenses.',
    icon: `<svg viewBox="0 0 48 48"><path d="M10 12 Q24 6 38 12 L36 36 Q24 42 12 36 Z" fill="#f3e3bb" stroke="#b89b5e" stroke-width="2"/><path d="M14 18 Q24 14 34 18 M14 26 Q24 22 34 26 M14 33 Q24 29 34 33" stroke="#b89b5e" stroke-width="1.6" fill="none" opacity=".7"/></svg>`
  },
  rope: {
    name: 'Coil of Rope',
    desc: 'Good hemp rope, tarred against the sea air. Longer than you\u2019ll ever need.',
    icon: `<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="16" fill="none" stroke="#b08954" stroke-width="5"/><circle cx="24" cy="24" r="9" fill="none" stroke="#96703d" stroke-width="4"/><path d="M36 34 q8 2 6 9" fill="none" stroke="#b08954" stroke-width="4" stroke-linecap="round"/></svg>`
  },
  wick: {
    name: 'Fresh Wick',
    desc: 'A short braid of cotton rope, cut clean. Exactly what a thirsty lamp wants.',
    icon: `<svg viewBox="0 0 48 48"><path d="M18 40 Q14 24 20 10 M26 40 Q24 24 28 10 M34 40 Q34 24 32 12" stroke="#e8ddc0" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M17 20 h16 M16 30 h17" stroke="#b8a678" stroke-width="2.4"/><path d="M24 6 q3 4 0 7 q-3-3 0-7" fill="#f6a83c"/></svg>`
  },
  crank: {
    name: 'Winch Crank',
    desc: 'An iron crank handle, cold and solid. It belongs on some patient machine.',
    icon: `<svg viewBox="0 0 48 48"><path d="M10 10 h16 v14 h14" fill="none" stroke="#8d99a8" stroke-width="5" stroke-linejoin="round"/><circle cx="10" cy="10" r="5" fill="#5a6a7d"/><rect x="36" y="20" width="8" height="13" rx="4" fill="#7a4a21"/></svg>`
  }
};

/* ------------------------------------------------------------
   2. STATE
   ------------------------------------------------------------ */
const state = {
  scene: 'cottage',
  inventory: [],
  selected: null,          // item id currently held up for use, or null
  moves: 0,
  started: false,
  won: false,
  flags: {
    drawerOpen: false,     // cottage drawer searched
    shedOpen: false,       // yard shed unlocked
    canFilled: false,      // oil can filled at the drum
    gullFed: false,        // herring gull traded fish for cloth
    lampUnlocked: false,   // lamp-room door opened with the brass key
    lensClean: false,      // Fresnel lens polished
    oilFilled: false,      // lamp reservoir filled
    wickInstalled: false,  // fresh wick fitted
    shutterOpen: false,    // storm shutter cranked open
    lampLit: false         // <<< the goal
  }
};

const has = (id) => state.inventory.includes(id);
function give(id) {
  if (!has(id)) { state.inventory.push(id); renderInventory(); toast('Picked up: ' + ITEMS[id].name); }
}
function take(id) {
  state.inventory = state.inventory.filter(i => i !== id);
  if (state.selected === id) state.selected = null;
  renderInventory();
}

/* ------------------------------------------------------------
   3. SCENE ARTWORK — inline SVG painters.
   Each returns a full-bleed SVG (viewBox 800x500) and reads
   state.flags so the world visibly changes as you play.
   ------------------------------------------------------------ */
function svgCottage() {
  const f = state.flags;
  return `<svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-label="The keeper's cottage">
  <defs>
    <radialGradient id="cotGlow" cx="50%" cy="34%" r="65%">
      <stop offset="0%" stop-color="#ffdf9e" stop-opacity=".55"/>
      <stop offset="55%" stop-color="#e8975a" stop-opacity=".18"/>
      <stop offset="100%" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cotWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#6d4a2f"/><stop offset="100%" stop-color="#54371f"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#cotWall)"/>
  ${[70,150,230,310,390].map(y => `<line x1="0" y1="${y}" x2="800" y2="${y}" stroke="#412a16" stroke-width="3" opacity=".55"/>`).join('')}
  <rect y="428" width="800" height="72" fill="#3a2716"/>
  ${[60,210,360,510,660].map(x => `<line x1="${x}" y1="428" x2="${x-24}" y2="500" stroke="#2a1c0e" stroke-width="3" opacity=".6"/>`).join('')}
  <!-- window with the stormy night -->
  <g>
    <rect x="56" y="66" width="150" height="180" rx="8" fill="#16283f"/>
    <rect x="56" y="66" width="150" height="180" rx="8" fill="none" stroke="#2c1c0e" stroke-width="10"/>
    <line x1="131" y1="66" x2="131" y2="246" stroke="#2c1c0e" stroke-width="7"/>
    <line x1="56" y1="156" x2="206" y2="156" stroke="#2c1c0e" stroke-width="7"/>
    <circle cx="168" cy="102" r="17" fill="#f4ead0"/><circle cx="160" cy="97" r="15" fill="#16283f" opacity=".35"/>
    <path d="M56 218 Q100 196 140 214 T206 208 V246 H56 Z" fill="#0d1a2b"/>
    <path d="M84 210 l4-10 4 10 M120 204 l4-10 4 10" stroke="#dfe9f5" stroke-width="2" fill="none" opacity=".7"/>
    <path d="M70 84 l-8 22 M96 78 l-8 22 M186 140 l-8 22" stroke="#9db8d6" stroke-width="2" opacity=".5"/>
  </g>
  <!-- hanging lamp -->
  <line x1="470" y1="0" x2="470" y2="74" stroke="#241708" stroke-width="4"/>
  <path d="M438 108 L470 70 L502 108 Z" fill="#2e6f6a"/>
  <circle cx="470" cy="112" r="13" fill="#ffd873"/>
  <rect width="800" height="500" fill="url(#cotGlow)"/>
  <!-- stove -->
  <g>
    <rect x="586" y="252" width="128" height="150" rx="10" fill="#22262c"/>
    <rect x="606" y="282" width="88" height="70" rx="8" fill="#101216"/>
    <path d="M626 338 q10-22 24-8 q12 12 24-2 q-4 20-24 22 q-20-2-24-12" fill="#e2703a"/>
    <path d="M640 336 q6-12 12-4 q6 8 12-1 q-3 11-12 12 q-9-1-12-7" fill="#f6a83c"/>
    <rect x="636" y="196" width="16" height="60" fill="#171a1f"/>
    <path d="M612 252 q38-20 76 0 l-6-16 h-64 Z" fill="#31363e"/>
    <ellipse cx="650" cy="238" rx="17" ry="6" fill="#454c57"/>
    <path d="M650 238 q14-16 4-26" fill="none" stroke="#9aa6b5" stroke-width="3" opacity=".65"/>
  </g>
  <!-- table with journal & mug -->
  <g>
    <rect x="238" y="318" width="220" height="16" rx="4" fill="#7a5228"/>
    <rect x="256" y="334" width="14" height="96" fill="#5d3d1e"/><rect x="424" y="334" width="14" height="96" fill="#5d3d1e"/>
    <rect x="272" y="282" width="72" height="38" rx="3" fill="#8c3b2a" transform="rotate(-4 308 301)"/>
    <rect x="278" y="287" width="60" height="28" rx="2" fill="#f1e3c2" transform="rotate(-4 308 301)"/>
    <path d="M286 296 h44 M286 304 h36" stroke="#9a8a68" stroke-width="2" transform="rotate(-4 308 301)"/>
    <rect x="392" y="290" width="26" height="28" rx="4" fill="#2e6f6a"/>
    <path d="M418 297 q14 6 0 14" fill="none" stroke="#2e6f6a" stroke-width="4"/>
    <path d="M398 282 q4-8 0-14 M408 282 q4-8 0-14" stroke="#e8ddc0" stroke-width="2.4" fill="none" opacity=".7"/>
  </g>
  <!-- cabinet with drawer -->
  <g>
    <rect x="470" y="286" width="104" height="142" rx="6" fill="#5d3d1e"/>
    <rect x="470" y="286" width="104" height="142" rx="6" fill="none" stroke="#3c2712" stroke-width="3"/>
    ${f.drawerOpen
      ? `<rect x="478" y="300" width="88" height="34" rx="4" fill="#2c1c0c"/><rect x="474" y="292" width="96" height="14" rx="4" fill="#7a5228"/><circle cx="522" cy="299" r="4" fill="#d9b380"/>`
      : `<rect x="478" y="296" width="88" height="36" rx="4" fill="#6d4a26"/><circle cx="522" cy="314" r="5" fill="#d9b380"/>`}
    <rect x="478" y="344" width="88" height="36" rx="4" fill="#6d4a26"/><circle cx="522" cy="362" r="5" fill="#d9b380"/>
    <line x1="470" y1="392" x2="574" y2="392" stroke="#3c2712" stroke-width="3"/>
  </g>
  <!-- key hook & knife rack beside the door -->
  <g>
    <rect x="716" y="120" width="10" height="308" fill="#2c1c0e"/>
    <rect x="726" y="128" width="66" height="300" rx="6" fill="#4c3220"/>
    <circle cx="759" cy="278" r="6" fill="#d9b380"/>
    <rect x="700" y="140" width="26" height="8" rx="3" fill="#3c2712"/>
    ${has('brassKey') ? '' : `<g transform="translate(706 148) scale(.62)"><circle cx="15" cy="15" r="8" fill="none" stroke="#f2c14e" stroke-width="4"/><path d="M21 21 L38 38 M32 32 l6-2 M36 36 l5-2" stroke="#f2c14e" stroke-width="4" stroke-linecap="round" fill="none"/></g>`}
  </g>
  <!-- rug + sleeping cat -->
  <ellipse cx="330" cy="452" rx="170" ry="26" fill="#7d3b2e"/>
  <ellipse cx="330" cy="452" rx="140" ry="19" fill="#93503c"/>
  <g>
    <ellipse cx="238" cy="446" rx="34" ry="15" fill="#c96f35"/>
    <circle cx="266" cy="438" r="12" fill="#c96f35"/>
    <path d="M258 429 l-3-8 8 4 M270 428 l2-8 6 6" fill="#c96f35"/>
    <path d="M206 448 q-16 4-20-8" stroke="#c96f35" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M256 438 q3 2 6 0 M262 444 q2 1 4 0" stroke="#7a3c14" stroke-width="1.6" fill="none"/>
    <text x="282" y="424" font-size="15" fill="#e8ddc0" opacity=".8" font-style="italic">z z</text>
  </g>
  <!-- bucket with fish by the door -->
  <g>
    <path d="M96 428 L106 380 H150 L160 428 Z" fill="#5d6d7e"/>
    <path d="M96 428 L106 380 H150 L160 428" fill="none" stroke="#39434f" stroke-width="3"/>
    <ellipse cx="128" cy="380" rx="22" ry="6" fill="#39434f"/>
    ${has('fish') ? '' : `<path d="M108 378 q16-12 34-4 q-6 8-18 9 q-12 1-16-5" fill="#5f93a8"/><circle cx="116" cy="374" r="2.2" fill="#10222b"/>`}
  </g>
  <!-- fish board with the gutting knife -->
  <g>
    <rect x="166" y="404" width="58" height="26" rx="4" fill="#8a6a42"/>
    <rect x="166" y="404" width="58" height="26" rx="4" fill="none" stroke="#5d4526" stroke-width="2"/>
    ${has('knife') ? '' : `<g transform="translate(172 402) scale(.8)"><path d="M6 36 Q20 34 34 16 L42 6 Q44 20 34 30 Q22 40 6 36 Z" fill="#cfd8e3" stroke="#5a6a7d" stroke-width="2"/><path d="M6 36 L14 42" stroke="#7a4a21" stroke-width="6" stroke-linecap="round"/></g>`}
  </g>
  <!-- oil can on the shelf -->
  <g>
    <rect x="596" y="150" width="120" height="10" rx="3" fill="#4c3220"/>
    ${has('oilCan') || has('oilCanFilled') ? '' : `<g transform="translate(618 104) scale(.95)"><path d="M12 40 L16 22 L30 22 L34 40 Z" fill="#7d8ca3" stroke="#3c4b61" stroke-width="2"/><path d="M30 22 L40 8" stroke="#3c4b61" stroke-width="3" stroke-linecap="round"/><circle cx="41" cy="7" r="2.6" fill="#3c4b61"/></g>`}
    <rect x="676" y="118" width="22" height="32" rx="3" fill="#8c3b2a"/>
    <rect x="680" y="108" width="14" height="12" rx="2" fill="#5d6d7e"/>
  </g>
  </svg>`;
}

function svgYard() {
  const f = state.flags;
  return `<svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-label="The lighthouse yard at dusk">
  <defs>
    <linearGradient id="yardSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2c2a55"/><stop offset="45%" stop-color="#7a4470"/>
      <stop offset="78%" stop-color="#e2703a"/><stop offset="100%" stop-color="#f6a83c"/>
    </linearGradient>
    <linearGradient id="towerPaint" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#e8e2d2"/><stop offset="55%" stop-color="#f7f2e2"/><stop offset="100%" stop-color="#cfc6ae"/>
    </linearGradient>
  </defs>
  <rect width="800" height="330" fill="url(#yardSky)"/>
  ${[[60,50],[150,30],[300,64],[420,26],[520,58],[700,36],[760,90],[210,96],[640,110]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#fff" opacity=".8"/>`).join('')}
  <circle cx="118" cy="86" r="24" fill="#f4ead0"/><circle cx="108" cy="80" r="21" fill="#cbb8d8" opacity=".45"/>
  <!-- sea -->
  <rect y="300" width="800" height="52" fill="#274b63"/>
  <path d="M0 316 q40-8 80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0" stroke="#7fb2c9" stroke-width="2.4" fill="none" opacity=".6"/>
  <path d="M0 336 q40-8 80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0" stroke="#5d8fab" stroke-width="2.2" fill="none" opacity=".5"/>
  <!-- distant ship -->
  <g opacity=".9" transform="translate(372 0)">
    <path d="M96 296 l10-14 h34 l8 14 Z" fill="#101c2e"/>
    <rect x="112" y="266" width="20" height="16" fill="#101c2e"/>
    <circle cx="118" cy="274" r="2.4" fill="#ffd873"/><circle cx="127" cy="274" r="2.4" fill="#ffd873"/>
  </g>
  <!-- cliff ground -->
  <path d="M0 348 Q200 330 420 344 T800 340 V500 H0 Z" fill="#3d4a35"/>
  <path d="M0 380 Q260 362 520 376 T800 372 V500 H0 Z" fill="#2f3a29"/>
  <path d="M470 500 Q540 420 610 372 L700 372 Q640 430 590 500 Z" fill="#8a7350"/>
  <path d="M470 500 Q540 420 610 372" fill="none" stroke="#6e5836" stroke-width="3"/>
  <!-- the lighthouse -->
  <g>
    <path d="M618 372 L640 130 H716 L738 372 Z" fill="url(#towerPaint)"/>
    <path d="M630 268 L726 268 L732 330 L624 330 Z" fill="#b5462f"/>
    <path d="M634 190 L722 190 L725 232 L631 232 Z" fill="#b5462f"/>
    <rect x="640" y="96" width="76" height="36" fill="#22262c"/>
    <rect x="650" y="102" width="56" height="24" rx="3" fill="#3d5a74"/>
    <path d="M632 96 L678 66 L724 96 Z" fill="#7a2e1e"/>
    <rect x="660" y="312" width="36" height="60" rx="16" fill="#4c3220"/>
    <circle cx="689" cy="342" r="4" fill="#d9b380"/>
    <rect x="664" y="216" width="24" height="34" rx="10" fill="#2c4a63"/>
  </g>
  <!-- cottage corner (left) -->
  <g>
    <rect x="-10" y="238" width="150" height="150" fill="#5d3d1e"/>
    <path d="M-16 244 L66 176 L146 244 Z" fill="#3c2712"/>
    <rect x="34" y="286" width="52" height="66" rx="4" fill="#ffd873" opacity=".92"/>
    <line x1="60" y1="286" x2="60" y2="352" stroke="#5d3d1e" stroke-width="4"/>
    <path d="M96 388 q6-30 26-40" stroke="#2f3a29" stroke-width="5" fill="none"/>
  </g>
  <!-- shed -->
  <g>
    <rect x="196" y="296" width="128" height="96" fill="#4a3520"/>
    <path d="M188 300 L260 262 L332 300 Z" fill="#33240f"/>
    <rect x="238" y="322" width="46" height="70" fill="#5d4526"/>
    <line x1="261" y1="322" x2="261" y2="392" stroke="#33240f" stroke-width="3"/>
    ${f.shedOpen
      ? `<rect x="240" y="324" width="42" height="66" fill="#17100a"/><rect x="246" y="336" width="30" height="40" rx="4" fill="#31517a"/><rect x="246" y="336" width="30" height="12" fill="#e2703a"/>`
      : `<rect x="252" y="344" width="18" height="16" rx="3" fill="#8d99a8"/><path d="M256 344 v-6 a5 5 0 0 1 10 0 v6" fill="none" stroke="#8d99a8" stroke-width="3"/>`}
  </g>
  <!-- fence + gull -->
  <g>
    ${[380,440,500].map(x => `<rect x="${x}" y="330" width="9" height="66" rx="3" fill="#5d4526"/>`).join('')}
    <rect x="372" y="342" width="180" height="7" rx="3" fill="#6d4a26"/>
    <rect x="372" y="366" width="180" height="7" rx="3" fill="#6d4a26"/>
    <g transform="translate(448 296)">
      <ellipse cx="0" cy="22" rx="24" ry="14" fill="#eef2f5"/>
      <path d="M-22 18 Q-38 8-34 -4 Q-20 4-14 12 Z" fill="#c7d2dc"/>
      <circle cx="20" cy="8" r="10" fill="#fff"/>
      <path d="M29 8 l14 3-13 5 Z" fill="#f6a83c"/>
      <circle cx="23" cy="6" r="1.8" fill="#101c2e"/>
      <path d="M-4 35 v8 M6 35 v8" stroke="#f6a83c" stroke-width="2.6"/>
      ${f.gullFed ? '' : `<path d="M2 30 q10 6 20 2 l-4 8 q-10 2-18-4 Z" fill="#f3e3bb" stroke="#b89b5e" stroke-width="1.6"/>`}
    </g>
  </g>
  <!-- rope coil -->
  ${has('rope') || has('wick') ? '' : `<g transform="translate(352 420)"><ellipse cx="0" cy="10" rx="30" ry="10" fill="#96703d"/><ellipse cx="0" cy="2" rx="30" ry="10" fill="#b08954"/><ellipse cx="0" cy="2" rx="17" ry="5.5" fill="#3d4a35"/></g>`}
  <!-- grass tufts & fireflies -->
  ${[40,180,350,580,760].map(x => `<path d="M${x} 452 q4-18 10-22 M${x+10} 452 q0-16-6-24 M${x+20} 452 q6-14 14-18" stroke="#55663f" stroke-width="3.4" fill="none"/>`).join('')}
  ${[[240,300],[520,300],[120,330],[700,300]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#ffe97a" opacity=".85"/>`).join('')}
  </svg>`;
}

function svgStairs() {
  return `<svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-label="The spiral stairs">
  <defs>
    <linearGradient id="stairWall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3a4149"/><stop offset="100%" stop-color="#23272e"/>
    </linearGradient>
    <radialGradient id="lampGlow2" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffd873" stop-opacity=".8"/><stop offset="100%" stop-color="#ffd873" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="800" height="500" fill="url(#stairWall)"/>
  ${[90,180,270,360,450].map(y => `<line x1="0" y1="${y}" x2="800" y2="${y}" stroke="#171a1f" stroke-width="3" opacity=".6"/>`).join('')}
  ${[140,330,520,700].map(x => `<line x1="${x}" y1="0" x2="${x-30}" y2="500" stroke="#171a1f" stroke-width="3" opacity=".45"/>`).join('')}
  <!-- slit windows with moonbeams -->
  ${[[150,70],[392,44],[634,70]].map(([x,y]) => `
    <g><rect x="${x}" y="${y}" width="34" height="86" rx="16" fill="#7d99b8"/>
    <path d="M${x+4} ${y+150} L${x+30} ${y+84} L${x+58} ${y+150} L${x+44} ${y+158} L${x+16} ${y+158} Z" fill="#aebfd6" opacity=".14"/></g>`).join('')}
  <!-- spiral steps sweeping up to the right -->
  <g>
    <path d="M-20 470 L300 470 L330 428 L-20 428 Z" fill="#4a4238"/>
    <path d="M120 428 L430 428 L458 388 L150 388 Z" fill="#554b3e"/>
    <path d="M250 388 L548 388 L574 350 L282 350 Z" fill="#605545"/>
    <path d="M368 350 L652 350 L676 314 L398 314 Z" fill="#6b5d4b"/>
    <path d="M478 314 L742 314 L764 280 L506 280 Z" fill="#776852"/>
    <path d="M576 280 L820 280 L820 246 L600 246 Z" fill="#837258"/>
    ${[428,388,350,314,280].map((y,i) => `<line x1="${120+i*115}" y1="${y}" x2="${430+i*82}" y2="${y}" stroke="#2e2820" stroke-width="3"/>`).join('')}
  </g>
  <!-- iron railing -->
  <path d="M60 420 Q300 330 520 268 T800 210" fill="none" stroke="#14161a" stroke-width="7"/>
  ${[140,300,460,620,760].map((x,i) => `<line x1="${x}" y1="${408-i*38}" x2="${x}" y2="${446-i*36}" stroke="#14161a" stroke-width="5"/>`).join('')}
  <!-- the lamp-room door at the top -->
  <g>
    <rect x="612" y="96" width="118" height="152" rx="8" fill="#4c3220"/>
    <rect x="612" y="96" width="118" height="152" rx="8" fill="none" stroke="#2c1c0e" stroke-width="4"/>
    <line x1="671" y1="96" x2="671" y2="248" stroke="#2c1c0e" stroke-width="3"/>
    <circle cx="700" cy="176" r="6" fill="#d9b380"/>
    <rect x="652" y="140" width="38" height="26" rx="3" fill="#22262c"/>
    <circle cx="671" cy="156" r="4" fill="#8d99a8"/>
    ${state.flags.lampUnlocked ? `<path d="M612 248 L560 268 L560 128 L612 108 Z" fill="#33240f" opacity=".85"/>` : ''}
  </g>
  <!-- hanging lantern -->
  <line x1="240" y1="0" x2="240" y2="66" stroke="#14161a" stroke-width="4"/>
  <rect x="222" y="66" width="36" height="46" rx="6" fill="#22262c"/>
  <rect x="229" y="74" width="22" height="30" rx="4" fill="#ffd873"/>
  <circle cx="240" cy="89" r="42" fill="url(#lampGlow2)"/>
  <!-- cobweb -->
  <g stroke="#aeb6c2" stroke-width="1.4" opacity=".55" fill="none">
    <path d="M800 0 L736 64 M800 26 L752 74 M774 0 L736 40"/>
    <path d="M748 34 Q770 44 786 22 M740 52 Q764 66 792 40"/>
  </g>
  <!-- the crank, resting on a step -->
  ${has('crank') || state.flags.shutterOpen ? '' : `<g transform="translate(508 322) scale(.8)"><path d="M10 10 h16 v14 h14" fill="none" stroke="#aeb9c6" stroke-width="5" stroke-linejoin="round"/><circle cx="10" cy="10" r="5" fill="#5a6a7d"/><rect x="36" y="20" width="8" height="13" rx="4" fill="#7a4a21"/></g>`}
  <!-- worn notice -->
  <g transform="rotate(-3 180 300)">
    <rect x="118" y="262" width="124" height="76" rx="4" fill="#e8ddc0"/>
    <path d="M132 284 h96 M132 300 h96 M132 316 h64" stroke="#8a7a58" stroke-width="3"/>
    <circle cx="180" cy="268" r="4" fill="#8c3b2a"/>
  </g>
  </svg>`;
}

function svgLampRoom() {
  const f = state.flags;
  return `<svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-label="The lamp room">
  <defs>
    <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0a1830"/><stop offset="70%" stop-color="#16324f"/><stop offset="100%" stop-color="#1d4258"/>
    </linearGradient>
    <radialGradient id="lensGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff3c4"/><stop offset="45%" stop-color="#ffd873" stop-opacity=".85"/><stop offset="100%" stop-color="#ffd873" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="lensGlass" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#9fd4e8" stop-opacity=".5"/><stop offset="50%" stop-color="#eaf7ff" stop-opacity=".75"/><stop offset="100%" stop-color="#9fd4e8" stop-opacity=".5"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#nightSky)"/>
  ${[[50,40],[140,90],[230,30],[330,70],[520,36],[610,84],[716,44],[770,120],[90,150],[690,150]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#fff" opacity=".85"/>`).join('')}
  <circle cx="96" cy="66" r="22" fill="#f4ead0"/><circle cx="87" cy="60" r="18" fill="#0a1830" opacity=".28"/>
  <!-- sea far below -->
  <path d="M0 420 Q200 402 400 414 T800 408 V500 H0 Z" fill="#0d2438"/>
  <path d="M0 438 q40-8 80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0" stroke="#7fb2c9" stroke-width="2.2" fill="none" opacity=".55"/>
  <!-- the ship, closer now -->
  <g>
    <path d="M560 402 l12-18 h44 l10 18 Z" fill="#060d16"/>
    <rect x="580" y="366" width="26" height="18" fill="#060d16"/>
    <circle cx="588" cy="375" r="2.6" fill="#ffd873"/><circle cx="598" cy="375" r="2.6" fill="#ffd873"/>
    <path d="M540 410 q60 10 120 0" stroke="#7fb2c9" stroke-width="2" fill="none" opacity=".6"/>
  </g>
  <!-- gallery floor & railing -->
  <rect y="428" width="800" height="72" fill="#1c222b"/>
  ${[40,150,260,370,480,590,700].map(x => `<rect x="${x}" y="392" width="7" height="40" fill="#12161d"/>`).join('')}
  <rect y="388" width="800" height="7" fill="#12161d"/>
  <!-- storm shutter panels -->
  ${f.shutterOpen
    ? `<g><rect x="18" y="30" width="104" height="330" rx="8" fill="#39434f" transform="rotate(-64 70 195)"/><rect x="678" y="30" width="104" height="330" rx="8" fill="#39434f" transform="rotate(64 730 195)"/></g>`
    : `<g><rect x="30" y="36" width="150" height="330" rx="8" fill="#39434f"/><rect x="620" y="36" width="150" height="330" rx="8" fill="#39434f"/>
       ${[86,146,206,266,326].map(y => `<line x1="30" y1="${y}" x2="180" y2="${y}" stroke="#242c36" stroke-width="5"/><line x1="620" y1="${y}" x2="770" y2="${y}" stroke="#242c36" stroke-width="5"/>`).join('')}</g>`}
  <!-- the great lamp & Fresnel lens -->
  <g>
    <rect x="352" y="392" width="96" height="38" fill="#22262c"/>
    <path d="M330 392 L470 392 L452 356 L348 356 Z" fill="#2c3138"/>
    <rect x="372" y="316" width="56" height="42" rx="6" fill="#3a2c14"/>
    ${f.oilFilled ? `<rect x="378" y="330" width="44" height="10" rx="3" fill="#e8a83c"/>` : `<rect x="378" y="336" width="44" height="6" rx="3" fill="#14161a"/>`}
    ${f.wickInstalled ? `<path d="M400 318 q5-12 0-20 q-6 8 0 20" fill="#f6a83c"/>` : ''}
    <ellipse cx="400" cy="238" rx="86" ry="104" fill="url(#lensGlass)" stroke="#7d99a8" stroke-width="3"/>
    ${[64,44,24].map(r => `<ellipse cx="400" cy="238" rx="${r+22}" ry="${r+40}" fill="none" stroke="#cfe8f5" stroke-width="3" opacity=".65"/>`).join('')}
    ${f.lensClean
      ? `<path d="M352 176 l14 22 M448 160 l-12 20 M340 250 l16 8" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/>`
      : `<g fill="#5d6d7e" opacity=".5"><ellipse cx="366" cy="196" rx="17" ry="26"/><ellipse cx="436" cy="262" rx="14" ry="20"/><ellipse cx="392" cy="300" rx="20" ry="12"/></g>`}
    ${f.lampLit ? `<circle cx="400" cy="238" r="150" fill="url(#lensGlow)"/><circle cx="400" cy="238" r="34" fill="#fff3c4"/><path d="M400 210 q12 26 0 54 q-13-28 0-54" fill="#ffb63c"/>` : `<circle cx="400" cy="238" r="17" fill="#4a4238"/>`}
    <path d="M306 348 Q400 322 494 348" fill="none" stroke="#59636f" stroke-width="6"/>
    <path d="M306 140 Q400 114 494 140" fill="none" stroke="#59636f" stroke-width="6"/>
  </g>
  <!-- winch on the wall -->
  <g>
    <circle cx="118" cy="300" r="30" fill="none" stroke="#59636f" stroke-width="7"/>
    <circle cx="118" cy="300" r="7" fill="#39434f"/>
    ${[0,60,120,180,240,300].map(a => `<line x1="118" y1="300" x2="${118 + 28 * Math.cos(a * Math.PI / 180)}" y2="${300 + 28 * Math.sin(a * Math.PI / 180)}" stroke="#59636f" stroke-width="4"/>`).join('')}
    ${f.shutterOpen ? `<g transform="translate(132 268) scale(.8)"><path d="M10 10 h16 v14 h14" fill="none" stroke="#aeb9c6" stroke-width="5" stroke-linejoin="round"/><rect x="36" y="20" width="8" height="13" rx="4" fill="#7a4a21"/></g>` : `<rect x="104" y="286" width="28" height="28" rx="5" fill="#22262c"/><circle cx="118" cy="300" r="5" fill="#0d1117"/>`}
  </g>
  <!-- keeper's stool + logbook -->
  <g>
    <rect x="648" y="398" width="64" height="10" rx="4" fill="#5d3d1e"/>
    <rect x="660" y="408" width="9" height="24" fill="#4c3220"/><rect x="692" y="408" width="9" height="24" fill="#4c3220"/>
    <rect x="652" y="378" width="52" height="20" rx="3" fill="#8c3b2a" transform="rotate(-5 678 388)"/>
  </g>
  </svg>`;
}

function svgTitle() {
  return `<svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-label="Gullrock lighthouse by night">
  <defs>
    <linearGradient id="titleSky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0a1830"/><stop offset="60%" stop-color="#274b63"/><stop offset="100%" stop-color="#3d6a7d"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#titleSky)"/>
  ${[[60,46],[180,90],[300,36],[470,66],[620,30],[730,80],[120,140],[700,150],[380,110],[540,130]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#fff" opacity=".85"/>`).join('')}
  <circle cx="700" cy="70" r="26" fill="#f4ead0"/><circle cx="690" cy="63" r="22" fill="#274b63" opacity=".3"/>
  <path d="M470 128 L800 84 L800 190 Z" fill="#ffd873" opacity=".28"/>
  <path d="M470 128 L800 190 L800 268 Z" fill="#ffd873" opacity=".16"/>
  <path d="M0 380 Q240 356 470 372 T800 366 V500 H0 Z" fill="#0d2438"/>
  <path d="M0 402 q40-8 80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0" stroke="#7fb2c9" stroke-width="2.4" fill="none" opacity=".6"/>
  <path d="M240 500 Q300 396 420 366 L560 366 Q500 420 470 500 Z" fill="#131e2a"/>
  <g>
    <path d="M428 372 L446 168 H500 L518 372 Z" fill="#e8e2d2"/>
    <path d="M436 268 L510 268 L514 322 L432 322 Z" fill="#b5462f"/>
    <path d="M440 200 L506 200 L508 240 L438 240 Z" fill="#b5462f"/>
    <rect x="446" y="132" width="54" height="38" fill="#22262c"/>
    <rect x="456" y="139" width="34" height="24" rx="3" fill="#ffd873"/>
    <path d="M440 132 L473 108 L506 132 Z" fill="#7a2e1e"/>
  </g>
  <g opacity=".9"><path d="M120 356 l9-12 h30 l7 12 Z" fill="#060d16"/><rect x="134" y="330" width="17" height="14" fill="#060d16"/><circle cx="140" cy="337" r="2.2" fill="#ffd873"/></g>
  </svg>`;
}

/* ------------------------------------------------------------
   4. SCENES & HOTSPOTS
   Hotspot coordinates are percentages of the stage.
   act(ctx) receives ctx.item = the inventory item the player
   is holding up (or null). Returning 'keep' keeps the item
   selected after the click; anything else clears the selection.
   ------------------------------------------------------------ */
function missingLampBits() {
  const f = state.flags, missing = [];
  if (!f.oilFilled) missing.push("oil in the reservoir");
  if (!f.wickInstalled) missing.push("a fresh wick");
  if (!f.lensClean) missing.push("a clean lens");
  if (!f.shutterOpen) missing.push("the storm shutter open");
  return missing;
}

const SCENES = {
  /* ================= COTTAGE ================= */
  cottage: {
    title: "The Keeper's Cottage",
    sub: 'Gullrock Point — 11:04 pm, and the light is out',
    art: svgCottage,
    intro: [
      "Rain hammers the roof of the little cottage. Above you, the great lamp of Gullrock Light stands dark for the first time in forty years.",
      "The supply ship is due past the point before midnight. If the lamp stays dark, she'll find the rocks instead of the harbour.",
      "You are Wren, the keeper's apprentice. The keeper is away in the village. Tonight, the light is yours."
    ],
    hotspots: [
      {
        id: 'window', label: 'Rain-streaked window', x: 6, y: 13, w: 19, h: 37,
        act() {
          say([
            "Rain claws at the glass like it wants in. Out on the black water, a ship's lantern bobs — closer than you'd like.",
            "She'll reach the point in less than an hour. The lamp has to burn before then."
          ]);
        }
      },
      {
        id: 'drawer', label: 'Cabinet drawer', x: 58, y: 56, w: 14, h: 30,
        act() {
          const f = state.flags;
          if (!f.drawerOpen) {
            f.drawerOpen = true;
            give('matches');
            say("You haul the drawer open. Inside: a box of long ship's matches, a tangle of string, and three buttons of increasing unimportance. You take the matches.");
          } else {
            say("String, buttons, and a spoon bent by some long-ago argument. Nothing else you need.");
          }
        }
      },
      {
        id: 'keyHook', label: 'Brass key on its hook', x: 86.5, y: 27, w: 6, h: 12,
        when: () => !has('brassKey'),
        act() { give('brassKey'); say("The master key to the lighthouse — shed, stores, and the lamp-room door. You slip it into your satchel."); }
      },
      {
        id: 'knifeBoard', label: 'Gutting knife', x: 20, y: 77, w: 8, h: 10,
        when: () => !has('knife'),
        act() { give('knife'); say("You take the gutting knife from the fish board. Careful — Old Tom sharpens it every Sunday, whether it needs it or not."); }
      },
      {
        id: 'shelfCan', label: 'Oil can on the shelf', x: 75.5, y: 19, w: 8, h: 12,
        when: () => !has('oilCan') && !has('oilCanFilled'),
        act() { give('oilCan'); say("The lamp oil can, right where it always lives. You give it a shake: empty. The drum in the shed will fix that."); }
      },
      {
        id: 'bucket', label: 'Bucket of fish', x: 11.5, y: 75, w: 9, h: 11.5,
        act(ctx) {
          if (!has('fish')) { give('fish'); say("Today's catch, still silver-bright. You lift out the fattest mackerel. For the lamp? No. You have a certain feathered negotiator in mind."); }
          else say("Enough fish for tomorrow's breakfast — if there is a tomorrow worth breakfasting in. One mackerel is plenty for your purposes.");
        }
      },
      {
        id: 'stove', label: 'The stove', x: 73, y: 40, w: 16, h: 42,
        act(ctx) {
          if (ctx.item === 'matches') { say("Tempting — but lighting the stove won't save a ship. Save the matches for the great lamp."); return; }
          say("The stove ticks with warmth. A kettle mutters on top, entirely unbothered by the crisis. Cats and kettles: nothing rattles them.");
        }
      },
      {
        id: 'journal', label: "Keeper's journal", x: 33, y: 55, w: 11, h: 10,
        act() {
          say([
            "Old Tom's journal, in handwriting like a fence in a gale: 'Lamp drinks a full can. Wick wants changing monthly — mind you change it, Wren.'",
            "'Lens: polish gentle, like it was your own eye. Shutters: crank BEFORE you strike a match, or you'll light a room and blind no ships.'",
            "Sound advice, in order: oil, wick, lens, shutters… then the flame."
          ], 'Journal');
        }
      },
      {
        id: 'cat', label: 'Biscuit, the cat', x: 23, y: 83, w: 13, h: 10,
        act() {
          const lines = [
            "Biscuit opens one eye, judges your entire life, and goes back to sleep.",
            "You could use a hand. Biscuit could use a warmer rug. Neither wish is granted.",
            "Somewhere in that cat is forty years of lighthouse wisdom. None of it is available."
          ];
          say(lines[Math.floor(Math.random() * lines.length)], 'Biscuit');
        }
      },
      {
        id: 'doorYard', label: 'Door to the yard', x: 90, y: 25, w: 9, h: 61, exit: true,
        act() { goto('yard'); }
      }
    ]
  },

  /* ================= YARD ================= */
  yard: {
    title: 'The Lighthouse Yard',
    sub: 'Dusk — gulls, gorse, and one dark tower',
    art: svgYard,
    intro: [
      "The wind tries to take your hat, your scarf, and possibly your whole head. The tower looms above, its lamp room black against the last of the sunset.",
      "Somewhere out there: a ship. Somewhere up there: a lamp that needs you."
    ],
    hotspots: [
      {
        id: 'toCottage', label: 'Back to the cottage', x: 0, y: 34, w: 16, h: 44, exit: true,
        act() { goto('cottage'); }
      },
      {
        id: 'ship', label: 'The supply ship', x: 57.5, y: 52, w: 10, h: 9,
        act() {
          say("The supply ship, riding low with winter stores — flour, coal, lamp oil, and Old Tom's tobacco. Her lantern swings as she rolls toward the point.");
        }
      },
      {
        id: 'shedDoor', label: 'Tool shed', x: 24, y: 52, w: 18, h: 27,
        act(ctx) {
          const f = state.flags;
          if (f.shedOpen) { say("The shed stands open: oil drum, spare glass, a ladder with ambitions. The drum is the thing you want."); return; }
          if (ctx.item === 'brassKey') {
            f.shedOpen = true;
            say("The brass key turns with a satisfying clunk. The shed door swings wide — and there, in the gloom, stands the great oil drum.");
          } else if (ctx.item) {
            say("The padlock ignores the " + ITEMS[ctx.item].name.toLowerCase() + " completely. It wants a key — a brass one.");
          } else {
            say("Padlocked, as always. Old Tom locks it against 'thieving gulls and thieving nephews,' in that order.");
          }
        }
      },
      {
        id: 'oilDrum', label: 'Oil drum', x: 30, y: 66, w: 6, h: 11,
        when: () => state.flags.shedOpen,
        act(ctx) {
          const f = state.flags;
          if (ctx.item === 'oilCan') {
            take('oilCan'); give('oilCanFilled'); f.canFilled = true;
            say("You work the drum's tap and fill the can to the brim with golden lamp oil. It sloshes importantly as you lift it.");
          } else if (ctx.item === 'oilCanFilled') {
            say("The can is already full. Any fuller and you'd be wearing it.");
          } else if (f.canFilled) {
            say("The drum has given what you need. The rest is for next month's lamps.");
          } else {
            say("A drum of lamp oil, smelling of paraffin and storms past. You'll need a can to carry any of it.");
          }
        }
      },
      {
        id: 'gull', label: 'Herring gull', x: 50, y: 57, w: 12, h: 13,
        act(ctx) {
          const f = state.flags;
          if (f.gullFed) { say("The gull regards you with the deep contentment of a negotiator who got exactly what he wanted.", 'The Gull'); return; }
          if (ctx.item === 'fish') {
            take('fish'); give('lensCloth'); f.gullFed = true;
            say([
              "The gull's eyes fix on the mackerel. You lay it on the fence rail and step back, palms up, like a hostage negotiator.",
              "A flash of white — the fish is gone, and something soft flutters down at your feet: Old Tom's lens cloth, stolen last Tuesday and held for exactly this ransom."
            ]);
          } else if (ctx.item) {
            say("The gull looks at the " + ITEMS[ctx.item].name.toLowerCase() + ", then at you, with withering disappointment. He is sitting on something soft and square, and he knows you know.", 'The Gull');
          } else {
            say([
              "The harbour's most notorious thief, sitting pretty on the fence. Under one webbed foot: a square of soft cloth — the keeper's lens cloth.",
              "He won't move for shouting. Herring gulls move for exactly one currency."
            ]);
          }
        }
      },
      {
        id: 'ropeCoil', label: 'Coil of rope', x: 40, y: 80, w: 9, h: 9,
        when: () => !has('rope') && !has('wick'),
        act() { give('rope'); say("You hoist the coil of tarred hemp rope over one shoulder. A lamp wick is only rope that's been introduced to a knife, after all."); }
      },
      {
        id: 'towerDoor', label: 'Lighthouse door', x: 82, y: 61, w: 6.5, h: 15, exit: true,
        act() { goto('stairs'); }
      }
    ]
  },

  /* ================= STAIRS ================= */
  stairs: {
    title: 'The Spiral Stairs',
    sub: 'Ninety-four steps between you and the light',
    art: svgStairs,
    intro: [
      "The tower stair corkscrews up into darkness, smelling of cold stone and old iron. Your footsteps ring like a bell that only knows one note."
    ],
    hotspots: [
      {
        id: 'downYard', label: 'Down to the yard', x: 0, y: 82, w: 26, h: 18, exit: true,
        act() { goto('yard'); }
      },
      {
        id: 'notice', label: 'Pinned notice', x: 14, y: 52, w: 17, h: 16,
        act() {
          say("A notice in Old Tom's fence-in-a-gale handwriting: 'CRANK LIVES ON THE THIRD LANDING. SHUTTERS FIRST, FLAME SECOND. — T.' Underneath, smaller: 'And feed the gull, Wren. He's a colleague.'", 'Notice');
        }
      },
      {
        id: 'crankSpot', label: 'Something on the step', x: 62.5, y: 63, w: 8, h: 10,
        when: () => !has('crank') && !state.flags.shutterOpen,
        act() { give('crank'); say("There it is, right where the notice promised: the winch crank, cold iron and patient. You take it."); }
      },
      {
        id: 'lampDoor', label: 'Lamp-room door', x: 76, y: 19, w: 15.5, h: 31,
        act(ctx) {
          const f = state.flags;
          if (f.lampUnlocked) { goto('lamp'); return; }
          if (ctx.item === 'brassKey') {
            f.lampUnlocked = true;
            say("The brass key turns, the great door sighs open — and the lamp room breathes cold sea air down the stairs at you. Up you go.");
            goto('lamp');
          } else if (ctx.item) {
            say("The lamp-room door is unimpressed by the " + ITEMS[ctx.item].name.toLowerCase() + ". Its lock is old, brass, and particular.");
          } else {
            say("Locked. The lamp-room door has stood locked against storms, smugglers, and one very determined goat. It will open to the brass key, and only the brass key.");
          }
        }
      }
    ]
  },

  /* ================= LAMP ROOM ================= */
  lamp: {
    title: 'The Lamp Room',
    sub: 'The top of the world — and the dark heart of it',
    art: svgLampRoom,
    intro: [
      "The lamp room. The great Fresnel lens rises before you like a glass beehive, dark and faintly smelling of dust and paraffin.",
      "Below, the sea. Ahead, the ship. In your hands: everything you need. Oil, wick, lens, shutters — then the flame."
    ],
    hotspots: [
      {
        id: 'downStairs', label: 'Down the stairs', x: 1, y: 86, w: 16, h: 12, exit: true,
        act() { goto('stairs'); }
      },
      {
        id: 'lens', label: 'The great lens', x: 39, y: 26, w: 22, h: 43,
        act(ctx) {
          const f = state.flags;
          if (ctx.item === 'lensCloth') {
            if (!f.lensClean) {
              f.lensClean = true;
              say("You polish the great lens panel by panel, gentle as breath, the way Old Tom taught you. The glass clears like a held-back tear — the prisms catch the moonlight and throw it back in rainbows.");
            } else say("The lens already gleams. Any cleaner and ships would see it from the moon.");
          } else if (ctx.item) {
            say("You can't polish a lens with a " + ITEMS[ctx.item].name.toLowerCase() + ". Well. You could. Once.");
          } else if (f.lensClean) {
            say("The Fresnel lens stands polished and ready, a hundred prisms waiting to throw light ten miles out to sea.");
          } else {
            say("The great lens is filmed with dust and salt — a year of storms written on glass. Lit now, it would glow like a candle in a jam jar. It needs polishing with something soft.");
          }
        }
      },
      {
        id: 'lampBase', label: 'The lamp', x: 41, y: 62, w: 18, h: 24,
        act(ctx) {
          const f = state.flags;
          if (ctx.item === 'oilCanFilled') {
            if (!f.oilFilled) {
              f.oilFilled = true; take('oilCanFilled'); give('oilCan');
              say("You pour the oil into the lamp's reservoir, slow and steady, until it brims. The empty can goes back in your satchel — keepers never leave a can behind.");
            } else say("The reservoir is already full. The lamp is thirsty no longer.");
            return;
          }
          if (ctx.item === 'wick') {
            if (!f.wickInstalled) {
              f.wickInstalled = true; take('wick');
              say("You fit the fresh cotton wick into the burner and trim it true with a steady hand. It stands ready, pale as a candle's spine.");
            } else say("There's already a fine new wick in the burner.");
            return;
          }
          if (ctx.item === 'matches') {
            if (f.lampLit) { say("The lamp is lit and the night is saved. No need to set anything else on fire."); return; }
            const missing = missingLampBits();
            if (missing.length === 0) {
              f.lampLit = true; state.won = true;
              say([
                "You strike the match. The flame takes the wick, hesitates — then blooms.",
                "The lens gathers the light, multiplies it, and throws it out across the black water in one great golden road…"
              ]);
              setTimeout(showWin, 1400);
            } else {
              say("You raise the match, then think better of it. The lamp still needs: " + missing.join(', ') + ". A flame now would waste the match — and matches, like keepers, should never be wasted.");
            }
            return;
          }
          if (ctx.item) { say("That doesn't belong on the lamp. The lamp is particular, like everything else in this tower."); return; }
          const missing = missingLampBits();
          if (f.lampLit) say("The great lamp burns, turning night into a road home.");
          else if (missing.length) say("The lamp waits, cold and patient. Still to do: " + missing.join(', ') + ". Then — a match, and glory.");
          else say("Everything is ready: oil, wick, clean lens, open shutter. All the lamp wants now is a flame. A match would do it.");
        }
      },
      {
        id: 'winch', label: 'Shutter winch', x: 10.5, y: 53, w: 9, h: 14,
        act(ctx) {
          const f = state.flags;
          if (f.shutterOpen) { say("The storm shutters stand wide open, and the winch rests. Its work is done."); return; }
          if (ctx.item === 'crank') {
            f.shutterOpen = true; take('crank');
            say("The crank slots home like it was born there. You lean into the winch — it groans, the chains rattle — and the great storm shutters fold back, opening the lamp room to the whole wide night.");
          } else if (ctx.item) {
            say("The winch wants its crank, not a " + ITEMS[ctx.item].name.toLowerCase() + ". Machines are conservative creatures.");
          } else {
            say("The shutter winch: an iron wheel with an empty square socket at its heart. The storm shutters stay shut until something turns this — something crank-shaped.");
          }
        }
      },
      {
        id: 'logbook', label: "Keeper's logbook", x: 80, y: 75, w: 10, h: 12,
        act() {
          say("The lamp-room logbook. Tonight's page is blank, waiting for one line: 'Lamp lit.' You'll write it in a moment — in your best handwriting.", 'Logbook');
        }
      }
    ]
  }
};

/* Item + item combinations, keyed by the two item ids sorted. */
const COMBOS = {
  'knife|rope': {
    result: 'wick', consume: ['rope'],
    text: "On the nearest flat surface, you measure a thumb's length of rope and cut it clean with the gutting knife. A perfect lamp wick, braided cotton and all."
  }
};

/* ------------------------------------------------------------
   5. ENGINE
   ------------------------------------------------------------ */
const el = {
  title: document.getElementById('sceneTitle'),
  sub: document.getElementById('sceneSub'),
  art: document.getElementById('sceneArt'),
  beam: document.getElementById('beam'),
  hotspots: document.getElementById('hotspots'),
  tooltip: document.getElementById('tooltip'),
  toast: document.getElementById('toast'),
  narration: document.getElementById('narration'),
  speaker: document.getElementById('speaker'),
  narrationText: document.getElementById('narrationText'),
  inventory: document.getElementById('inventory'),
  selectedHint: document.getElementById('selectedHint'),
  stage: document.getElementById('stage'),
  titleScreen: document.getElementById('titleScreen'),
  titleArt: document.getElementById('titleArt'),
  startBtn: document.getElementById('startBtn'),
  winScreen: document.getElementById('winScreen'),
  winStats: document.getElementById('winStats'),
  winRank: document.getElementById('winRank'),
  againBtn: document.getElementById('againBtn')
};

/* ---------- narration queue ---------- */
const narrationQueue = [];
let currentLine = null;

function say(lines, speaker) {
  const arr = Array.isArray(lines) ? lines : [lines];
  arr.forEach(t => narrationQueue.push({ t, s: speaker || '' }));
  if (!currentLine) advanceNarration(); else refreshNarrationHint();
}
function advanceNarration() {
  currentLine = narrationQueue.shift() || null;
  if (currentLine) {
    el.speaker.textContent = currentLine.s;
    el.narrationText.textContent = currentLine.t;
  }
  refreshNarrationHint();
}
function refreshNarrationHint() {
  el.narration.classList.toggle('hasMore', narrationQueue.length > 0);
}
el.narration.addEventListener('click', () => { if (narrationQueue.length) advanceNarration(); });

/* Drop any unread lines from earlier actions, so the result of
   the action the player just took is always what they see first.
   (Multi-line sequences within one action still queue normally.) */
function flushNarration() {
  narrationQueue.length = 0;
  currentLine = null;
  refreshNarrationHint();
}

/* ---------- toast (pickup feedback) ---------- */
let toastTimer = null;
function toast(msg) {
  el.toast.textContent = msg;
  el.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.add('hidden'), 1900);
}

/* ---------- scene rendering & navigation ---------- */
const visited = new Set(['cottage']);

function renderScene() {
  const sc = SCENES[state.scene];
  el.title.textContent = sc.title;
  el.sub.textContent = sc.sub;
  el.art.innerHTML = sc.art();
  el.beam.classList.toggle('hidden', !(state.flags.lampLit && state.scene === 'lamp'));
  el.hotspots.innerHTML = '';
  sc.hotspots
    .filter(h => !h.when || h.when())
    .forEach(h => {
      const b = document.createElement('button');
      b.className = 'hotspot' + (h.exit ? ' exit' : '');
      b.dataset.id = h.id;
      b.style.left = h.x + '%';
      b.style.top = h.y + '%';
      b.style.width = h.w + '%';
      b.style.height = h.h + '%';
      b.setAttribute('aria-label', h.label);
      b.addEventListener('mouseenter', () => showTooltip(b, h));
      b.addEventListener('mouseleave', hideTooltip);
      b.addEventListener('click', () => onHotspot(h));
      el.hotspots.appendChild(b);
    });
}

function goto(sceneId) {
  el.art.classList.add('fading');
  setTimeout(() => {
    state.scene = sceneId;
    renderScene();
    el.art.classList.remove('fading');
    if (!visited.has(sceneId)) {
      visited.add(sceneId);
      const intro = SCENES[sceneId].intro;
      if (intro) say(intro);
    }
  }, 240);
}

function showTooltip(btn, h) {
  el.tooltip.textContent = state.selected
    ? ITEMS[state.selected].name + '  →  ' + h.label
    : h.label;
  el.tooltip.style.left = (btn.offsetLeft + btn.offsetWidth / 2) + 'px';
  el.tooltip.style.top = btn.offsetTop + 'px';
  el.tooltip.classList.remove('hidden');
}
function hideTooltip() { el.tooltip.classList.add('hidden'); }

/* ---------- hotspot interaction ---------- */
function onHotspot(h) {
  hideTooltip();
  flushNarration();
  state.moves++;
  const result = h.act({ item: state.selected });
  if (result !== 'keep') state.selected = null;
  renderInventory();
  renderScene();
}

/* ---------- inventory ---------- */
function renderInventory() {
  el.inventory.innerHTML = '';
  if (!state.inventory.length) {
    const s = document.createElement('span');
    s.className = 'empty';
    s.textContent = 'Your satchel is empty.';
    el.inventory.appendChild(s);
  }
  state.inventory.forEach(id => {
    const b = document.createElement('button');
    b.className = 'inv-item' + (state.selected === id ? ' selected' : '');
    b.dataset.id = id;
    b.title = ITEMS[id].name + ' — ' + ITEMS[id].desc;
    b.innerHTML = ITEMS[id].icon;
    b.addEventListener('click', () => onItemClick(id));
    el.inventory.appendChild(b);
  });
  el.selectedHint.textContent = state.selected
    ? 'Holding up: ' + ITEMS[state.selected].name + '. Click a place in the scene to use it — or click the item again to put it away.'
    : 'Click an item, then click where to use it. Click two items to combine them.';
}

function onItemClick(id) {
  if (!state.selected) { state.selected = id; renderInventory(); return; }
  if (state.selected === id) { state.selected = null; renderInventory(); return; }
  tryCombine(state.selected, id);
}

function tryCombine(a, b) {
  flushNarration();
  const key = [a, b].sort().join('|');
  const combo = COMBOS[key];
  state.selected = null;
  if (combo) {
    state.moves++;
    combo.consume.forEach(take);
    give(combo.result);
    say(combo.text);
  } else {
    say('The ' + ITEMS[a].name.toLowerCase() + ' and the ' + ITEMS[b].name.toLowerCase() + ' have no business together. You put them both away before someone sees.');
  }
  renderInventory();
  renderScene();
}

/* Clicking empty scenery puts the held item away. */
el.stage.addEventListener('click', (e) => {
  if (!e.target.closest('.hotspot') && state.selected) {
    state.selected = null;
    renderInventory();
  }
});

/* ------------------------------------------------------------
   6. WIN SCREEN & BOOT
   ------------------------------------------------------------ */
function showWin() {
  el.winStats.textContent = 'You relit Gullrock Light in ' + state.moves + ' actions — with the ship still an hour from the rocks.';
  el.winRank.textContent =
    state.moves <= 22 ? 'Rank: Legendary Keeper of Gullrock' :
    state.moves <= 32 ? 'Rank: Keeper of the Light' :
                        'Rank: Steady Hand of the Night Watch';
  el.winScreen.classList.remove('hidden');
}

el.startBtn.addEventListener('click', () => {
  el.titleScreen.classList.add('hidden');
  state.started = true;
  say(SCENES.cottage.intro);
});
el.againBtn.addEventListener('click', () => location.reload());

/* Boot: paint the title art and the first scene behind it. */
el.titleArt.innerHTML = svgTitle();
renderScene();
renderInventory();
