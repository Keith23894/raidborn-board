import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal,
  FlipVertical,
  Grid,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import {
  LAYER_META,
  type AssetItem,
  type DevProfile,
  type GameScene,
  type SceneLayerItem,
  type SceneLayerName,
} from '../types/board';
import { retroSfx } from '../utils/retroSfx';

interface SceneComposer2DProps {
  scenes: GameScene[];
  assets: AssetItem[];
  profile: DevProfile;
  onChangeScenes: (next: GameScene[]) => void;
  onSaveSnapshotToGallery: (dataUrl: string, title: string) => void;
  onNotify: (msg: string) => void;
}

const RESOLUTIONS = [
  { label: '320×180 (16-bit)', w: 320, h: 180 },
  { label: '480×270 (HD Pixel)', w: 480, h: 270 },
  { label: '640×360 (Indie)', w: 640, h: 360 },
];

export const SceneComposer2D: React.FC<SceneComposer2DProps> = ({
  scenes,
  assets,
  onChangeScenes,
  onSaveSnapshotToGallery,
  onNotify,
}) => {
  const [activeSceneId, setActiveSceneId] = useState<string>(scenes[0]?.id || '');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [targetLayer, setTargetLayer] = useState<SceneLayerName>('objects');
  const [showGrid, setShowGrid] = useState(true);
  const [snapPixels, setSnapPixels] = useState(true);

  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    itemId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    scaleRatio: number;
  } | null>(null);

  const activeScene = useMemo(() => {
    return scenes.find((s) => s.id === activeSceneId) || scenes[0] || null;
  }, [scenes, activeSceneId]);

  const assetMap = useMemo(() => new Map(assets.map((a) => [a.id, a])), [assets]);
  const imageAssets = useMemo(() => assets.filter((a) => a.kind === 'image'), [assets]);

  const updateActiveScene = (updater: (scene: GameScene) => GameScene) => {
    if (!activeScene) return;
    const next = scenes.map((s) =>
      s.id === activeScene.id
        ? { ...updater(s), updatedAt: new Date().toISOString() }
        : s
    );
    onChangeScenes(next);
  };

  const handleCreateScene = () => {
    const newScene: GameScene = {
      id: `scene-${Date.now()}`,
      name: `Escenario ${scenes.length + 1}`,
      width: 320,
      height: 180,
      bgColor: '#0c0d24',
      items: [],
      updatedAt: new Date().toISOString(),
    };
    onChangeScenes([...scenes, newScene]);
    setActiveSceneId(newScene.id);
    setSelectedItemId(null);
    retroSfx.add();
    onNotify('Nuevo escenario 2D creado');
  };

  const handleDeleteScene = () => {
    if (!activeScene || scenes.length <= 1) return;
    const next = scenes.filter((s) => s.id !== activeScene.id);
    onChangeScenes(next);
    setActiveSceneId(next[0]?.id || '');
    setSelectedItemId(null);
    retroSfx.delete();
  };

  const handleAddAssetToScene = (asset: AssetItem) => {
    if (!activeScene) return;
    const maxZ = activeScene.items.reduce((m, i) => Math.max(m, i.zIndex), 0);
    const newItem: SceneLayerItem = {
      id: `si-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      assetId: asset.id,
      name: asset.name,
      x: targetLayer === 'bg' ? 0 : Math.round(activeScene.width / 2 - 24),
      y: targetLayer === 'bg' ? 0 : Math.round(activeScene.height / 2 - 24),
      scale: targetLayer === 'bg' ? 2 : 1,
      flipX: false,
      flipY: false,
      opacity: 1,
      layer: targetLayer,
      visible: true,
      zIndex: maxZ + 1,
    };
    updateActiveScene((s) => ({ ...s, items: [...s.items, newItem] }));
    setSelectedItemId(newItem.id);
    retroSfx.add();
  };

  const updateItem = (itemId: string, patch: Partial<SceneLayerItem>) => {
    updateActiveScene((s) => ({
      ...s,
      items: s.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
    }));
  };

  const deleteItem = (itemId: string) => {
    updateActiveScene((s) => ({
      ...s,
      items: s.items.filter((it) => it.id !== itemId),
    }));
    if (selectedItemId === itemId) setSelectedItemId(null);
    retroSfx.delete();
  };

  const duplicateItem = (item: SceneLayerItem) => {
    const maxZ = activeScene?.items.reduce((m, i) => Math.max(m, i.zIndex), 0) || 1;
    const copy: SceneLayerItem = {
      ...item,
      id: `si-${Date.now()}`,
      name: `${item.name} (copia)`,
      x: item.x + 12,
      y: item.y + 8,
      zIndex: maxZ + 1,
    };
    updateActiveScene((s) => ({ ...s, items: [...s.items, copy] }));
    setSelectedItemId(copy.id);
    retroSfx.add();
  };

  const startDragItem = (e: React.MouseEvent, item: SceneLayerItem) => {
    e.stopPropagation();
    if (!viewportRef.current || !activeScene) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const scaleRatio = activeScene.width / rect.width;
    setSelectedItemId(item.id);
    dragRef.current = {
      itemId: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: item.x,
      origY: item.y,
      scaleRatio,
    };
  };

  const onViewportMouseMove = (e: React.MouseEvent) => {
    if (!dragRef.current) return;
    const d = dragRef.current;
    const dx = (e.clientX - d.startClientX) * d.scaleRatio;
    const dy = (e.clientY - d.startClientY) * d.scaleRatio;
    const rawX = d.origX + dx;
    const rawY = d.origY + dy;
    const nextX = snapPixels ? Math.round(rawX / 4) * 4 : Math.round(rawX);
    const nextY = snapPixels ? Math.round(rawY / 4) * 4 : Math.round(rawY);
    updateItem(d.itemId, { x: nextX, y: nextY });
  };

  const renderSceneToDataUrl = async (upscale = 3): Promise<string | null> => {
    if (!activeScene) return null;
    const canvas = document.createElement('canvas');
    canvas.width = activeScene.width * upscale;
    canvas.height = activeScene.height * upscale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = activeScene.bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const sorted = [...activeScene.items]
      .filter((i) => i.visible)
      .sort((a, b) => LAYER_META[a.layer].order - LAYER_META[b.layer].order || a.zIndex - b.zIndex);

    for (const item of sorted) {
      const asset = assetMap.get(item.assetId);
      if (!asset) continue;
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          ctx.save();
          ctx.globalAlpha = item.opacity;
          const drawW = img.width * item.scale * upscale;
          const drawH = img.height * item.scale * upscale;
          const px = item.x * upscale;
          const py = item.y * upscale;
          ctx.translate(px + (item.flipX ? drawW : 0), py + (item.flipY ? drawH : 0));
          ctx.scale(item.flipX ? -1 : 1, item.flipY ? -1 : 1);
          ctx.drawImage(img, 0, 0, drawW, drawH);
          ctx.restore();
          resolve();
        };
        img.onerror = () => resolve();
        img.src = asset.url;
      });
    }

    return canvas.toDataURL('image/png');
  };

  const handleExportPng = async (saveToGallery: boolean) => {
    const dataUrl = await renderSceneToDataUrl(3);
    if (!dataUrl || !activeScene) return;
    if (saveToGallery) {
      onSaveSnapshotToGallery(dataUrl, `Captura: ${activeScene.name}`);
      retroSfx.exportOk();
      onNotify('Captura del escenario guardada en la Galería compartida');
    } else {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${activeScene.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      a.click();
      retroSfx.exportOk();
      onNotify('Imagen PNG pixel-perfect descargada');
    }
  };

  if (!activeScene) {
    return (
      <div style={{ padding: 24 }}>
        <button className="pixel-btn pixel-btn-cyan" onClick={handleCreateScene}>
          <Plus size={14} /> CREAR PRIMER ESCENARIO 2D
        </button>
      </div>
    );
  }

  const sortedItems = [...activeScene.items].sort(
    (a, b) => LAYER_META[a.layer].order - LAYER_META[b.layer].order || a.zIndex - b.zIndex
  );
  const selectedItem = activeScene.items.find((i) => i.id === selectedItemId) || null;

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}
      onMouseUp={() => {
        dragRef.current = null;
      }}
      onMouseMove={onViewportMouseMove}
    >
      {/* Top Scene Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 14px',
          background: '#161930',
          borderBottom: '2px solid #2c3158',
          flexWrap: 'wrap',
        }}
      >
        <select
          className="pixel-select"
          style={{ width: 210, padding: '5px 8px' }}
          value={activeScene.id}
          onChange={(e) => {
            setActiveSceneId(e.target.value);
            setSelectedItemId(null);
          }}
        >
          {scenes.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.width}×{s.height})
            </option>
          ))}
        </select>

        <input
          className="pixel-input"
          style={{ width: 190, padding: '5px 8px' }}
          value={activeScene.name}
          onChange={(e) => updateActiveScene((s) => ({ ...s, name: e.target.value }))}
          title="Renombrar escenario"
        />

        <button className="pixel-btn pixel-btn-sm pixel-btn-cyan" onClick={handleCreateScene}>
          <Plus size={13} /> NUEVA ESCENA
        </button>

        {scenes.length > 1 && (
          <button className="pixel-btn pixel-btn-sm pixel-btn-danger" onClick={handleDeleteScene}>
            <Trash2 size={13} />
          </button>
        )}

        <select
          className="pixel-select"
          style={{ width: 155, padding: '5px 8px' }}
          value={`${activeScene.width}x${activeScene.height}`}
          onChange={(e) => {
            const [w, h] = e.target.value.split('x').map(Number);
            updateActiveScene((s) => ({ ...s, width: w, height: h }));
          }}
        >
          {RESOLUTIONS.map((r) => (
            <option key={r.label} value={`${r.w}x${r.h}`}>
              {r.label}
            </option>
          ))}
        </select>

        <input
          type="color"
          value={activeScene.bgColor}
          onChange={(e) => updateActiveScene((s) => ({ ...s, bgColor: e.target.value }))}
          title="Color de fondo de cámara"
          style={{ width: 32, height: 30, background: '#0c0e1c', border: '2px solid #3a3f6b' }}
        />

        <button
          className={`pixel-btn pixel-btn-sm ${showGrid ? 'pixel-btn-gold' : ''}`}
          onClick={() => setShowGrid((g) => !g)}
        >
          <Grid size={12} /> GRILLA
        </button>

        <button
          className={`pixel-btn pixel-btn-sm ${snapPixels ? 'pixel-btn-purple' : ''}`}
          onClick={() => setSnapPixels((s) => !s)}
        >
          SNAP 4PX
        </button>

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          <button className="pixel-btn pixel-btn-sm pixel-btn-green" onClick={() => handleExportPng(true)}>
            <Save size={12} /> GUARDAR EN GALERÍA
          </button>
          <button className="pixel-btn pixel-btn-sm pixel-btn-pink" onClick={() => handleExportPng(false)}>
            <Camera size={12} /> DESCARGAR PNG
          </button>
        </div>
      </div>

      {/* Main 3-Column Composer */}
      <div style={{ display: 'grid', gridTemplateColumns: '230px 1fr 270px', flex: 1, minHeight: 0 }}>
        {/* Left: Assets Drawer */}
        <aside
          style={{
            borderRight: '2px solid #2c3158',
            background: '#121426',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          <div style={{ padding: 10, borderBottom: '2px solid #2c3158' }}>
            <div className="pixel-label" style={{ marginBottom: 6 }}>
              CAPA DESTINO AL AGREGAR
            </div>
            <select
              className="pixel-select"
              style={{ padding: '5px 6px', fontSize: 12 }}
              value={targetLayer}
              onChange={(e) => setTargetLayer(e.target.value as SceneLayerName)}
            >
              {(Object.keys(LAYER_META) as SceneLayerName[]).map((l) => (
                <option key={l} value={l}>
                  {LAYER_META[l].label}
                </option>
              ))}
            </select>
          </div>
          <div style={{ padding: '8px 10px 4px' }} className="pixel-label">
            SPRITES / FONDOS (CLIC PARA AÑADIR)
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, alignContent: 'start' }}>
            {imageAssets.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => handleAddAssetToScene(a)}
                className="pixel-panel-dark"
                style={{
                  padding: 6,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 4,
                  color: '#dbe2ff',
                }}
                title={`Añadir "${a.name}" a la escena`}
              >
                <img
                  src={a.url}
                  alt={a.name}
                  className="pixel-img"
                  style={{ width: '100%', height: 52, objectFit: 'contain' }}
                />
                <span
                  style={{
                    fontSize: 10,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    width: '100%',
                    textAlign: 'center',
                  }}
                >
                  {a.name}
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* Center: Game Camera Viewport */}
        <div
          style={{
            flex: 1,
            background: '#080914',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            overflow: 'auto',
          }}
          onMouseDown={() => setSelectedItemId(null)}
        >
          <div
            style={{
              fontFamily: 'var(--font-retro)',
              fontSize: 11,
              color: '#00f5d4',
              marginBottom: 8,
              display: 'flex',
              gap: 14,
            }}
          >
            <span>CÁMARA DEL JUEGO — {activeScene.width}×{activeScene.height}PX</span>
            <span style={{ color: '#9da4d4' }}>ARRASTRA LOS SPRITES PARA ARMAR LA PANTALLA</span>
          </div>

          <div
            ref={viewportRef}
            style={{
              position: 'relative',
              width: '100%',
              maxWidth: 768,
              aspectRatio: `${activeScene.width} / ${activeScene.height}`,
              background: activeScene.bgColor,
              border: '4px solid #3a3f6b',
              boxShadow: '0 0 0 2px #070811, 8px 8px 0 rgba(0,0,0,0.75)',
              overflow: 'hidden',
              userSelect: 'none',
            }}
          >
            {sortedItems.map((item) => {
              if (!item.visible) return null;
              const asset = assetMap.get(item.assetId);
              if (!asset) return null;
              const isSelected = item.id === selectedItemId;
              const leftPct = (item.x / activeScene.width) * 100;
              const topPct = (item.y / activeScene.height) * 100;

              return (
                <div
                  key={item.id}
                  onMouseDown={(e) => startDragItem(e, item)}
                  style={{
                    position: 'absolute',
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    opacity: item.opacity,
                    cursor: 'move',
                    outline: isSelected ? '2px dashed #ffd166' : 'none',
                    zIndex: LAYER_META[item.layer].order * 100 + item.zIndex,
                    transformOrigin: 'top left',
                  }}
                >
                  <img
                    src={asset.url}
                    alt={item.name}
                    draggable={false}
                    className="pixel-img"
                    style={{
                      display: 'block',
                      transform: `scale(${item.flipX ? -item.scale : item.scale}, ${
                        item.flipY ? -item.scale : item.scale
                      })`,
                      transformOrigin: 'top left',
                      // Scale sprite proportional to game viewport width
                      zoom: viewportRef.current
                        ? viewportRef.current.clientWidth / activeScene.width
                        : 2.2,
                    }}
                  />
                </div>
              );
            })}

            {showGrid && (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  backgroundImage:
                    'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
                  backgroundSize: '5% 8.88%',
                  zIndex: 999,
                }}
              />
            )}
          </div>
        </div>

        {/* Right: Inspector & Layers Stack */}
        <aside
          style={{
            borderLeft: '2px solid #2c3158',
            background: '#121426',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          <div style={{ padding: 12, borderBottom: '2px solid #2c3158' }}>
            <div className="pixel-label" style={{ marginBottom: 8 }}>
              PROPIEDADES DEL ELEMENTO
            </div>
            {selectedItem ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input
                  className="pixel-input"
                  style={{ padding: '4px 6px', fontSize: 12 }}
                  value={selectedItem.name}
                  onChange={(e) => updateItem(selectedItem.id, { name: e.target.value })}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <div>
                    <label className="pixel-label">X (PX)</label>
                    <input
                      type="number"
                      className="pixel-input"
                      style={{ padding: '4px 6px' }}
                      value={selectedItem.x}
                      onChange={(e) => updateItem(selectedItem.id, { x: Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="pixel-label">Y (PX)</label>
                    <input
                      type="number"
                      className="pixel-input"
                      style={{ padding: '4px 6px' }}
                      value={selectedItem.y}
                      onChange={(e) => updateItem(selectedItem.id, { y: Number(e.target.value) })}
                    />
                  </div>
                </div>

                <div>
                  <label className="pixel-label">
                    ESCALA: {selectedItem.scale.toFixed(2)}x
                  </label>
                  <input
                    type="range"
                    min="0.25"
                    max="4"
                    step="0.05"
                    value={selectedItem.scale}
                    onChange={(e) => updateItem(selectedItem.id, { scale: Number(e.target.value) })}
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label className="pixel-label">
                    OPACIDAD: {Math.round(selectedItem.opacity * 100)}%
                  </label>
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={selectedItem.opacity}
                    onChange={(e) =>
                      updateItem(selectedItem.id, { opacity: Number(e.target.value) })
                    }
                    style={{ width: '100%' }}
                  />
                </div>

                <div>
                  <label className="pixel-label">CAPA</label>
                  <select
                    className="pixel-select"
                    style={{ padding: '4px 6px', fontSize: 12 }}
                    value={selectedItem.layer}
                    onChange={(e) =>
                      updateItem(selectedItem.id, { layer: e.target.value as SceneLayerName })
                    }
                  >
                    {(Object.keys(LAYER_META) as SceneLayerName[]).map((l) => (
                      <option key={l} value={l}>
                        {LAYER_META[l].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  <button
                    className={`pixel-btn pixel-btn-sm ${selectedItem.flipX ? 'pixel-btn-cyan' : ''}`}
                    onClick={() => updateItem(selectedItem.id, { flipX: !selectedItem.flipX })}
                    title="Voltear horizontal"
                  >
                    <FlipHorizontal size={12} /> H
                  </button>
                  <button
                    className={`pixel-btn pixel-btn-sm ${selectedItem.flipY ? 'pixel-btn-cyan' : ''}`}
                    onClick={() => updateItem(selectedItem.id, { flipY: !selectedItem.flipY })}
                    title="Voltear vertical"
                  >
                    <FlipVertical size={12} /> V
                  </button>
                  <button
                    className="pixel-btn pixel-btn-sm"
                    onClick={() => updateItem(selectedItem.id, { zIndex: selectedItem.zIndex + 1 })}
                    title="Subir orden"
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    className="pixel-btn pixel-btn-sm"
                    onClick={() =>
                      updateItem(selectedItem.id, { zIndex: Math.max(0, selectedItem.zIndex - 1) })
                    }
                    title="Bajar orden"
                  >
                    <ArrowDown size={12} />
                  </button>
                  <button
                    className="pixel-btn pixel-btn-sm pixel-btn-gold"
                    onClick={() => duplicateItem(selectedItem)}
                    title="Duplicar"
                  >
                    <Copy size={12} />
                  </button>
                  <button
                    className="pixel-btn pixel-btn-sm pixel-btn-danger"
                    onClick={() => deleteItem(selectedItem.id)}
                    title="Eliminar"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ fontSize: 11, color: '#9da4d4' }}>
                Haz clic en un sprite en la cámara o en la lista de capas para editarlo.
              </div>
            )}
          </div>

          <div style={{ padding: '8px 12px 4px' }} className="pixel-label">
            CAPAS DE LA ESCENA ({activeScene.items.length})
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '4px 10px 10px', display: 'flex', flexDirection: 'column', gap: 5 }}>
            {[...sortedItems].reverse().map((it) => (
              <div
                key={it.id}
                onClick={() => setSelectedItemId(it.id)}
                className="pixel-panel-dark"
                style={{
                  padding: '6px 8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 6,
                  cursor: 'pointer',
                  borderColor: it.id === selectedItemId ? '#ffd166' : '#2c3158',
                  fontSize: 11,
                }}
              >
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ color: '#fff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {it.name}
                  </div>
                  <div style={{ fontSize: 9, color: '#7dd3fc' }}>{LAYER_META[it.layer].label}</div>
                </div>
                <button
                  className="pixel-btn pixel-btn-sm"
                  style={{ padding: '2px 5px' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    updateItem(it.id, { visible: !it.visible });
                  }}
                >
                  {it.visible ? <Eye size={11} /> : <EyeOff size={11} color="#ff5d8f" />}
                </button>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
};
