/**
 * @license MIT
 * @fileoverview Custom volumetric weather SVG icons, editorial illustrations, and world map geometry
 */

"use strict";

/**
 * Project geographic coordinates (lat, lon) onto 800x400 equirectangular map viewBox
 */
export const projectLatLon = (lat, lon) => ({
  x: Math.max(16, Math.min(784, ((lon + 180) / 360) * 800)),
  y: Math.max(16, Math.min(384, ((90 - lat) / 180) * 400)),
});

/**
 * Equirectangular (800x400) world continent silhouettes
 */
export const WORLD_CONTINENT_PATHS = [
  // North & Central America
  "M 30 56 L 54 42 L 108 38 L 160 40 L 182 52 L 216 48 L 228 62 L 194 70 L 218 82 L 245 72 L 278 84 L 266 98 L 236 108 L 222 144 L 204 140 L 186 144 L 192 158 L 208 154 L 202 168 L 214 178 L 202 182 L 184 166 L 164 152 L 154 144 L 146 130 L 128 118 L 122 104 L 112 82 L 86 72 L 54 68 L 38 78 L 28 66 Z",
  // Greenland
  "M 250 30 L 296 18 L 356 18 L 362 42 L 326 60 L 302 68 L 278 48 Z",
  // South America
  "M 226 178 L 250 176 L 278 188 L 304 198 L 324 214 L 316 238 L 304 254 L 284 268 L 270 282 L 256 308 L 248 322 L 238 312 L 234 282 L 226 244 L 218 214 L 222 194 Z",
  // Europe (mainland)
  "M 380 118 L 382 104 L 392 94 L 408 88 L 416 74 L 410 64 L 428 48 L 456 40 L 490 44 L 534 48 L 534 88 L 508 106 L 484 100 L 468 106 L 454 118 L 444 108 L 434 116 L 424 102 L 408 106 L 394 118 Z",
  // UK & Ireland
  "M 384 89 L 388 72 L 398 76 L 402 88 Z",
  // Africa
  "M 380 124 L 416 118 L 444 122 L 472 130 L 492 152 L 514 174 L 496 196 L 488 218 L 478 256 L 456 276 L 444 278 L 432 254 L 428 216 L 412 192 L 384 188 L 362 168 L 366 146 Z",
  // Madagascar
  "M 508 228 L 514 248 L 502 258 L 496 238 Z",
  // Asia (mainland + Middle East + India + SE Asia + Siberia)
  "M 476 122 L 508 106 L 534 88 L 534 44 L 610 30 L 712 40 L 778 54 L 760 72 L 732 68 L 714 86 L 690 108 L 672 116 L 670 146 L 642 168 L 632 196 L 618 182 L 614 162 L 598 150 L 584 164 L 572 184 L 560 162 L 550 146 L 528 148 L 514 164 L 498 172 L 482 146 Z",
  // Japan
  "M 692 128 L 712 114 L 722 102 L 710 124 Z",
  // Maritime SE Asia (Sumatra, Borneo, Java)
  "M 612 188 L 634 212 L 626 216 L 606 194 Z",
  "M 644 196 L 664 188 L 662 208 L 646 208 Z",
  "M 636 216 L 664 218 L 664 224 L 636 222 Z",
  // Australia & New Zealand
  "M 654 248 L 688 226 L 716 224 L 740 258 L 726 284 L 694 272 L 656 276 Z",
  "M 784 280 L 794 286 L 776 304 L 770 296 Z",
];

let heroSvgCounter = 0;

/**
 * Volumetric layered weather SVG for Hero and Dark Highlight cards
 */
