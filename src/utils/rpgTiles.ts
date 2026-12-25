import type { RpgPrototypeMap } from '../types/board';

export interface RpgTileDef {
  id: string;
  name: string;
  shortLabel: string;
  layer: 'ground' | 'object';
  category: 'Suelo' | 'Estructuras 3/4' | 'Naturaleza / Recursos' | 'Personajes / Jefes';
  description: string;
  url: string;
}

function makeCanvas(w: number, h: number, scale = 3) {
  const c = document.createElement('canvas');
  c.width = w * scale;
  c.height = h * scale;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const px = (x: number, y: number, pw: number, ph: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x * scale, y * scale, pw * scale, ph * scale);
  };
  return { c, px };
}

function drawGroundGrass(): string {
  const { c, px } = makeCanvas(16, 16);
  px(0, 0, 16, 16, '#2d7a47');
  // Subtle dither texture
  px(0, 0, 8, 8, '#30804b');
  px(8, 8, 8, 8, '#30804b');
  // Grass blade tufts
  [
    [2, 3], [3, 2], [11, 5], [12, 4], [5, 11], [6, 10], [13, 13], [1, 14],
  ].forEach(([x, y]) => px(x, y, 1, 2, '#4ad66d'));
  [
    [7, 6], [14, 2], [3, 9], [10, 14],
  ].forEach(([x, y]) => px(x, y, 1, 1, '#1e5934'));
  return c.toDataURL('image/png');
}

function drawGroundDirt(): string {
  const { c, px } = makeCanvas(16, 16);
  px(0, 0, 16, 16, '#8f653f');
  px(1, 2, 4, 2, '#9e7249');
  px(9, 7, 5, 2, '#9e7249');
  px(3, 12, 4, 2, '#7a5432');
  px(12, 13, 2, 2, '#7a5432');
  px(6, 4, 1, 1, '#b88b5e');
  px(13, 3, 1, 1, '#664324');
  px(2, 8, 1, 1, '#b88b5e');
  px(8, 13, 1, 1, '#664324');
  return c.toDataURL('image/png');
}

function drawGroundCobble(): string {
  const { c, px } = makeCanvas(16, 16);
  px(0, 0, 16, 16, '#393f56');
  const stones = [
    [1, 1, 6, 4, '#6b728e', '#868ead'],
    [8, 1, 7, 4, '#5e6580', '#7981a1'],
    [1, 6, 4, 4, '#5e6580', '#7981a1'],
    [6, 6, 6, 4, '#6b728e', '#868ead'],
    [13, 6, 2, 4, '#585f78', '#707896'],
    [1, 11, 7, 4, '#6b728e', '#868ead'],
    [9, 11, 6, 4, '#5e6580', '#7981a1'],
  ] as const;
  stones.forEach(([x, y, w, h, main, hi]) => {
    px(x, y, w, h, main);
    px(x, y, w, 1, hi);
  });
  return c.toDataURL('image/png');
}

function drawGroundWater(): string {
  const { c, px } = makeCanvas(16, 16);
  px(0, 0, 16, 16, '#15659c');
  px(0, 0, 16, 4, '#1972ad');
  px(0, 8, 16, 4, '#1972ad');
  // Bright pixel water ripples
  px(2, 3, 4, 1, '#48cae4');
  px(3, 4, 2, 1, '#90e0ef');
  px(9, 10, 5, 1, '#48cae4');
  px(10, 11, 3, 1, '#90e0ef');
  px(1, 13, 3, 1, '#48cae4');
  return c.toDataURL('image/png');
}

function drawGroundBridge(): string {
  const { c, px } = makeCanvas(16, 16);
  px(0, 0, 16, 16, '#15659c');
  // Top & bottom bridge rails (3/4 view)
  px(0, 1, 16, 2, '#5c3317');
  px(0, 1, 16, 1, '#a46434');
  px(0, 13, 16, 2, '#472510');
  px(0, 13, 16, 1, '#8d5524');
  // Vertical wooden planks
  for (let x = 0; x < 16; x += 4) {
    px(x, 3, 3, 10, '#9c6639');
    px(x, 3, 1, 10, '#b57b4a');
    px(x + 3, 3, 1, 10, '#4d2b12');
  }
  return c.toDataURL('image/png');
}

