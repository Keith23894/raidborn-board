import type { AssetCategory, AvatarId } from '../types/board';

function renderPixelMatrix(
  matrix: string[],
  palette: Record<string, string>,
  scale = 4
): string {
  const rows = matrix.length;
  const cols = matrix[0].length;
  const canvas = document.createElement('canvas');
  canvas.width = cols * scale;
  canvas.height = rows * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const ch = matrix[y][x];
      const color = palette[ch];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }
  return canvas.toDataURL('image/png');
}

export const AVATAR_MATRICES: Record<
  AvatarId,
  { label: string; matrix: string[]; palette: Record<string, string> }
> = {
  knight: {
    label: 'Caballero',
    matrix: [
      '..rrrr..',
      '.gggggg.',
      '.gddddg.',
      '.gdwwdg.',
      '.gggggg.',
      '..bbbb..',
      '.bbggbb.',
      '..b..b..',
    ],
    palette: { r: '#ff4d6d', g: '#b8c4d9', d: '#35415a', w: '#00f5d4', b: '#4361ee' },
  },
  wizard: {
    label: 'Mago',
    matrix: [
      '...pp...',
      '..pppp..',
      '.pppppp.',
      'pppppppp',
      '..ssss..',
      '.skssks.',
      '..pppp..',
      '.ppyypp.',
    ],
    palette: { p: '#7b2cbf', s: '#ffcdb2', k: '#141424', y: '#ffd166' },
  },
  robot: {
    label: 'Mecha',
    matrix: [
      '...yy...',
      '.cccccc.',
      '.cddddc.',
      '.cgddgc.',
      '.cccccc.',
      '..cccc..',
      '.ccyycc.',
      '..c..c..',
    ],
    palette: { y: '#ffd166', c: '#8ecae6', d: '#1d3557', g: '#00f5d4' },
  },
  cat: {
    label: 'Gato Dev',
    matrix: [
      '.o....o.',
      '.oo..oo.',
      '.oooooo.',
      '.okooko.',
      '.ooppoo.',
      '..oooo..',
      '.oowwoo.',
      '..o..o..',
    ],
    palette: { o: '#ff9f1c', k: '#1b1b2f', p: '#ff5d8f', w: '#fff3e0' },
  },
  slime: {
    label: 'Slime',
    matrix: [
      '........',
      '..gggg..',
      '.gllggg.',
      'gglggggg',
      'ggkggkgg',
      'gggggggg',
      'gddddddg',
      '.dddddd.',
    ],
    palette: { g: '#2ec4b6', l: '#9bf6ff', k: '#111827', d: '#1a759f' },
  },
  cyber: {
    label: 'Cyber',
    matrix: [
      '..mmmm..',
      '.mmmmmm.',
      '.ssssss.',
      '.cccccc.',
      '.ssssss.',
      '..dddd..',
      '.ddccdd.',
      '..d..d..',
    ],
    palette: { m: '#ff007f', s: '#f4c7ab', c: '#00f5d4', d: '#2b2d42' },
  },
  ninja: {
    label: 'Ninja',
    matrix: [
      '..dddd..',
      '.dddddd.',
      '.rrrrrr.',
      '.dskksd.',
      '.dddddd.',
      '..dddd..',
      '.ddrrdd.',
      '..d..d..',
    ],
    palette: { d: '#22223b', r: '#e63946', s: '#f2cc8f', k: '#0b090a' },
  },
  ghost: {
    label: 'Fantasma',
    matrix: [
      '..wwww..',
      '.wwwwww.',
      'wwwwwwww',
      'wwbwwbww',
      'wwwwwwww',
      'wwwwwwww',
      'w.ww.w.w',
      '........',
    ],
    palette: { w: '#e0fbfc', b: '#3a0ca3' },
  },
};

const avatarCache = new Map<string, string>();

export function getAvatarDataUrl(avatarId: AvatarId, scale = 5): string {
  const key = `${avatarId}-${scale}`;
  if (avatarCache.has(key)) return avatarCache.get(key)!;
  if (typeof document === 'undefined') return '';
  const def = AVATAR_MATRICES[avatarId] || AVATAR_MATRICES.knight;
  const url = renderPixelMatrix(def.matrix, def.palette, scale);
  avatarCache.set(key, url);
  return url;
}

export type SpriteGroup = 'minerales' | 'naturaleza' | 'personajes' | 'equipo' | 'estructuras';

export const SPRITE_GROUP_LABELS: Record<SpriteGroup, string> = {
  minerales: 'Minerales',
  naturaleza: 'Naturaleza',
  personajes: 'Pers./Jefes',
  equipo: 'Equipo',
  estructuras: 'Estructuras',
};

export interface PixelArtPackItem {
  id: string;
  name: string;
  shortLabel: string;
  group: SpriteGroup;
  category: AssetCategory;
  url: string;
  notes: string;
  tags: string[];
}

function drawCaveScene(): string {
  const w = 96;
  const h = 54;
  const s = 2;
  const c = document.createElement('canvas');
  c.width = w * s;
  c.height = h * s;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const px = (x: number, y: number, pw: number, ph: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x * s, y * s, pw * s, ph * s);
  };
  px(0, 0, w, h, '#0b0c18');
  px(8, 8, 80, 38, '#131629');
  px(18, 14, 60, 28, '#191d36');
  px(0, 0, 18, h, '#1d2033');
  px(0, 0, 10, h, '#282c45');
  px(78, 0, 18, h, '#1d2033');
  px(86, 0, 10, h, '#282c45');
  px(0, 0, w, 10, '#282c45');
  px(12, 10, 72, 4, '#1d2033');
  [
    [16, 10, 5, 11],
    [28, 10, 4, 8],
    [44, 10, 6, 9],
    [62, 10, 4, 12],
    [74, 10, 5, 9],
  ].forEach(([sx, sy, sw, sh]) => {
    px(sx, sy, sw, sh - 3, '#393e5c');
    px(sx + 1, sy, sw - 2, sh, '#4d5478');
    px(sx + 1, sy, 1, sh - 4, '#6d759c');
  });
  px(0, 39, w, 15, '#252940');
  px(0, 41, w, 13, '#1c1f33');
  px(36, 39, 24, 15, '#343a59');
  px(40, 35, 16, 6, '#272c45');
  px(44, 31, 8, 5, '#191d36');
  const miniC = (cx: number, cy: number, m: string, l: string, d: string) => {
    px(cx - 2, cy + 2, 7, 3, '#2d324d');
    px(cx, cy - 4, 3, 7, m);
    px(cx + 1, cy - 5, 1, 5, l);
    px(cx - 2, cy - 1, 2, 4, d);
    px(cx + 3, cy - 2, 2, 5, m);
  };
  miniC(14, 38, '#00e5cc', '#c7fff9', '#008c8c');
  miniC(76, 37, '#9d4edd', '#e0aaff', '#5a189a');
  miniC(64, 35, '#00e5cc', '#c7fff9', '#008c8c');
  px(21, 23, 8, 8, 'rgba(255,159,28,0.22)');
  px(24, 28, 2, 7, '#7f4f24');
  px(24, 25, 2, 3, '#ff9f1c');
  px(24, 24, 1, 2, '#fff3b0');
  return c.toDataURL('image/png');
}

