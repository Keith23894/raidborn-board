import React, { useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  ArrowRight,
  Camera,
  Circle,
  Hand,
  Plus,
  RectangleHorizontal,
  Save,
  Square,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  BLUEPRINT_ROLE_META,
  type BlueprintArrow,
  type BlueprintCallout,
  type BlueprintSectionRole,
  type BlueprintShape,
  type LevelBlueprint,
} from '../types/board';
import { getGamePixelArtPack } from '../utils/pixelSprites';
import { SpritePicker } from './SpritePicker';
import { retroSfx } from '../utils/retroSfx';

type BlueprintTool = 'select' | 'rect' | 'rounded' | 'circle' | 'arrow' | 'callout' | 'delete';

const WORLD_TYPES = [
  'Aldea',
  'Fortaleza',
  'Campamento',
  'Mazmorra / Cueva',
  'Arena de Jefe',
  'Mundo Abierto',
];

export function createStarterBlueprint(): LevelBlueprint {
  const now = new Date().toISOString();
  return {
    id: 'bp-aldea-1',
    name: 'Plano Aldea — Plaza y Muelle',
    worldType: 'Aldea',
    width: 920,
    height: 640,
    shapes: [
      {
        id: 'sh-outer',
        kind: 'rect',
        x: 100,
        y: 36,
        w: 720,
        h: 568,
        role: 'aldea',
        label: 'PERÍMETRO DE LA ALDEA',
        description: 'Límite principal de la zona segura de la aldea.',
        dashed: true,
      },
      {
        id: 'sh-plaza',
        kind: 'circle',
        x: 325,
        y: 165,
        w: 250,
        h: 250,
        role: 'plaza',
        label: 'Plaza',
        description: 'Zona circular central donde se reúnen los jugadores y NPCs.',
      },
      {
        id: 'sh-fountain',
        kind: 'circle',
        x: 420,
        y: 260,
        w: 60,
        h: 60,
        role: 'agua',
        label: 'Fuente',
        description: 'Fuente central de piedra.',
      },
      {
        id: 'sh-north-stall',
        kind: 'rounded',
        x: 405,
        y: 185,
        w: 90,
        h: 52,
        role: 'casa',
        label: 'Gremio',
        description: 'Tablón de misiones y encargos.',
      },
      {
        id: 'sh-west-stall',
        kind: 'rounded',
        x: 342,
        y: 250,
        w: 58,
        h: 82,
        role: 'casa',
        label: 'Herrería',
        description: 'Forja de armas con hierro, carbón y oro.',
      },
      {
        id: 'sh-east-stall',
        kind: 'rounded',
        x: 500,
        y: 250,
        w: 58,
        h: 82,
        role: 'casa',
        label: 'Mercado',
        description: 'Mercader de pociones y suministros.',
      },
      {
        id: 'sh-south-stall',
        kind: 'rounded',
        x: 405,
        y: 340,
        w: 90,
        h: 52,
        role: 'casa',
        label: 'Taberna',
        description: 'Entrada principal con puerta al sur.',
      },
      {
        id: 'sh-pescador',
        kind: 'rect',
        x: 145,
        y: 465,
        w: 175,
        h: 100,
        role: 'casa',
        label: 'Casa Pescador',
        description: 'Cabaña junto al río / acceso a misiones de agua.',
        pixelArtId: 'pack-house',
      },
      {
        id: 'sh-fortaleza',
        kind: 'rect',
        x: 625,
        y: 415,
        w: 155,
        h: 155,
        role: 'fortaleza',
        label: 'Cuartel / Fortaleza',
        description: 'Torre de guardia y almacén defensivo.',
        pixelArtId: 'pack-shield',
      },
    ],
    arrows: [
      {
        id: 'ar-north',
        x1: 450,
        y1: 165,
        x2: 450,
        y2: 75,
        label: 'Camino Norte (a Mina)',
        color: '#7dd3fc',
        withArrowHead: true,
      },
      {
        id: 'ar-west-entry',
        x1: 24,
        y1: 300,
        x2: 96,
        y2: 300,
        label: 'Entrada Oeste',
        color: '#00f5d4',
        withArrowHead: true,
      },
    ],
    callouts: [
      {
        id: 'co-plaza',
        anchorX: 350,
        anchorY: 205,
        labelX: 215,
        labelY: 135,
        text: 'Plaza Central',
        sublabel: 'Aldea · Punto de reunión',
        color: '#00f5d4',
      },
      {
        id: 'co-pescador',
        anchorX: 325,
        anchorY: 520,
        labelX: 465,
        labelY: 495,
        text: 'Casa pescador',
        sublabel: 'NPC · Encargos del río',
        color: '#ffd166',
      },
    ],
    updatedAt: now,
  };
}

interface BlueprintArchitectViewProps {
  blueprints: LevelBlueprint[];
  onChangeBlueprints: (next: LevelBlueprint[]) => void;
  onSaveSnapshotToGallery: (dataUrl: string, title: string) => void;
  onNotify: (msg: string) => void;
}