function drawGroundCaveFloor(): string {
  const { c, px } = makeCanvas(16, 16);
  px(0, 0, 16, 16, '#23263a');
  px(2, 2, 5, 3, '#2d314a');
  px(9, 9, 5, 4, '#2d314a');
  px(4, 11, 3, 2, '#1a1d2e');
  px(11, 3, 2, 2, '#3a405e');
  px(7, 6, 1, 1, '#4c5378');
  return c.toDataURL('image/png');
}

function drawGroundCliff34(): string {
  const { c, px } = makeCanvas(16, 16);
  // Top-down 3/4 rock wall: top flat rim (y 0..6) + shaded vertical front face (y 7..15)
  px(0, 0, 16, 7, '#646e8c');
  px(0, 0, 16, 2, '#8692b5');
  px(0, 6, 16, 1, '#1d2030');
  // Vertical 3/4 stone facade
  px(0, 7, 16, 9, '#3d435c');
  px(1, 8, 6, 3, '#4c5373');
  px(9, 8, 6, 3, '#474e6b');
  px(0, 12, 4, 3, '#33384f');
  px(5, 12, 7, 3, '#4c5373');
  px(13, 12, 3, 3, '#33384f');
  px(0, 15, 16, 1, '#161826');
  return c.toDataURL('image/png');
}

function drawGroundFarm(): string {
  const { c, px } = makeCanvas(16, 16);
  px(0, 0, 16, 16, '#6e4727');
  for (let y = 1; y < 16; y += 4) {
    px(0, y, 16, 2, '#8a5a32');
    px(0, y + 2, 16, 1, '#4f3119');
    px(2, y, 2, 1, '#70e000');
    px(8, y, 2, 1, '#ffd166');
    px(13, y, 2, 1, '#70e000');
  }
  return c.toDataURL('image/png');
}

// ================= OBJECTS / STRUCTURES 3/4 =================

function drawObjHouse34(): string {
  const { c, px } = makeCanvas(16, 16);
  // Contact shadow
  px(1, 14, 14, 2, 'rgba(0,0,0,0.45)');
  // Pitched 3/4 red shingle roof
  px(2, 1, 12, 2, '#9e1c26');
  px(1, 3, 14, 4, '#c1121f');
  px(2, 2, 12, 1, '#e63946');
  px(1, 6, 14, 1, '#780000');
  // Chimney
  px(11, 0, 2, 3, '#5c647d');
  px(11, 0, 2, 1, '#94a3b8');
  // Front wall (3/4 perspective)
  px(2, 7, 12, 7, '#e8d5b7');
  px(2, 7, 12, 1, '#bfa582'); // roof overhang shadow
  // Timber beams
  px(2, 7, 1, 7, '#6c3d1e');
  px(13, 7, 1, 7, '#6c3d1e');
  // Front door + glowing window
  px(4, 10, 3, 4, '#6c3d1e');
  px(5, 11, 1, 3, '#8d5524');
  px(6, 12, 1, 1, '#ffd166');
  px(9, 9, 3, 3, '#2b2d42');
  px(10, 10, 1, 1, '#ffd166');
  return c.toDataURL('image/png');
}

function drawObjMarketStall34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(1, 14, 14, 2, 'rgba(0,0,0,0.4)');
  // Striped 3/4 awning
  for (let x = 1; x < 15; x += 2) {
    px(x, 2, 2, 5, (x / 2) % 2 === 0 ? '#e63946' : '#fff3e0');
  }
  px(1, 7, 14, 1, '#8d1b24');
  // Wooden posts & counter
  px(2, 8, 1, 6, '#6c3d1e');
  px(13, 8, 1, 6, '#6c3d1e');
  px(2, 11, 12, 3, '#9c6639');
  px(2, 11, 12, 1, '#c68b59');
  // Goods on counter
  px(4, 9, 2, 2, '#ffd166');
  px(7, 9, 2, 2, '#00f5d4');
  px(10, 9, 2, 2, '#ff5d8f');
  return c.toDataURL('image/png');
}

