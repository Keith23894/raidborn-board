export type IdeaCategory =
  | 'mecanica'
  | 'escenario'
  | 'historia'
  | 'personaje'
  | 'enemigo'
  | 'bug'
  | 'error_diseno';

export type IdeaStatus = 'idea' | 'en_proceso' | 'solucionado';

export type AvatarId =
  | 'knight'
  | 'wizard'
  | 'robot'
  | 'cat'
  | 'slime'
  | 'cyber'
  | 'ninja'
  | 'ghost';

export interface DevProfile {
  id: string;
  name: string;
  avatarId: AvatarId;
  color: string;
}

export interface CardComment {
  id: string;
  authorName: string;
  authorColor: string;
  text: string;
  createdAt: string;
}

export interface IdeaCardDetails {
  /** Escenario / Mecánica: ¿Qué lo haría quedar bien / sentirse mejor al jugar? */
  whatMakesItGreat?: string;
  /** Mecánicas y Progresión: ¿Qué desbloquea, craftea o cómo progresa el jugador? */
  progressionUnlock?: string;
  /** Enemigos / Subjefes / Jefes: rango */
  enemyTier?: 'Enemigo' | 'Subjefe' | 'Jefe';
  /** Enemigos / Subjefes / Jefes: ataques, fases o telegraphs */
  enemyMoves?: string;
  /** Personaje / NPC: ¿Por qué está ahí? */
  npcWhyHere?: string;
  /** Personaje / NPC: ¿Qué hace / rol en el juego? */
  npcRoleAction?: string;
  /** Personaje / NPC o Escenario: Historia / Lore a fondo */
  deepLore?: string;
  /** Bug / Error de diseño: Mensaje de cómo se arregló al marcarlo solucionado */
  resolutionNote?: string;
  /** Fecha en que se marcó como solucionado */
  resolvedAt?: string;
  /** Quien lo solucionó */
  resolvedBy?: string;
}

export interface IdeaCard {
  id: string;
  title: string;
  body: string;
  category: IdeaCategory;
  status: IdeaStatus;
  x: number;
  y: number;
  width: number;
  authorName: string;
  authorAvatar: AvatarId;
  authorColor: string;
  sketchDataUrl?: string;
  imageUrl?: string;
  assetId?: string;
  details?: IdeaCardDetails;
  votes: string[];
  comments: CardComment[];
  createdAt: string;
  updatedAt: string;
}

export interface CardConnection {
  id: string;
  fromId: string;
  toId: string;
  label: string;
  color: string;
}

export type AssetCategory =
  | 'Escenarios'
  | 'Personajes'
  | 'Tilesets'
  | 'UI'
  | 'Referencias'
  | 'Capturas Bug'
  | 'Modelos 3D';

export interface AssetItem {
  id: string;
  name: string;
  kind: 'image' | 'model3d';
  category: AssetCategory;
  url: string;
  notes: string;
  tags: string[];
  authorName: string;
  createdAt: string;
  comments: CardComment[];
}

export type SceneLayerName = 'bg' | 'terrain' | 'objects' | 'characters' | 'ui';

export interface SceneLayerItem {
  id: string;
  assetId: string;
  name: string;
  x: number;
  y: number;
  scale: number;
  flipX: boolean;
  flipY: boolean;
  opacity: number;
  layer: SceneLayerName;
  visible: boolean;
  zIndex: number;
}

export interface GameScene {
  id: string;
  name: string;
  width: number;
  height: number;
  bgColor: string;
  items: SceneLayerItem[];
  updatedAt: string;
}

export type ModelingMode = '2d-concept' | '3d-model';
export type ModelingStatus = 'pendiente' | 'generando' | 'listo';

export interface ModelingRequest {
  id: string;
  title: string;
  mode: ModelingMode;
  prompt: string;
  stylePreset: string;
  sourceIdeaId?: string;
  referenceAssetId?: string;
  status: ModelingStatus;
  resultUrl?: string;
  resultAssetId?: string;
  authorName: string;
  createdAt: string;
}

export type MapExtensionKind =
  | 'zona'
  | 'recurso'
  | 'personaje'
  | 'jefe'
  | 'camino'
  | 'estructura';