function drawLandscapeScene(): string {
  const w = 96;
  const h = 54;
  const s = 2;
  const c = document.createElement('canvas');
  c.width = w * s;
  c.height = h * s;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const px = (x: number, y: number, pw: number, ph: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x * s, y * s, pw * s, ph * s);
  };
  px(0, 0, w, 9, '#121536');
  px(0, 9, w, 9, '#1d2254');
  px(0, 18, w, 8, '#302b6b');
  px(0, 26, w, 6, '#593b75');
  px(0, 32, w, 5, '#9b5a6c');
  px(70, 8, 9, 9, '#ffe169');
  px(71, 9, 7, 7, '#fff3b0');
  for (let x = 0; x < w; x += 2) {
    const mh = Math.floor(10 + Math.sin(x * 0.08) * 7 + Math.cos(x * 0.19) * 4);
    px(x, 36 - mh, 2, mh + 4, '#25264f');
    if (mh > 14) px(x, 36 - mh, 2, 2, '#8b93c9');
  }
  for (let x = 0; x < w; x += 2) {
    const hh = Math.floor(6 + Math.cos(x * 0.09 + 1) * 4);
    px(x, 39 - hh, 2, hh + 6, '#18423a');
  }
  px(0, 39, w, 15, '#1f6f4a');
  px(0, 42, w, 12, '#175439');
  px(40, 39, 10, 4, '#9c7148');
  px(37, 43, 14, 5, '#b08256');
  px(32, 48, 20, 6, '#8f653f');
  [
    [8, 34],
    [15, 36],
    [68, 35],
    [76, 33],
    [84, 36],
  ].forEach(([tx, ty]) => {
    px(tx + 2, ty + 6, 2, 4, '#5c381c');
    px(tx + 2, ty, 2, 2, '#4ad66d');
    px(tx + 1, ty + 2, 4, 2, '#2a9d8f');
    px(tx, ty + 4, 6, 3, '#1b6b57');
  });
  return c.toDataURL('image/png');
}

function drawCampScene(): string {
  const w = 96;
  const h = 54;
  const s = 2;
  const c = document.createElement('canvas');
  c.width = w * s;
  c.height = h * s;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const px = (x: number, y: number, pw: number, ph: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x * s, y * s, pw * s, ph * s);
  };
  px(0, 0, w, 32, '#10142c');
  px(0, 20, w, 12, '#1b2042');
  px(0, 32, w, 22, '#263829');
  px(24, 36, 48, 14, '#5c4631');
  // Palisade fence
  for (let x = 2; x < 94; x += 6) {
    px(x, 22, 4, 14, '#5e3c23');
    px(x + 1, 20, 2, 3, '#8d5b34');
  }
  // Left & right tents
  px(12, 28, 18, 12, '#9e2a2b');
  px(15, 24, 12, 5, '#c1121f');
  px(18, 33, 6, 7, '#1a1110');
  px(66, 28, 18, 12, '#b07d3c');
  px(69, 24, 12, 5, '#d4a359');
  px(72, 33, 6, 7, '#1a1110');
  // Center campfire
  px(40, 34, 16, 12, 'rgba(255,159,28,0.22)');
  px(44, 42, 8, 3, '#6c3d1e');
  px(46, 38, 4, 5, '#ff6b35');
  px(47, 36, 2, 4, '#ffd166');
  return c.toDataURL('image/png');
}

function drawRuinsScene(): string {
  const w = 96;
  const h = 54;
  const s = 2;
  const c = document.createElement('canvas');
  c.width = w * s;
  c.height = h * s;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const px = (x: number, y: number, pw: number, ph: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x * s, y * s, pw * s, ph * s);
  };
  px(0, 0, w, 34, '#131630');
  px(0, 34, w, 20, '#2a2e45');
  px(16, 38, 64, 12, '#414766');
  // Stone columns & broken arch
  px(18, 14, 7, 26, '#656c8f');
  px(19, 14, 2, 26, '#8d95ba');
  px(71, 14, 7, 26, '#656c8f');
  px(72, 14, 2, 26, '#8d95ba');
  px(16, 11, 24, 5, '#7a82a8');
  px(56, 11, 24, 5, '#7a82a8');
  // Glowing sanctuary portal
  px(40, 20, 16, 18, '#008c8c');
  px(43, 23, 10, 13, '#00f5d4');
  px(46, 26, 4, 7, '#d9fffa');
  // Moss accents
  px(18, 16, 5, 4, '#2a9d8f');
  px(70, 22, 6, 4, '#2a9d8f');
  return c.toDataURL('image/png');
}

let cachedPack: PixelArtPackItem[] | null = null;