export const BlueprintArchitectView: React.FC<BlueprintArchitectViewProps> = ({
  blueprints,
  onChangeBlueprints,
  onSaveSnapshotToGallery,
  onNotify,
}) => {
  const pixelPack = useMemo(() => getGamePixelArtPack(), []);
  const pixelById = useMemo(() => new Map(pixelPack.map((p) => [p.id, p])), [pixelPack]);

  const list = blueprints.length > 0 ? blueprints : [createStarterBlueprint()];
  const [activeId, setActiveId] = useState(list[0].id);
  const active = list.find((b) => b.id === activeId) || list[0];

  const [tool, setTool] = useState<BlueprintTool>('select');
  const [draftRole, setDraftRole] = useState<BlueprintSectionRole>('casa');
  const [draftLabel, setDraftLabel] = useState('');
  const [draftSublabel, setDraftSublabel] = useState('');
  const [draftDashed, setDraftDashed] = useState(false);

  const [selectedRef, setSelectedRef] = useState<{
    type: 'shape' | 'arrow' | 'callout';
    id: string;
  } | null>({ type: 'shape', id: active.shapes[1]?.id || '' });

  const [drawPreview, setDrawPreview] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  const dragActionRef = useRef<
    | null
    | {
        mode: 'move-shape';
        id: string;
        startX: number;
        startY: number;
        origX: number;
        origY: number;
      }
    | {
        mode: 'resize-shape';
        id: string;
        startX: number;
        startY: number;
        origW: number;
        origH: number;
      }
    | {
        mode: 'move-callout-label' | 'move-callout-anchor';
        id: string;
        startX: number;
        startY: number;
        origX: number;
        origY: number;
      }
    | {
        mode: 'draw';
        startX: number;
        startY: number;
      }
  >(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  const commitActive = (updater: (bp: LevelBlueprint) => LevelBlueprint) => {
    const base = blueprints.length > 0 ? blueprints : list;
    onChangeBlueprints(
      base.map((b) =>
        b.id === active.id ? { ...updater(b), updatedAt: new Date().toISOString() } : b
      )
    );
  };

  const snap = (v: number) => Math.round(v / 10) * 10;

  const clientToSvg = (e: React.MouseEvent): { x: number; y: number } => {
    if (!svgRef.current) return { x: 0, y: 0 };
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = active.width / rect.width;
    const scaleY = active.height / rect.height;
    return {
      x: snap((e.clientX - rect.left) * scaleX),
      y: snap((e.clientY - rect.top) * scaleY),
    };
  };

  const handleSvgMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const pt = clientToSvg(e);

    if (
      tool === 'rect' ||
      tool === 'rounded' ||
      tool === 'circle' ||
      tool === 'arrow' ||
      tool === 'callout'
    ) {
      dragActionRef.current = { mode: 'draw', startX: pt.x, startY: pt.y };
      setDrawPreview({ x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
      return;
    }

    if (tool === 'select') {
      setSelectedRef(null);
    }
  };

  const handleSvgMouseMove = (e: React.MouseEvent) => {
    const action = dragActionRef.current;
    if (!action) return;
    const pt = clientToSvg(e);

    if (action.mode === 'draw') {
      setDrawPreview({ x1: action.startX, y1: action.startY, x2: pt.x, y2: pt.y });
      return;
    }

    if (action.mode === 'move-shape') {
      const dx = pt.x - action.startX;
      const dy = pt.y - action.startY;
      commitActive((bp) => ({
        ...bp,
        shapes: bp.shapes.map((s) =>
          s.id === action.id ? { ...s, x: action.origX + dx, y: action.origY + dy } : s
        ),
      }));
      return;
    }

    if (action.mode === 'resize-shape') {
      const dx = pt.x - action.startX;
      const dy = pt.y - action.startY;
      commitActive((bp) => ({
        ...bp,
        shapes: bp.shapes.map((s) =>
          s.id === action.id
            ? { ...s, w: Math.max(30, action.origW + dx), h: Math.max(30, action.origH + dy) }
            : s
        ),
      }));
      return;
    }

    if (action.mode === 'move-callout-label') {
      const dx = pt.x - action.startX;
      const dy = pt.y - action.startY;
      commitActive((bp) => ({
        ...bp,
        callouts: bp.callouts.map((c) =>
          c.id === action.id ? { ...c, labelX: action.origX + dx, labelY: action.origY + dy } : c
        ),
      }));
      return;
    }

    if (action.mode === 'move-callout-anchor') {
      const dx = pt.x - action.startX;
      const dy = pt.y - action.startY;
      commitActive((bp) => ({
        ...bp,
        callouts: bp.callouts.map((c) =>
          c.id === action.id
            ? { ...c, anchorX: action.origX + dx, anchorY: action.origY + dy }
            : c
        ),
      }));
    }
  };

  const handleSvgMouseUp = () => {
    const action = dragActionRef.current;
    dragActionRef.current = null;

    if (action?.mode === 'draw' && drawPreview) {
      const { x1, y1, x2, y2 } = drawPreview;
      const minX = Math.min(x1, x2);
      const minY = Math.min(y1, y2);
      const rawW = Math.abs(x2 - x1);
      const rawH = Math.abs(y2 - y1);
      const roleMeta = BLUEPRINT_ROLE_META[draftRole];

      if (tool === 'rect' || tool === 'rounded' || tool === 'circle') {
        const w = rawW < 20 ? 120 : rawW;
        const h = rawH < 20 ? (tool === 'circle' ? 120 : 80) : rawH;
        const created: BlueprintShape = {
          id: `sh-${Date.now()}`,
          kind: tool,
          x: rawW < 20 ? x1 - w / 2 : minX,
          y: rawH < 20 ? y1 - h / 2 : minY,
          w,
          h,
          role: draftRole,
          label: draftLabel.trim() || roleMeta.label,
          description: '',
          dashed: draftDashed,
        };
        commitActive((bp) => ({ ...bp, shapes: [...bp.shapes, created] }));
        setSelectedRef({ type: 'shape', id: created.id });
        setDraftLabel('');
        retroSfx.add();
      } else if (tool === 'arrow') {
        const dist = Math.hypot(x2 - x1, y2 - y1);
        const created: BlueprintArrow = {
          id: `ar-${Date.now()}`,
          x1,
          y1,
          x2: dist < 20 ? x1 + 90 : x2,
          y2: dist < 20 ? y1 : y2,
          label: draftLabel.trim() || 'Camino / Acceso',
          color: roleMeta.stroke,
          withArrowHead: true,
        };
        commitActive((bp) => ({ ...bp, arrows: [...bp.arrows, created] }));
        setSelectedRef({ type: 'arrow', id: created.id });
        setDraftLabel('');
        retroSfx.connect();
      } else if (tool === 'callout') {
        const dist = Math.hypot(x2 - x1, y2 - y1);
        const created: BlueprintCallout = {
          id: `co-${Date.now()}`,
          anchorX: x1,
          anchorY: y1,
          labelX: dist < 20 ? x1 + 110 : x2,
          labelY: dist < 20 ? y1 - 45 : y2,
          text: draftLabel.trim() || 'Etiqueta de sección',
          sublabel: draftSublabel.trim() || roleMeta.label,
          color: roleMeta.stroke,
        };
        commitActive((bp) => ({ ...bp, callouts: [...bp.callouts, created] }));
        setSelectedRef({ type: 'callout', id: created.id });
        setDraftLabel('');
        setDraftSublabel('');
        retroSfx.add();
      }
    }

    setDrawPreview(null);
  };

  const handleCreateBlueprint = () => {
    const created: LevelBlueprint = {
      id: `bp-${Date.now()}`,
      name: `Plano ${list.length + 1}`,
      worldType: 'Fortaleza',
      width: 920,
      height: 640,
      shapes: [
        {
          id: `sh-frame-${Date.now()}`,
          kind: 'rect',
          x: 80,
          y: 36,
          w: 760,
          h: 568,
          role: 'fortaleza',
          label: 'PERÍMETRO PRINCIPAL',
          description: 'Zona base del nuevo plano.',
          dashed: true,
        },
      ],
      arrows: [],
      callouts: [],
      updatedAt: new Date().toISOString(),
    };
    onChangeBlueprints([...list, created]);
    setActiveId(created.id);
    setSelectedRef(null);
    retroSfx.add();
    onNotify('Nuevo plano vacío creado');
  };

  const handleExportPng = async (saveToGallery: boolean) => {
    if (!frameRef.current) return;
    try {
      const dataUrl = await toPng(frameRef.current, {
        backgroundColor: '#0b0e1c',
        pixelRatio: 2,
      });
      if (saveToGallery) {
        onSaveSnapshotToGallery(dataUrl, `Plano: ${active.name}`);
        retroSfx.exportOk();
        onNotify('Plano guardado en la Galería compartida');
      } else {
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `${active.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
        a.click();
        retroSfx.exportOk();
        onNotify('Plano arquitectónico PNG descargado');
      }
    } catch {
      onNotify('No se pudo exportar el plano a PNG.');
    }
  };

  const selectedShape =
    selectedRef?.type === 'shape'
      ? active.shapes.find((s) => s.id === selectedRef.id) || null
      : null;
  const selectedArrow =
    selectedRef?.type === 'arrow'
      ? active.arrows.find((a) => a.id === selectedRef.id) || null
      : null;
  const selectedCallout =
    selectedRef?.type === 'callout'
      ? active.callouts.find((c) => c.id === selectedRef.id) || null
      : null;

  const deleteSelected = (type: 'shape' | 'arrow' | 'callout', id: string) => {
    commitActive((bp) => ({
      ...bp,
      shapes: type === 'shape' ? bp.shapes.filter((s) => s.id !== id) : bp.shapes,
      arrows: type === 'arrow' ? bp.arrows.filter((a) => a.id !== id) : bp.arrows,
      callouts: type === 'callout' ? bp.callouts.filter((c) => c.id !== id) : bp.callouts,
    }));
    if (selectedRef?.id === id) setSelectedRef(null);
    retroSfx.delete();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
      {/* Pro CAD / Blockout Toolbar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 7,
          padding: '7px 14px',
          background: '#161930',
          borderBottom: '2px solid #2c3158',
          flexWrap: 'wrap',
        }}
      >
        <div className="pixel-panel-dark" style={{ display: 'flex', gap: 4, padding: 3, flexWrap: 'wrap' }}>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'select' ? 'pixel-btn-cyan' : ''}`}
            onClick={() => setTool('select')}
            title="Mover y redimensionar secciones"
          >
            <Hand size={12} /> MOVER
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'rect' ? 'pixel-btn-green' : ''}`}
            onClick={() => setTool('rect')}
            title="Dibujar rectángulo (casa, edificio, muralla, sección)"
          >
            <Square size={12} /> RECT
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'rounded' ? 'pixel-btn-green' : ''}`}
            onClick={() => setTool('rounded')}
            title="Dibujar sala / puesto redondeado"
          >
            <RectangleHorizontal size={12} /> SALA
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'circle' ? 'pixel-btn-green' : ''}`}
            onClick={() => setTool('circle')}
            title="Dibujar plaza circular, fuente o arena de jefe"
          >
            <Circle size={12} /> CÍRCULO
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'arrow' ? 'pixel-btn-purple' : ''}`}
            onClick={() => setTool('arrow')}
            title="Dibujar camino, entrada o flecha de conexión"
          >
            <ArrowRight size={12} /> FLECHA
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'callout' ? 'pixel-btn-gold' : ''}`}
            onClick={() => setTool('callout')}
            title="Etiquetador con línea de llamada (arrastra desde el punto al cartel)"
          >
            <Tag size={12} /> ETIQUETADOR
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'delete' ? 'pixel-btn-danger' : ''}`}
            onClick={() => setTool('delete')}
            title="Clic en cualquier figura, flecha o etiqueta para borrarla"
          >
            <Trash2 size={12} /> BORRAR
          </button>
        </div>

        <select
          className="pixel-select"
          style={{ width: 195, padding: '5px 7px', fontSize: 11 }}
          value={active.id}
          onChange={(e) => {
            setActiveId(e.target.value);
            setSelectedRef(null);
          }}
        >
          {list.map((b) => (
            <option key={b.id} value={b.id}>
              [{b.worldType}] {b.name}
            </option>
          ))}
        </select>

        <input
          className="pixel-input"
          style={{ width: 165, padding: '5px 7px', fontSize: 11 }}
          value={active.name}
          onChange={(e) => commitActive((bp) => ({ ...bp, name: e.target.value }))}
          title="Nombre del plano"
        />

        <select
          className="pixel-select"
          style={{ width: 130, padding: '5px 6px', fontSize: 11 }}
          value={active.worldType}
          onChange={(e) => commitActive((bp) => ({ ...bp, worldType: e.target.value }))}
          title="Define qué es este plano (Aldea, Fortaleza, Mazmorra...)"
        >
          {WORLD_TYPES.map((wt) => (
            <option key={wt} value={wt}>
              Tipo: {wt}
            </option>
          ))}
        </select>

        <button className="pixel-btn pixel-btn-sm pixel-btn-cyan" onClick={handleCreateBlueprint}>
          <Plus size={12} /> NUEVO PLANO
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

      {/* Main Split: Left Tagging & Properties Sidebar | Right Architectural Blueprint Canvas */}
      <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', flex: 1, minHeight: 0 }}>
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
          {/* Creation Defaults (Role / Label) */}
          <div className="pixel-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="pixel-title" style={{ fontSize: 10, color: '#00f5d4' }}>
              CONFIGURAR NUEVA SECCIÓN / ETIQUETA
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
              {(Object.keys(BLUEPRINT_ROLE_META) as BlueprintSectionRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  className="pixel-btn pixel-btn-sm"
                  style={{
                    fontSize: 9,
                    padding: '4px 5px',
                    justifyContent: 'flex-start',
                    borderColor: draftRole === role ? BLUEPRINT_ROLE_META[role].stroke : '#3a3f6b',
                    color: draftRole === role ? BLUEPRINT_ROLE_META[role].stroke : '#9da4d4',
                  }}
                  onClick={() => setDraftRole(role)}
                >
                  ■ {BLUEPRINT_ROLE_META[role].label}
                </button>
              ))}
            </div>

            <input
              className="pixel-input"
              style={{ padding: '5px 7px', fontSize: 12 }}
              value={draftLabel}
              onChange={(e) => setDraftLabel(e.target.value)}
              placeholder="Etiqueta (ej: Plaza, Casa pescador, Fortaleza...)"
            />

            {tool === 'callout' && (
              <input
                className="pixel-input"
                style={{ padding: '5px 7px', fontSize: 11 }}
                value={draftSublabel}
                onChange={(e) => setDraftSublabel(e.target.value)}
                placeholder="Subtítulo (ej: Aldea · NPC comercio)"
              />
            )}

            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#cbd5e1', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={draftDashed}
                onChange={(e) => setDraftDashed(e.target.checked)}
              />
              Borde punteado (para perímetros o zonas)
            </label>
          </div>

          {/* Inspector for Selected Shape / Callout / Arrow */}
          <div
            className="pixel-panel"
            style={{
              padding: 10,
              borderColor: '#ffd166',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div className="pixel-title" style={{ fontSize: 10, color: '#ffd166' }}>
              🏷 ETIQUETADOR — ELEMENTO SELECCIONADO
            </div>

            {selectedShape && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="pixel-label">SECCIÓN ({selectedShape.kind.toUpperCase()})</span>
                  <button
                    className="pixel-btn pixel-btn-sm pixel-btn-danger"
                    style={{ padding: '2px 6px' }}
                    onClick={() => deleteSelected('shape', selectedShape.id)}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>

                <div>
                  <label className="pixel-label">QUÉ ES (TIPO / COLOR)</label>
                  <select
                    className="pixel-select"
                    style={{ padding: '5px 6px', fontSize: 11 }}
                    value={selectedShape.role}
                    onChange={(e) =>
                      commitActive((bp) => ({
                        ...bp,
                        shapes: bp.shapes.map((s) =>
                          s.id === selectedShape.id
                            ? { ...s, role: e.target.value as BlueprintSectionRole }
                            : s
                        ),
                      }))
                    }
                  >
                    {(Object.keys(BLUEPRINT_ROLE_META) as BlueprintSectionRole[]).map((r) => (
                      <option key={r} value={r}>
                        {BLUEPRINT_ROLE_META[r].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="pixel-label">NOMBRE / ETIQUETA</label>
                  <input
                    className="pixel-input"
                    style={{ padding: '5px 7px', fontSize: 12 }}
                    value={selectedShape.label}
                    onChange={(e) =>
                      commitActive((bp) => ({
                        ...bp,
                        shapes: bp.shapes.map((s) =>
                          s.id === selectedShape.id ? { ...s, label: e.target.value } : s
                        ),
                      }))
                    }
                  />
                </div>

                <div>
                  <label className="pixel-label">DESCRIPCIÓN / NOTA DE DISEÑO</label>
                  <textarea
                    className="pixel-textarea"
                    rows={2}
                    style={{ padding: '5px 7px', fontSize: 11 }}
                    value={selectedShape.description}
                    onChange={(e) =>
                      commitActive((bp) => ({
                        ...bp,
                        shapes: bp.shapes.map((s) =>
                          s.id === selectedShape.id ? { ...s, description: e.target.value } : s
                        ),
                      }))
                    }
                    placeholder="Qué hay dentro, quién vive aquí, eventos..."
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <div>
                    <label className="pixel-label">ANCHO</label>
                    <input
                      type="number"
                      className="pixel-input"
                      style={{ padding: '4px 6px', fontSize: 11 }}
                      value={Math.round(selectedShape.w)}
                      onChange={(e) =>
                        commitActive((bp) => ({
                          ...bp,
                          shapes: bp.shapes.map((s) =>
                            s.id === selectedShape.id ? { ...s, w: Math.max(30, Number(e.target.value)) } : s
                          ),
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="pixel-label">ALTO</label>
                    <input
                      type="number"
                      className="pixel-input"
                      style={{ padding: '4px 6px', fontSize: 11 }}
                      value={Math.round(selectedShape.h)}
                      onChange={(e) =>
                        commitActive((bp) => ({
                          ...bp,
                          shapes: bp.shapes.map((s) =>
                            s.id === selectedShape.id ? { ...s, h: Math.max(30, Number(e.target.value)) } : s
                          ),
                        }))
                      }
                    />
                  </div>
                </div>

                <SpritePicker
                  selectedId={selectedShape.pixelArtId}
                  onSelect={(item) =>
                    commitActive((bp) => ({
                      ...bp,
                      shapes: bp.shapes.map((s) =>
                        s.id === selectedShape.id
                          ? { ...s, pixelArtId: item ? item.id : undefined }
                          : s
                      ),
                    }))
                  }
                  compact
                />
              </>
            )}

            {selectedCallout && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="pixel-label">ETIQUETA CON LÍNEA DE LLAMADA</span>
                  <button
                    className="pixel-btn pixel-btn-sm pixel-btn-danger"
                    style={{ padding: '2px 6px' }}
                    onClick={() => deleteSelected('callout', selectedCallout.id)}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
                <input
                  className="pixel-input"
                  style={{ padding: '5px 7px', fontSize: 12 }}
                  value={selectedCallout.text}
                  onChange={(e) =>
                    commitActive((bp) => ({
                      ...bp,
                      callouts: bp.callouts.map((c) =>
                        c.id === selectedCallout.id ? { ...c, text: e.target.value } : c
                      ),
                    }))
                  }
                  placeholder="Título (ej: Casa pescador)"
                />
                <input
                  className="pixel-input"
                  style={{ padding: '5px 7px', fontSize: 11 }}
                  value={selectedCallout.sublabel || ''}
                  onChange={(e) =>
                    commitActive((bp) => ({
                      ...bp,
                      callouts: bp.callouts.map((c) =>
                        c.id === selectedCallout.id ? { ...c, sublabel: e.target.value } : c
                      ),
                    }))
                  }
                  placeholder="Qué es (ej: Aldea · Fortaleza · NPC)"
                />
                <div style={{ fontSize: 10, color: '#9da4d4' }}>
                  Tip: en modo <strong>MOVER</strong> puedes arrastrar tanto el cartel como el puntito de la punta de la línea.
                </div>
              </>
            )}

            {selectedArrow && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="pixel-label">CAMINO / FLECHA</span>
                  <button
                    className="pixel-btn pixel-btn-sm pixel-btn-danger"
                    style={{ padding: '2px 6px' }}
                    onClick={() => deleteSelected('arrow', selectedArrow.id)}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
                <input
                  className="pixel-input"
                  style={{ padding: '5px 7px', fontSize: 12 }}
                  value={selectedArrow.label}
                  onChange={(e) =>
                    commitActive((bp) => ({
                      ...bp,
                      arrows: bp.arrows.map((a) =>
                        a.id === selectedArrow.id ? { ...a, label: e.target.value } : a
                      ),
                    }))
                  }
                  placeholder="Nombre del acceso / camino"
                />
              </>
            )}

            {!selectedShape && !selectedCallout && !selectedArrow && (
              <div style={{ fontSize: 11, color: '#9da4d4', lineHeight: 1.45 }}>
                Haz clic en cualquier figura, etiqueta o flecha del plano para editar qué es (Aldea, Fortaleza, Casa, Plaza...), o elige una herramienta arriba y arrastra sobre el plano para dibujar.
              </div>
            )}
          </div>
        </aside>

        {/* Right Architectural Blueprint Canvas */}
        <div
          style={{
            flex: 1,
            background: '#080a16',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              flex: 1,
              overflow: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 18,
            }}
          >
            <div
              ref={frameRef}
              style={{
                width: '100%',
                maxWidth: 960,
                aspectRatio: `${active.width} / ${active.height}`,
                background: '#0c1021',
                backgroundImage:
                  'linear-gradient(to right, rgba(0,245,212,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,245,212,0.07) 1px, transparent 1px), linear-gradient(to right, rgba(0,245,212,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,245,212,0.14) 1px, transparent 1px)',
                backgroundSize: '20px 20px, 20px 20px, 100px 100px, 100px 100px',
                border: '3px solid #3a4270',
                boxShadow: '0 0 0 2px #05060f, 8px 8px 0 rgba(0,0,0,0.75)',
                position: 'relative',
                userSelect: 'none',
              }}
            >
              {/* Pro Blueprint Header Stamp */}
              <div
                style={{
                  position: 'absolute',
                  top: 8,
                  left: 12,
                  pointerEvents: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  zIndex: 5,
                }}
              >
                <span className="tag-chip" style={{ color: '#00f5d4', background: '#0c1b29' }}>
                  PLANO: {active.worldType.toUpperCase()}
                </span>
                <span style={{ fontFamily: 'var(--font-retro)', fontSize: 11, color: '#9da4d4' }}>
                  {active.name}
                </span>
              </div>

              {/* Interactive SVG Blueprint Stage */}
              <svg
                ref={svgRef}
                viewBox={`0 0 ${active.width} ${active.height}`}
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'block',
                  cursor:
                    tool === 'delete'
                      ? 'not-allowed'
                      : tool === 'select'
                        ? 'default'
                        : 'crosshair',
                }}
                onMouseDown={handleSvgMouseDown}
                onMouseMove={handleSvgMouseMove}
                onMouseUp={handleSvgMouseUp}
                onMouseLeave={handleSvgMouseUp}
              >
                <defs>
                  <marker
                    id="bp-arrow-head"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="#00f5d4" />
                  </marker>
                </defs>

                {/* 1. Shapes (Rect, Rounded Room, Circle Plaza) */}
                {active.shapes.map((sh) => {
                  const meta = BLUEPRINT_ROLE_META[sh.role] || BLUEPRINT_ROLE_META.casa;
                  const isSel = selectedRef?.type === 'shape' && selectedRef.id === sh.id;
                  const sprite = sh.pixelArtId ? pixelById.get(sh.pixelArtId) : undefined;
                  const cx = sh.x + sh.w / 2;
                  const cy = sh.y + sh.h / 2;

                  const onShapeDown = (e: React.MouseEvent) => {
                    e.stopPropagation();
                    if (tool === 'delete') {
                      deleteSelected('shape', sh.id);
                      return;
                    }
                    if (tool !== 'select') return;
                    setSelectedRef({ type: 'shape', id: sh.id });
                    const pt = clientToSvg(e);
                    dragActionRef.current = {
                      mode: 'move-shape',
                      id: sh.id,
                      startX: pt.x,
                      startY: pt.y,
                      origX: sh.x,
                      origY: sh.y,
                    };
                  };

                  return (
                    <g key={sh.id} onMouseDown={onShapeDown} style={{ cursor: tool === 'select' ? 'move' : undefined }}>
                      {sh.kind === 'circle' ? (
                        <ellipse
                          cx={cx}
                          cy={cy}
                          rx={sh.w / 2}
                          ry={sh.h / 2}
                          fill={meta.fill}
                          stroke={isSel ? '#ffffff' : meta.stroke}
                          strokeWidth={isSel ? 3 : 2.5}
                          strokeDasharray={sh.dashed ? '8 5' : undefined}
                        />
                      ) : (
                        <rect
                          x={sh.x}
                          y={sh.y}
                          width={sh.w}
                          height={sh.h}
                          rx={sh.kind === 'rounded' ? 14 : 2}
                          fill={meta.fill}
                          stroke={isSel ? '#ffffff' : meta.stroke}
                          strokeWidth={isSel ? 3 : 2.5}
                          strokeDasharray={sh.dashed ? '8 5' : undefined}
                        />
                      )}

                      {/* Optional pixel-art emblem inside shape */}
                      {sprite && (
                        <image
                          href={sprite.url}
                          x={cx - 16}
                          y={cy - 28}
                          width={32}
                          height={32}
                          style={{ imageRendering: 'pixelated', pointerEvents: 'none' }}
                        />
                      )}

                      {/* Section Title inside shape (top for big dashed outer frames, centered for normal shapes) */}
                      {sh.label && (
                        <text
                          x={sh.dashed && sh.h > 250 ? sh.x + 14 : cx}
                          y={sh.dashed && sh.h > 250 ? sh.y + 22 : sprite ? cy + 16 : cy + 4}
                          textAnchor={sh.dashed && sh.h > 250 ? 'start' : 'middle'}
                          fill={meta.stroke}
                          fontSize={sh.dashed && sh.h > 250 ? '12' : '11'}
                          fontWeight="700"
                          fontFamily="Silkscreen, monospace"
                          style={{ pointerEvents: 'none' }}
                        >
                          {sh.label}
                        </text>
                      )}

                      {/* Corner Resize Handle when selected */}
                      {isSel && tool === 'select' && (
                        <rect
                          x={sh.x + sh.w - 7}
                          y={sh.y + sh.h - 7}
                          width={14}
                          height={14}
                          fill="#ffd166"
                          stroke="#070811"
                          strokeWidth={2}
                          style={{ cursor: 'nwse-resize' }}
                          onMouseDown={(e) => {
                            e.stopPropagation();
                            const pt = clientToSvg(e);
                            dragActionRef.current = {
                              mode: 'resize-shape',
                              id: sh.id,
                              startX: pt.x,
                              startY: pt.y,
                              origW: sh.w,
                              origH: sh.h,
                            };
                          }}
                        />
                      )}
                    </g>
                  );
                })}

                {/* 2. Paths / Directional Arrows */}
                {active.arrows.map((ar) => {
                  const isSel = selectedRef?.type === 'arrow' && selectedRef.id === ar.id;
                  const midX = (ar.x1 + ar.x2) / 2;
                  const midY = (ar.y1 + ar.y2) / 2;
                  return (
                    <g
                      key={ar.id}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        if (tool === 'delete') {
                          deleteSelected('arrow', ar.id);
                          return;
                        }
                        setSelectedRef({ type: 'arrow', id: ar.id });
                      }}
                      style={{ cursor: 'pointer' }}
                    >
                      <line
                        x1={ar.x1}
                        y1={ar.y1}
                        x2={ar.x2}
                        y2={ar.y2}
                        stroke={isSel ? '#ffffff' : ar.color}
                        strokeWidth={isSel ? 4.5 : 3.5}
                        markerEnd={ar.withArrowHead ? 'url(#bp-arrow-head)' : undefined}
                      />
                      {ar.label && (
                        <g>
                          <rect
                            x={midX - 64}
                            y={midY - 22}
                            width={128}
                            height={18}
                            fill="#0e1326"
                            stroke={ar.color}
                            strokeWidth={1.5}
                          />
                          <text
                            x={midX}
                            y={midY - 10}
                            textAnchor="middle"
                            fill="#eef2ff"
                            fontSize="9"
                            fontFamily="Silkscreen, monospace"
                          >
                            {ar.label}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* 3. Pro Callout Pointers (Etiquetador con línea de llamada: Plaza ──● / ●── Casa pescador) */}
                {active.callouts.map((co) => {
                  const isSel = selectedRef?.type === 'callout' && selectedRef.id === co.id;
                  const boxW = Math.max(115, co.text.length * 7.8 + 20);
                  const boxH = co.sublabel ? 36 : 24;
                  return (
                    <g key={co.id}>
                      {/* Pointer line */}
                      <line
                        x1={co.anchorX}
                        y1={co.anchorY}
                        x2={co.labelX}
                        y2={co.labelY}
                        stroke={isSel ? '#ffffff' : co.color}
                        strokeWidth={2}
                      />
                      {/* Draggable anchor dot */}
                      <circle
                        cx={co.anchorX}
                        cy={co.anchorY}
                        r={isSel ? 6 : 4.5}
                        fill={co.color}
                        stroke="#070811"
                        strokeWidth={2}
                        style={{ cursor: tool === 'select' ? 'move' : 'pointer' }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          if (tool === 'delete') {
                            deleteSelected('callout', co.id);
                            return;
                          }
                          setSelectedRef({ type: 'callout', id: co.id });
                          if (tool === 'select') {
                            const pt = clientToSvg(e);
                            dragActionRef.current = {
                              mode: 'move-callout-anchor',
                              id: co.id,
                              startX: pt.x,
                              startY: pt.y,
                              origX: co.anchorX,
                              origY: co.anchorY,
                            };
                          }
                        }}
                      />
                      {/* Draggable Callout Tag Box */}
                      <g
                        style={{ cursor: tool === 'select' ? 'move' : 'pointer' }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                          if (tool === 'delete') {
                            deleteSelected('callout', co.id);
                            return;
                          }
                          setSelectedRef({ type: 'callout', id: co.id });
                          if (tool === 'select') {
                            const pt = clientToSvg(e);
                            dragActionRef.current = {
                              mode: 'move-callout-label',
                              id: co.id,
                              startX: pt.x,
                              startY: pt.y,
                              origX: co.labelX,
                              origY: co.labelY,
                            };
                          }
                        }}
                      >
                        <rect
                          x={co.labelX - boxW / 2}
                          y={co.labelY - boxH / 2}
                          width={boxW}
                          height={boxH}
                          fill="#11152b"
                          stroke={isSel ? '#ffffff' : co.color}
                          strokeWidth={2}
                        />
                        <text
                          x={co.labelX}
                          y={co.sublabel ? co.labelY - 2 : co.labelY + 4}
                          textAnchor="middle"
                          fill="#ffffff"
                          fontSize="10.5"
                          fontWeight="700"
                          fontFamily="Silkscreen, monospace"
                        >
                          {co.text}
                        </text>
                        {co.sublabel && (
                          <text
                            x={co.labelX}
                            y={co.labelY + 11}
                            textAnchor="middle"
                            fill={co.color}
                            fontSize="8.5"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {co.sublabel}
                          </text>
                        )}
                      </g>
                    </g>
                  );
                })}

                {/* Live Drawing Preview */}
                {drawPreview && (
                  <g style={{ pointerEvents: 'none' }}>
                    {(tool === 'rect' || tool === 'rounded') && (
                      <rect
                        x={Math.min(drawPreview.x1, drawPreview.x2)}
                        y={Math.min(drawPreview.y1, drawPreview.y2)}
                        width={Math.abs(drawPreview.x2 - drawPreview.x1)}
                        height={Math.abs(drawPreview.y2 - drawPreview.y1)}
                        rx={tool === 'rounded' ? 14 : 2}
                        fill="rgba(0,245,212,0.18)"
                        stroke="#00f5d4"
                        strokeWidth={2}
                        strokeDasharray="6 4"
                      />
                    )}
                    {tool === 'circle' && (
                      <ellipse
                        cx={(drawPreview.x1 + drawPreview.x2) / 2}
                        cy={(drawPreview.y1 + drawPreview.y2) / 2}
                        rx={Math.abs(drawPreview.x2 - drawPreview.x1) / 2}
                        ry={Math.abs(drawPreview.y2 - drawPreview.y1) / 2}
                        fill="rgba(0,245,212,0.18)"
                        stroke="#00f5d4"
                        strokeWidth={2}
                        strokeDasharray="6 4"
                      />
                    )}
                    {(tool === 'arrow' || tool === 'callout') && (
                      <line
                        x1={drawPreview.x1}
                        y1={drawPreview.y1}
                        x2={drawPreview.x2}
                        y2={drawPreview.y2}
                        stroke="#ffd166"
                        strokeWidth={2.5}
                        strokeDasharray="5 4"
                      />
                    )}
                  </g>
                )}
              </svg>
            </div>
          </div>

          <div
            style={{
              padding: '6px 14px',
              background: '#121426',
              borderTop: '2px solid #2c3158',
              fontSize: 11,
              color: '#cbd5e1',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <span>
              {tool === 'select' &&
                '✋ MOVER: haz clic en cualquier sección para editarla, arrastrarla o estirarla desde su esquina amarilla.'}
              {(tool === 'rect' || tool === 'rounded' || tool === 'circle') &&
                '✏️ DIBUJAR SECCIÓN: haz clic y arrastra sobre el plano para crear el área, casa o plaza.'}
              {tool === 'arrow' &&
                '➔ FLECHA / CAMINO: haz clic en el origen y arrastra hacia el destino para trazar un acceso o ruta.'}
              {tool === 'callout' &&
                '🏷 ETIQUETADOR: haz clic donde apunta la línea y arrastra hacia donde quieres poner el cartel.'}
              {tool === 'delete' &&
                '🗑 BORRAR: haz clic encima de cualquier figura, línea o etiqueta para eliminarla.'}
            </span>
            <span style={{ fontFamily: 'var(--font-retro)', fontSize: 10, color: '#00f5d4' }}>
              {active.shapes.length} SECCIONES • {active.callouts.length} ETIQUETAS
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