function drawObjTower34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(2, 14, 12, 2, 'rgba(0,0,0,0.45)');
  // Battlements top
  px(2, 1, 3, 3, '#8d95ba');
  px(6, 1, 4, 3, '#8d95ba');
  px(11, 1, 3, 3, '#8d95ba');
  px(2, 3, 12, 2, '#656c8f');
  // Stone tower shaft 3/4
  px(3, 5, 10, 9, '#555b7a');
  px(3, 5, 3, 9, '#70789e');
  px(11, 5, 2, 9, '#393e57');
  // Banner & arched gate
  px(7, 6, 2, 4, '#2563eb');
  px(7, 6, 2, 1, '#ffd166');
  px(6, 11, 4, 3, '#1a1c2e');
  return c.toDataURL('image/png');
}

function drawObjCaveEntrance34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(1, 14, 14, 2, 'rgba(0,0,0,0.45)');
  // Rocky hill mound
  px(2, 2, 12, 12, '#4a516b');
  px(1, 5, 14, 9, '#3a4057');
  px(3, 2, 10, 2, '#6d7696');
  // Wooden mine frame
  px(4, 6, 8, 8, '#7f4f24');
  px(4, 6, 8, 1, '#a46434');
  // Pitch black tunnel interior
  px(5, 7, 6, 7, '#090a14');
  px(6, 8, 4, 6, '#14172b');
  // Tiny mine lantern
  px(4, 9, 1, 2, '#ffd166');
  return c.toDataURL('image/png');
}

function drawObjShrine34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(1, 14, 14, 2, 'rgba(0,0,0,0.45)');
  // Stone base steps
  px(2, 12, 12, 2, '#646e8c');
  px(3, 10, 10, 2, '#7d87a8');
  // Stone arch pillars
  px(3, 3, 2, 8, '#8d95ba');
  px(11, 3, 2, 8, '#656c8f');
  px(2, 2, 12, 2, '#9aa3c7');
  // Glowing cyan sanctuary portal
  px(5, 4, 6, 7, '#0096c7');
  px(6, 5, 4, 5, '#00f5d4');
  px(7, 6, 2, 3, '#e0fbfc');
  return c.toDataURL('image/png');
}

function drawObjFence34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(1, 13, 14, 2, 'rgba(0,0,0,0.35)');
  px(1, 6, 14, 2, '#9c6639');
  px(1, 10, 14, 2, '#8d5524');
  [2, 7, 12].forEach((x) => {
    px(x, 4, 2, 10, '#6c3d1e');
    px(x, 4, 1, 10, '#b57b4a');
  });
  return c.toDataURL('image/png');
}

function drawObjTree34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(3, 13, 10, 2, 'rgba(0,0,0,0.4)');
  px(6, 9, 4, 5, '#6c3d1e');
  px(7, 9, 1, 5, '#8d5524');
  px(3, 2, 10, 8, '#2a9d8f');
  px(2, 4, 12, 6, '#1f7a6f');
  px(4, 1, 8, 5, '#52b788');
  px(5, 2, 4, 2, '#7bf1a8');
  return c.toDataURL('image/png');
}

function drawObjPine34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(4, 13, 8, 2, 'rgba(0,0,0,0.4)');
  px(7, 11, 2, 3, '#5c3317');
  px(3, 8, 10, 4, '#1b4332');
  px(4, 5, 8, 4, '#2d6a4f');
  px(6, 2, 4, 4, '#40916c');
  px(7, 1, 2, 2, '#74c69d');
  return c.toDataURL('image/png');
}

function drawObjIronRock34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(2, 13, 12, 2, 'rgba(0,0,0,0.4)');
  px(3, 5, 10, 8, '#4a516b');
  px(4, 4, 8, 4, '#6d7696');
  px(5, 6, 2, 2, '#e2e8f0');
  px(9, 8, 3, 2, '#cbd5e1');
  px(6, 10, 2, 1, '#f8fafc');
  return c.toDataURL('image/png');
}

function drawObjGoldRock34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(2, 13, 12, 2, 'rgba(0,0,0,0.4)');
  px(3, 5, 10, 8, '#3f4459');
  px(4, 4, 8, 4, '#5c637d');
  px(5, 6, 2, 2, '#ffd166');
  px(9, 8, 3, 2, '#f59e0b');
  px(10, 8, 1, 1, '#fff9db');
  px(6, 10, 2, 1, '#ffd166');
  return c.toDataURL('image/png');
}

