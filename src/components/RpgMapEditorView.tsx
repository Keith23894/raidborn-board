import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Eraser,
  Grid,
  PaintBucket,
  Paintbrush,
  Plus,
  Save,
  Tag,
  Trash2,
} from 'lucide-react';
import type { RpgMapCell, RpgPrototypeMap } from '../types/board';
import { createStarterRpgMap, getRpgTiles, type RpgTileDef } from '../utils/rpgTiles';
import { retroSfx } from '../utils/retroSfx';

type RpgTool = 'paint' | 'fill' | 'label' | 'erase';

const MAP_SIZES = [
  { label: '16×12 (Compacto)', cols: 16, rows: 12 },
  { label: '20×13 (Aldea)', cols: 20, rows: 13 },
  { label: '28×18 (Grande)', cols: 28, rows: 18 },
];

interface RpgMapEditorViewProps {
  maps: RpgPrototypeMap[];
  onChangeMaps: (next: RpgPrototypeMap[]) => void;
  onSaveSnapshotToGallery: (dataUrl: string, title: string) => void;
  onNotify: (msg: string) => void;
}

export const RpgMapEditorView: React.FC<RpgMapEditorViewProps> = ({
  maps,
  onChangeMaps,
  onSaveSnapshotToGallery,
  onNotify,
}) => {
  const tiles = useMemo(() => getRpgTiles(), []);
  const tileById = useMemo(() => new Map(tiles.map((t) => [t.id, t])), [tiles]);

  const effectiveMaps = maps.length > 0 ? maps : [createStarterRpgMap()];
  const [activeMapId, setActiveMapId] = useState(effectiveMaps[0].id);
  const activeMap =
    effectiveMaps.find((m) => m.id === activeMapId) || effectiveMaps[0];

  const [tool, setTool] = useState<RpgTool>('paint');
  const [selectedTileId, setSelectedTileId] = useState<string>('house');
  const [showGrid, setShowGrid] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [tileSizePx, setTileSizePx] = useState<32 | 44 | 56>(44);

  const [hoveredCoord, setHoveredCoord] = useState<string | null>(null);
  const [selectedCoord, setSelectedCoord] = useState<string | null>('5,1');
  const isPaintingRef = useRef(false);

  const selectedTile: RpgTileDef = tileById.get(selectedTileId) || tiles[0];

  const commitActiveMap = (updater: (m: RpgPrototypeMap) => RpgPrototypeMap) => {
    const base = maps.length > 0 ? maps : effectiveMaps;
    const next = base.map((m) =>
      m.id === activeMap.id
        ? { ...updater(m), updatedAt: new Date().toISOString() }
        : m
    );
    onChangeMaps(next);
  };

  const getCell = (map: RpgPrototypeMap, x: number, y: number): RpgMapCell => {
    return map.cells[`${x},${y}`] || { ground: 'grass' };
  };

  const applyToolAt = (x: number, y: number, isInitialClick: boolean) => {
    const key = `${x},${y}`;

    if (tool === 'label') {
      if (isInitialClick) {
        setSelectedCoord(key);
        retroSfx.click();
      }
      return;
    }

    if (tool === 'erase') {
      commitActiveMap((m) => {
        const curr = getCell(m, x, y);
        const nextCells = { ...m.cells };
        if (curr.object || curr.label || curr.note) {
          nextCells[key] = { ground: curr.ground };
        } else {
          nextCells[key] = { ground: 'grass' };
        }
        return { ...m, cells: nextCells };
      });
      if (isInitialClick) retroSfx.delete();
      return;
    }

    if (tool === 'fill') {
      if (!isInitialClick || selectedTile.layer !== 'ground') {
        if (isInitialClick && selectedTile.layer !== 'ground') {
          onNotify('El bote de relleno funciona con baldosas de Suelo.');
        }
        return;
      }
      commitActiveMap((m) => {
        const targetGround = getCell(m, x, y).ground;
        if (targetGround === selectedTile.id) return m;
        const nextCells = { ...m.cells };
        const stack: [number, number][] = [[x, y]];
        const visited = new Set<string>();
        while (stack.length > 0) {
          const [cx, cy] = stack.pop()!;
          const ck = `${cx},${cy}`;
          if (visited.has(ck)) continue;
          visited.add(ck);
          const cur = nextCells[ck] || { ground: 'grass' };
          if (cur.ground !== targetGround) continue;
          nextCells[ck] = { ...cur, ground: selectedTile.id };
          if (cx > 0) stack.push([cx - 1, cy]);
          if (cx < m.cols - 1) stack.push([cx + 1, cy]);
          if (cy > 0) stack.push([cx, cy - 1]);
          if (cy < m.rows - 1) stack.push([cx, cy + 1]);
        }
        return { ...m, cells: nextCells };
      });
      retroSfx.add();
      return;
    }

    // Paint tool
    commitActiveMap((m) => {
      const curr = getCell(m, x, y);
      const nextCells = { ...m.cells };
      if (selectedTile.layer === 'ground') {
        nextCells[key] = { ...curr, ground: selectedTile.id };
      } else {
        nextCells[key] = { ...curr, object: selectedTile.id };
      }
      return { ...m, cells: nextCells };
    });
    if (isInitialClick) {
      setSelectedCoord(key);
      retroSfx.click();
    }
  };

  const handleCreateNewMap = () => {
    const cols = 20;
    const rows = 13;
    const cells: Record<string, RpgMapCell> = {};
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        cells[`${x},${y}`] = { ground: 'grass' };
      }
    }
    const created: RpgPrototypeMap = {
      id: `rpg-map-${Date.now()}`,
      name: `Prototipo RPG ${effectiveMaps.length + 1}`,
      cols,
      rows,
      cells,
      updatedAt: new Date().toISOString(),
    };
    onChangeMaps([...effectiveMaps, created]);
    setActiveMapId(created.id);
    setSelectedCoord(null);
    retroSfx.add();
    onNotify('Nuevo mapa prototipo RPG 3/4 creado');
  };

  const handleResizeMap = (cols: number, rows: number) => {
    commitActiveMap((m) => {
      const nextCells: Record<string, RpgMapCell> = {};
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const k = `${x},${y}`;
          nextCells[k] = m.cells[k] || { ground: 'grass' };
        }
      }
      return { ...m, cols, rows, cells: nextCells };
    });
    retroSfx.click();
  };

  const handleClearMap = () => {
    commitActiveMap((m) => {
      const nextCells: Record<string, RpgMapCell> = {};
      for (let y = 0; y < m.rows; y++) {
        for (let x = 0; x < m.cols; x++) {
          nextCells[`${x},${y}`] = { ground: 'grass' };
        }
      }
      return { ...m, cells: nextCells };
    });
    retroSfx.delete();
    onNotify('Mapa limpiado a pasto base');
  };

  const handleExportPng = async (saveToGallery: boolean) => {
    const scaleTile = 48;
    const canvas = document.createElement('canvas');
    canvas.width = activeMap.cols * scaleTile;
    canvas.height = activeMap.rows * scaleTile;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const loadedImgs = new Map<string, HTMLImageElement>();
    await Promise.all(
      tiles.map(
        (t) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.onload = () => {
              loadedImgs.set(t.id, img);
              resolve();
            };
            img.onerror = () => resolve();
            img.src = t.url;
          })
      )
    );

    for (let y = 0; y < activeMap.rows; y++) {
      for (let x = 0; x < activeMap.cols; x++) {
        const cell = getCell(activeMap, x, y);
        const gImg = loadedImgs.get(cell.ground);
        if (gImg) ctx.drawImage(gImg, x * scaleTile, y * scaleTile, scaleTile, scaleTile);
        if (cell.object) {
          const oImg = loadedImgs.get(cell.object);
          if (oImg) ctx.drawImage(oImg, x * scaleTile, y * scaleTile, scaleTile, scaleTile);
        }
      }
    }

    if (showLabels) {
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      for (let y = 0; y < activeMap.rows; y++) {
        for (let x = 0; x < activeMap.cols; x++) {
          const cell = getCell(activeMap, x, y);
          if (!cell.label) continue;
          const cx = x * scaleTile + scaleTile / 2;
          const cy = Math.max(16, y * scaleTile - 4);
          const tw = ctx.measureText(cell.label).width + 10;
          ctx.fillStyle = 'rgba(11,12,24,0.88)';
          ctx.fillRect(cx - tw / 2, cy - 12, tw, 16);
          ctx.strokeStyle = '#ffd166';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(cx - tw / 2, cy - 12, tw, 16);
          ctx.fillStyle = '#fff3d1';
          ctx.fillText(cell.label, cx, cy);
        }
      }
    }

    const dataUrl = canvas.toDataURL('image/png');
    if (saveToGallery) {
      onSaveSnapshotToGallery(dataUrl, `RPG 3/4: ${activeMap.name}`);
      retroSfx.exportOk();
      onNotify('Prototipo RPG 3/4 guardado en la Galería compartida');
    } else {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${activeMap.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
      a.click();
      retroSfx.exportOk();
      onNotify('Imagen PNG del prototipo RPG 3/4 descargada');
    }
  };

  const categories: RpgTileDef['category'][] = [
    'Suelo',
    'Estructuras 3/4',
    'Naturaleza / Recursos',
    'Personajes / Jefes',
  ];

  const selectedCell = selectedCoord ? activeMap.cells[selectedCoord] || { ground: 'grass' } : null;
  const hoveredCell = hoveredCoord ? activeMap.cells[hoveredCoord] || { ground: 'grass' } : null;

  const updateSelectedCell = (patch: Partial<RpgMapCell>) => {
    if (!selectedCoord) return;
    commitActiveMap((m) => ({
      ...m,
      cells: {
        ...m.cells,
        [selectedCoord]: {
          ...(m.cells[selectedCoord] || { ground: 'grass' }),
          ...patch,
        },
      },
    }));
  };

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}
      onMouseUp={() => {
        isPaintingRef.current = false;
      }}
    >
      {/* Top Editor Bar */}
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
        {/* 4 Dedicated Tools */}
        <div className="pixel-panel-dark" style={{ display: 'flex', gap: 4, padding: 3 }}>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'paint' ? 'pixel-btn-cyan' : ''}`}
            onClick={() => setTool('paint')}
            title="Pintar baldosas o colocar casas/objetos (puedes arrastrar)"
          >
            <Paintbrush size={13} /> PINTAR
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'fill' ? 'pixel-btn-green' : ''}`}
            onClick={() => setTool('fill')}
            title="Rellenar una zona completa con un suelo"
          >
            <PaintBucket size={13} /> RELLENAR
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'label' ? 'pixel-btn-gold' : ''}`}
            onClick={() => setTool('label')}
            title="Hacer clic en una casa o baldosa para ponerle nombre / qué es"
          >
            <Tag size={13} /> ETIQUETAR
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'erase' ? 'pixel-btn-danger' : ''}`}
            onClick={() => setTool('erase')}
            title="Borrar objeto o limpiar casilla"
          >
            <Eraser size={13} /> BORRAR
          </button>
        </div>

        <select
          className="pixel-select"
          style={{ width: 205, padding: '5px 8px', fontSize: 12 }}
          value={activeMap.id}
          onChange={(e) => {
            setActiveMapId(e.target.value);
            setSelectedCoord(null);
          }}
        >
          {effectiveMaps.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.cols}×{m.rows})
            </option>
          ))}
        </select>

        <input
          className="pixel-input"
          style={{ width: 170, padding: '5px 8px', fontSize: 12 }}
          value={activeMap.name}
          onChange={(e) => commitActiveMap((m) => ({ ...m, name: e.target.value }))}
          title="Renombrar mapa RPG"
        />

        <button className="pixel-btn pixel-btn-sm pixel-btn-cyan" onClick={handleCreateNewMap}>
          <Plus size={12} /> NUEVO
        </button>

        <select
          className="pixel-select"
          style={{ width: 145, padding: '5px 6px', fontSize: 11 }}
          value={`${activeMap.cols}x${activeMap.rows}`}
          onChange={(e) => {
            const [c, r] = e.target.value.split('x').map(Number);
            handleResizeMap(c, r);
          }}
        >
          {MAP_SIZES.map((s) => (
            <option key={s.label} value={`${s.cols}x${s.rows}`}>
              {s.label}
            </option>
          ))}
        </select>

        <button
          className={`pixel-btn pixel-btn-sm ${showGrid ? 'pixel-btn-purple' : ''}`}
          onClick={() => setShowGrid((g) => !g)}
        >
          <Grid size={12} /> GRILLA
        </button>

        <button
          className={`pixel-btn pixel-btn-sm ${showLabels ? 'pixel-btn-gold' : ''}`}
          onClick={() => setShowLabels((v) => !v)}
        >
          <Tag size={12} /> ETIQUETAS
        </button>

        <div style={{ display: 'flex', gap: 3 }}>
          {([32, 44, 56] as const).map((sz) => (
            <button
              key={sz}
              className={`pixel-btn pixel-btn-sm ${tileSizePx === sz ? 'pixel-btn-cyan' : ''}`}
              style={{ padding: '3px 6px', fontSize: 10 }}
              onClick={() => setTileSizePx(sz)}
              title={`Tamaño baldosa ${sz}px`}
            >
              {sz === 32 ? 'S' : sz === 44 ? 'M' : 'L'}
            </button>
          ))}
        </div>

        <button
          className="pixel-btn pixel-btn-sm pixel-btn-danger"
          onClick={handleClearMap}
          title="Limpiar todo el mapa a pasto"
        >
          <Trash2 size={12} />
        </button>

        <div style={{ marginLeft: 'auto', display: 'flex', gap: 5 }}>
          <button
            className="pixel-btn pixel-btn-sm pixel-btn-green"
            onClick={() => handleExportPng(true)}
          >
            <Save size={12} /> A GALERÍA
          </button>
          <button
            className="pixel-btn pixel-btn-sm pixel-btn-pink"
            onClick={() => handleExportPng(false)}
          >
            <Camera size={12} /> PNG
          </button>
        </div>
      </div>

      {/* Main Split: Left Tile Palette + Tile Inspector | Right Interactive RPG 3/4 Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', flex: 1, minHeight: 0 }}>
        {/* Left Sidebar */}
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
          {/* Active Tile Info Banner */}
          <div
            className="pixel-panel"
            style={{
              padding: 9,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              borderColor: '#00f5d4',
            }}
          >
            <img
              src={selectedTile.url}
              alt={selectedTile.name}
              className="pixel-img"
              style={{
                width: 42,
                height: 42,
                border: '2px solid #3a3f6b',
                background: '#0b0c18',
                flexShrink: 0,
              }}
            />
            <div>
              <div style={{ fontFamily: 'var(--font-retro)', fontSize: 11, color: '#00f5d4' }}>
                {selectedTile.name}
              </div>
              <div style={{ fontSize: 10, color: '#9da4d4' }}>
                Capa: <strong>{selectedTile.layer === 'ground' ? 'Suelo (Baldosa)' : 'Encima (Casa / Objeto)'}</strong>
              </div>
              <div style={{ fontSize: 10, color: '#cbd5e1' }}>{selectedTile.description}</div>
            </div>
          </div>

          {/* Categorized Tile Palette */}
          {categories.map((cat) => (
            <div key={cat} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div className="pixel-label">{cat}</div>
              <div
                className="pixel-panel-dark"
                style={{
                  padding: 5,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(4, 1fr)',
                  gap: 4,
                }}
              >
                {tiles
                  .filter((t) => t.category === cat)
                  .map((t) => {
                    const active = selectedTileId === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        title={`${t.name} — ${t.description}`}
                        onClick={() => {
                          setSelectedTileId(t.id);
                          if (tool === 'erase' || tool === 'label') setTool('paint');
                          retroSfx.click();
                        }}
                        style={{
                          background: active ? '#133a3d' : '#161930',
                          border: active ? '2px solid #00f5d4' : '1px solid #30365e',
                          padding: '4px 2px',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 3,
                          color: active ? '#00f5d4' : '#cbd5e1',
                        }}
                      >
                        <img
                          src={t.url}
                          alt={t.name}
                          className="pixel-img"
                          style={{ width: 32, height: 32, objectFit: 'contain' }}
                        />
                        <span
                          style={{
                            fontSize: 8,
                            maxWidth: '100%',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {t.shortLabel}
                        </span>
                      </button>
                    );
                  })}
              </div>
            </div>
          ))}

          {/* Selected Tile Label / Description Editor ("diga qué es: casa, tile, etc.") */}
          <div
            className="pixel-panel"
            style={{
              padding: 10,
              borderColor: '#ffd166',
              display: 'flex',
              flexDirection: 'column',
              gap: 7,
            }}
          >
            <div className="pixel-title" style={{ fontSize: 10, color: '#ffd166' }}>
              🏷 QUÉ ES ESTA CASILLA {selectedCoord ? `(${selectedCoord})` : ''}
            </div>
            {selectedCoord && selectedCell ? (
              <>
                <div style={{ fontSize: 11, color: '#dbe2ff', lineHeight: 1.4 }}>
                  Suelo: <strong style={{ color: '#7bf1a8' }}>{tileById.get(selectedCell.ground)?.name || selectedCell.ground}</strong>
                  <br />
                  Encima:{' '}
                  <strong style={{ color: '#00f5d4' }}>
                    {selectedCell.object
                      ? tileById.get(selectedCell.object)?.name || selectedCell.object
                      : 'Ninguno (solo baldosa)'}
                  </strong>
                </div>
                <div>
                  <label className="pixel-label" style={{ display: 'block', marginBottom: 3 }}>
                    ETIQUETA VISIBLE EN EL MAPA
                  </label>
                  <input
                    className="pixel-input"
                    style={{ padding: '5px 7px', fontSize: 12 }}
                    value={selectedCell.label || ''}
                    onChange={(e) => updateSelectedCell({ label: e.target.value })}
                    placeholder="Ej: Casa Herrero, Mina de Hierro, Puente..."
                  />
                </div>
                <div>
                  <label className="pixel-label" style={{ display: 'block', marginBottom: 3 }}>
                    NOTA / IDEA DE ESTA CASILLA
                  </label>
                  <textarea
                    className="pixel-textarea"
                    rows={2}
                    style={{ padding: '5px 7px', fontSize: 11 }}
                    value={selectedCell.note || ''}
                    onChange={(e) => updateSelectedCell({ note: e.target.value })}
                    placeholder="Ej: Aquí entra el jugador a mejorar armas con oro..."
                  />
                </div>
              </>
            ) : (
              <div style={{ fontSize: 11, color: '#9da4d4' }}>
                Usa <strong>🏷 ETIQUETAR</strong> (o haz clic derecho en cualquier baldosa) para nombrar una casa, camino o zona.
              </div>
            )}
          </div>
        </aside>

        {/* Right Interactive RPG 3/4 Grid Canvas */}
        <div
          style={{
            flex: 1,
            background: '#090b17',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            position: 'relative',
          }}
        >
          <div
            style={{
              flex: 1,
              overflow: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 28,
            }}
            onMouseLeave={() => {
              isPaintingRef.current = false;
              setHoveredCoord(null);
            }}
          >
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${activeMap.cols}, ${tileSizePx}px)`,
                gridTemplateRows: `repeat(${activeMap.rows}, ${tileSizePx}px)`,
                border: '4px solid #3a3f6b',
                boxShadow: '0 0 0 2px #070811, 8px 8px 0 rgba(0,0,0,0.75)',
                userSelect: 'none',
                position: 'relative',
                background: '#1a2e22',
              }}
            >
              {Array.from({ length: activeMap.rows }).map((_, y) =>
                Array.from({ length: activeMap.cols }).map((__, x) => {
                  const key = `${x},${y}`;
                  const cell = getCell(activeMap, x, y);
                  const groundDef = tileById.get(cell.ground);
                  const objDef = cell.object ? tileById.get(cell.object) : undefined;
                  const isSelected = selectedCoord === key;
                  const isHovered = hoveredCoord === key;

                  return (
                    <div
                      key={key}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        if (e.button === 2) {
                          setSelectedCoord(key);
                          setTool('label');
                          retroSfx.click();
                          return;
                        }
                        isPaintingRef.current = true;
                        applyToolAt(x, y, true);
                      }}
                      onContextMenu={(e) => e.preventDefault()}
                      onMouseEnter={() => {
                        setHoveredCoord(key);
                        if (isPaintingRef.current && (tool === 'paint' || tool === 'erase')) {
                          applyToolAt(x, y, false);
                        }
                      }}
                      style={{
                        width: tileSizePx,
                        height: tileSizePx,
                        position: 'relative',
                        cursor:
                          tool === 'erase'
                            ? 'not-allowed'
                            : tool === 'label'
                              ? 'help'
                              : 'crosshair',
                        outline: isSelected
                          ? '2px solid #ffd166'
                          : isHovered
                            ? '2px solid rgba(0,245,212,0.85)'
                            : showGrid
                              ? '1px solid rgba(255,255,255,0.08)'
                              : 'none',
                        outlineOffset: -1,
                        zIndex: isSelected ? 5 : isHovered ? 4 : 1,
                      }}
                    >
                      {groundDef && (
                        <img
                          src={groundDef.url}
                          alt={groundDef.name}
                          draggable={false}
                          className="pixel-img"
                          style={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            display: 'block',
                          }}
                        />
                      )}
                      {objDef && (
                        <img
                          src={objDef.url}
                          alt={objDef.name}
                          draggable={false}
                          className="pixel-img"
                          style={{
                            position: 'absolute',
                            inset: 0,
                            width: '100%',
                            height: '100%',
                            display: 'block',
                            pointerEvents: 'none',
                          }}
                        />
                      )}
                      {showLabels && cell.label && (
                        <div
                          style={{
                            position: 'absolute',
                            left: '50%',
                            top: -12,
                            transform: 'translateX(-50%)',
                            background: 'rgba(11, 13, 25, 0.92)',
                            border: '1.5px solid #ffd166',
                            color: '#fff3d1',
                            padding: '1px 5px',
                            fontFamily: 'var(--font-retro)',
                            fontSize: 9,
                            whiteSpace: 'nowrap',
                            pointerEvents: 'none',
                            zIndex: 20,
                            boxShadow: '2px 2px 0 rgba(0,0,0,0.75)',
                          }}
                        >
                          {cell.label}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Live Bottom Tile Readout Bar ("diga qué es: casa, tile, etc.") */}
          <div
            style={{
              padding: '7px 14px',
              background: '#121426',
              borderTop: '2px solid #2c3158',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              fontSize: 12,
              flexWrap: 'wrap',
            }}
          >
            {hoveredCoord && hoveredCell ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <span className="tag-chip" style={{ color: '#00f5d4' }}>
                  CASILLA ({hoveredCoord})
                </span>
                <span>
                  Baldosa:{' '}
                  <strong style={{ color: '#7bf1a8' }}>
                    {tileById.get(hoveredCell.ground)?.name || hoveredCell.ground}
                  </strong>
                </span>
                <span>
                  Objeto:{' '}
                  <strong style={{ color: '#ffd166' }}>
                    {hoveredCell.object
                      ? tileById.get(hoveredCell.object)?.name || hoveredCell.object
                      : 'Ninguno'}
                  </strong>
                </span>
                {hoveredCell.label && (
                  <span style={{ color: '#ff5d8f', fontFamily: 'var(--font-retro)', fontSize: 11 }}>
                    🏷 "{hoveredCell.label}"
                  </span>
                )}
              </div>
            ) : (
              <span style={{ color: '#9da4d4' }}>
                Pasa el mouse sobre el mapa para ver qué es cada baldosa o casa • Clic derecho en cualquier casilla para etiquetarla rápido.
              </span>
            )}
            <span style={{ fontSize: 10, color: '#9da4d4', fontFamily: 'var(--font-retro)' }}>
              PROTOTIPO RPG TOP-DOWN 3/4 ({activeMap.cols}×{activeMap.rows})
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
