/**
 * 轻奢鎏金与唯美晶石风 UI / 科目徽章 SVG 图标生成管线 (scripts/generate-refined-icons.js)
 * - 彻底告别粗黑描边简笔水彩，统一采用无黑边柔和体积渐变、高光折射切面与 1px 香槟金细线包边
 * - 为八大科目全部配备各自独立的高辨识度专属徽记 (biome-english / math / general / life / science / logic / art / all)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ICONS_DIR = path.join(ROOT, 'assets/icons');
const RIGS_DIR = path.join(ROOT, 'assets/rigs');

fs.mkdirSync(ICONS_DIR, { recursive: true });
fs.mkdirSync(RIGS_DIR, { recursive: true });

const GOLD_DEFS = `
  <linearGradient id="goldRim" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="#FFF6D6"/>
    <stop offset="45%" stop-color="#E8C27A"/>
    <stop offset="100%" stop-color="#A87B34"/>
  </linearGradient>
  <linearGradient id="goldFill" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#FFF3C4"/>
    <stop offset="50%" stop-color="#F0C165"/>
    <stop offset="100%" stop-color="#BE852E"/>
  </linearGradient>
  <radialGradient id="softGlow" cx="50%" cy="45%" r="55%">
    <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.55"/>
    <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
  </radialGradient>
`;

const ICONS = {
  // ================== 八大科目专属高辨识度徽章 ==================
  'biome-english.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      ${GOLD_DEFS}
      <radialGradient id="enBg" cx="45%" cy="35%" r="68%">
        <stop offset="0%" stop-color="#2E8B82"/>
        <stop offset="60%" stop-color="#185456"/>
        <stop offset="100%" stop-color="#0E3038"/>
      </radialGradient>
      <radialGradient id="enLantern" cx="50%" cy="42%" r="56%">
        <stop offset="0%" stop-color="#FFFBE8"/>
        <stop offset="48%" stop-color="#FFC962"/>
        <stop offset="100%" stop-color="#E08126"/>
      </radialGradient>
    </defs>
    <circle cx="32" cy="32" r="28" fill="url(#enBg)" stroke="url(#goldRim)" stroke-width="1.8"/>
    <circle cx="32" cy="32" r="24.5" fill="none" stroke="#FFF4D2" stroke-opacity="0.28" stroke-width="0.9"/>
    <!-- 展开的发光真言魔典 -->
    <path d="M14 43 C19 40 27 41 32 45 C37 41 45 40 50 43 L48 50 C43 47 36 48 32 51 C28 48 21 47 16 50 Z"
          fill="#F9ECD2" stroke="url(#goldRim)" stroke-width="1.1" stroke-linejoin="round"/>
    <!-- 琥珀语灵提灯晶核 -->
    <polygon points="32,12 42,21 39,37 32,42 25,37 22,21" fill="url(#enLantern)" stroke="#FFF7DC" stroke-width="1.1" stroke-linejoin="round"/>
    <polygon points="32,12 37,22 32,42 27,22" fill="#FFFDF2" fill-opacity="0.46"/>
    <!-- 鎏金羽翎笔弧光 -->
    <path d="M47 13 C41 17 36 25 32 37 C39 33 46 25 49 16 Z" fill="url(#goldFill)" fill-opacity="0.92"/>
    <circle cx="21" cy="18" r="1.8" fill="#FFEFA8"/>
    <circle cx="46" cy="33" r="1.5" fill="#9AF6EC"/>
  </svg>`,

  'biome-math.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      ${GOLD_DEFS}
      <radialGradient id="maBg" cx="42%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#3B82C4"/>
        <stop offset="60%" stop-color="#1D487A"/>
        <stop offset="100%" stop-color="#10294C"/>
      </radialGradient>
      <linearGradient id="maCrystal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E6FCFF"/>
        <stop offset="45%" stop-color="#64D8FF"/>
        <stop offset="100%" stop-color="#2684D4"/>
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="28" fill="url(#maBg)" stroke="url(#goldRim)" stroke-width="1.8"/>
    <!-- 黄金几何星轨环 -->
    <ellipse cx="32" cy="32" rx="22" ry="9.5" transform="rotate(-28 32 32)" fill="none" stroke="url(#goldRim)" stroke-width="1.5"/>
    <ellipse cx="32" cy="32" rx="22" ry="9.5" transform="rotate(28 32 32)" fill="none" stroke="#9EEAFF" stroke-opacity="0.55" stroke-width="1.1"/>
    <!-- 神圣八面体数理棱晶 -->
    <polygon points="32,10 46,29 32,53 18,29" fill="url(#maCrystal)" stroke="#F2FEFF" stroke-width="1.1" stroke-linejoin="round"/>
    <polygon points="32,10 46,29 32,33" fill="#FFFFFF" fill-opacity="0.5"/>
    <polygon points="32,33 46,29 32,53" fill="#185B9E" fill-opacity="0.38"/>
    <polyline points="18,29 32,33 46,29" fill="none" stroke="#FFFFFF" stroke-opacity="0.8" stroke-width="1"/>
    <circle cx="32" cy="10" r="2" fill="#FFFBE6"/>
  </svg>`,

  'biome-general.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      ${GOLD_DEFS}
      <radialGradient id="geBg" cx="45%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#3E9E7E"/>
        <stop offset="60%" stop-color="#1D6350"/>
        <stop offset="100%" stop-color="#0F3B31"/>
      </radialGradient>
      <linearGradient id="geScroll" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFFDF5"/>
        <stop offset="65%" stop-color="#F6E6C2"/>
        <stop offset="100%" stop-color="#DEC08A"/>
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="28" fill="url(#geBg)" stroke="url(#goldRim)" stroke-width="1.8"/>
    <circle cx="32" cy="32" r="24" fill="none" stroke="#C8F7E2" stroke-opacity="0.28" stroke-width="1"/>
    <!-- 翠玉修竹 -->
    <path d="M20 14 L20 50 M26 18 L26 48" stroke="#98F5CC" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M18 25 L22 25 M18 36 L22 36 M24 30 L28 30" stroke="#E8FFF4" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M20 19 C14 17 12 21 16 23 C18 24 20 21 20 19 Z" fill="#A6F7D2"/>
    <path d="M26 22 C31 19 34 22 30 25 C28 26 26 24 26 22 Z" fill="#82E8BC"/>
    <!-- 鎏金飞花诗卷 -->
    <path d="M27 25 C34 22 42 25 48 22 L48 44 C42 47 34 44 27 47 Z" fill="url(#geScroll)" stroke="url(#goldRim)" stroke-width="1.2" stroke-linejoin="round"/>
    <line x1="33" y1="29" x2="33" y2="41" stroke="#B68B4C" stroke-width="1.2" stroke-linecap="round"/>
    <line x1="38" y1="28" x2="38" y2="40" stroke="#B68B4C" stroke-width="1.2" stroke-linecap="round"/>
    <line x1="43" y1="27" x2="43" y2="39" stroke="#B68B4C" stroke-width="1.2" stroke-linecap="round"/>
  </svg>`,

  'biome-life.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      ${GOLD_DEFS}
      <radialGradient id="liBg" cx="45%" cy="30%" r="72%">
        <stop offset="0%" stop-color="#F4895F"/>
        <stop offset="58%" stop-color="#C45335"/>
        <stop offset="100%" stop-color="#782B1D"/>
      </radialGradient>
      <linearGradient id="liWall" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FFFDF7"/>
        <stop offset="100%" stop-color="#F3DFC1"/>
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="28" fill="url(#liBg)" stroke="url(#goldRim)" stroke-width="1.8"/>
    <!-- 暖阳背光 -->
    <circle cx="32" cy="24" r="15" fill="#FFE8A8" fill-opacity="0.32"/>
    <!-- 绘本暖阳红顶小屋 -->
    <path d="M19 31 L45 31 L45 48 C45 49.5 44 50.5 42.5 50.5 L21.5 50.5 C20 50.5 19 49.5 19 48 Z" fill="url(#liWall)"/>
    <path d="M15 32 L32 16 L49 32 L45 34 L32 21.5 L19 34 Z" fill="url(#goldFill)" stroke="#FFF6DA" stroke-width="0.9" stroke-linejoin="round"/>
    <!-- 暖灯窗格与嫩芽护盾 -->
    <rect x="24" y="36" width="7" height="8" rx="2" fill="#FFB952"/>
    <path d="M35 50.5 L35 39 C35 37 40 37 40 39 L40 50.5 Z" fill="#C97642"/>
    <path d="M44 45 C44 39 51 38 51 43 C51 48 45 50 44 45 Z" fill="#82E89B" stroke="#E8FFF0" stroke-width="0.8"/>
  </svg>`,

  'biome-science.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      ${GOLD_DEFS}
      <radialGradient id="scBg" cx="42%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#1E8BA8"/>
        <stop offset="58%" stop-color="#10456E"/>
        <stop offset="100%" stop-color="#08203E"/>
      </radialGradient>
      <radialGradient id="scPlanet" cx="38%" cy="32%" r="65%">
        <stop offset="0%" stop-color="#C2FEFF"/>
        <stop offset="48%" stop-color="#38C6E8"/>
        <stop offset="100%" stop-color="#165C96"/>
      </radialGradient>
    </defs>
    <circle cx="32" cy="32" r="28" fill="url(#scBg)" stroke="url(#goldRim)" stroke-width="1.8"/>
    <!-- 极光星海波纹与天文赤道仪 -->
    <circle cx="32" cy="31" r="13.5" fill="url(#scPlanet)"/>
    <ellipse cx="32" cy="31" rx="22" ry="7.5" transform="rotate(-22 32 31)" fill="none" stroke="url(#goldRim)" stroke-width="2"/>
    <path d="M18 48 C24 44 30 51 37 47 C41 45 45 46 48 48" fill="none" stroke="#7AF5FF" stroke-width="1.8" stroke-linecap="round"/>
    <!-- 北极星芒 -->
    <polygon points="45,12 46.8,16.2 51,18 46.8,19.8 45,24 43.2,19.8 39,18 43.2,16.2" fill="#FFF8D2"/>
    <circle cx="20" cy="18" r="1.6" fill="#9CFBFF"/>
  </svg>`,

  'biome-logic.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      ${GOLD_DEFS}
      <radialGradient id="loBg" cx="45%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#6B4D7C"/>
        <stop offset="58%" stop-color="#3A284C"/>
        <stop offset="100%" stop-color="#1E142B"/>
      </radialGradient>
    </defs>
    <circle cx="32" cy="32" r="28" fill="url(#loBg)" stroke="url(#goldRim)" stroke-width="1.8"/>
    <!-- 精密黄铜主齿轮 -->
    <circle cx="29" cy="33" r="14" fill="none" stroke="url(#goldFill)" stroke-width="5.5" stroke-dasharray="4.4 2.9"/>
    <circle cx="29" cy="33" r="11.5" fill="url(#goldFill)" stroke="#FFF5D4" stroke-width="0.9"/>
    <!-- 副啮合铜齿轮 -->
    <circle cx="44" cy="20" r="7.5" fill="none" stroke="#F6D58E" stroke-width="3.6" stroke-dasharray="3.2 2.4"/>
    <circle cx="44" cy="20" r="5.5" fill="#D49A45" stroke="#FFF4D0" stroke-width="0.8"/>
    <!-- 发光密码星锁孔 -->
    <circle cx="29" cy="31" r="4" fill="#68EEFF"/>
    <polygon points="27,33 31,33 32,40 26,40" fill="#68EEFF"/>
  </svg>`,

  'biome-art.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      ${GOLD_DEFS}
      <radialGradient id="arBg" cx="45%" cy="30%" r="72%">
        <stop offset="0%" stop-color="#C864A6"/>
        <stop offset="55%" stop-color="#6F357E"/>
        <stop offset="100%" stop-color="#351847"/>
      </radialGradient>
      <linearGradient id="arRainbow" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFB8E6"/>
        <stop offset="50%" stop-color="#FFE6A3"/>
        <stop offset="100%" stop-color="#9BF2FF"/>
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="28" fill="url(#arBg)" stroke="url(#goldRim)" stroke-width="1.8"/>
    <!-- 琉璃花窗光晕弧带 -->
    <path d="M15 38 C18 20 46 20 49 38" fill="none" stroke="url(#arRainbow)" stroke-width="4" stroke-opacity="0.45" stroke-linecap="round"/>
    <!-- 鎏金天籁竖琴 -->
    <path d="M22 18 C17 26 20 39 25 46 L39 46 C44 39 47 26 42 18 C39 22 37 24 32 24 C27 24 25 22 22 18 Z"
          fill="none" stroke="url(#goldFill)" stroke-width="3.2" stroke-linejoin="round"/>
    <line x1="28" y1="24" x2="28" y2="45" stroke="#FFF6DC" stroke-width="1.1"/>
    <line x1="32" y1="24" x2="32" y2="45" stroke="#FFF6DC" stroke-width="1.1"/>
    <line x1="36" y1="24" x2="36" y2="45" stroke="#FFF6DC" stroke-width="1.1"/>
    <rect x="22" y="45" width="20" height="4" rx="2" fill="url(#goldFill)"/>
    <circle cx="46" cy="17" r="2" fill="#FFEFA8"/>
  </svg>`,

  'biome-all.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      ${GOLD_DEFS}
      <radialGradient id="alBg" cx="50%" cy="40%" r="65%">
        <stop offset="0%" stop-color="#3E3278"/>
        <stop offset="58%" stop-color="#211A4C"/>
        <stop offset="100%" stop-color="#100C2B"/>
      </radialGradient>
    </defs>
    <circle cx="32" cy="32" r="28" fill="url(#alBg)" stroke="url(#goldRim)" stroke-width="1.8"/>
    <circle cx="32" cy="32" r="21" fill="none" stroke="#F6D88E" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="3 3"/>
    <!-- 万象八芒星冕 -->
    <polygon points="32,12 35.5,28.5 52,32 35.5,35.5 32,52 28.5,35.5 12,32 28.5,28.5" fill="url(#goldFill)" stroke="#FFF9E6" stroke-width="0.9" stroke-linejoin="round"/>
    <polygon points="18,18 29.5,29.5 46,18 34.5,32 46,46 32,34.5 18,46 29.5,32" fill="#FFEAA6" fill-opacity="0.55"/>
    <circle cx="32" cy="32" r="5.2" fill="#7BF2FF" stroke="#FFFFFF" stroke-width="1.1"/>
  </svg>`,

  // ================== 通用轻奢毛玻璃与宝石质感 UI 图标 ==================
  'wood-back.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      ${GOLD_DEFS}
      <radialGradient id="bkBg" cx="40%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#3A3652" stop-opacity="0.92"/>
        <stop offset="100%" stop-color="#1A1829" stop-opacity="0.96"/>
      </radialGradient>
    </defs>
    <circle cx="32" cy="32" r="27" fill="url(#bkBg)" stroke="url(#goldRim)" stroke-width="1.8"/>
    <circle cx="32" cy="32" r="23.5" fill="none" stroke="#FFF4D2" stroke-opacity="0.22" stroke-width="0.9"/>
    <polyline points="36,19 23,32 36,45" fill="none" stroke="url(#goldFill)" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  'star-wood-on.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <radialGradient id="stOn" cx="38%" cy="32%" r="65%">
        <stop offset="0%" stop-color="#FFFDF0"/>
        <stop offset="42%" stop-color="#FFD968"/>
        <stop offset="100%" stop-color="#D48B1E"/>
      </radialGradient>
    </defs>
    <path d="M32 6 C36 18 40 20 56 22 C44 32 43 37 48 54 C35 45 29 45 16 54 C21 37 20 32 8 22 C24 20 28 18 32 6 Z"
          fill="url(#stOn)" stroke="#FFF6D6" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="27" cy="24" r="3" fill="#FFFFFF" fill-opacity="0.82"/>
  </svg>`,

  'star-wood-off.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M32 6 C36 18 40 20 56 22 C44 32 43 37 48 54 C35 45 29 45 16 54 C21 37 20 32 8 22 C24 20 28 18 32 6 Z"
          fill="#28263A" fill-opacity="0.58" stroke="#D8C292" stroke-opacity="0.52" stroke-width="1.4" stroke-linejoin="round"/>
  </svg>`,

  'star-gem.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <radialGradient id="sgNew" cx="38%" cy="32%" r="65%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="42%" stop-color="#FFE074"/>
        <stop offset="100%" stop-color="#D88A20"/>
      </radialGradient>
    </defs>
    <path d="M32 5 C35.5 18 39.5 20 57 23 C43.5 32 42.5 37 47.5 55 C35 45.5 29 45.5 16.5 55 C21.5 37 20.5 32 7 23 C24.5 20 28.5 18 32 5 Z"
          fill="url(#sgNew)" stroke="#FFF8DE" stroke-width="1.4" stroke-linejoin="round"/>
    <polygon points="32,11 36,26 49,26 37,34 41,47 32,39 23,47 27,34 15,26 28,26" fill="#FFFDF2" fill-opacity="0.42"/>
  </svg>`,

  'mana-crystal.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="mcNew" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#D6FCFF"/>
        <stop offset="45%" stop-color="#4AD4F4"/>
        <stop offset="100%" stop-color="#1E68B8"/>
      </linearGradient>
    </defs>
    <polygon points="32,5 49,20 43,55 21,55 15,20" fill="url(#mcNew)" stroke="#E8FDFF" stroke-width="1.3" stroke-linejoin="round"/>
    <polygon points="32,5 41,22 32,55 23,22" fill="#FFFFFF" fill-opacity="0.44"/>
    <polyline points="15,20 32,26 49,20" fill="none" stroke="#FFFFFF" stroke-opacity="0.72" stroke-width="1.1"/>
    <circle cx="25" cy="16" r="2.2" fill="#FFFFFF"/>
  </svg>`,

  'heart-ruby.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <radialGradient id="hrNew" cx="36%" cy="30%" r="68%">
        <stop offset="0%" stop-color="#FFD4DF"/>
        <stop offset="42%" stop-color="#FF5478"/>
        <stop offset="100%" stop-color="#A8183C"/>
      </radialGradient>
    </defs>
    <path d="M32 54 C18 43 9 33 9 21.5 C9 13.5 15.5 8 23 8 C27.5 8 30.5 10.5 32 13.5 C33.5 10.5 36.5 8 41 8 C48.5 8 55 13.5 55 21.5 C55 33 46 43 32 54 Z"
          fill="url(#hrNew)" stroke="#FFE8EE" stroke-width="1.3" stroke-linejoin="round"/>
    <ellipse cx="21" cy="18" rx="4.5" ry="2.6" transform="rotate(-28 21 18)" fill="#FFFFFF" fill-opacity="0.65"/>
  </svg>`,

  'hourglass.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <rect x="15" y="7" width="34" height="5" rx="2.5" fill="url(#goldFill)"/>
    <rect x="15" y="52" width="34" height="5" rx="2.5" fill="url(#goldFill)"/>
    <path d="M20 12 C20 23 29 29 32 32 C29 35 20 41 20 52 L44 52 C44 41 35 35 32 32 C35 29 44 23 44 12 Z"
          fill="#8AE8FF" fill-opacity="0.32" stroke="url(#goldRim)" stroke-width="1.6"/>
    <polygon points="24,20 40,20 32,30" fill="#FFD66B"/>
    <polygon points="23,50 41,50 32,40" fill="#FFD66B"/>
  </svg>`,

  'sound-on.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <polygon points="13,25 23,25 35,14 35,50 23,39 13,39" fill="url(#goldFill)" stroke="#FFF7DC" stroke-width="1" stroke-linejoin="round"/>
    <path d="M42 23 C47 28 47 36 42 41 M48 17 C56 25 56 39 48 47" fill="none" stroke="#FFF2C6" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,

  'sound-off.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <polygon points="13,25 23,25 35,14 35,50 23,39 13,39" fill="#9A96AD" stroke="#E2DFEE" stroke-width="1" stroke-linejoin="round"/>
    <path d="M42 25 L53 39 M53 25 L42 39" stroke="#FF8E9E" stroke-width="2.8" stroke-linecap="round"/>
  </svg>`,

  'quill-scroll.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <rect x="13" y="13" width="30" height="40" rx="5" fill="#FAF0DA" stroke="url(#goldRim)" stroke-width="1.4"/>
    <line x1="19" y1="23" x2="36" y2="23" stroke="#C59B57" stroke-width="1.6" stroke-linecap="round"/>
    <line x1="19" y1="31" x2="33" y2="31" stroke="#C59B57" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M51 11 C38 15 29 27 23 46 L20 52 L26 48 C40 42 49 29 53 14 Z" fill="url(#goldFill)" stroke="#FFF8E2" stroke-width="1"/>
  </svg>`,

  'wax-medal.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <path d="M23 41 L17 58 L27 53 L31 59 L35 43" fill="#E04F5F"/>
    <path d="M41 41 L47 58 L37 53 L33 59 L29 43" fill="#F46B7A"/>
    <circle cx="32" cy="27" r="18" fill="url(#goldFill)" stroke="#FFF7DD" stroke-width="1.4"/>
    <circle cx="32" cy="27" r="13" fill="none" stroke="#FFF9E6" stroke-opacity="0.65" stroke-width="1"/>
    <polygon points="32,17 35,24 42,25 37,29 38.5,36 32,32.5 25.5,36 27,29 22,25 29,24" fill="#FFFDF2"/>
  </svg>`,

  'mage-token.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <circle cx="32" cy="32" r="26" fill="#282246" stroke="url(#goldRim)" stroke-width="1.8"/>
    <path d="M16 36 L32 13 L48 36 Z" fill="#7D5BA6" stroke="url(#goldRim)" stroke-width="1.2" stroke-linejoin="round"/>
    <ellipse cx="32" cy="36" rx="20" ry="5" fill="#63458A" stroke="url(#goldRim)" stroke-width="1.1"/>
    <circle cx="32" cy="43" r="8" fill="#FFE6CC"/>
  </svg>`,

  'mode-battle.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <path d="M13 51 L39 25" stroke="url(#goldFill)" stroke-width="4.2" stroke-linecap="round"/>
    <circle cx="44" cy="20" r="11" fill="#6BE4FF" fill-opacity="0.35" stroke="url(#goldRim)" stroke-width="1.5"/>
    <polygon points="44,10 47,17 54,20 47,23 44,30 41,23 34,20 41,17" fill="#FFFBE6"/>
    <circle cx="24" cy="18" r="2" fill="#FFE68C"/>
    <circle cx="48" cy="39" r="2" fill="#9CF8FF"/>
  </svg>`,

  'mode-runes.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <rect x="9" y="14" width="23" height="34" rx="5" transform="rotate(-9 20 31)" fill="#2D3B68" stroke="url(#goldRim)" stroke-width="1.5"/>
    <rect x="31" y="14" width="23" height="34" rx="5" transform="rotate(9 43 31)" fill="#1E6B7B" stroke="#9CF6FF" stroke-width="1.4"/>
    <polygon points="43,23 47,31 43,39 39,31" fill="#FFF6D6"/>
    <circle cx="20" cy="31" r="4.5" fill="#FFD972"/>
  </svg>`,

  'mode-cauldron.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      ${GOLD_DEFS}
      <radialGradient id="caulBody" cx="42%" cy="38%" r="62%">
        <stop offset="0%" stop-color="#524878"/>
        <stop offset="100%" stop-color="#221D3A"/>
      </radialGradient>
    </defs>
    <path d="M15 25 C12 42 20 53 32 53 C44 53 52 42 49 25 Z" fill="url(#caulBody)" stroke="url(#goldRim)" stroke-width="1.6"/>
    <ellipse cx="32" cy="24" rx="18" ry="5.5" fill="#2A2444" stroke="url(#goldRim)" stroke-width="1.5"/>
    <ellipse cx="32" cy="24" rx="14" ry="3.6" fill="#68F2C2"/>
    <circle cx="28" cy="15" r="2.6" fill="#9EFFDC"/>
    <circle cx="37" cy="12" r="2" fill="#FFF4B8"/>
  </svg>`,

  'potion-red.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      ${GOLD_DEFS}
      <radialGradient id="potR" cx="40%" cy="38%" r="62%">
        <stop offset="0%" stop-color="#FF9EB2"/>
        <stop offset="55%" stop-color="#EE3E68"/>
        <stop offset="100%" stop-color="#961638"/>
      </radialGradient>
    </defs>
    <rect x="26" y="8" width="12" height="6" rx="2" fill="url(#goldFill)"/>
    <path d="M27 14 L27 22 C16 26 15 49 24 54 L40 54 C49 49 48 26 37 22 L37 14 Z"
          fill="#FFFFFF" fill-opacity="0.22" stroke="#FFF4D8" stroke-width="1.5"/>
    <path d="M19 35 C26 33 38 37 45 35 C45 46 42 52 39 52 L25 52 C22 52 19 46 19 35 Z" fill="url(#potR)"/>
    <ellipse cx="24" cy="34" rx="2.4" ry="6" transform="rotate(-14 24 34)" fill="#FFFFFF" fill-opacity="0.65"/>
  </svg>`,

  'potion-blue.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      ${GOLD_DEFS}
      <radialGradient id="potB" cx="40%" cy="38%" r="62%">
        <stop offset="0%" stop-color="#B8F8FF"/>
        <stop offset="55%" stop-color="#2EB5E8"/>
        <stop offset="100%" stop-color="#16569C"/>
      </radialGradient>
    </defs>
    <rect x="26" y="8" width="12" height="6" rx="2" fill="url(#goldFill)"/>
    <path d="M27 14 L27 22 C16 26 15 49 24 54 L40 54 C49 49 48 26 37 22 L37 14 Z"
          fill="#FFFFFF" fill-opacity="0.22" stroke="#E6FAFF" stroke-width="1.5"/>
    <path d="M19 35 C26 33 38 37 45 35 C45 46 42 52 39 52 L25 52 C22 52 19 46 19 35 Z" fill="url(#potB)"/>
    <ellipse cx="24" cy="34" rx="2.4" ry="6" transform="rotate(-14 24 34)" fill="#FFFFFF" fill-opacity="0.65"/>
  </svg>`,

  'potion-amber.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      ${GOLD_DEFS}
      <radialGradient id="potA" cx="40%" cy="38%" r="62%">
        <stop offset="0%" stop-color="#FFF5B8"/>
        <stop offset="55%" stop-color="#F4AE38"/>
        <stop offset="100%" stop-color="#B86414"/>
      </radialGradient>
    </defs>
    <rect x="26" y="8" width="12" height="6" rx="2" fill="url(#goldFill)"/>
    <path d="M27 14 L27 22 C16 26 15 49 24 54 L40 54 C49 49 48 26 37 22 L37 14 Z"
          fill="#FFFFFF" fill-opacity="0.22" stroke="#FFF5D6" stroke-width="1.5"/>
    <path d="M19 35 C26 33 38 37 45 35 C45 46 42 52 39 52 L25 52 C22 52 19 46 19 35 Z" fill="url(#potA)"/>
    <ellipse cx="24" cy="34" rx="2.4" ry="6" transform="rotate(-14 24 34)" fill="#FFFFFF" fill-opacity="0.65"/>
  </svg>`,

  'rune-tile-0.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <rect x="6" y="6" width="52" height="52" rx="14" fill="#23243B" fill-opacity="0.88" stroke="url(#goldRim)" stroke-width="1.6"/>
    <rect x="10.5" y="10.5" width="43" height="43" rx="10.5" fill="none" stroke="#FFF2CC" stroke-opacity="0.3" stroke-width="0.9"/>
    <path d="M43 18 C34 22 27 30 23 41 L20 46 L26 43 C36 38 43 29 45 20 Z" fill="url(#goldFill)"/>
  </svg>`,

  'rune-tile-1.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <rect x="6" y="6" width="52" height="52" rx="14" fill="#23243B" fill-opacity="0.88" stroke="url(#goldRim)" stroke-width="1.6"/>
    <rect x="10.5" y="10.5" width="43" height="43" rx="10.5" fill="none" stroke="#FFF2CC" stroke-opacity="0.3" stroke-width="0.9"/>
    <polygon points="32,17 44,32 32,47 20,32" fill="none" stroke="url(#goldFill)" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="32" cy="32" r="4.2" fill="#8CF4FF"/>
  </svg>`,

  'rune-tile-2.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <rect x="6" y="6" width="52" height="52" rx="14" fill="#23243B" fill-opacity="0.88" stroke="url(#goldRim)" stroke-width="1.6"/>
    <rect x="10.5" y="10.5" width="43" height="43" rx="10.5" fill="none" stroke="#FFF2CC" stroke-opacity="0.3" stroke-width="0.9"/>
    <circle cx="32" cy="32" r="12" fill="none" stroke="url(#goldFill)" stroke-width="2.4"/>
    <polygon points="32,18 35,29 46,32 35,35 32,46 29,35 18,32 29,29" fill="#FFF3C4"/>
  </svg>`,

  'rune-tile-3.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <rect x="6" y="6" width="52" height="52" rx="14" fill="#23243B" fill-opacity="0.88" stroke="url(#goldRim)" stroke-width="1.6"/>
    <rect x="10.5" y="10.5" width="43" height="43" rx="10.5" fill="none" stroke="#FFF2CC" stroke-opacity="0.3" stroke-width="0.9"/>
    <path d="M22 38 C18 30 25 20 35 20 C31 25 32 34 40 37 C34 43 25 43 22 38 Z" fill="url(#goldFill)"/>
    <circle cx="40" cy="24" r="2.6" fill="#FFF7DC"/>
  </svg>`,

  'brass-gears.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <circle cx="27" cy="29" r="14" fill="none" stroke="url(#goldFill)" stroke-width="5" stroke-dasharray="4.5 2.8"/>
    <circle cx="27" cy="29" r="11" fill="url(#goldFill)"/>
    <circle cx="27" cy="29" r="4.5" fill="#231D36"/>
    <circle cx="45" cy="43" r="9" fill="none" stroke="#F6D58E" stroke-width="3.6" stroke-dasharray="3.4 2.4"/>
    <circle cx="45" cy="43" r="6.8" fill="#D49A45"/>
  </svg>`,

  'crystal-pedestal-amber.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <ellipse cx="32" cy="51" rx="16" ry="5" fill="#2D2846" stroke="url(#goldRim)" stroke-width="1.3"/>
    <polygon points="32,8 43,22 40,45 32,50 24,45 21,22" fill="url(#goldFill)" stroke="#FFF9E6" stroke-width="1.1"/>
    <polygon points="32,8 37,22 32,50 27,22" fill="#FFFFFF" fill-opacity="0.42"/>
  </svg>`,

  'crystal-pedestal-cyan.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <ellipse cx="32" cy="51" rx="16" ry="5" fill="#20324E" stroke="url(#goldRim)" stroke-width="1.3"/>
    <polygon points="32,8 43,22 40,45 32,50 24,45 21,22" fill="#5EE2FF" stroke="#EBFDFF" stroke-width="1.1"/>
    <polygon points="32,8 37,22 32,50 27,22" fill="#FFFFFF" fill-opacity="0.48"/>
  </svg>`,

  'lock-iron.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <path d="M22 28 L22 19 C22 12 42 12 42 19 L42 28" fill="none" stroke="url(#goldRim)" stroke-width="4" stroke-linecap="round"/>
    <rect x="16" y="27" width="32" height="26" rx="7" fill="#2A2840" stroke="url(#goldRim)" stroke-width="1.6"/>
    <circle cx="32" cy="39" r="3.5" fill="#FFE699"/>
  </svg>`,

  'satchel-bag.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>${GOLD_DEFS}</defs>
    <path d="M24 18 C24 11 40 11 40 18" fill="none" stroke="url(#goldRim)" stroke-width="2.6"/>
    <rect x="13" y="18" width="38" height="34" rx="10" fill="#7D4E38" stroke="url(#goldRim)" stroke-width="1.5"/>
    <path d="M13 28 Q32 36 51 28" fill="none" stroke="url(#goldRim)" stroke-width="1.6"/>
    <rect x="28" y="29" width="8" height="9" rx="2.5" fill="url(#goldFill)"/>
  </svg>`
};

const RIG_SVGS = {
  'prism-core.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150">
    <defs>
      <radialGradient id="pcGlow" cx="50%" cy="45%" r="52%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="45%" stop-color="#B8F6FF"/>
        <stop offset="100%" stop-color="#7B8CFF" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="pcRim" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="50%" stop-color="#FFE6A8"/>
        <stop offset="100%" stop-color="#9BE8FF"/>
      </linearGradient>
    </defs>
    <circle cx="75" cy="75" r="64" fill="url(#pcGlow)" fill-opacity="0.55"/>
    <polygon points="75,22 114,48 106,100 75,126 44,100 36,48" fill="#E8FCFF" stroke="url(#pcRim)" stroke-width="2" stroke-linejoin="round"/>
    <polygon points="75,22 114,48 75,70" fill="#FFD6EC" fill-opacity="0.86"/>
    <polygon points="36,48 75,22 75,70" fill="#B8F2FF" fill-opacity="0.92"/>
    <polygon points="36,48 75,70 44,100" fill="#D4C6FF" fill-opacity="0.88"/>
    <polygon points="114,48 106,100 75,70" fill="#FFF2B8" fill-opacity="0.88"/>
    <polygon points="75,70 106,100 75,126 44,100" fill="#A8F6E0" fill-opacity="0.9"/>
    <polyline points="75,22 75,70 106,100 M75,70 44,100 M36,48 75,70 114,48" fill="none" stroke="#FFFFFF" stroke-width="1.4" stroke-opacity="0.82"/>
    <circle cx="64" cy="46" r="4" fill="#FFFFFF"/>
  </svg>`,

  'prism-ring.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 150">
    <defs>
      <linearGradient id="luxRing" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFF7D8"/>
        <stop offset="48%" stop-color="#E6BA66"/>
        <stop offset="100%" stop-color="#9A6D28"/>
      </linearGradient>
    </defs>
    <circle cx="75" cy="75" r="60" fill="none" stroke="url(#luxRing)" stroke-width="7.5"/>
    <circle cx="75" cy="75" r="64" fill="none" stroke="#FFF8E2" stroke-opacity="0.65" stroke-width="1.1"/>
    <circle cx="75" cy="75" r="56" fill="none" stroke="#FFF8E2" stroke-opacity="0.45" stroke-width="1"/>
    <circle cx="75" cy="75" r="60" fill="none" stroke="#FFFDF5" stroke-width="2" stroke-dasharray="3 15"/>
    <polygon points="75,5 80,16 70,16" fill="#FFF5CC"/>
    <polygon points="75,145 80,134 70,134" fill="#FFF5CC"/>
    <polygon points="5,75 16,70 16,80" fill="#FFF5CC"/>
    <polygon points="145,75 134,70 134,80" fill="#FFF5CC"/>
  </svg>`,

  'cloud-spirit.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <radialGradient id="csLux" cx="40%" cy="30%" r="68%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="62%" stop-color="#EAF7FF"/>
        <stop offset="100%" stop-color="#B8DDF6"/>
      </radialGradient>
    </defs>
    <path d="M18 45 C9 44 8 31 17 28 C18 17 31 14 37 21 C45 16 56 23 54 33 C59 38 55 47 45 46 L18 46 Z"
          fill="url(#csLux)" stroke="#FFF8E4" stroke-width="1.4" stroke-linejoin="round"/>
    <circle cx="27" cy="34" r="2.2" fill="#2E3658"/>
    <circle cx="38" cy="34" r="2.2" fill="#2E3658"/>
    <circle cx="26.3" cy="33.2" r="0.8" fill="#FFFFFF"/>
    <circle cx="37.3" cy="33.2" r="0.8" fill="#FFFFFF"/>
    <ellipse cx="22.5" cy="37.5" rx="3" ry="1.6" fill="#FFB2C2" fill-opacity="0.72"/>
    <ellipse cx="42.5" cy="37.5" rx="3" ry="1.6" fill="#FFB2C2" fill-opacity="0.72"/>
    <polygon points="33,12 34.4,15.2 37.6,16.5 34.4,17.8 33,21 31.6,17.8 28.4,16.5 31.6,15.2" fill="#FFE892"/>
  </svg>`
};

for (const [name, svg] of Object.entries(ICONS)) {
  fs.writeFileSync(path.join(ICONS_DIR, name), svg.trim() + '\n', 'utf8');
}
for (const [name, svg] of Object.entries(RIG_SVGS)) {
  fs.writeFileSync(path.join(RIGS_DIR, name), svg.trim() + '\n', 'utf8');
}
console.log(`[OK] Wrote ${Object.keys(ICONS).length} luxury SVG icons + ${Object.keys(RIG_SVGS).length} rig SVGs.`);