function drawObjCrystal34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(3, 13, 10, 2, 'rgba(0,0,0,0.4)');
  px(6, 3, 4, 10, '#00f5d4');
  px(7, 2, 2, 6, '#e0fbfc');
  px(3, 7, 3, 6, '#0096c7');
  px(10, 6, 3, 7, '#9d4edd');
  px(11, 6, 1, 4, '#e0aaff');
  return c.toDataURL('image/png');
}

function drawObjCampfire34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(3, 12, 10, 3, 'rgba(255,159,28,0.25)');
  px(3, 11, 10, 2, '#6c3d1e');
  px(5, 10, 6, 3, '#8d5524');
  px(5, 5, 6, 6, '#ff5400');
  px(6, 3, 4, 7, '#ff9f1c');
  px(7, 5, 2, 4, '#fff3b0');
  return c.toDataURL('image/png');
}

function drawObjHero34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(4, 13, 8, 2, 'rgba(0,0,0,0.45)');
  px(5, 2, 6, 3, '#e63946');
  px(5, 5, 6, 3, '#f4c7ab');
  px(6, 6, 1, 1, '#111');
  px(9, 6, 1, 1, '#111');
  px(4, 8, 8, 4, '#3a86ff');
  px(7, 9, 2, 2, '#ffd166');
  px(5, 12, 2, 2, '#2b2d42');
  px(9, 12, 2, 2, '#2b2d42');
  return c.toDataURL('image/png');
}

function drawObjMysteryNpc34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(4, 13, 8, 2, 'rgba(0,0,0,0.45)');
  px(4, 2, 8, 11, '#241942');
  px(5, 1, 6, 2, '#7b2cbf');
  // Glowing ?
  px(6, 4, 4, 1, '#ffd166');
  px(9, 5, 1, 2, '#ffd166');
  px(7, 7, 2, 1, '#ffd166');
  px(7, 9, 2, 2, '#ffd166');
  return c.toDataURL('image/png');
}

function drawObjEnemy34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(4, 13, 8, 2, 'rgba(0,0,0,0.45)');
  px(2, 4, 2, 2, '#52b788');
  px(12, 4, 2, 2, '#52b788');
  px(4, 3, 8, 5, '#52b788');
  px(5, 5, 2, 1, '#ff4d6d');
  px(9, 5, 2, 1, '#ff4d6d');
  px(5, 8, 6, 4, '#7f4f24');
  px(5, 12, 2, 2, '#40916c');
  px(9, 12, 2, 2, '#40916c');
  return c.toDataURL('image/png');
}

function drawObjBoss34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(2, 13, 12, 2, 'rgba(0,0,0,0.5)');
  px(3, 1, 2, 3, '#ffd166');
  px(7, 1, 2, 3, '#ffd166');
  px(11, 1, 2, 3, '#ffd166');
  px(3, 4, 10, 9, '#3b3e57');
  px(5, 6, 6, 2, '#ff2a5f');
  px(7, 6, 2, 1, '#ffd166');
  px(5, 9, 6, 3, '#00f5d4');
  return c.toDataURL('image/png');
}

function drawObjChest34(): string {
  const { c, px } = makeCanvas(16, 16);
  px(2, 13, 12, 2, 'rgba(0,0,0,0.4)');
  px(3, 5, 10, 8, '#8d5524');
  px(3, 5, 10, 2, '#b56e35');
  px(3, 8, 10, 1, '#ffd166');
  px(7, 7, 2, 3, '#ffd166');
  return c.toDataURL('image/png');
}

let cachedRpgTiles: RpgTileDef[] | null = null;

