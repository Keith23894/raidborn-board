export type IdeaCategory =
  | 'escenario'
  | 'historia'
  | 'personaje'
  | 'mecanica'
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
  /** Escenario: ¿Qué lo haría quedar bien / sensaciones / conexiones del mundo? */
  whatMakesItGreat?: string;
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
  /** Imagen o captura adjunta directa (o de galería) */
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

export interface RoomState {
  roomCode: string;
  projectTitle: string;
  designReminders: string[];
  cards: IdeaCard[];
  connections: CardConnection[];
  assets: AssetItem[];
  scenes: GameScene[];
  modelingRequests: ModelingRequest[];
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
  '¿Conecta bien con alguna fase, historia o jefe?',
];

export const CATEGORY_META: Record<
  IdeaCategory,
  { label: string; color: string; bg: string; badge: string; hint: string }
> = {
  escenario: {
    label: 'ESCENARIO',
    color: '#7bf1a8',
    bg: '#122b20',
    badge: '🗺',
    hint: 'Biomas, caminos ocultos, aldeas, fortalezas, mundo abierto o zonas tras vencer un jefe.',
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
    hint: 'Por qué está ahí, qué hace en el juego, su rol y su historia a fondo.',
  },
  mecanica: {
    label: 'JEFE / MECÁNICA',
    color: '#00f5d4',
    bg: '#102b30',
    badge: '⚔',
    hint: 'Fases de raid, habilidades, telegraphs, combos, clases o loot/boons.',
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