export function getGamePixelArtPack(): PixelArtPackItem[] {
  if (cachedPack) return cachedPack;
  if (typeof document === 'undefined') return [];

  const r = (m: string[], p: Record<string, string>, s = 4) => renderPixelMatrix(m, p, s);

  const oreShape = [
    '................',
    '.....oooooo.....',
    '...oossssssoo...',
    '..ossllssmmsoo..',
    '.osslwwsmmmssso.',
    '.osssmmssddssso.',
    'osssmmssddddssso',
    'ossddddslwddmmso',
    'osddmmdssddmmmso',
    'osdmwwdsdddmddso',
    'osddmmdssdddddo.',
    '.osddddssddddo..',
    '.oodddddddddoo..',
    '..ooooooooooo...',
    '................',
    '................',
  ];

  const ingotShape = [
    '................',
    '................',
    '................',
    '.....ooooooo....',
    '...oollllllloo..',
    '..olllwwwwllllo.',
    '.oollmmmmmmllloo',
    'olmmmmmmmmmmmmdo',
    'ommmddddddmmmmdo',
    'omdddddddddddddo',
    'ooddddddddddddoo',
    '.oooooooooooooo.',
    '................',
    '................',
    '................',
    '................',
  ];

  const potionShape = [
    '................',
    '......oooo......',
    '.....occcco.....',
    '......oooo......',
    '.....oggggo.....',
    '....oggwwggo....',
    '...ogllwwllgo...',
    '..oglllllllldo..',
    '..ogllwllllldo..',
    '..oglllllllldo..',
    '..ogdddddddddo..',
    '...ogddddddgo...',
    '....ooggggoo....',
    '.....oooooo.....',
    '................',
    '................',
  ];

  const items: PixelArtPackItem[] = [
    // ================= 1. MINERALES Y RECURSOS (12) =================
    {
      id: 'pack-iron-ore',
      name: 'Mineral de Hierro',
      shortLabel: 'Hierro',
      group: 'minerales',
      category: 'Referencias',
      url: r(oreShape, { o: '#11131f', s: '#636b82', d: '#3e4459', m: '#9ba6bf', l: '#cbd5e8', w: '#f8fafc' }),
      notes: 'Mineral de hierro.',
      tags: ['mineral', 'hierro'],
    },
    {
      id: 'pack-coal',
      name: 'Carbón',
      shortLabel: 'Carbón',
      group: 'minerales',
      category: 'Referencias',
      url: r(oreShape, { o: '#06070c', s: '#252938', d: '#141721', m: '#3a4054', l: '#565f7a', w: '#8b95b5' }),
      notes: 'Carbón mineral para fundición o antorchas.',
      tags: ['carbon', 'mineral'],
    },
    {
      id: 'pack-gold',
      name: 'Oro',
      shortLabel: 'Oro',
      group: 'minerales',
      category: 'Referencias',
      url: r(oreShape, { o: '#14111c', s: '#5b6178', d: '#393e52', m: '#f59e0b', l: '#ffd166', w: '#fff9db' }),
      notes: 'Mineral de oro.',
      tags: ['oro', 'mineral'],
    },
    {
      id: 'pack-raw-crystal',
      name: 'Mineral Bruto de Cristal',
      shortLabel: 'Crist. Bruto',
      group: 'minerales',
      category: 'Referencias',
      url: r(oreShape, { o: '#0e101c', s: '#50576e', d: '#2f3447', m: '#18a8b5', l: '#64dfdf', w: '#d9fffa' }),
      notes: 'Mineral en bruto de cristal sin refinar.',
      tags: ['cristal', 'bruto', 'mineral'],
    },
    {
      id: 'pack-crystal-ore',
      name: 'Mineral de Cristales',
      shortLabel: 'Min. Cristal',
      group: 'minerales',
      category: 'Referencias',
      url: r(
        [
          '.......oo.......',
          '......ocho......',
          '...oo.ocwo..oo..',
          '..ochoocbo.ovpo.',
          '..ocwocbbooovpo.',
          '..ocbobccboovoo.',
          '.oosssbccbsssso.',
          'oosssddccddsssoo',
          'ossdddoccodddsoo',
          'osdddovpvoooddso',
          'osddddvpvdddddo.',
          '.osddddddddddo..',
          '.oodddddddddoo..',
          '..ooooooooooo...',
          '................',
          '................',
        ],
        { o: '#101224', s: '#5c647d', d: '#383e54', c: '#00f5d4', b: '#00a896', h: '#a8fff5', w: '#ffffff', v: '#b388ff', p: '#7b2cbf' }
      ),
      notes: 'Roca con puntas de cristal.',
      tags: ['cristal', 'mineral'],
    },
    {
      id: 'pack-crystals',
      name: 'Cristales',
      shortLabel: 'Cristales',
      group: 'minerales',
      category: 'Referencias',
      url: r(
        [
          '.......oo.......',
          '......ocho......',
          '.....ochwo......',
          '.....ocbwo..oo..',
          '..oo.ocbbo.ocho.',
          '.ochoocbbo.ocwo.',
          '.ocwoocbboocbbo.',
          '.ocboocbboocbbo.',
          '.ocboocbboocbbo.',
          '..ocboccbbcbbo..',
          '..ocbbccbbcbbo..',
          '...ocbbccbbbo...',
          '...oobbbbbboo...',
          '....oooooooo....',
          '................',
          '................',
        ],
        { o: '#0c1026', c: '#00f5d4', b: '#0096c7', h: '#90f1ef', w: '#ffffff' }
      ),
      notes: 'Cristales luminosos refinados.',
      tags: ['cristales'],
    },
    {
      id: 'pack-firewood',
      name: 'Leña',
      shortLabel: 'Leña',
      group: 'minerales',
      category: 'Referencias',
      url: r(
        [
          '................',
          '................',
          '....oooooooo....',
          '...oeeebbbddo...',
          '..oekebbbbbddo..',
          '..oeebbrrrbbdo..',
          '.oooooorrrooooo.',
          'oeeebbbddbbbrddo',
          'oekebbbbbbbbrddo',
          'oeebbrrrbbbbrddo',
          'odddbrrrddddrddo',
          '.oooorrrooooooo.',
          '..oeeebbbddddo..',
          '..oekebbbddddo..',
          '...oooooooooo...',
          '................',
        ],
        { o: '#1a110b', b: '#8d5524', d: '#5c3317', e: '#e8c391', k: '#b07d4b', r: '#d4a373' }
      ),
      notes: 'Atado de leña.',
      tags: ['lena', 'madera'],
    },
    {
      id: 'pack-stone',
      name: 'Piedra / Roca',
      shortLabel: 'Piedra',
      group: 'minerales',
      category: 'Referencias',
      url: r(oreShape, { o: '#151722', s: '#7d8597', d: '#4f5565', m: '#687082', l: '#9aa3b5', w: '#c2cad9' }),
      notes: 'Bloque de piedra común.',
      tags: ['piedra', 'roca'],
    },
    {
      id: 'pack-copper',
      name: 'Mineral de Cobre',
      shortLabel: 'Cobre',
      group: 'minerales',
      category: 'Referencias',
      url: r(oreShape, { o: '#171110', s: '#5c5f73', d: '#3b3e4f', m: '#d97742', l: '#f4a261', w: '#ffd7ba' }),
      notes: 'Veta de cobre.',
      tags: ['cobre', 'mineral'],
    },
    {
      id: 'pack-ruby',
      name: 'Rubí / Gema Roja',
      shortLabel: 'Rubí',
      group: 'minerales',
      category: 'Referencias',
      url: r(
        [
          '................',
          '.....oooooo.....',
          '....orllrrro....',
          '...orlwwlrrro...',
          '..orllrrlrrrdo..',
          '..orrrrrrrrrdo..',
          '..orrrrrrrrddo..',
          '...orrrrrrddo...',
          '....orrrrddo....',
          '.....orrddo.....',
          '......oddo......',
          '.......oo.......',
          '................',
          '................',
          '................',
          '................',
        ],
        { o: '#1c0912', r: '#e63946', l: '#ff758f', w: '#fff0f3', d: '#9d0208' }
      ),
      notes: 'Gema roja rara.',
      tags: ['rubi', 'gema'],
    },
    {
      id: 'pack-iron-ingot',
      name: 'Lingote de Hierro',
      shortLabel: 'Ling. Hierro',
      group: 'minerales',
      category: 'Referencias',
      url: r(ingotShape, { o: '#11131f', w: '#ffffff', l: '#cbd5e1', m: '#94a3b8', d: '#475569' }),
      notes: 'Hierro fundido en lingote.',
      tags: ['lingote', 'hierro'],
    },
    {
      id: 'pack-gold-ingot',
      name: 'Lingote de Oro',
      shortLabel: 'Ling. Oro',
      group: 'minerales',
      category: 'Referencias',
      url: r(ingotShape, { o: '#1f1506', w: '#fffbeb', l: '#fde047', m: '#f59e0b', d: '#b45309' }),
      notes: 'Oro fundido en lingote.',
      tags: ['lingote', 'oro'],
    },

    // ================= 2. NATURALEZA Y ESCENARIOS (10) =================
    {
      id: 'pack-tree',
      name: 'Árbol Roble',
      shortLabel: 'Roble',
      group: 'naturaleza',
      category: 'Escenarios',
      url: r(
        [
          '......oooo......',
          '....oolllloo....',
          '...ollggggllo...',
          '..olgggggggggo..',
          '..olgglggggddo..',
          '.oolggggggdddoo.',
          'oollggggggggddoo',
          'olgggggggggddddo',
          'olgglgggggdddddo',
          'ooggggggggddddoo',
          '.ooggggggddddoo.',
          '..oooddddddooo..',
          '....oottttoo....',
          '.....otllto.....',
          '.....otttdo.....',
          '....ootttdoo....',
        ],
        { o: '#0f1c1a', l: '#7bf1a8', g: '#2a9d8f', d: '#185950', t: '#7f4f24' }
      ),
      notes: 'Árbol roble pixel-art.',
      tags: ['arbol', 'roble'],
    },
    {
      id: 'pack-pine',
      name: 'Pino',
      shortLabel: 'Pino',
      group: 'naturaleza',
      category: 'Escenarios',
      url: r(
        [
          '.......oo.......',
          '......ollo......',
          '.....ollggo.....',
          '....olgggggo....',
          '.....ooggoo.....',
          '....ollggggo....',
          '...olggggddgo...',
          '....oogggdoo....',
          '...ollggggggo...',
          '..olgggggdddgo..',
          '.olgggggdddddgo.',
          '..oooodddddooo..',
          '......otto......',
          '......otto......',
          '.....oottto.....',
          '.....oooooo.....',
        ],
        { o: '#0b1918', l: '#52b788', g: '#2d6a4f', d: '#1b4332', t: '#6c3d1e' }
      ),
      notes: 'Pino de montaña.',
      tags: ['pino', 'arbol'],
    },
    {
      id: 'pack-bush',
      name: 'Arbusto con Bayas',
      shortLabel: 'Arbusto',
      group: 'naturaleza',
      category: 'Escenarios',
      url: r(
        [
          '................',
          '................',
          '................',
          '................',
          '....oooooooo....',
          '..oollgggglloo..',
          '.olgggrrgggggdo.',
          'olggggrrgggrggdo',
          'oggglgggggrrggdo',
          'oggrrggggggggddo',
          'odgrrggggdddddo.',
          '.ooddddddddddoo.',
          '..oooooooooooo..',
          '................',
          '................',
          '................',
        ],
        { o: '#0e1c16', l: '#74c69d', g: '#40916c', d: '#1b4332', r: '#ff4d6d' }
      ),
      notes: 'Arbusto recolectable con bayas.',
      tags: ['arbusto', 'bayas'],
    },
    {
      id: 'pack-mushroom',
      name: 'Hongo Brillante',
      shortLabel: 'Hongo',
      group: 'naturaleza',
      category: 'Escenarios',
      url: r(
        [
          '................',
          '.....oooooo.....',
          '...ooppppppoo...',
          '..oppllpplpppo..',
          '.opplllpppplppo.',
          '.oppppppplllppo.',
          '.ooddddddddddoo.',
          '...ooowwwwooo...',
          '.....owwwdo.....',
          '.....owwwdo.....',
          '.....owwwdo.....',
          '....oowwwddo....',
          '....oooooooo....',
          '................',
          '................',
          '................',
        ],
        { o: '#120d24', p: '#9d4edd', l: '#00f5d4', d: '#5a189a', w: '#f1faee' }
      ),
      notes: 'Hongo luminoso de cueva.',
      tags: ['hongo', 'cueva'],
    },
    {
      id: 'pack-flower',
      name: 'Flor Silvestre',
      shortLabel: 'Flor',
      group: 'naturaleza',
      category: 'Escenarios',
      url: r(
        [
          '................',
          '.....oo..oo.....',
          '....oppooppo....',
          '...opppyypppo...',
          '....opywwypo....',
          '...opppyypppo...',
          '....oppooppo....',
          '.....oo..oo.....',
          '.......og.......',
          '.....ooggo......',
          '....ogggo.......',
          '.......ogoo.....',
          '.......ogggo....',
          '.......og.......',
          '......oooo......',
          '................',
        ],
        { o: '#181425', p: '#ff5d8f', y: '#ffd166', w: '#fff9db', g: '#52b788' }
      ),
      notes: 'Flor / hierba alquímica.',
      tags: ['flor', 'hierba'],
    },
    {
      id: 'pack-water',
      name: 'Laguna / Agua',
      shortLabel: 'Laguna',
      group: 'naturaleza',
      category: 'Escenarios',
      url: r(
        [
          '................',
          '................',
          '....oooooooo....',
          '..oobbbbbbbboo..',
          '.obllbbbbbbbbbo.',
          'obllbbbwwbbbbbbo',
          'obbbbbbbbbllbbbo',
          'obbbwwbbbbllbbbo',
          'obbbbbbbbbbbbdbo',
          '.obbbllbbbbddbo.',
          '..oodddddddddo..',
          '....oooooooo....',
          '................',
          '................',
          '................',
          '................',
        ],
        { o: '#112238', b: '#0096c7', l: '#48cae4', w: '#caf0f8', d: '#023e8a' }
      ),
      notes: 'Laguna / zona de agua.',
      tags: ['agua', 'laguna'],
    },
    {
      id: 'pack-cave-scene',
      name: 'Escenario de la Cueva',
      shortLabel: 'Cueva',
      group: 'naturaleza',
      category: 'Escenarios',
      url: drawCaveScene(),
      notes: 'Mini-escenario de cueva con estalactitas y cristales.',
      tags: ['cueva', 'escenario'],
    },
    {
      id: 'pack-landscape',
      name: 'Paisaje',
      shortLabel: 'Paisaje',
      group: 'naturaleza',
      category: 'Escenarios',
      url: drawLandscapeScene(),
      notes: 'Mini-escenario de paisaje con montañas y bosque.',
      tags: ['paisaje', 'escenario'],
    },
    {
      id: 'pack-camp-scene',
      name: 'Campamento',
      shortLabel: 'Campamento',
      group: 'naturaleza',
      category: 'Escenarios',
      url: drawCampScene(),
      notes: 'Mini-escenario de campamento con tiendas y fogata.',
      tags: ['campamento', 'escenario'],
    },
    {
      id: 'pack-ruins-scene',
      name: 'Ruinas / Santuario',
      shortLabel: 'Santuario',
      group: 'naturaleza',
      category: 'Escenarios',
      url: drawRuinsScene(),
      notes: 'Mini-escenario de santuario con portal.',
      tags: ['ruinas', 'santuario'],
    },

    // ================= 3. PERSONAJES, ENEMIGOS Y JEFES (12) =================
    {
      id: 'pack-character',
      name: 'Personaje Héroe',
      shortLabel: 'Personaje',
      group: 'personajes',
      category: 'Personajes',
      url: r(
        [
          '.....oooooo.....',
          '....orrrrrro....',
          '...orrrllrrro...',
          '...osssssssso...',
          '...oskoskssso...',
          '...osssssssso...',
          '..oorrrrrrrroo..',
          '.orobbbggbbboyo.',
          '.orobbbbbbbboyo.',
          '..oobbbggbbboyo.',
          '...obbbbbbboyo..',
          '...obbbbbbboo...',
          '...oddo..oddo...',
          '...oddo..oddo...',
          '..odddo..odddo..',
          '..ooooo..ooooo..',
        ],
        { o: '#111220', r: '#e63946', l: '#ff758f', s: '#f4c7ab', k: '#111827', b: '#3a86ff', g: '#ffd166', y: '#00f5d4', d: '#2b2d42' }
      ),
      notes: 'Personaje aventurero.',
      tags: ['personaje', 'jugador'],
    },
    {
      id: 'pack-mystery-char',
      name: 'Personaje ??? (Forma por definir)',
      shortLabel: 'Pers. ???',
      group: 'personajes',
      category: 'Personajes',
      url: r(
        [
          '....oooooooo....',
          '...oppppppppo...',
          '..opkkkkkkkkpo..',
          '..opkkqqqqkkpo..',
          '..opkqkkkkqkpo..',
          '..opkkkkkqkkpo..',
          '.oopkkkqqkkkpoo.',
          '.opkkkkqkkkkkpo.',
          '.opkkkkkkkkkkpo.',
          '.opkkkkqkkkkkpo.',
          '.opkkkkkkkkkkpo.',
          '..opkkkkkkkkpo..',
          '..opppkkkkpppo..',
          '..oppp.oo.pppo..',
          '..oooo....oooo..',
          '................',
        ],
        { o: '#090914', p: '#7b2cbf', k: '#1b1836', q: '#ffd166' }
      ),
      notes: 'Personaje misterioso con forma pendiente.',
      tags: ['personaje', 'misterio'],
    },
    {
      id: 'pack-villager',
      name: 'Aldeano / Mercader',
      shortLabel: 'Aldeano',
      group: 'personajes',
      category: 'Personajes',
      url: r(
        [
          '....oooooooo....',
          '...ohhhhhhhho...',
          '..ohhhhhhhhhho..',
          '...osssssssso...',
          '...oskoskssso...',
          '...osssssssso...',
          '...ooggggggoo...',
          '..oggggggggggo..',
          '..oggbbggbbggo..',
          '..oggggggggggo..',
          '...oggggggggo...',
          '...oddo..oddo...',
          '...oddo..oddo...',
          '..odddo..odddo..',
          '..ooooo..ooooo..',
          '................',
        ],
        { o: '#14121d', h: '#8d5524', s: '#f4c7ab', k: '#111827', g: '#52b788', b: '#ffd166', d: '#4a3525' }
      ),
      notes: 'NPC aldeano o mercader.',
      tags: ['npc', 'aldeano'],
    },
    {
      id: 'pack-blacksmith',
      name: 'Herrero',
      shortLabel: 'Herrero',
      group: 'personajes',
      category: 'Personajes',
      url: r(
        [
          '....oooooooo....',
          '...oddddddddo...',
          '...osssssssso...',
          '...oskoskssso...',
          '...osbbbbbbsso..',
          '...obbbbbbbbo...',
          '..oorrrrrrrroo..',
          '..orroaaaaorro..',
          '..orroaaaaorro..',
          '...ooaaaaaaoo...',
          '...oaaaaaaaaao..',
          '...oddo..oddo...',
          '...oddo..oddo...',
          '..odddo..odddo..',
          '..ooooo..ooooo..',
          '................',
        ],
        { o: '#141118', d: '#3d342d', s: '#e8b496', k: '#111', b: '#5c3d2e', r: '#b5651d', a: '#4a4e69' }
      ),
      notes: 'NPC Herrero de la aldea.',
      tags: ['npc', 'herrero'],
    },
    {
      id: 'pack-guard',
      name: 'Guardia',
      shortLabel: 'Guardia',
      group: 'personajes',
      category: 'Personajes',
      url: r(
        [
          '.....oooooo.....',
          '....ommmmmmo....',
          '...ommmmmmmmo...',
          '...omdkkkkdmo...',
          '...ommmmmmmmo...',
          '..oommmmmmmmoo..',
          '.omobbbmmbbbomo.',
          '.omobbbbbbbbomo.',
          '..oobbbmmbbboo..',
          '...ommmmmmmmo...',
          '...ommo..ommo...',
          '...ommo..ommo...',
          '..ommmo..ommmo..',
          '..ooooo..ooooo..',
          '................',
          '................',
        ],
        { o: '#11131f', m: '#94a3b8', d: '#334155', k: '#00f5d4', b: '#2563eb' }
      ),
      notes: 'Guardia del claro / aldea.',
      tags: ['npc', 'guardia'],
    },
    {
      id: 'pack-mage',
      name: 'Mago / Sabio',
      shortLabel: 'Mago',
      group: 'personajes',
      category: 'Personajes',
      url: r(
        [
          '......oooo......',
          '.....oppppo.....',
          '....oppppppo....',
          '..ooppppppppoo..',
          '..oooooooooooo..',
          '...osssssssso...',
          '...oskoskssso...',
          '...owwwwwwwwo...',
          '..ooppwwwwppoo..',
          '..oppppyyppppo..',
          '..oppppppppppo..',
          '..oppppyyppppo..',
          '...oppppppppo...',
          '...oddo..oddo...',
          '...oooo..oooo...',
          '................',
        ],
        { o: '#100d1f', p: '#5a189a', s: '#f4c7ab', k: '#00f5d4', w: '#e2e8f0', y: '#ffd166', d: '#240046' }
      ),
      notes: 'Mago o sabio de la biblioteca.',
      tags: ['npc', 'mago'],
    },
    {
      id: 'pack-goblin',
      name: 'Duende / Goblin',
      shortLabel: 'Duende',
      group: 'personajes',
      category: 'Personajes',
      url: r(
        [
          '................',
          '.oo..oooooo..oo.',
          'oggoolgggglooggo',
          '.oooggggggggooo.',
          '...ogkrggrkgo...',
          '...oggggggggo...',
          '....oggwwggo....',
          '...oobbbbbboo...',
          '..ogobbbbbboyo..',
          '..ogobbbbbboyo..',
          '...oobbbbbboo...',
          '....oggo.oggo...',
          '....oddo.oddo...',
          '...ooooo.ooooo..',
          '................',
          '................',
        ],
        { o: '#101812', g: '#52b788', l: '#95d5b2', k: '#111', r: '#ff4d6d', w: '#fff', b: '#7f4f24', y: '#cbd5e1', d: '#40916c' }
      ),
      notes: 'Enemigo duende / goblin.',
      tags: ['enemigo', 'duende', 'goblin'],
    },
    {
      id: 'pack-slime',
      name: 'Slime',
      shortLabel: 'Slime',
      group: 'personajes',
      category: 'Personajes',
      url: r(
        [
          '................',
          '................',
          '................',
          '.....oooooo.....',
          '...oogllllgoo...',
          '..ogllgggggggo..',
          '.oggggggggggggo.',
          '.oggkggggggkggo.',
          '.oggkwggggkwggo.',
          '.oggggggggggggo.',
          '.oggggppppggggo.',
          '.oggddddddddggo.',
          '..oodddddddddo..',
          '...oooooooooo...',
          '................',
          '................',
        ],
        { o: '#0b1e24', g: '#06d6a0', l: '#b5f8e6', k: '#111827', w: '#ffffff', p: '#ff5d8f', d: '#118ab2' }
      ),
      notes: 'Enemigo slime.',
      tags: ['enemigo', 'slime'],
    },
    {
      id: 'pack-skeleton',
      name: 'Esqueleto',
      shortLabel: 'Esqueleto',
      group: 'personajes',
      category: 'Personajes',
      url: r(
        [
          '....oooooooo....',
          '...owwwwwwwwo...',
          '..owwwwwwwwwwo..',
          '..owkkwwwwkkwo..',
          '..owkkwwwwkkwo..',
          '...owwwkkwwwo...',
          '....owkwkwwo....',
          '.....oooooo.....',
          '...oowwwwwwoo...',
          '..ow.owkkwo.wo..',
          '..ow.owwwwo.wo..',
          '.....owkkwo.....',
          '....owwoowwo....',
          '....owwoowwo....',
          '....oooo.ooo....',
          '................',
        ],
        { o: '#0e1018', w: '#e2e8f0', k: '#1e293b' }
      ),
      notes: 'Enemigo esqueleto de mazmorra.',
      tags: ['enemigo', 'esqueleto'],
    },
    {
      id: 'pack-wolf',
      name: 'Lobo / Bestia',
      shortLabel: 'Lobo',
      group: 'personajes',
      category: 'Personajes',
      url: r(
        [
          '................',
          '..oo....oo......',
          '..ogooooogo.....',
          '..ogggggggo.....',
          '.oggrgggrggo....',
          '.ogggggggggooo..',
          '..oggwwwggggggo.',
          '...oogggggggggoo',
          '....oggggggggggo',
          '....ogddddddddgo',
          '....oggo....oggo',
          '....oggo....oggo',
          '...ooooo...ooooo',
          '................',
          '................',
          '................',
        ],
        { o: '#0e111a', g: '#64748b', d: '#475569', r: '#ffd166', w: '#f1f5f9' }
      ),
      notes: 'Enemigo lobo del bosque.',
      tags: ['enemigo', 'lobo'],
    },
    {
      id: 'pack-centipede',
      name: 'Ciempiés (Subjefe)',
      shortLabel: 'Ciempiés',
      group: 'personajes',
      category: 'Personajes',
      url: r(
        [
          '................',
          '..oo..oo........',
          '...orro.........',
          '..orrrro...ooo..',
          '.oryrryro.opppro',
          '.orrrrrrooppppro',
          '..orrrrroppprro.',
          '...oopppprrrro..',
          '..oppprrrpppo...',
          '.oppprrrpppo....',
          '.opprrrpppoo....',
          '..oopppppppoo...',
          '.o.oo.oo.oo.oo..',
          '................',
          '................',
          '................',
        ],
        { o: '#140914', r: '#c9184a', p: '#7b2cbf', y: '#ffd166' }
      ),
      notes: 'Subjefe Ciempiés.',
      tags: ['subjefe', 'ciempies', 'jefe'],
    },
    {
      id: 'pack-boss',
      name: 'Jefe / Coloso',
      shortLabel: 'Jefe Boss',
      group: 'personajes',
      category: 'Personajes',
      url: r(
        [
          '.oo....oo....oo.',
          '.oyoooooyooooyo.',
          '..oyyyyyyyyyyo..',
          '..oddddddddddo..',
          '.odddrrrrrddddo.',
          '.oddrryyyrddddo.',
          '.odddrrrrrddddo.',
          '..oddddddddddo..',
          '.oodddccccdddoo.',
          'odddccccccccdddo',
          'oddddccccccddddo',
          'oddddddddddddddo',
          '.ooddddooodddoo.',
          '..odddo..odddo..',
          '..ooooo..ooooo..',
          '................',
        ],
        { o: '#0b0912', y: '#ffd166', d: '#3b3e57', r: '#ff2a5f', c: '#00f5d4' }
      ),
      notes: 'Jefe de Raid / Coloso.',
      tags: ['jefe', 'boss', 'coloso'],
    },

    // ================= 4. ARMAS, EQUIPO Y LOOT (8) =================
    {
      id: 'pack-sword',
      name: 'Espada',
      shortLabel: 'Espada',
      group: 'equipo',
      category: 'Referencias',
      url: r(
        [
          '...........ooo..',
          '..........owwlo.',
          '.........owwllo.',
          '........owwllo..',
          '.......owwllo...',
          '......owwllo....',
          '.....owwllo.....',
          '..ooowwllo......',
          '..oyyyylo.......',
          '...ooyyyo.......',
          '...obboyyo......',
          '..obbo..oo......',
          '.oyyo...........',
          '.ooo............',
          '................',
          '................',
        ],
        { o: '#11131f', w: '#f8fafc', l: '#94a3b8', y: '#ffd166', b: '#7f4f24' }
      ),
      notes: 'Espada clásica.',
      tags: ['arma', 'espada'],
    },
    {
      id: 'pack-axe',
      name: 'Hacha',
      shortLabel: 'Hacha',
      group: 'equipo',
      category: 'Referencias',
      url: r(
        [
          '................',
          '......oooooo....',
          '.....owwllllo...',
          '....owwllllllo..',
          '....owlllllllo..',
          '.....ooobbooo...',
          '.......obbo.....',
          '......obbo......',
          '.....obbo.......',
          '....obbo........',
          '...obbo.........',
          '..obbo..........',
          '.obbo...........',
          '..oo............',
          '................',
          '................',
        ],
        { o: '#14121a', w: '#f1f5f9', l: '#94a3b8', b: '#8d5524' }
      ),
      notes: 'Hacha de tala o combate.',
      tags: ['arma', 'hacha'],
    },
    {
      id: 'pack-pickaxe',
      name: 'Pico de Minero',
      shortLabel: 'Pico',
      group: 'equipo',
      category: 'Referencias',
      url: r(
        [
          '................',
          '....oooooooo....',
          '..oowwlllllloo..',
          '.owwllooooolllo.',
          '.oooolobbollllo.',
          '.....obbo..ooo..',
          '....obbo........',
          '...obbo.........',
          '..obbo..........',
          '.obbo...........',
          '.ooo............',
          '................',
          '................',
          '................',
          '................',
          '................',
        ],
        { o: '#11131f', w: '#00f5d4', l: '#94a3b8', b: '#8d5524' }
      ),
      notes: 'Herramienta pico para minería.',
      tags: ['pico', 'mineria'],
    },
    {
      id: 'pack-shield',
      name: 'Escudo',
      shortLabel: 'Escudo',
      group: 'equipo',
      category: 'Referencias',
      url: r(
        [
          '................',
          '..oooooooooooo..',
          '.oyyyyyyyyyyyyo.',
          '.oybbbbbbbbbbyo.',
          '.oybbbyyybbbyo..',
          '.oybbbyyybbbyo..',
          '.oybyyyyyyybyo..',
          '.oybbbyyybbbyo..',
          '..oybbbyybbbyo..',
          '..oybbbbbbbbyo..',
          '...oybbbbbbyo...',
          '....oybbbbyo....',
          '.....oyyyyo.....',
          '......oooo......',
          '................',
          '................',
        ],
        { o: '#11131f', y: '#ffd166', b: '#2563eb' }
      ),
      notes: 'Escudo de tank.',
      tags: ['escudo', 'equipo'],
    },
    {
      id: 'pack-bow',
      name: 'Arco',
      shortLabel: 'Arco',
      group: 'equipo',
      category: 'Referencias',
      url: r(
        [
          '................',
          '....ooo.........',
          '...obbbbo.......',
          '...ob..obbo.....',
          '...os....obbo...',
          '...os.....obbo..',
          '...os......obo..',
          '...os......obo..',
          '...os......obo..',
          '...os.....obbo..',
          '...os....obbo...',
          '...ob..obbo.....',
          '...obbbbo.......',
          '....ooo.........',
          '................',
          '................',
        ],
        { o: '#1a110b', b: '#a46434', s: '#e2e8f0' }
      ),
      notes: 'Arco de guardabosques.',
      tags: ['arco', 'arma'],
    },
    {
      id: 'pack-staff',
      name: 'Bastón Mágico',
      shortLabel: 'Bastón',
      group: 'equipo',
      category: 'Referencias',
      url: r(
        [
          '.........oooo...',
          '........occcco..',
          '.......ocwwccco.',
          '.......occcccco.',
          '........oyyyyo..',
          '.......obbooo...',
          '......obbo......',
          '.....obbo.......',
          '....obbo........',
          '...obbo.........',
          '..obbo..........',
          '.obbo...........',
          '.ooo............',
          '................',
          '................',
          '................',
        ],
        { o: '#110d1f', c: '#00f5d4', w: '#ffffff', y: '#ffd166', b: '#7f4f24' }
      ),
      notes: 'Bastón arcano.',
      tags: ['baston', 'magia'],
    },
    {
      id: 'pack-potion-red',
      name: 'Poción de Vida',
      shortLabel: 'Poc. Vida',
      group: 'equipo',
      category: 'Referencias',
      url: r(potionShape, { o: '#1c0b12', c: '#b07d4b', g: '#cbd5e1', w: '#fff0f3', l: '#ff2a5f', d: '#9d0208' }),
      notes: 'Poción curativa.',
      tags: ['pocion', 'vida'],
    },
    {
      id: 'pack-potion-blue',
      name: 'Poción de Maná',
      shortLabel: 'Poc. Maná',
      group: 'equipo',
      category: 'Referencias',
      url: r(potionShape, { o: '#0a1224', c: '#b07d4b', g: '#cbd5e1', w: '#e0fbfc', l: '#00b4d8', d: '#023e8a' }),
      notes: 'Poción de energía / maná.',
      tags: ['pocion', 'mana'],
    },

    // ================= 5. ESTRUCTURAS Y PROPS (8) =================
    {
      id: 'pack-chest',
      name: 'Cofre / Botín',
      shortLabel: 'Cofre',
      group: 'estructuras',
      category: 'Referencias',
      url: r(
        [
          '................',
          '................',
          '..oooooooooooo..',
          '.oyybbbbbbbbyyo.',
          '.oybllllllllbyo.',
          '.oybbbbbbbbbbyo.',
          '.oyyyyyyyyyyyyo.',
          '.oyydddyydddyyo.',
          '.oyddddyyddddyo.',
          '.oydddywwydddyo.',
          '.oyddddyyddddyo.',
          '.oyyddddddddyyo.',
          '.oyyyyyyyyyyyyo.',
          '..oooooooooooo..',
          '................',
          '................',
        ],
        { o: '#140e0a', y: '#ffd166', w: '#fff3b0', l: '#b56e35', b: '#8d5524', d: '#5e3616' }
      ),
      notes: 'Cofre de botín.',
      tags: ['cofre', 'loot'],
    },
    {
      id: 'pack-torch',
      name: 'Antorcha',
      shortLabel: 'Antorcha',
      group: 'estructuras',
      category: 'Escenarios',
      url: r(
        [
          '.......oo.......',
          '......oyyo......',
          '.....oywwyo.....',
          '....ooywwyoo....',
          '....oryyyoro....',
          '.....orroro.....',
          '.....ooddoo.....',
          '.....odmmdo.....',
          '......otto......',
          '......otto......',
          '......otto......',
          '......otto......',
          '......otto......',
          '.....ooddoo.....',
          '......oooo......',
          '................',
        ],
        { o: '#14111c', w: '#fff8d6', y: '#ffd166', r: '#ff6b35', d: '#4a4e69', m: '#8d99ae', t: '#7f4f24' }
      ),
      notes: 'Antorcha retro.',
      tags: ['antorcha', 'luz'],
    },
    {
      id: 'pack-campfire',
      name: 'Fogata',
      shortLabel: 'Fogata',
      group: 'estructuras',
      category: 'Escenarios',
      url: r(
        [
          '................',
          '.......oo.......',
          '......orro......',
          '.....oryyro.....',
          '....orywwyro....',
          '....orywwyro....',
          '....orryyrro....',
          '.....orrrro.....',
          '..oo..oooo..oo..',
          '.obbooooooobbo..',
          '..oobbbbbbbboo..',
          '.ossobddddbosso.',
          '.ossssoooosssso.',
          '..oooooooooooo..',
          '................',
          '................',
        ],
        { o: '#140d0b', r: '#ff5400', y: '#ffd166', w: '#fff8d6', b: '#8d5524', d: '#5c3317', s: '#64748b' }
      ),
      notes: 'Fogata de descanso / campamento.',
      tags: ['fogata', 'campamento'],
    },
    {
      id: 'pack-house',
      name: 'Casa / Cabaña',
      shortLabel: 'Casa',
      group: 'estructuras',
      category: 'Escenarios',
      url: r(
        [
          '.......oo.......',
          '......orro......',
          '.....orrrro.....',
          '....orrrrrro....',
          '...orrrrrrrro...',
          '..orrrrrrrrrro..',
          '.oorrrrrrrrrroo.',
          '..oowwwwwwwwoo..',
          '..owwyywwyywwo..',
          '..owwyywwyywwo..',
          '..owwwwbbwwwwo..',
          '..owwwwbbwwwwo..',
          '..owwwwbbwwwwo..',
          '..oooooooooooo..',
          '................',
          '................',
        ],
        { o: '#14111c', r: '#c1121f', w: '#e8d5b7', y: '#ffd166', b: '#7f4f24' }
      ),
      notes: 'Casa de aldea o cabaña.',
      tags: ['casa', 'aldea'],
    },
    {
      id: 'pack-tent',
      name: 'Tienda de Campaña',
      shortLabel: 'Tienda',
      group: 'estructuras',
      category: 'Escenarios',
      url: r(
        [
          '................',
          '.......oo.......',
          '......ollo......',
          '.....ollllo.....',
          '....olbbbbbo....',
          '...olbbbbbbbo...',
          '..olbbboobbbbo..',
          '.olbbbokkobbbbo.',
          '.obbbokkkkobbbbo',
          'obbbokkkkkkobbb.',
          'obbbokkkkkkobbbo',
          'oooooooooooooooo',
          '................',
          '................',
          '................',
          '................',
        ],
        { o: '#141010', l: '#e09f3e', b: '#9e2a2b', k: '#1e161a' }
      ),
      notes: 'Tienda para campamento.',
      tags: ['tienda', 'campamento'],
    },
    {
      id: 'pack-bridge',
      name: 'Puente de Madera',
      shortLabel: 'Puente',
      group: 'estructuras',
      category: 'Escenarios',
      url: r(
        [
          '................',
          '................',
          '..oo........oo..',
          '.obboooooooobbo.',
          '.obbllllllllbbo.',
          '.obboooooooobbo.',
          'oobbbbbbbbbbbboo',
          'obdbdbdbdbdbdbdo',
          'obdbdbdbdbdbdbdo',
          'oobbbbbbbbbbbboo',
          '.owwwwwwwwwwwwo.',
          'owwwwwwwwwwwwwwo',
          '................',
          '................',
          '................',
          '................',
        ],
        { o: '#17110d', b: '#8d5524', l: '#c68b59', d: '#5c3317', w: '#0096c7' }
      ),
      notes: 'Puente sobre río.',
      tags: ['puente', 'rio'],
    },
    {
      id: 'pack-portal',
      name: 'Portal Mágico',
      shortLabel: 'Portal',
      group: 'estructuras',
      category: 'Escenarios',
      url: r(
        [
          '....oooooooo....',
          '...osssssssso...',
          '..ossccccccsso..',
          '.ossccwwwwccsso.',
          '.osccwwppwwccso.',
          '.osccwppppwccso.',
          '.osccwppppwccso.',
          '.osccwwppwwccso.',
          '.oscccwwwwcccso.',
          '.ossccccccccsso.',
          '.osssccccccssso.',
          '..osssssssssso..',
          '..oooooooooooo..',
          '................',
          '................',
          '................',
        ],
        { o: '#0c0d1c', s: '#64748b', c: '#00f5d4', w: '#d9fffa', p: '#7b2cbf' }
      ),
      notes: 'Portal de santuario o teletransporte.',
      tags: ['portal', 'santuario'],
    },
    {
      id: 'pack-key',
      name: 'Llave / Reliquia',
      shortLabel: 'Llave',
      group: 'estructuras',
      category: 'Referencias',
      url: r(
        [
          '................',
          '.....oooooo.....',
          '....oyywwyyo....',
          '...oyyooooyyo...',
          '...oyyo..oyyo...',
          '....oyyoooyyo...',
          '.....ooyyyoo....',
          '.......oyyo.....',
          '.......oyyyyo...',
          '.......oyyoo....',
          '.......oyyyo....',
          '.......oyyo.....',
          '.......oooo.....',
          '................',
          '................',
          '................',
        ],
        { o: '#1f1506', y: '#ffd166', w: '#fff9db' }
      ),
      notes: 'Llave de acceso o desbloqueo.',
      tags: ['llave', 'progresion'],
    },
  ];

  cachedPack = items;
  return cachedPack;
}

