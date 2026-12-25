import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  Camera,
  Check,
  Expand,
  Hand,
  Image as ImageIcon,
  Map as MapIcon,
  MapPin,
  Plus,
  PlusCircle,
  RotateCcw,
  Square,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import raidbornMapsRaw from '../data/raidbornMaps.json';
import {
  MAP_EXT_KIND_META,
  type DevProfile,
  type MapExtensionItem,
  type MapExtensionKind,
  type MapExtensionPadding,
  type MapWorkspaceState,
} from '../types/board';
import { getGamePixelArtPack } from '../utils/pixelSprites';
import { uploadAssetFile, type SyncMode } from '../services/syncService';
import { SpritePicker } from './SpritePicker';
import { retroSfx } from '../utils/retroSfx';

interface RaidbornZoneRect {
  kind: 'rect';
  id: string;
  label?: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

interface RaidbornZoneCircle {
  kind: 'circle';
  id: string;
  label?: string;
  cx: number;
  cy: number;
  radius: number;
}

interface RaidbornMapDef {
  adventureId: string;
  actNumber: number;
  mapId: string;
  name: string;
  imageUrl?: string;
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    widthM: number;
    heightM: number;
  };
  bossPos?: { x: number; y: number };
  playerSpawns?: { x: number; y: number }[];
  zones: (RaidbornZoneRect | RaidbornZoneCircle)[];
}

const PASO_DEL_ROBLE_MAP: RaidbornMapDef = {
  adventureId: 'paso_del_roble',
  actNumber: 0,
  mapId: 'main',
  name: 'El paso del roble (Mapa Real)',
  imageUrl: '/maps/el-paso-del-roble-etiquetas.png',
  bounds: {
    minX: -65,
    maxX: 65,
    minY: -57,
    maxY: 57,
    widthM: 130,
    heightM: 114,
  },
  zones: [],
};

const RAIDBORN_MAPS: RaidbornMapDef[] = [
  PASO_DEL_ROBLE_MAP,
  ...(raidbornMapsRaw as RaidbornMapDef[]),
];

export function getMapKey(m: RaidbornMapDef): string {
  return `${m.adventureId}:${m.actNumber}:${m.mapId}`;
}

const DEFAULT_PADDING: MapExtensionPadding = {
  northM: 95,
  southM: 95,
  eastM: 120,
  westM: 120,
};

const PX_PER_METER = 5;

type MapToolMode = 'move' | 'add' | 'delete';

interface MapExtensionViewProps {
  roomCode: string;
  syncMode: SyncMode;
  workspace: MapWorkspaceState;
  profile: DevProfile;
  onChangeWorkspace: (next: MapWorkspaceState) => void;
  onNotify: (msg: string) => void;
}