export function getRpgTiles(): RpgTileDef[] {
  if (cachedRpgTiles) return cachedRpgTiles;
  if (typeof document === 'undefined') return [];

  cachedRpgTiles = [
    // Ground Tiles (8)
    { id: 'grass', name: 'Pasto Verde', shortLabel: 'Pasto', layer: 'ground', category: 'Suelo', description: 'Baldosa de pasto base', url: drawGroundGrass() },
    { id: 'dirt', name: 'Camino Tierra', shortLabel: 'Camino', layer: 'ground', category: 'Suelo', description: 'Sendero de tierra', url: drawGroundDirt() },
    { id: 'cobble', name: 'Adoquín Aldea', shortLabel: 'Adoquín', layer: 'ground', category: 'Suelo', description: 'Calle empedrada de aldea', url: drawGroundCobble() },
    { id: 'water', name: 'Agua / Río', shortLabel: 'Agua', layer: 'ground', category: 'Suelo', description: 'Río o laguna', url: drawGroundWater() },
    { id: 'bridge', name: 'Puente Madera', shortLabel: 'Puente', layer: 'ground', category: 'Suelo', description: 'Puente sobre agua', url: drawGroundBridge() },
    { id: 'cave', name: 'Suelo Cueva', shortLabel: 'Cueva', layer: 'ground', category: 'Suelo', description: 'Piso rocoso subterráneo', url: drawGroundCaveFloor() },
    { id: 'cliff', name: 'Muro / Acantilado 3/4', shortLabel: 'Muro 3/4', layer: 'ground', category: 'Suelo', description: 'Elevación o muro de piedra 3/4', url: drawGroundCliff34() },
    { id: 'farm', name: 'Granja / Cultivo', shortLabel: 'Granja', layer: 'ground', category: 'Suelo', description: 'Tierra cultivada', url: drawGroundFarm() },

    // Structures 3/4 (6)
    { id: 'house', name: 'Casa de Aldea 3/4', shortLabel: 'Casa', layer: 'object', category: 'Estructuras 3/4', description: 'Casa RPG con techo 3/4', url: drawObjHouse34() },
    { id: 'market', name: 'Tienda / Puesto', shortLabel: 'Tienda', layer: 'object', category: 'Estructuras 3/4', description: 'Puesto de comercio / mercado', url: drawObjMarketStall34() },
    { id: 'tower', name: 'Torre / Fortaleza', shortLabel: 'Torre', layer: 'object', category: 'Estructuras 3/4', description: 'Torre o muro de fortaleza', url: drawObjTower34() },
    { id: 'cave_entry', name: 'Entrada de Cueva', shortLabel: 'Ent. Cueva', layer: 'object', category: 'Estructuras 3/4', description: 'Acceso a mina o mazmorra', url: drawObjCaveEntrance34() },
    { id: 'shrine', name: 'Santuario / Portal', shortLabel: 'Santuario', layer: 'object', category: 'Estructuras 3/4', description: 'Altar o portal de viaje', url: drawObjShrine34() },
    { id: 'fence', name: 'Valla Madera', shortLabel: 'Valla', layer: 'object', category: 'Estructuras 3/4', description: 'Cerco o empalizada', url: drawObjFence34() },

    // Nature / Resources (6)
    { id: 'tree', name: 'Árbol Roble', shortLabel: 'Roble', layer: 'object', category: 'Naturaleza / Recursos', description: 'Árbol roble con sombra', url: drawObjTree34() },
    { id: 'pine', name: 'Pino', shortLabel: 'Pino', layer: 'object', category: 'Naturaleza / Recursos', description: 'Pino de bosque', url: drawObjPine34() },
    { id: 'iron_rock', name: 'Veta de Hierro', shortLabel: 'Hierro', layer: 'object', category: 'Naturaleza / Recursos', description: 'Mineral de hierro', url: drawObjIronRock34() },
    { id: 'gold_rock', name: 'Veta de Oro', shortLabel: 'Oro', layer: 'object', category: 'Naturaleza / Recursos', description: 'Mineral de oro', url: drawObjGoldRock34() },
    { id: 'crystal', name: 'Cristal Luminoso', shortLabel: 'Cristal', layer: 'object', category: 'Naturaleza / Recursos', description: 'Cristal brillante', url: drawObjCrystal34() },
    { id: 'campfire', name: 'Fogata', shortLabel: 'Fogata', layer: 'object', category: 'Naturaleza / Recursos', description: 'Fogata de campamento', url: drawObjCampfire34() },

    // Characters / Bosses / Loot (5)
    { id: 'hero', name: 'Héroe / Spawn', shortLabel: 'Héroe', layer: 'object', category: 'Personajes / Jefes', description: 'Punto de inicio del jugador', url: drawObjHero34() },
    { id: 'mystery', name: 'Personaje ???', shortLabel: 'Pers. ???', layer: 'object', category: 'Personajes / Jefes', description: 'Personaje misterioso pendiente', url: drawObjMysteryNpc34() },
    { id: 'enemy', name: 'Enemigo / Duende', shortLabel: 'Duende', layer: 'object', category: 'Personajes / Jefes', description: 'Enemigo o patrulla', url: drawObjEnemy34() },
    { id: 'boss', name: 'Jefe / Subjefe', shortLabel: 'Jefe', layer: 'object', category: 'Personajes / Jefes', description: 'Encuentro contra jefe', url: drawObjBoss34() },
    { id: 'chest', name: 'Cofre / Botín', shortLabel: 'Cofre', layer: 'object', category: 'Personajes / Jefes', description: 'Cofre de tesoro', url: drawObjChest34() },
  ];

  return cachedRpgTiles;
}