export function generateStarterAssets(): {
  nightSkyBg: string;
  heroSprite: string;
  slimeEnemy: string;
  pineTree: string;
  stonePlatform: string;
  hudHearts: string;
  dungeonTorch: string;
} {
  if (typeof document === 'undefined') {
    return {
      nightSkyBg: '',
      heroSprite: '',
      slimeEnemy: '',
      pineTree: '',
      stonePlatform: '',
      hudHearts: '',
      dungeonTorch: '',
    };
  }

  const pack = getGamePixelArtPack();
  const byId = (id: string) => pack.find((p) => p.id === id)?.url || '';

  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = 128;
  tileCanvas.height = 48;
  const tctx = tileCanvas.getContext('2d')!;
  tctx.imageSmoothingEnabled = false;
  tctx.fillStyle = '#38b000';
  tctx.fillRect(0, 0, 128, 12);
  tctx.fillStyle = '#70e000';
  for (let x = 0; x < 128; x += 16) tctx.fillRect(x, 0, 12, 6);
  tctx.fillStyle = '#4a4e69';
  tctx.fillRect(0, 12, 128, 36);
  tctx.fillStyle = '#22223b';
  for (let y = 12; y < 48; y += 12) {
    tctx.fillRect(0, y, 128, 3);
    const offset = ((y / 12) % 2) * 16;
    for (let x = offset; x < 128; x += 32) tctx.fillRect(x, y, 3, 12);
  }
  tctx.fillStyle = '#6c7592';
  for (let x = 6; x < 120; x += 32) {
    tctx.fillRect(x, 16, 12, 4);
    tctx.fillRect(x + 14, 28, 10, 4);
  }

  const hudHearts = renderPixelMatrix(
    [
      '.rr.rr..rr.rr..rr.rr.',
      'rrrrrrr.rrrrrr.r..r..',
      'rwwrrrr.rwwrrr.r.....',
      'rrrrrrr.rrrrrr.r.....',
      '.rrrrr...rrrr...r....',
      '..rrr.....rr.....r...',
      '...r..............r..',
    ],
    { r: '#ff2a5f', w: '#ffb3c6' },
    4
  );

  return {
    nightSkyBg: byId('pack-landscape'),
    heroSprite: byId('pack-character'),
    slimeEnemy: byId('pack-slime'),
    pineTree: byId('pack-tree'),
    stonePlatform: tileCanvas.toDataURL('image/png'),
    hudHearts,
    dungeonTorch: byId('pack-torch'),
  };
}
