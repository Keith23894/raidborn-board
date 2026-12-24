import type { AvatarId } from '../types/board';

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

  // 1. Retro Night Sky & Mountains BG (80x45 upscaled)
  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = 160;
  bgCanvas.height = 90;
  const bctx = bgCanvas.getContext('2d')!;
  bctx.imageSmoothingEnabled = false;
  const bands = ['#0c0d24', '#13163b', '#1b2054', '#272a6b', '#382b6e'];
  bands.forEach((c, i) => {
    bctx.fillStyle = c;
    bctx.fillRect(0, i * 18, 160, 18);
  });
  // Pixel moon
  bctx.fillStyle = '#fff1a8';
  bctx.fillRect(122, 10, 14, 14);
  bctx.fillStyle = '#ffe169';
  bctx.fillRect(124, 12, 10, 10);
  // Stars
  bctx.fillStyle = '#e0fbfc';
  [
    [14, 12], [28, 22], [45, 8], [67, 16], [88, 10], [104, 24], [148, 18], [20, 32], [75, 28],
  ].forEach(([sx, sy]) => bctx.fillRect(sx, sy, 2, 2));
  // Distant mountains
  bctx.fillStyle = '#1d1b42';
  for (let x = 0; x < 160; x += 4) {
    const h = Math.floor(18 + Math.sin(x * 0.06) * 12 + Math.cos(x * 0.13) * 6);
    bctx.fillRect(x, 90 - h, 4, h);
  }
  // Closer dark hills
  bctx.fillStyle = '#12132e';
  for (let x = 0; x < 160; x += 4) {
    const h = Math.floor(10 + Math.cos(x * 0.09) * 6);
    bctx.fillRect(x, 90 - h, 4, h);
  }

  // 2. Hero Sprite (16x16)
  const heroSprite = renderPixelMatrix(
    [
      '......rrrr......',
      '.....rrrrrr.....',
      '....ssssssss....',
      '....ssksasks....',
      '....ssssssss....',
      '.....bbbbbb.....',
      '...rrbbbbbbry...',
      '..rr.bbggbb.yy..',
      '..r..bbbbbb..y..',
      '.....bbyybb.....',
      '.....bbbbbb.....',
      '.....dd..dd.....',
      '.....dd..dd.....',
      '....ddd..ddd....',
      '................',
      '................',
    ],
    {
      r: '#e63946',
      s: '#f4c7ab',
      k: '#11111f',
      a: '#f4c7ab',
      b: '#3a86ff',
      g: '#ffd166',
      y: '#e0fbfc',
      d: '#2b2d42',
    },
    4
  );

  // 3. Slime Enemy (16x16)
  const slimeEnemy = renderPixelMatrix(
    [
      '................',
      '................',
      '................',
      '.....gggggg.....',
      '...ggllllgggg...',
      '..ggllgggggggg..',
      '.gggggggggggggg.',
      '.gggkkggggkkggg.',
      '.gggkwggggkwggg.',
      '.gggggggggggggg.',
      '.gggggppppggggg.',
      '.ggddddddddddgg.',
      '..dddddddddddd..',
      '...dddddddddd...',
      '................',
      '................',
    ],
    {
      g: '#06d6a0',
      l: '#b5f8e6',
      k: '#111827',
      w: '#ffffff',
      p: '#ff5d8f',
      d: '#118ab2',
    },
    4
  );

  // 4. Pixel Pine Tree (16x20)
  const pineTree = renderPixelMatrix(
    [
      '.......gg.......',
      '......gllg......',
      '.....gllggg.....',
      '....gllggggg....',
      '.....gggggg.....',
      '....gllggggg....',
      '...gllggggggg...',
      '..gllggggddggg..',
      '....ggggdddd....',
      '...gllggggggg...',
      '..gllggggddggg..',
      '.gllggggddddggg.',
      '.ggggggddddddgg.',
      '..dddddddddddd..',
      '......tttt......',
      '......tllt......',
      '......tttt......',
      '......tttt......',
      '.....tttttt.....',
      '................',
    ],
    {
      g: '#2a9d8f',
      l: '#7bf1a8',
      d: '#1b5e57',
      t: '#7f4f24',
      // trunk highlight
    },
    4
  );

  // 5. Stone / Grass Platform Tile (32x12)
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = 128;
  tileCanvas.height = 48;
  const tctx = tileCanvas.getContext('2d')!;
  tctx.imageSmoothingEnabled = false;
  // Grass top
  tctx.fillStyle = '#38b000';
  tctx.fillRect(0, 0, 128, 12);
  tctx.fillStyle = '#70e000';
  for (let x = 0; x < 128; x += 16) {
    tctx.fillRect(x, 0, 12, 6);
  }
  // Stone bricks
  tctx.fillStyle = '#4a4e69';
  tctx.fillRect(0, 12, 128, 36);
  tctx.fillStyle = '#22223b';
  for (let y = 12; y < 48; y += 12) {
    tctx.fillRect(0, y, 128, 3);
    const offset = ((y / 12) % 2) * 16;
    for (let x = offset; x < 128; x += 32) {
      tctx.fillRect(x, y, 3, 12);
    }
  }
  tctx.fillStyle = '#6c7592';
  for (let x = 6; x < 120; x += 32) {
    tctx.fillRect(x, 16, 12, 4);
    tctx.fillRect(x + 14, 28, 10, 4);
  }

  // 6. HUD Hearts Bar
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

  // 7. Dungeon Torch
  const dungeonTorch = renderPixelMatrix(
    [
      '....yy....',
      '...yyyy...',
      '..yooyyy..',
      '..rooooy..',
      '...rroor..',
      '....dd....',
      '...dddd...',
      '....tt....',
      '....tt....',
      '....tt....',
      '....dd....',
    ],
    { y: '#fff3b0', o: '#ff9f1c', r: '#e63946', d: '#4a4e69', t: '#8d5524' },
    4
  );

  return {
    nightSkyBg: bgCanvas.toDataURL('image/png'),
    heroSprite,
    slimeEnemy,
    pineTree,
    stonePlatform: tileCanvas.toDataURL('image/png'),
    hudHearts,
    dungeonTorch,
  };
}