export const getHeroWeatherSVG = (iconCode = "02d", size = 140) => {
  const isNight = iconCode.endsWith("n");
  const isClear = iconCode.startsWith("01");
  const isFewClouds = iconCode.startsWith("02");
  const isCloudy = iconCode.startsWith("03") || iconCode.startsWith("04") || iconCode.startsWith("50");
  const isRain = iconCode.startsWith("09") || iconCode.startsWith("10") || iconCode.startsWith("11");
  const isThunder = iconCode.startsWith("11");
  const isSnow = iconCode.startsWith("13");

  const uid = `w_${iconCode}_${++heroSvgCounter}`;

  const sunOrb = `
    <defs>
      <radialGradient id="${uid}_sun" cx="35%" cy="35%" r="68%">
        <stop offset="0%" stop-color="#fde047" />
        <stop offset="55%" stop-color="#facc15" />
        <stop offset="100%" stop-color="#ea580c" />
      </radialGradient>
      <linearGradient id="${uid}_cloudMain" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="55%" stop-color="#dbeafe" />
        <stop offset="100%" stop-color="#93c5fd" />
      </linearGradient>
      <linearGradient id="${uid}_cloudFront" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f8fafc" />
        <stop offset="100%" stop-color="#bfdbfe" />
      </linearGradient>
      <radialGradient id="${uid}_moonHalo" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#93c5fd" stop-opacity="0.42" />
        <stop offset="55%" stop-color="#60a5fa" stop-opacity="0.14" />
        <stop offset="100%" stop-color="#60a5fa" stop-opacity="0" />
      </radialGradient>
      <linearGradient id="${uid}_moon" x1="0.15" y1="0.05" x2="0.9" y2="0.95">
        <stop offset="0%" stop-color="#ffffff" />
        <stop offset="48%" stop-color="#bae6fd" />
        <stop offset="100%" stop-color="#0ea5e9" />
      </linearGradient>
    </defs>
  `;

  const sunMarkup = !isNight && (isClear || isFewClouds || isRain)
    ? `<g>
         ${
           isClear
             ? `<circle cx="74" cy="68" r="46" fill="#fde047" opacity="0.24" />
                <circle cx="74" cy="68" r="34" fill="url(#${uid}_sun)" />`
             : `<circle cx="96" cy="48" r="26" fill="url(#${uid}_sun)" />
                <g stroke="#f59e0b" stroke-width="3.5" stroke-linecap="round">
                  <line x1="96" y1="12" x2="96" y2="18" />
                  <line x1="96" y1="78" x2="96" y2="84" />
                  <line x1="60" y1="48" x2="66" y2="48" />
                  <line x1="126" y1="48" x2="132" y2="48" />
                  <line x1="71" y1="23" x2="75" y2="27" />
                  <line x1="117" y1="69" x2="121" y2="73" />
                  <line x1="121" y1="23" x2="117" y2="27" />
                </g>`
         }
       </g>`
    : "";

  const moonMarkup = isNight && (isClear || isFewClouds || isRain)
    ? isClear
      ? `<g>
           <circle cx="70" cy="68" r="52" fill="url(#${uid}_moonHalo)" />
           <g transform="translate(68, 68) rotate(-20)">
             <path d="M 8 -31 A 32 32 0 1 0 8 31 A 35.7 35.7 0 0 1 8 -31 Z"
                   fill="url(#${uid}_moon)"
                   stroke="#0284c7"
                   stroke-width="1.2"
                   stroke-opacity="0.4"
                   stroke-linejoin="round" />
           </g>
           <path d="M 98 34 L 100.5 41.5 L 108 44 L 100.5 46.5 L 98 54 L 95.5 46.5 L 88 44 L 95.5 41.5 Z" fill="#fbbf24" />
           <path d="M 111 58 L 112.4 62 L 116.5 63.5 L 112.4 65 L 111 69 L 109.6 65 L 105.5 63.5 L 109.6 62 Z" fill="#fde047" />
           <circle cx="38" cy="40" r="2.2" fill="#fbbf24" opacity="0.85" />
         </g>`
      : `<g>
           <circle cx="95" cy="44" r="36" fill="url(#${uid}_moonHalo)" />
           <g transform="translate(94, 44) rotate(-20) scale(0.68)">
             <path d="M 8 -31 A 32 32 0 1 0 8 31 A 35.7 35.7 0 0 1 8 -31 Z"
                   fill="url(#${uid}_moon)"
                   stroke="#0284c7"
                   stroke-width="1.5"
                   stroke-opacity="0.4"
                   stroke-linejoin="round" />
           </g>
           <path d="M 114 20 L 115.6 24.4 L 120 26 L 115.6 27.6 L 114 32 L 112.4 27.6 L 108 26 L 112.4 24.4 Z" fill="#fbbf24" />
         </g>`
    : "";

  const cloudMarkup = !isClear
    ? `<g>
         <path d="M 28 96 C 16 96 8 87 8 76 C 8 66 15 58 24 56 C 27 40 41 29 58 29 C 76 29 91 41 94 58 C 105 59 113 68 113 78 C 113 89 104 96 93 96 Z" fill="url(#${uid}_cloudMain)" />
         <path d="M 68 102 C 60 102 54 96 54 88 C 54 81 59 75 66 74 C 68 64 77 57 88 57 C 99 57 109 65 111 76 C 119 77 125 83 125 90 C 125 97 119 102 112 102 Z" fill="url(#${uid}_cloudFront)" opacity="0.95" />
       </g>`
    : "";

  const precipMarkup = isRain
    ? `<g fill="#2563eb">
         <rect x="30" y="106" width="5" height="14" rx="2.5" transform="rotate(18 32 113)" />
         <rect x="48" y="108" width="5" height="14" rx="2.5" transform="rotate(18 50 115)" />
         <rect x="66" y="106" width="5" height="14" rx="2.5" transform="rotate(18 68 113)" />
         ${isThunder ? `<polygon points="86,98 76,116 85,116 80,130 98,110 88,110" fill="#facc15" />` : ""}
       </g>`
    : isSnow
    ? `<g fill="#e0f2fe" stroke="#38bdf8" stroke-width="1.5">
         <circle cx="34" cy="112" r="4" />
         <circle cx="54" cy="118" r="4" />
         <circle cx="74" cy="111" r="4" />
         <circle cx="94" cy="117" r="4" />
       </g>`
    : "";

  return `
    <svg viewBox="0 0 140 134" width="${size}" height="${Math.round((size * 134) / 140)}" aria-hidden="true" class="hero-weather-art">
      ${sunOrb}
      ${sunMarkup}
      ${moonMarkup}
      ${isCloudy && !isNight ? `<circle cx="92" cy="46" r="20" fill="url(#${uid}_sun)" opacity="0.88" />` : ""}
      ${cloudMarkup}
      ${precipMarkup}
    </svg>
  `;
};