export interface MapExtensionItem {
  id: string;
  mapKey: string;
  kind: MapExtensionKind;
  shape: 'pin' | 'zone';
  title: string;
  suggestion: string;
  /** Coordenadas en metros sobre el mapa expandido (0,0 = centro del mapa original) */
  xM: number;
  yM: number;
  /** Tamaño en metros si es un área de extensión ('zone') */
  widthM?: number;
  heightM?: number;
  color: string;
  /** ID opcional del pack pixel-art para mostrar el ícono en el mapa */
  pixelArtId?: string;
  /** Imagen propia subida directamente a esta extensión/pin */
  customImageUrl?: string;
  authorName: string;
  createdAt: string;
}

export interface MapExtensionPadding {
  northM: number;
  southM: number;
  eastM: number;
  westM: number;
}

export interface MapWorkspaceState {
  selectedMapKey: string;
  paddingByMap: Record<string, MapExtensionPadding>;
  extensions: MapExtensionItem[];
  customMapImageUrl?: string;
}

export interface RpgMapCell {
  ground: string;
  object?: string;
  label?: string;
  note?: string;
}

export interface RpgPrototypeMap {
  id: string;
  name: string;
  cols: number;
  rows: number;
  /** Sparse map keyed by "x,y" */
  cells: Record<string, RpgMapCell>;
  updatedAt: string;
}

export type BlueprintSectionRole =
  | 'aldea'
  | 'fortaleza'
  | 'plaza'
  | 'casa'
  | 'mazmorra'
  | 'camino'
  | 'agua'
  | 'peligro';

export interface BlueprintShape {
  id: string;
  kind: 'rect' | 'rounded' | 'circle';
  x: number;
  y: number;
  w: number;
  h: number;
  role: BlueprintSectionRole;
  label: string;
  description: string;
  dashed?: boolean;
  pixelArtId?: string;
}

export interface BlueprintArrow {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  label: string;
  color: string;
  withArrowHead: boolean;
}

export interface BlueprintCallout {
  id: string;
  /** Point attached to the structure/section */
  anchorX: number;
  anchorY: number;
  /** Position of the label tag */
  labelX: number;
  labelY: number;
  text: string;
  sublabel?: string;
  color: string;
}

export interface LevelBlueprint {
  id: string;
  name: string;
  worldType: string;
  width: number;
  height: number;
  shapes: BlueprintShape[];
  arrows: BlueprintArrow[];
  callouts: BlueprintCallout[];
  updatedAt: string;
}

export const BLUEPRINT_ROLE_META: Record<
  BlueprintSectionRole,
  { label: string; stroke: string; fill: string }
> = {
  aldea: { label: 'Aldea / Zona', stroke: '#7bf1a8', fill: 'rgba(123,241,168,0.12)' },
  fortaleza: { label: 'Fortaleza / Muro', stroke: '#b388ff', fill: 'rgba(179,136,255,0.14)' },
  plaza: { label: 'Plaza / Arena', stroke: '#00f5d4', fill: 'rgba(0,245,212,0.12)' },
  casa: { label: 'Casa / Edificio', stroke: '#ffd166', fill: 'rgba(255,209,102,0.14)' },
  mazmorra: { label: 'Cueva / Mazmorra', stroke: '#94a3b8', fill: 'rgba(148,163,184,0.14)' },
  camino: { label: 'Camino / Acceso', stroke: '#7dd3fc', fill: 'rgba(125,211,252,0.12)' },
  agua: { label: 'Agua / Laguna', stroke: '#38bdf8', fill: 'rgba(56,189,248,0.18)' },
  peligro: { label: 'Jefe / Peligro', stroke: '#ff4757', fill: 'rgba(255,71,87,0.16)' },
};

export interface RoomState {
  roomCode: string;
  projectTitle: string;
  designReminders: string[];
  cards: IdeaCard[];
  connections: CardConnection[];
  assets: AssetItem[];
  scenes: GameScene[];
  modelingRequests: ModelingRequest[];
  mapWorkspace?: MapWorkspaceState;
  rpgMaps?: RpgPrototypeMap[];
  blueprints?: LevelBlueprint[];
  updatedAt: string;
}