export const MapExtensionView: React.FC<MapExtensionViewProps> = ({
  roomCode,
  syncMode,
  workspace,
  profile,
  onChangeWorkspace,
  onNotify,
}) => {
  const pixelPack = useMemo(() => getGamePixelArtPack(), []);
  const pixelById = useMemo(() => new Map(pixelPack.map((p) => [p.id, p])), [pixelPack]);

  const selectedMap = useMemo(() => {
    return (
      RAIDBORN_MAPS.find((m) => getMapKey(m) === workspace.selectedMapKey) || RAIDBORN_MAPS[0]
    );
  }, [workspace.selectedMapKey]);

  const mapKey = getMapKey(selectedMap);
  const padding: MapExtensionPadding = workspace.paddingByMap[mapKey] || DEFAULT_PADDING;

  const worldMinX = selectedMap.bounds.minX - padding.westM;
  const worldMaxX = selectedMap.bounds.maxX + padding.eastM;
  const worldMinY = selectedMap.bounds.minY - padding.northM;
  const worldMaxY = selectedMap.bounds.maxY + padding.southM;
  const worldW = (worldMaxX - worldMinX) * PX_PER_METER;
  const worldH = (worldMaxY - worldMinY) * PX_PER_METER;

  const toPxX = (xM: number) => (xM - worldMinX) * PX_PER_METER;
  const toPxY = (yM: number) => (yM - worldMinY) * PX_PER_METER;

  // Explicit 3-button tool mode: MOVE / ADD / DELETE
  const [tool, setTool] = useState<MapToolMode>('move');

  // Pan & zoom (auto-centered cleanly on mount and map switch)
  const [pan, setPan] = useState({ x: 20, y: 12 });
  const [zoom, setZoom] = useState(0.5);
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ mx: 0, my: 0, px: 0, py: 0 });
  const canvasOuterRef = useRef<HTMLDivElement>(null);
  const mapStageRef = useRef<HTMLDivElement>(null);

  const centerMapInViewport = () => {
    const outer = canvasOuterRef.current;
    if (!outer) return;
    const availW = Math.max(300, outer.clientWidth - 28);
    const availH = Math.max(240, outer.clientHeight - 44);
    const fitZoom = Math.min(0.75, Math.max(0.32, Math.min(availW / worldW, availH / worldH)));
    const nextZoom = +fitZoom.toFixed(2);
    setZoom(nextZoom);
    setPan({
      x: Math.round((outer.clientWidth - worldW * nextZoom) / 2),
      y: Math.round((outer.clientHeight - worldH * nextZoom) / 2),
    });
  };

  useEffect(() => {
    centerMapInViewport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapKey]);

  // Draft for adding new extensions
  const [draftShape, setDraftShape] = useState<'zone' | 'pin'>('zone');
  const [draftKind, setDraftKind] = useState<MapExtensionKind>('zona');
  const [draftTitle, setDraftTitle] = useState('');
  const [draftSuggestion, setDraftSuggestion] = useState('');
  const [draftPixelId, setDraftPixelId] = useState('pack-cave-scene');
  const [draftCustomImg, setDraftCustomImg] = useState('');
  const [draftWidthM, setDraftWidthM] = useState(46);
  const [draftHeightM, setDraftHeightM] = useState(34);
  const [uploadingPinImg, setUploadingPinImg] = useState(false);

  const [selectedExtId, setSelectedExtId] = useState<string | null>(null);
  const [hoveredDeleteId, setHoveredDeleteId] = useState<string | null>(null);
  const [draggingExt, setDraggingExt] = useState<{
    id: string;
    startClientX: number;
    startClientY: number;
    origXM: number;
    origYM: number;
  } | null>(null);

  const customBgInputRef = useRef<HTMLInputElement>(null);
  const customPinImgRef = useRef<HTMLInputElement>(null);

  const mapExtensions = useMemo(
    () => workspace.extensions.filter((e) => e.mapKey === mapKey),
    [workspace.extensions, mapKey]
  );

  const selectedExt = mapExtensions.find((e) => e.id === selectedExtId) || null;

  const updatePadding = (delta: Partial<MapExtensionPadding>) => {
    const nextPad: MapExtensionPadding = {
      northM: Math.max(20, padding.northM + (delta.northM || 0)),
      southM: Math.max(20, padding.southM + (delta.southM || 0)),
      eastM: Math.max(20, padding.eastM + (delta.eastM || 0)),
      westM: Math.max(20, padding.westM + (delta.westM || 0)),
    };
    onChangeWorkspace({
      ...workspace,
      paddingByMap: { ...workspace.paddingByMap, [mapKey]: nextPad },
    });
    retroSfx.add();
    onNotify('Espacio vacío del mapa ampliado');
  };

  const addExtensionAt = (xM: number, yM: number) => {
    const meta = MAP_EXT_KIND_META[draftKind];
    const item: MapExtensionItem = {
      id: `mext-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      mapKey,
      kind: draftKind,
      shape: draftShape,
      title:
        draftTitle.trim() ||
        (draftShape === 'zone' ? `Extensión: ${meta.label}` : `Aquí: ${meta.label}`),
      suggestion:
        draftSuggestion.trim() ||
        'Aquí puede ir esta zona / recurso / encuentro nuevo...',
      xM: Math.round(xM),
      yM: Math.round(yM),
      widthM: draftShape === 'zone' ? draftWidthM : undefined,
      heightM: draftShape === 'zone' ? draftHeightM : undefined,
      color: meta.color,
      pixelArtId: draftCustomImg ? undefined : draftPixelId || undefined,
      customImageUrl: draftCustomImg || undefined,
      authorName: profile.name,
      createdAt: new Date().toISOString(),
    };
    onChangeWorkspace({
      ...workspace,
      extensions: [...workspace.extensions, item],
    });
    setSelectedExtId(item.id);
    setDraftTitle('');
    setDraftSuggestion('');
    retroSfx.add();
    onNotify(`Sugerencia "${item.title}" colocada en el mapa`);
  };

  const updateExtension = (id: string, patch: Partial<MapExtensionItem>) => {
    onChangeWorkspace({
      ...workspace,
      extensions: workspace.extensions.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    });
  };

  const deleteExtension = (id: string) => {
    onChangeWorkspace({
      ...workspace,
      extensions: workspace.extensions.filter((e) => e.id !== id),
    });
    if (selectedExtId === id) setSelectedExtId(null);
    retroSfx.delete();
    onNotify('Elemento borrado del mapa');
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;

    if (tool === 'add' && mapStageRef.current) {
      const rect = mapStageRef.current.getBoundingClientRect();
      const clickPxX = (e.clientX - rect.left) / zoom;
      const clickPxY = (e.clientY - rect.top) / zoom;
      const xM = worldMinX + clickPxX / PX_PER_METER;
      const yM = worldMinY + clickPxY / PX_PER_METER;
      addExtensionAt(xM, yM);
      return;
    }

    if (tool === 'move') {
      setSelectedExtId(null);
      setIsPanning(true);
      panStartRef.current = { mx: e.clientX, my: e.clientY, px: pan.x, py: pan.y };
    }
  };

  const handleItemMouseDown = (e: React.MouseEvent, ext: MapExtensionItem) => {
    e.stopPropagation();
    if (tool === 'delete') {
      deleteExtension(ext.id);
      return;
    }
    setSelectedExtId(ext.id);
    if (tool === 'move') {
      setDraggingExt({
        id: ext.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origXM: ext.xM,
        origYM: ext.yM,
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (draggingExt) {
      const dxM = (e.clientX - draggingExt.startClientX) / (zoom * PX_PER_METER);
      const dyM = (e.clientY - draggingExt.startClientY) / (zoom * PX_PER_METER);
      updateExtension(draggingExt.id, {
        xM: Math.round(draggingExt.origXM + dxM),
        yM: Math.round(draggingExt.origYM + dyM),
      });
      return;
    }
    if (isPanning) {
      setPan({
        x: panStartRef.current.px + (e.clientX - panStartRef.current.mx),
        y: panStartRef.current.py + (e.clientY - panStartRef.current.my),
      });
    }
  };

  const handleMouseUp = () => {
    setDraggingExt(null);
    setIsPanning(false);
  };

  const handleExportPng = async () => {
    if (!canvasOuterRef.current) return;
    try {
      const dataUrl = await toPng(canvasOuterRef.current, {
        backgroundColor: '#0c0e1e',
        pixelRatio: 2,
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `mapa-extensiones-${selectedMap.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      a.click();
      retroSfx.exportOk();
      onNotify('Imagen PNG del mapa con tus extensiones descargada');
    } catch {
      onNotify('No se pudo exportar la imagen PNG del mapa.');
    }
  };

  const canvasCursor =
    tool === 'add'
      ? 'crosshair'
      : tool === 'delete'
        ? 'not-allowed'
        : isPanning
          ? 'grabbing'
          : 'grab';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
      {/* Clean Dedicated Tool & Map Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 14px',
          background: '#161930',
          borderBottom: '2px solid #2c3158',
          flexWrap: 'wrap',
          zIndex: 20,
        }}
      >
        {/* 3 Clear Primary Tools: MOVER | AGREGAR | BORRAR */}
        <div
          className="pixel-panel-dark"
          style={{ display: 'flex', gap: 4, padding: 3, alignItems: 'center' }}
        >
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'move' ? 'pixel-btn-cyan' : ''}`}
            onClick={() => {
              setTool('move');
              retroSfx.click();
            }}
            title="Modo Mover: arrastra el mapa y mueve tus extensiones sin crear ni borrar"
          >
            <Hand size={13} /> MOVER
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'add' ? 'pixel-btn-green' : ''}`}
            onClick={() => {
              setTool('add');
              retroSfx.click();
            }}
            title="Modo Agregar: haz clic en cualquier espacio del mapa para colocar tu extensión"
          >
            <PlusCircle size={13} /> AGREGAR
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'delete' ? 'pixel-btn-danger' : ''}`}
            onClick={() => {
              setTool('delete');
              retroSfx.click();
            }}
            title="Modo Borrar: haz clic sobre cualquier pin o área para eliminarla"
          >
            <Trash2 size={13} /> BORRAR
          </button>
        </div>

        {/* Map Selector (El paso del roble loaded first by default) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <MapIcon size={14} color="#7bf1a8" />
          <select
            className="pixel-select"
            style={{ width: 255, padding: '5px 8px', fontSize: 12 }}
            value={mapKey}
            onChange={(e) => {
              onChangeWorkspace({ ...workspace, selectedMapKey: e.target.value });
              setSelectedExtId(null);
            }}
          >
            {RAIDBORN_MAPS.map((m) => (
              <option key={getMapKey(m)} value={getMapKey(m)}>
                {m.actNumber === 0 ? '★ ' : `[Acto ${m.actNumber}] `}
                {m.name}
              </option>
            ))}
          </select>
        </div>

        {/* Expand Empty World Space */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          <span className="pixel-label">AGRANDAR:</span>
          <button
            className="pixel-btn pixel-btn-sm pixel-btn-gold"
            onClick={() => updatePadding({ northM: 40, southM: 40, eastM: 40, westM: 40 })}
            title="Añadir +40m de espacio vacío por los 4 lados"
          >
            <Expand size={12} /> +TODO
          </button>
          <button className="pixel-btn pixel-btn-sm" onClick={() => updatePadding({ northM: 40 })}>
            +N
          </button>
          <button className="pixel-btn pixel-btn-sm" onClick={() => updatePadding({ southM: 40 })}>
            +S
          </button>
          <button className="pixel-btn pixel-btn-sm" onClick={() => updatePadding({ westM: 40 })}>
            +O
          </button>
          <button className="pixel-btn pixel-btn-sm" onClick={() => updatePadding({ eastM: 40 })}>
            +E
          </button>
        </div>

        <input
          ref={customBgInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const url = await uploadAssetFile(roomCode, f, syncMode);
            onChangeWorkspace({ ...workspace, customMapImageUrl: url });
            onNotify('Imagen base del mapa actualizada');
          }}
        />
        <button
          className="pixel-btn pixel-btn-sm"
          onClick={() => customBgInputRef.current?.click()}
          title="Subir otra imagen de mapa al centro"
        >
          <Upload size={12} /> CAMBIAR MAPA
        </button>
        {workspace.customMapImageUrl && (
          <button
            className="pixel-btn pixel-btn-sm pixel-btn-danger"
            onClick={() => onChangeWorkspace({ ...workspace, customMapImageUrl: undefined })}
          >
            RESTAURAR
          </button>
        )}

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            className="pixel-btn pixel-btn-sm"
            onClick={() => setZoom((z) => Math.max(0.24, +(z - 0.08).toFixed(2)))}
          >
            <ZoomOut size={12} />
          </button>
          <span style={{ fontFamily: 'var(--font-retro)', fontSize: 11, minWidth: 38, textAlign: 'center' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            className="pixel-btn pixel-btn-sm"
            onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.08).toFixed(2)))}
          >
            <ZoomIn size={12} />
          </button>
          <button
            className="pixel-btn pixel-btn-sm"
            onClick={centerMapInViewport}
            title="Centrar mapa completo"
          >
            <RotateCcw size={12} />
          </button>
          <button className="pixel-btn pixel-btn-sm pixel-btn-pink" onClick={handleExportPng}>
            <Camera size={12} /> PNG
          </button>
        </div>
      </div>

      {/* Main Split: Left Config/Sprite Drawer + Right Expandable Map */}
      <div style={{ display: 'grid', gridTemplateColumns: '335px 1fr', flex: 1, minHeight: 0 }}>
        <aside
          style={{
            borderRight: '3px solid #2c3158',
            background: '#121426',
            padding: 12,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {/* Add Extension / Suggestion Form */}
          <div className="pixel-panel" style={{ padding: 11, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="pixel-title" style={{ fontSize: 11, color: '#7bf1a8' }}>
                + AÑADIR EXTENSIÓN
              </span>
              <span
                className="tag-chip"
                style={{
                  color: tool === 'add' ? '#4ade80' : tool === 'delete' ? '#ff4757' : '#00f5d4',
                }}
              >
                {tool === 'add' ? 'MODO AGREGAR' : tool === 'delete' ? 'MODO BORRAR' : 'MODO MOVER'}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
              <button
                type="button"
                className={`pixel-btn pixel-btn-sm ${draftShape === 'zone' ? 'pixel-btn-green' : ''}`}
                onClick={() => setDraftShape('zone')}
              >
                <Square size={12} /> ÁREA NUEVA
              </button>
              <button
                type="button"
                className={`pixel-btn pixel-btn-sm ${draftShape === 'pin' ? 'pixel-btn-cyan' : ''}`}
                onClick={() => setDraftShape('pin')}
              >
                <MapPin size={12} /> PIN / PUNTO
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
              {(Object.keys(MAP_EXT_KIND_META) as MapExtensionKind[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  className="pixel-btn pixel-btn-sm"
                  style={{
                    fontSize: 9,
                    padding: '4px 5px',
                    justifyContent: 'flex-start',
                    borderColor: draftKind === k ? MAP_EXT_KIND_META[k].color : '#3a3f6b',
                    color: draftKind === k ? MAP_EXT_KIND_META[k].color : '#9da4d4',
                  }}
                  onClick={() => setDraftKind(k)}
                >
                  {MAP_EXT_KIND_META[k].badge} {MAP_EXT_KIND_META[k].label}
                </button>
              ))}
            </div>

            <input
              className="pixel-input"
              style={{ padding: '6px 8px', fontSize: 12 }}
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Ej: Extensión Norte — Mina de Oro"
            />
            <textarea
              className="pixel-textarea"
              rows={2}
              style={{ padding: '6px 8px', fontSize: 11 }}
              value={draftSuggestion}
              onChange={(e) => setDraftSuggestion(e.target.value)}
              placeholder="Ej: Aquí puede ir el campamento de duendes o un jefe..."
            />

            {draftShape === 'zone' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <div>
                  <label className="pixel-label">ANCHO (M)</label>
                  <input
                    type="number"
                    className="pixel-input"
                    style={{ padding: '4px 6px', fontSize: 11 }}
                    min={10}
                    max={140}
                    value={draftWidthM}
                    onChange={(e) => setDraftWidthM(Number(e.target.value))}
                  />
                </div>
                <div>
                  <label className="pixel-label">ALTO (M)</label>
                  <input
                    type="number"
                    className="pixel-input"
                    style={{ padding: '4px 6px', fontSize: 11 }}
                    min={10}
                    max={140}
                    value={draftHeightM}
                    onChange={(e) => setDraftHeightM(Number(e.target.value))}
                  />
                </div>
              </div>
            )}

            {/* 50-Sprite Categorized Picker */}
            <SpritePicker
              selectedId={draftCustomImg ? undefined : draftPixelId}
              onSelect={(item) => {
                setDraftPixelId(item ? item.id : '');
                if (item) setDraftCustomImg('');
                retroSfx.click();
              }}
              compact
            />

            {/* Or Upload Custom Image for Pin/Area */}
            <div>
              <input
                ref={customPinImgRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setUploadingPinImg(true);
                  try {
                    const url = await uploadAssetFile(roomCode, f, syncMode);
                    setDraftCustomImg(url);
                    setDraftPixelId('');
                    onNotify('Imagen propia lista para poner en el mapa');
                  } finally {
                    setUploadingPinImg(false);
                    if (customPinImgRef.current) customPinImgRef.current.value = '';
                  }
                }}
              />
              <button
                type="button"
                className="pixel-btn pixel-btn-sm"
                style={{ width: '100%' }}
                disabled={uploadingPinImg}
                onClick={() => customPinImgRef.current?.click()}
              >
                <ImageIcon size={12} /> {uploadingPinImg ? 'SUBIENDO...' : 'O CARGAR IMAGEN PROPIA'}
              </button>
              {draftCustomImg && (
                <div className="pixel-panel-dark" style={{ marginTop: 4, padding: 4, position: 'relative', textAlign: 'center' }}>
                  <img
                    src={draftCustomImg}
                    alt="Imagen propia"
                    className="pixel-img"
                    style={{ maxHeight: 54, maxWidth: '100%', objectFit: 'contain' }}
                  />
                  <button
                    type="button"
                    className="pixel-btn pixel-btn-sm pixel-btn-danger"
                    style={{ position: 'absolute', top: 2, right: 2, padding: '1px 4px' }}
                    onClick={() => setDraftCustomImg('')}
                  >
                    <X size={9} />
                  </button>
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
              <button
                type="button"
                className="pixel-btn pixel-btn-sm pixel-btn-green"
                onClick={() => {
                  setTool('add');
                  onNotify('Modo AGREGAR activo — haz clic en cualquier parte del mapa');
                }}
              >
                <PlusCircle size={12} /> CLIC EN MAPA
              </button>
              <button
                type="button"
                className="pixel-btn pixel-btn-sm pixel-btn-cyan"
                onClick={() =>
                  addExtensionAt(
                    selectedMap.bounds.maxX + Math.round(padding.eastM * 0.45),
                    Math.round((selectedMap.bounds.minY + selectedMap.bounds.maxY) / 2)
                  )
                }
              >
                <Plus size={12} /> PONER AL LADO
              </button>
            </div>
          </div>

          {/* Selected Extension Editor */}
          {selectedExt && (
            <div
              className="pixel-panel"
              style={{
                padding: 10,
                borderColor: selectedExt.color,
                display: 'flex',
                flexDirection: 'column',
                gap: 7,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="pixel-label" style={{ color: selectedExt.color }}>
                  EDITANDO SUGERENCIA
                </span>
                <button
                  className="pixel-btn pixel-btn-sm pixel-btn-danger"
                  style={{ padding: '2px 5px' }}
                  onClick={() => deleteExtension(selectedExt.id)}
                >
                  <Trash2 size={11} />
                </button>
              </div>
              <input
                className="pixel-input"
                style={{ padding: '5px 7px', fontSize: 12 }}
                value={selectedExt.title}
                onChange={(e) => updateExtension(selectedExt.id, { title: e.target.value })}
              />
              <textarea
                className="pixel-textarea"
                rows={3}
                style={{ padding: '5px 7px', fontSize: 11 }}
                value={selectedExt.suggestion}
                onChange={(e) => updateExtension(selectedExt.id, { suggestion: e.target.value })}
              />
              {selectedExt.shape === 'zone' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <div>
                    <label className="pixel-label">ANCHO (M)</label>
                    <input
                      type="number"
                      className="pixel-input"
                      style={{ padding: '4px 6px', fontSize: 11 }}
                      value={selectedExt.widthM || 40}
                      onChange={(e) =>
                        updateExtension(selectedExt.id, { widthM: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div>
                    <label className="pixel-label">ALTO (M)</label>
                    <input
                      type="number"
                      className="pixel-input"
                      style={{ padding: '4px 6px', fontSize: 11 }}
                      value={selectedExt.heightM || 30}
                      onChange={(e) =>
                        updateExtension(selectedExt.id, { heightM: Number(e.target.value) })
                      }
                    />
                  </div>
                </div>
              )}
              <button
                className="pixel-btn pixel-btn-sm pixel-btn-cyan"
                onClick={() => setSelectedExtId(null)}
              >
                <Check size={12} /> LISTO
              </button>
            </div>
          )}

          {/* List of Extensions on this Map */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div className="pixel-label">
              SUGERENCIAS EN ESTE MAPA ({mapExtensions.length})
            </div>
            {mapExtensions.map((ext) => {
              const iconSrc =
                ext.customImageUrl ||
                (ext.pixelArtId ? pixelById.get(ext.pixelArtId)?.url : undefined);
              return (
                <div
                  key={ext.id}
                  className="pixel-panel-dark"
                  onClick={() => setSelectedExtId(ext.id)}
                  style={{
                    padding: '6px 8px',
                    cursor: 'pointer',
                    borderColor: selectedExtId === ext.id ? ext.color : '#2c3158',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  {iconSrc && (
                    <img
                      src={iconSrc}
                      alt=""
                      className="pixel-img"
                      style={{ width: 26, height: 22, objectFit: 'contain', flexShrink: 0 }}
                    />
                  )}
                  <div style={{ overflow: 'hidden', flex: 1 }}>
                    <div
                      style={{
                        fontFamily: 'var(--font-retro)',
                        fontSize: 11,
                        color: ext.color,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {ext.title}
                    </div>
                    <div
                      style={{
                        fontSize: 10,
                        color: '#9da4d4',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {ext.suggestion}
                    </div>
                  </div>
                  <button
                    className="pixel-btn pixel-btn-sm pixel-btn-danger"
                    style={{ padding: '2px 4px' }}
                    title="Borrar sugerencia"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteExtension(ext.id);
                    }}
                  >
                    <Trash2 size={10} />
                  </button>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right: Giant Expandable Empty Map Canvas */}
        <div
          ref={canvasOuterRef}
          className={`whiteboard-canvas ${isPanning ? 'panning' : ''}`}
          style={{ cursor: canvasCursor }}
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={(e) => {
            if (e.ctrlKey) {
              e.preventDefault();
              const delta = e.deltaY > 0 ? -0.07 : 0.07;
              setZoom((z) => Math.min(1.6, Math.max(0.24, +(z + delta).toFixed(2))));
            }
          }}
        >
          <div
            ref={mapStageRef}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: worldW,
              height: worldH,
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0',
              background: '#0a0c19',
              backgroundImage:
                'linear-gradient(to right, rgba(123,241,168,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(123,241,168,0.08) 1px, transparent 1px)',
              backgroundSize: `${10 * PX_PER_METER}px ${10 * PX_PER_METER}px`,
              border: '3px dashed #3a3f6b',
            }}
          >
            {/* Cardinal Empty Expansion Labels */}
            <div
              style={{
                position: 'absolute',
                top: 10,
                left: '50%',
                transform: 'translateX(-50%)',
                fontFamily: 'var(--font-retro)',
                fontSize: 13,
                color: '#5a6399',
                pointerEvents: 'none',
              }}
            >
              ▲ NORTE — ZONA VACÍA DE EXTENSIÓN (+{padding.northM}m)
            </div>
            <div
              style={{
                position: 'absolute',
                bottom: 10,
                left: '50%',
                transform: 'translateX(-50%)',
                fontFamily: 'var(--font-retro)',
                fontSize: 13,
                color: '#5a6399',
                pointerEvents: 'none',
              }}
            >
              ▼ SUR — ZONA VACÍA DE EXTENSIÓN (+{padding.southM}m)
            </div>
            <div
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                fontFamily: 'var(--font-retro)',
                fontSize: 12,
                color: '#5a6399',
                pointerEvents: 'none',
              }}
            >
              ◀ OESTE (+{padding.westM}m)
            </div>
            <div
              style={{
                position: 'absolute',
                right: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                fontFamily: 'var(--font-retro)',
                fontSize: 12,
                color: '#5a6399',
                pointerEvents: 'none',
              }}
            >
              ESTE (+{padding.eastM}m) ▶
            </div>

            {/* Center Real Raidborn Map Frame */}
            <div
              style={{
                position: 'absolute',
                left: toPxX(selectedMap.bounds.minX),
                top: toPxY(selectedMap.bounds.minY),
                width: selectedMap.bounds.widthM * PX_PER_METER,
                height: selectedMap.bounds.heightM * PX_PER_METER,
                border: '2px solid #00f5d4',
                background: 'rgba(13, 40, 44, 0.35)',
                boxShadow: '0 0 24px rgba(0, 245, 212, 0.14)',
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: -22,
                  left: 0,
                  background: '#0d3b3f',
                  border: '1px solid #00f5d4',
                  color: '#00f5d4',
                  padding: '2px 8px',
                  fontFamily: 'var(--font-retro)',
                  fontSize: 11,
                  whiteSpace: 'nowrap',
                }}
              >
                MAPA ACTUAL: {selectedMap.name.toUpperCase()}
              </div>

              {(workspace.customMapImageUrl || selectedMap.imageUrl) && (
                <img
                  src={workspace.customMapImageUrl || selectedMap.imageUrl}
                  alt={selectedMap.name}
                  className="pixel-img"
                  style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
                />
              )}
            </div>

            {/* Blueprint SVG for procedural Raidborn maps */}
            {!workspace.customMapImageUrl && !selectedMap.imageUrl && (
              <svg
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: worldW,
                  height: worldH,
                  pointerEvents: 'none',
                }}
              >
                {selectedMap.zones.map((z) => {
                  if (z.kind === 'circle') {
                    const cx = toPxX(z.cx);
                    const cy = toPxY(z.cy);
                    const r = z.radius * PX_PER_METER;
                    return (
                      <g key={z.id}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r={r}
                          fill="rgba(42, 157, 143, 0.28)"
                          stroke="#7bf1a8"
                          strokeWidth={2.5}
                        />
                        <text
                          x={cx}
                          y={cy + 26}
                          textAnchor="middle"
                          fill="#d8fff0"
                          fontSize="11"
                          fontFamily="Silkscreen, monospace"
                        >
                          {z.label || z.id}
                        </text>
                      </g>
                    );
                  }
                  const x = toPxX(z.minX);
                  const y = toPxY(z.minY);
                  const rw = (z.maxX - z.minX) * PX_PER_METER;
                  const rh = (z.maxY - z.minY) * PX_PER_METER;
                  return (
                    <g key={z.id}>
                      <rect
                        x={x}
                        y={y}
                        width={rw}
                        height={rh}
                        fill="rgba(42, 157, 143, 0.28)"
                        stroke="#7bf1a8"
                        strokeWidth={2}
                      />
                      <text
                        x={x + rw / 2}
                        y={y + rh / 2 + 4}
                        textAnchor="middle"
                        fill="#d8fff0"
                        fontSize="10"
                        fontFamily="Silkscreen, monospace"
                      >
                        {z.label || z.id}
                      </text>
                    </g>
                  );
                })}
              </svg>
            )}

            {/* User Placed Extension Zones & Pins */}
            {mapExtensions.map((ext) => {
              const isSelected = ext.id === selectedExtId;
              const isDangerHover = tool === 'delete' && hoveredDeleteId === ext.id;
              const iconSrc =
                ext.customImageUrl ||
                (ext.pixelArtId ? pixelById.get(ext.pixelArtId)?.url : undefined);
              const leftPx = toPxX(ext.xM);
              const topPx = toPxY(ext.yM);

              if (ext.shape === 'zone') {
                const zw = (ext.widthM || 40) * PX_PER_METER;
                const zh = (ext.heightM || 30) * PX_PER_METER;
                return (
                  <div
                    key={ext.id}
                    onMouseDown={(e) => handleItemMouseDown(e, ext)}
                    onMouseEnter={() => setHoveredDeleteId(ext.id)}
                    onMouseLeave={() => setHoveredDeleteId(null)}
                    style={{
                      position: 'absolute',
                      left: leftPx - zw / 2,
                      top: topPx - zh / 2,
                      width: zw,
                      height: zh,
                      border: `2.5px dashed ${isDangerHover ? '#ff4757' : ext.color}`,
                      background: isDangerHover ? 'rgba(255,71,87,0.28)' : `${ext.color}1c`,
                      boxShadow: isSelected ? `0 0 0 2px #fff, 0 0 18px ${ext.color}55` : 'none',
                      padding: 8,
                      cursor: tool === 'delete' ? 'pointer' : tool === 'move' ? 'move' : 'default',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textAlign: 'center',
                      gap: 5,
                      userSelect: 'none',
                    }}
                  >
                    {iconSrc && (
                      <img
                        src={iconSrc}
                        alt={ext.title}
                        className="pixel-img"
                        style={{ maxWidth: 68, maxHeight: 46, objectFit: 'contain' }}
                      />
                    )}
                    <div
                      style={{
                        fontFamily: 'var(--font-retro)',
                        fontSize: 12,
                        color: isDangerHover ? '#ff8fa3' : ext.color,
                        textShadow: '2px 2px 0 #070811',
                      }}
                    >
                      {isDangerHover ? '🗑 CLIC PARA BORRAR' : ext.title}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: '#eef2ff',
                        background: 'rgba(10,12,25,0.78)',
                        padding: '3px 6px',
                        border: '1px solid rgba(255,255,255,0.12)',
                        maxWidth: '100%',
                      }}
                    >
                      {ext.suggestion}
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={ext.id}
                  onMouseDown={(e) => handleItemMouseDown(e, ext)}
                  onMouseEnter={() => setHoveredDeleteId(ext.id)}
                  onMouseLeave={() => setHoveredDeleteId(null)}
                  style={{
                    position: 'absolute',
                    left: leftPx,
                    top: topPx,
                    transform: 'translate(-50%, -50%)',
                    background: isDangerHover ? '#3d101b' : '#13162b',
                    border: `2px solid ${
                      isDangerHover ? '#ff4757' : isSelected ? '#ffffff' : ext.color
                    }`,
                    boxShadow: '4px 4px 0 rgba(0,0,0,0.75)',
                    padding: '6px 9px',
                    cursor: tool === 'delete' ? 'pointer' : tool === 'move' ? 'move' : 'default',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    maxWidth: 250,
                    userSelect: 'none',
                  }}
                >
                  {iconSrc && (
                    <img
                      src={iconSrc}
                      alt={ext.title}
                      className="pixel-img"
                      style={{ width: 34, height: 30, objectFit: 'contain', flexShrink: 0 }}
                    />
                  )}
                  <div>
                    <div
                      style={{
                        fontFamily: 'var(--font-retro)',
                        fontSize: 11,
                        color: isDangerHover ? '#ff8fa3' : ext.color,
                      }}
                    >
                      {isDangerHover ? '🗑 CLIC PARA BORRAR' : ext.title}
                    </div>
                    <div style={{ fontSize: 10, color: '#dbe2ff', lineHeight: 1.35 }}>
                      {ext.suggestion}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              position: 'absolute',
              left: 14,
              bottom: 12,
              padding: '5px 10px',
              background: 'rgba(11, 12, 24, 0.9)',
              border: '1px solid #3a3f6b',
              fontSize: 11,
              color: '#dbe2ff',
              pointerEvents: 'none',
            }}
          >
            {tool === 'move' &&
              '✋ MOVER: arrastra el fondo para mover el mapa o arrastra tus sugerencias para acomodarlas.'}
            {tool === 'add' &&
              '➕ AGREGAR: haz clic en cualquier parte vacía (o sobre el mapa) para poner tu extensión.'}
            {tool === 'delete' &&
              '🗑 BORRAR: haz clic encima de cualquier área o pin del mapa para eliminarlo al instante.'}
          </div>
        </div>
      </div>
    </div>
  );
};