/**
 * Editorial SVG illustration for the Lime "Tomorrow" spotlight card
 */
export const getTomorrowIllustrationSVG = (iconCode = "10d") => {
  const isRain = iconCode.startsWith("09") || iconCode.startsWith("10") || iconCode.startsWith("11");
  const isClear = iconCode.startsWith("01") || iconCode.startsWith("02");
  const isSnow = iconCode.startsWith("13");

  if (isRain) {
    return `
      <svg viewBox="0 0 190 210" class="tomorrow-art" aria-hidden="true">
        <!-- Subtle rain strokes -->
        <g stroke="#8ea92c" stroke-width="1.5" stroke-linecap="round" opacity="0.55">
          <line x1="22" y1="18" x2="18" y2="32" />
          <line x1="56" y1="12" x2="52" y2="26" />
          <line x1="150" y1="22" x2="146" y2="36" />
          <line x1="172" y1="54" x2="168" y2="68" />
          <line x1="34" y1="78" x2="30" y2="92" />
          <line x1="162" y1="112" x2="158" y2="126" />
        </g>
        <!-- Bench & Suitcase -->
        <rect x="28" y="164" width="136" height="7" rx="3" fill="#475569" />
        <rect x="42" y="171" width="6" height="24" fill="#334155" />
        <rect x="142" y="171" width="6" height="24" fill="#334155" />
        <rect x="122" y="138" width="38" height="48" rx="6" fill="#94a3b8" stroke="#1e293b" stroke-width="2" />
        <line x1="133" y1="138" x2="133" y2="186" stroke="#64748b" stroke-width="1.5" />
        <line x1="149" y1="138" x2="149" y2="186" stroke="#64748b" stroke-width="1.5" />
        <path d="M 134 138 L 134 128 L 148 128 L 148 138" fill="none" stroke="#1e293b" stroke-width="2.5" />
        <!-- Traveler sitting -->
        <rect x="76" y="140" width="12" height="42" rx="4" fill="#1e293b" />
        <rect x="92" y="140" width="12" height="42" rx="4" fill="#0f172a" />
        <path d="M 70 100 C 70 90 110 90 110 100 L 114 144 L 66 144 Z" fill="#f97316" stroke="#1e293b" stroke-width="2" />
        <circle cx="90" cy="82" r="13" fill="#fde68a" stroke="#1e293b" stroke-width="2" />
        <path d="M 78 79 C 78 68 102 68 102 79 Z" fill="#1e293b" />
        <rect x="85" y="102" width="10" height="42" fill="#f8fafc" />
        <!-- Umbrella -->
        <line x1="90" y1="42" x2="90" y2="118" stroke="#1e293b" stroke-width="3" stroke-linecap="round" />
        <path d="M 38 78 C 44 46 136 46 142 78 C 124 72 108 74 90 78 C 72 74 56 72 38 78 Z" fill="#ea580c" stroke="#1e293b" stroke-width="2" />
        <path d="M 60 75 C 66 52 114 52 120 75" fill="none" stroke="#9a3412" stroke-width="1.5" opacity="0.6" />
      </svg>
    `;
  }

  if (isClear) {
    return `
      <svg viewBox="0 0 190 210" class="tomorrow-art" aria-hidden="true">
        <circle cx="118" cy="76" r="44" fill="#facc15" opacity="0.45" />
        <circle cx="118" cy="76" r="28" fill="#f97316" />
        <g stroke="#ea580c" stroke-width="3" stroke-linecap="round">
          <line x1="118" y1="32" x2="118" y2="42" />
          <line x1="118" y1="110" x2="118" y2="120" />
          <line x1="74" y1="76" x2="84" y2="76" />
          <line x1="152" y1="76" x2="162" y2="76" />
          <line x1="87" y1="45" x2="94" y2="52" />
          <line x1="142" y1="100" x2="149" y2="107" />
          <line x1="149" y1="45" x2="142" y2="52" />
          <line x1="94" y1="100" x2="87" y2="107" />
        </g>
        <!-- Rolling hill silhouette + breeze -->
        <path d="M 16 176 Q 74 134 136 164 T 182 158 L 182 198 L 16 198 Z" fill="#84a91c" opacity="0.45" />
        <path d="M 28 198 Q 92 152 178 184 L 178 198 Z" fill="#3f6212" opacity="0.3" />
      </svg>
    `;
  }

  return `
    <svg viewBox="0 0 190 210" class="tomorrow-art" aria-hidden="true">
      <circle cx="122" cy="68" r="24" fill="#f97316" opacity="0.85" />
      <path d="M 46 116 C 32 116 22 106 22 94 C 22 82 31 73 43 72 C 47 54 63 42 82 42 C 102 42 119 56 122 76 C 134 78 144 88 144 98 C 144 109 135 116 124 116 Z" fill="#ffffff" stroke="#1e293b" stroke-width="2" />
      ${
        isSnow
          ? `<g fill="#ffffff" stroke="#0f172a" stroke-width="1.5">
               <circle cx="52" cy="138" r="4.5" />
               <circle cx="84" cy="148" r="4.5" />
               <circle cx="114" cy="136" r="4.5" />
             </g>`
          : `<g stroke="currentColor" stroke-width="2.5" stroke-linecap="round" fill="none" opacity="0.5">
               <path d="M 38 140 Q 74 130 112 140" />
               <path d="M 58 156 Q 98 146 138 156" />
             </g>`
      }
    </svg>
  `;
};