export function createStarterRpgMap(): RpgPrototypeMap {
  const cols = 20;
  const rows = 13;
  const cells: Record<string, { ground: string; object?: string; label?: string; note?: string }> = {};

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let ground = 'grass';
      if (y === 0) ground = 'cliff';
      if (x === 9 || x === 10) ground = y === 6 ? 'bridge' : 'water';
      if (y === 6 && x >= 3 && x <= 16 && x !== 9 && x !== 10) ground = 'dirt';
      if (x === 5 && y >= 2 && y <= 10) ground = 'dirt';
      if (x >= 2 && x <= 6 && y >= 7 && y <= 10) ground = 'cobble';
      if (x >= 13 && x <= 17 && y >= 8 && y <= 10) ground = 'farm';
      if (x >= 4 && x <= 6 && y === 1) ground = 'cave';
      cells[`${x},${y}`] = { ground };
    }
  }

  // Place cute 3/4 structures & labels
  cells['5,1'] = { ground: 'cave', object: 'cave_entry', label: 'Mina de Hierro', note: 'Entrada hacia la cueva de carbón y cristales' };
  cells['4,2'] = { ground: 'grass', object: 'iron_rock' };
  cells['6,2'] = { ground: 'grass', object: 'crystal' };
  cells['14,2'] = { ground: 'cobble', object: 'shrine', label: 'Santuario' };
  cells['3,7'] = { ground: 'cobble', object: 'house', label: 'Casa Aldea' };
  cells['6,7'] = { ground: 'cobble', object: 'market', label: 'Mercado' };
  cells['3,9'] = { ground: 'cobble', object: 'house', label: 'Herrería' };
  cells['5,8'] = { ground: 'cobble', object: 'hero', label: 'Spawn' };
  cells['15,5'] = { ground: 'grass', object: 'campfire', label: 'Campamento' };
  cells['16,4'] = { ground: 'grass', object: 'mystery', label: 'Personaje ???' };
  cells['17,3'] = { ground: 'grass', object: 'enemy' };
  cells['15,9'] = { ground: 'farm', object: 'house', label: 'Granja' };
  cells['12,2'] = { ground: 'grass', object: 'tower', label: 'Atalaya' };
  cells['17,2'] = { ground: 'grass', object: 'boss', label: 'Subjefe' };
  cells['16,2'] = { ground: 'grass', object: 'chest' };

  // Trees around borders
  [
    [1, 2], [2, 2], [1, 4], [2, 4], [1, 11], [7, 3], [8, 2], [12, 5], [18, 5], [18, 8], [18, 11], [12, 11],
  ].forEach(([tx, ty], i) => {
    const key = `${tx},${ty}`;
    if (cells[key] && !cells[key].object) {
      cells[key].object = i % 2 === 0 ? 'tree' : 'pine';
    }
  });

  return {
    id: 'rpg-map-1',
    name: 'Prototipo Aldea y Mina 3/4',
    cols,
    rows,
    cells,
    updatedAt: new Date().toISOString(),
  };
}