export interface CloudConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  geminiApiKey?: string;
  tripoApiKey?: string;
}

export interface OnlineMember {
  id: string;
  name: string;
  avatarId: AvatarId;
  color: string;
  activeTab: string;
  lastSeen: number;
}

export const DEFAULT_DESIGN_REMINDERS: string[] = [
  '¿Esto queda bien con la identidad de Raidborn?',
  '¿Se vería bien visualmente en cámara 2.5D?',
  '¿Se sentiría mejor y más divertido al jugar?',
  '¿Por qué existe este lugar o personaje en el mundo?',
  '¿Conecta bien con alguna fase, progresión o jefe?',
];

export const CATEGORY_META: Record<
  IdeaCategory,
  { label: string; color: string; bg: string; badge: string; hint: string }
> = {
  mecanica: {
    label: 'MECÁNICAS Y PROGRESIÓN',
    color: '#00f5d4',
    bg: '#102b30',
    badge: '⚙',
    hint: 'Sistemas de juego, minería/crafteo, desbloqueos, progresión por fases, habilidades o loot.',
  },
  escenario: {
    label: 'ESCENARIO',
    color: '#7bf1a8',
    bg: '#122b20',
    badge: '🗺',
    hint: 'Biomas, caminos ocultos, cuevas, aldeas, fortalezas, mundo abierto o extensiones.',
  },
  historia: {
    label: 'HISTORIA / LORE',
    color: '#ffd166',
    bg: '#2f2612',
    badge: '📜',
    hint: 'Por qué existe un lugar, eventos de fase, secretos del mundo o narrativa conectada.',
  },
  personaje: {
    label: 'PERSONAJE / NPC',
    color: '#ff5d8f',
    bg: '#321424',
    badge: '🧙',
    hint: 'Por qué está ahí, qué hace en el juego, su rol y su historia a fondo (incluso si aún no tiene forma).',
  },
  enemigo: {
    label: 'ENEMIGOS / SUBJEFES / JEFES',
    color: '#e879f9',
    bg: '#2b1338',
    badge: '💀',
    hint: 'Enemigos comunes, subjefes o jefes de raid: ataques, fases, debilidades y recompensa al vencerlos.',
  },
  bug: {
    label: 'BUG / REPORTE',
    color: '#ff4757',
    bg: '#36131a',
    badge: '🐞',
    hint: 'Captura del bug, qué hacía el jefe/jugador y cómo se arregló para la BD e IA.',
  },
  error_diseno: {
    label: 'ERROR DISEÑO',
    color: '#ff9f1c',
    bg: '#332010',
    badge: '⚠',
    hint: 'Algo que no queda con el juego, props flotando, cámara incómoda o visual raro.',
  },
};

export const STATUS_META: Record<IdeaStatus, { label: string; color: string }> = {
  idea: { label: 'PENDIENTE / IDEA', color: '#7dd3fc' },
  en_proceso: { label: 'EN PROCESO', color: '#fbbf24' },
  solucionado: { label: 'LISTO / SOLUCIONADO', color: '#4ade80' },
};

export const LAYER_META: Record<SceneLayerName, { label: string; order: number }> = {
  bg: { label: 'Fondo', order: 1 },
  terrain: { label: 'Escenario / Tiles', order: 2 },
  objects: { label: 'Objetos', order: 3 },
  characters: { label: 'Personajes', order: 4 },
  ui: { label: 'UI / HUD', order: 5 },
};

export const MAP_EXT_KIND_META: Record<
  MapExtensionKind,
  { label: string; color: string; badge: string }
> = {
  zona: { label: 'Extensión / Bioma', color: '#7bf1a8', badge: '🗺' },
  recurso: { label: 'Recursos / Mina', color: '#ffd166', badge: '⛏' },
  personaje: { label: 'NPC / Personaje ???', color: '#ff5d8f', badge: '?' },
  jefe: { label: 'Jefe / Encuentro', color: '#ff4757', badge: '💀' },
  camino: { label: 'Camino / Conexión', color: '#00f5d4', badge: '➔' },
  estructura: { label: 'Aldea / Fortaleza', color: '#b388ff', badge: '🏰' },
};
