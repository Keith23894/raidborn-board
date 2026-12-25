import React, { useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  ArrowRight,
  Camera,
  Circle,
  Copy,
  Expand,
  Hand,
  Lock,
  Plus,
  RectangleHorizontal,
  Save,
  Square,
  Tag,
  Trash2,
  Unlock,
  ZoomIn,
  ZoomOut,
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
    width: 960,
    height: 660,
    shapes: [
      {
        id: 'sh-outer',
        kind: 'rect',
        x: 110,
        y: 40,
        w: 740,
        h: 580,
        role: 'aldea',
        label: 'PERÍMETRO DE LA ALDEA',
        description: 'Límite principal de la zona segura de la aldea.',
        dashed: true,
      },
      {
        id: 'sh-plaza',
        kind: 'circle',
        x: 345,
        y: 170,
        w: 250,
        h: 250,
        role: 'plaza',
        label: 'Plaza',
        description: 'Zona circular central donde se reúnen los jugadores y NPCs.',
      },
      {
        id: 'sh-fountain',
        kind: 'circle',
        x: 440,
        y: 265,
        w: 60,
        h: 60,
        role: 'agua',
        label: 'Fuente',
        description: 'Fuente central de piedra.',
      },
      {
        id: 'sh-north-stall',
        kind: 'rounded',
        x: 425,
        y: 190,
        w: 90,
        h: 52,
        role: 'casa',
        label: 'Gremio',
        description: 'Tablón de misiones y encargos.',
      },
      {
        id: 'sh-west-stall',
        kind: 'rounded',
        x: 362,
        y: 255,
        w: 58,
        h: 82,
        role: 'casa',
        label: 'Herrería',
        description: 'Forja de armas con hierro, carbón y oro.',
      },
      {
        id: 'sh-east-stall',
        kind: 'rounded',
        x: 520,
        y: 255,
        w: 58,
        h: 82,
        role: 'casa',
        label: 'Mercado',
        description: 'Mercader de pociones y suministros.',
      },
      {
        id: 'sh-south-stall',
        kind: 'rounded',
        x: 425,
        y: 345,
        w: 90,
        h: 52,
        role: 'casa',
        label: 'Taberna',
        description: 'Entrada principal con puerta al sur.',
      },
      {
        id: 'sh-pescador',
        kind: 'rect',
        x: 155,
        y: 475,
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
        x: 645,
        y: 425,
        w: 160,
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
        x1: 470,
        y1: 170,
        x2: 470,
        y2: 75,
        label: 'Camino Norte (a Mina)',
        color: '#7dd3fc',
        withArrowHead: true,
      },
      {
        id: 'ar-west-entry',
        x1: 24,
        y1: 300,
        x2: 106,
        y2: 300,
        label: 'Entrada Oeste',
        color: '#00f5d4',
        withArrowHead: true,
      },
    ],
    callouts: [
      {
        id: 'co-plaza',
        anchorX: 370,
        anchorY: 210,
        labelX: 225,
        labelY: 135,
        text: 'Plaza Central',
        sublabel: 'Aldea · Punto de reunión',
        color: '#00f5d4',
      },
      {
        id: 'co-pescador',
        anchorX: 335,
        anchorY: 525,
        labelX: 485,
        labelY: 500,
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
  const [zoom, setZoom] = useState(1);
  const [lockFrames, setLockFrames] = useState(true);

  const [draftRole, setDraftRole] = useState<BlueprintSectionRole>('casa');
  const [draftLabel, setDraftLabel] = useState('');
  const [draftSublabel, setDraftSublabel] = useState('');
  const [draftDashed, setDraftDashed] = useState(false);

  const [selectedRef, setSelectedRef] = useState<{
    type: 'shape' | 'arrow' | 'callout';
    id: string;
  } | null>(null);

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
        mode: 'move-arrow-start' | 'move-arrow-end';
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

  // Instant 1-click spawn helpers (drop near center & immediately ready to drag anywhere!)
  const quickSpawnShape = (kind: 'rect' | 'rounded' | 'circle') => {
    const meta = BLUEPRINT_ROLE_META[draftRole];
    const offset = (active.shapes.length % 6) * 20;
    const w = kind === 'circle' ? 140 : kind === 'rounded' ? 130 : 150;
    const h = kind === 'circle' ? 140 : 90;
    const created: BlueprintShape = {
      id: `sh-${Date.now()}`,
      kind,
      x: snap(active.width / 2 - w / 2 + offset),
      y: snap(active.height / 2 - h / 2 + offset),
      w,
      h,
      role: draftRole,
      label: draftLabel.trim() || meta.label,
      description: '',
      dashed: draftDashed,
    };
    commitActive((bp) => ({ ...bp, shapes: [...bp.shapes, created] }));
    setSelectedRef({ type: 'shape', id: created.id });
    setTool('select');
    setDraftLabel('');
    retroSfx.add();
    onNotify(`"${created.label}" añadido — arrástralo adonde quieras`);
  };

  const quickSpawnArrow = () => {
    const meta = BLUEPRINT_ROLE_META[draftRole];
    const cx = snap(active.width / 2);
    const cy = snap(active.height / 2);
    const created: BlueprintArrow = {
      id: `ar-${Date.now()}`,
      x1: cx - 70,
      y1: cy,
      x2: cx + 70,
      y2: cy,
      label: draftLabel.trim() || 'Camino / Entrada',
      color: meta.stroke,
      withArrowHead: true,
    };
    commitActive((bp) => ({ ...bp, arrows: [...bp.arrows, created] }));
    setSelectedRef({ type: 'arrow', id: created.id });
    setTool('select');
    setDraftLabel('');
    retroSfx.connect();
    onNotify('Flecha añadida — arrastra sus puntas para acomodarla');
  };

  const quickSpawnCallout = () => {
    const meta = BLUEPRINT_ROLE_META[draftRole];
    const cx = snap(active.width / 2);
    const cy = snap(active.height / 2);
    const created: BlueprintCallout = {
      id: `co-${Date.now()}`,
      anchorX: cx - 20,
      anchorY: cy + 20,
      labelX: cx + 100,
      labelY: cy - 40,
      text: draftLabel.trim() || 'Nueva Etiqueta',
      sublabel: draftSublabel.trim() || meta.label,
      color: meta.stroke,
    };
    commitActive((bp) => ({ ...bp, callouts: [...bp.callouts, created] }));
    setSelectedRef({ type: 'callout', id: created.id });
    setTool('select');
    setDraftLabel('');
    setDraftSublabel('');
    retroSfx.add();
    onNotify('Etiqueta añadida — arrastra el cartel y el punto adonde quieras');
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
      return;
    }

    if (action.mode === 'move-arrow-start') {
      const dx = pt.x - action.startX;
      const dy = pt.y - action.startY;
      commitActive((bp) => ({
        ...bp,
        arrows: bp.arrows.map((a) =>
          a.id === action.id ? { ...a, x1: action.origX + dx, y1: action.origY + dy } : a
        ),
      }));
      return;
    }

    if (action.mode === 'move-arrow-end') {
      const dx = pt.x - action.startX;
      const dy = pt.y - action.startY;
      commitActive((bp) => ({
        ...bp,
        arrows: bp.arrows.map((a) =>
          a.id === action.id ? { ...a, x2: action.origX + dx, y2: action.origY + dy } : a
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
        const w = rawW < 20 ? 140 : rawW;
        const h = rawH < 20 ? (tool === 'circle' ? 140 : 90) : rawH;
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
        setTool('select'); // Auto-switch to MOVE so user can immediately drag/resize!
        setDraftLabel('');
        retroSfx.add();
      } else if (tool === 'arrow') {
        const dist = Math.hypot(x2 - x1, y2 - y1);
        const created: BlueprintArrow = {
          id: `ar-${Date.now()}`,
          x1,
          y1,
          x2: dist < 20 ? x1 + 110 : x2,
          y2: dist < 20 ? y1 : y2,
          label: draftLabel.trim() || 'Camino / Acceso',
          color: roleMeta.stroke,
          withArrowHead: true,
        };
        commitActive((bp) => ({ ...bp, arrows: [...bp.arrows, created] }));
        setSelectedRef({ type: 'arrow', id: created.id });
        setTool('select');
        setDraftLabel('');
        retroSfx.connect();
      } else if (tool === 'callout') {
        const dist = Math.hypot(x2 - x1, y2 - y1);
        const created: BlueprintCallout = {
          id: `co-${Date.now()}`,
          anchorX: x1,
          anchorY: y1,
          labelX: dist < 20 ? x1 + 120 : x2,
          labelY: dist < 20 ? y1 - 45 : y2,
          text: draftLabel.trim() || 'Etiqueta',
          sublabel: draftSublabel.trim() || roleMeta.label,
          color: roleMeta.stroke,
        };
        commitActive((bp) => ({ ...bp, callouts: [...bp.callouts, created] }));
        setSelectedRef({ type: 'callout', id: created.id });
        setTool('select');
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
      width: 1200,
      height: 800,
      shapes: [],
      arrows: [],
      callouts: [],
      updatedAt: new Date().toISOString(),
    };
    onChangeBlueprints([...list, created]);
    setActiveId(created.id);
    setSelectedRef(null);
    retroSfx.add();
    onNotify('Nuevo plano limpio creado (1200×800)');
  };

  const handleResizeBlueprintCanvas = (dw: number, dh: number) => {
    commitActive((bp) => ({
      ...bp,
      width: Math.min(4000, Math.max(600, bp.width + dw)),
      height: Math.min(3000, Math.max(450, bp.height + dh)),
    }));
    retroSfx.add();
    onNotify('Tamaño del plano ampliado');
  };

  const handleDuplicateSelectedShape = (sh: BlueprintShape) => {
    const copy: BlueprintShape = {
      ...sh,
      id: `sh-${Date.now()}`,
      x: sh.x + 30,
      y: sh.y + 30,
      label: `${sh.label} (copia)`,
    };
    commitActive((bp) => ({ ...bp, shapes: [...bp.shapes, copy] }));
    setSelectedRef({ type: 'shape', id: copy.id });
    retroSfx.add();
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
      {/* Top Toolbar: Tools + Canvas Dimensions + Zoom */}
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
            title="Haz clic y arrastra cualquier figura, etiqueta o flecha"
          >
            <Hand size={12} /> MOVER
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'rect' ? 'pixel-btn-green' : ''}`}
            onClick={() => setTool('rect')}
            title="Clic o arrastra en el plano para dibujar un rectángulo"
          >
            <Square size={12} /> RECT
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'rounded' ? 'pixel-btn-green' : ''}`}
            onClick={() => setTool('rounded')}
            title="Clic o arrastra para dibujar sala redondeada"
          >
            <RectangleHorizontal size={12} /> SALA
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'circle' ? 'pixel-btn-green' : ''}`}
            onClick={() => setTool('circle')}
            title="Clic o arrastra para dibujar círculo o plaza"
          >
            <Circle size={12} /> CÍRCULO
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'arrow' ? 'pixel-btn-purple' : ''}`}
            onClick={() => setTool('arrow')}
            title="Arrastra para dibujar camino o flecha"
          >
            <ArrowRight size={12} /> FLECHA
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'callout' ? 'pixel-btn-gold' : ''}`}
            onClick={() => setTool('callout')}
            title="Arrastra desde el punto al cartel de etiqueta"
          >
            <Tag size={12} /> ETIQUETA
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'delete' ? 'pixel-btn-danger' : ''}`}
            onClick={() => setTool('delete')}
            title="Clic en cualquier elemento para borrarlo"
          >
            <Trash2 size={12} /> BORRAR
          </button>
        </div>

        {/* Blueprint Selector & Type */}
        <select
          className="pixel-select"
          style={{ width: 175, padding: '5px 7px', fontSize: 11 }}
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

        <select
          className="pixel-select"
          style={{ width: 120, padding: '5px 6px', fontSize: 11 }}
          value={active.worldType}
          onChange={(e) => commitActive((bp) => ({ ...bp, worldType: e.target.value }))}
        >
          {WORLD_TYPES.map((wt) => (
            <option key={wt} value={wt}>
              {wt}
            </option>
          ))}
        </select>

        <button className="pixel-btn pixel-btn-sm pixel-btn-cyan" onClick={handleCreateBlueprint}>
          <Plus size={12} /> NUEVO
        </button>

        {/* Custom Blueprint Size Controls ("agrandar el plano a la medida que quiera") */}
        <div
          className="pixel-panel-dark"
          style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '2px 6px' }}
          title="Cambia el tamaño total del plano a la medida que quieras"
        >
          <span className="pixel-label" style={{ fontSize: 9 }}>
            PLANO:
          </span>
          <input
            type="number"
            className="pixel-input"
            style={{ width: 58, padding: '2px 4px', fontSize: 11 }}
            min={600}
            max={4000}
            step={50}
            value={active.width}
            onChange={(e) =>
              commitActive((bp) => ({
                ...bp,
                width: Math.min(4000, Math.max(600, Number(e.target.value) || 960)),
              }))
            }
            title="Ancho del plano (px)"
          />
          <span style={{ fontSize: 10, color: '#9da4d4' }}>×</span>
          <input
            type="number"
            className="pixel-input"
            style={{ width: 58, padding: '2px 4px', fontSize: 11 }}
            min={450}
            max={3000}
            step={50}
            value={active.height}
            onChange={(e) =>
              commitActive((bp) => ({
                ...bp,
                height: Math.min(3000, Math.max(450, Number(e.target.value) || 660)),
              }))
            }
            title="Alto del plano (px)"
          />
          <button
            className="pixel-btn pixel-btn-sm pixel-btn-green"
            style={{ padding: '2px 5px', fontSize: 9 }}
            onClick={() => handleResizeBlueprintCanvas(240, 180)}
            title="Agrandar plano (+240 ancho y +180 alto)"
          >
            <Expand size={10} /> +GRANDE
          </button>
        </div>

        <button
          className={`pixel-btn pixel-btn-sm ${lockFrames ? 'pixel-btn-purple' : ''}`}
          onClick={() => setLockFrames((v) => !v)}
          title={
            lockFrames
              ? 'Perímetros punteados bloqueados (no estorban al mover casas adentro)'
              : 'Perímetros punteados desbloqueados (puedes moverlos y redimensionarlos)'
          }
        >
          {lockFrames ? <Lock size={11} /> : <Unlock size={11} />} FONDO
        </button>

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            className="pixel-btn pixel-btn-sm"
            onClick={() => setZoom((z) => Math.max(0.4, +(z - 0.1).toFixed(2)))}
          >
            <ZoomOut size={11} />
          </button>
          <span style={{ fontFamily: 'var(--font-retro)', fontSize: 10, minWidth: 34, textAlign: 'center' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button
            className="pixel-btn pixel-btn-sm"
            onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.1).toFixed(2)))}
          >
            <ZoomIn size={11} />
          </button>
          <button
            className="pixel-btn pixel-btn-sm pixel-btn-green"
            onClick={() => handleExportPng(true)}
          >
            <Save size={12} /> GALERÍA
          </button>
          <button
            className="pixel-btn pixel-btn-sm pixel-btn-pink"
            onClick={() => handleExportPng(false)}
          >
            <Camera size={12} /> PNG
          </button>
        </div>
      </div>

      {/* Main Split: Left Quick-Add & Labeler Sidebar | Right Resizable Scrollable Blueprint */}
      <div style={{ display: 'grid', gridTemplateColumns: '325px 1fr', flex: 1, minHeight: 0 }}>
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
          {/* Super-Intuitive 1-Click Creator */}
          <div className="pixel-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="pixel-title" style={{ fontSize: 10, color: '#00f5d4' }}>
              + AÑADIR AL PLANO (1 CLIC O ARRASTRAR)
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
              placeholder="Nombre (ej: Casa pescador, Plaza, Fortaleza...)"
            />

            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#cbd5e1', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={draftDashed}
                onChange={(e) => setDraftDashed(e.target.checked)}
              />
              Borde punteado (para perímetros o zonas)
            </label>

            {/* Instant 1-click spawn buttons */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
              <button
                type="button"
                className="pixel-btn pixel-btn-sm pixel-btn-green"
                style={{ fontSize: 9, padding: '5px 3px' }}
                onClick={() => quickSpawnShape('rect')}
              >
                + RECT
              </button>
              <button
                type="button"
                className="pixel-btn pixel-btn-sm pixel-btn-green"
                style={{ fontSize: 9, padding: '5px 3px' }}
                onClick={() => quickSpawnShape('rounded')}
              >
                + SALA
              </button>
              <button
                type="button"
                className="pixel-btn pixel-btn-sm pixel-btn-cyan"
                style={{ fontSize: 9, padding: '5px 3px' }}
                onClick={() => quickSpawnShape('circle')}
              >
                + CÍRCULO
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
              <button
                type="button"
                className="pixel-btn pixel-btn-sm pixel-btn-purple"
                style={{ fontSize: 9, padding: '5px 3px' }}
                onClick={quickSpawnArrow}
              >
                + FLECHA / CAMINO
              </button>
              <button
                type="button"
                className="pixel-btn pixel-btn-sm pixel-btn-gold"
                style={{ fontSize: 9, padding: '5px 3px' }}
                onClick={quickSpawnCallout}
              >
                + ETIQUETA
              </button>
            </div>
          </div>

          {/* Selected Element Labeler & Editor */}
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
              🏷 ETIQUETADOR — SELECCIÓN ACTUAL
            </div>

            {selectedShape && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                  <span className="pixel-label">SECCIÓN ({selectedShape.kind.toUpperCase()})</span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      className="pixel-btn pixel-btn-sm pixel-btn-gold"
                      style={{ padding: '2px 6px' }}
                      title="Duplicar figura"
                      onClick={() => handleDuplicateSelectedShape(selectedShape)}
                    >
                      <Copy size={11} />
                    </button>
                    <button
                      className="pixel-btn pixel-btn-sm pixel-btn-danger"
                      style={{ padding: '2px 6px' }}
                      title="Borrar figura"
                      onClick={() => deleteSelected('shape', selectedShape.id)}
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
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
                  <label className="pixel-label">DESCRIPCIÓN / NOTA</label>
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
                  <span className="pixel-label">ETIQUETA CON LÍNEA</span>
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
                  placeholder="Nombre del camino o entrada"
                />
                <div style={{ fontSize: 10, color: '#9da4d4' }}>
                  Arrastra los círculos amarillos de las puntas para mover o girar la flecha.
                </div>
              </>
            )}

            {!selectedShape && !selectedCallout && !selectedArrow && (
              <div style={{ fontSize: 11, color: '#9da4d4', lineHeight: 1.45 }}>
                • Pulsa <strong>+ RECT / + SALA / + CÍRCULO</strong> para soltar una figura al instante y moverla con el mouse.<br />
                • O elige una herramienta arriba y arrastra directo en el plano.<br />
                • Usa <strong>PLANO: Ancho × Alto</strong> o <strong>+GRANDE</strong> arriba para agrandarlo a la medida que quieras.
              </div>
            )}
          </div>
        </aside>

        {/* Right Scrollable & Zoomable Resizable Blueprint Canvas */}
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
              padding: 20,
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'center',
            }}
          >
            <div
              ref={frameRef}
              style={{
                width: Math.round(active.width * zoom),
                height: Math.round(active.height * zoom),
                flexShrink: 0,
                background: '#0c1021',
                backgroundImage:
                  'linear-gradient(to right, rgba(0,245,212,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,245,212,0.07) 1px, transparent 1px), linear-gradient(to right, rgba(0,245,212,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,245,212,0.14) 1px, transparent 1px)',
                backgroundSize: `${20 * zoom}px ${20 * zoom}px, ${20 * zoom}px ${20 * zoom}px, ${100 * zoom}px ${100 * zoom}px, ${100 * zoom}px ${100 * zoom}px`,
                border: '3px solid #3a4270',
                boxShadow: '0 0 0 2px #05060f, 8px 8px 0 rgba(0,0,0,0.75)',
                position: 'relative',
                userSelect: 'none',
              }}
            >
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
                  {active.worldType.toUpperCase()} ({active.width}×{active.height})
                </span>
                <span style={{ fontFamily: 'var(--font-retro)', fontSize: 11, color: '#9da4d4' }}>
                  {active.name}
                </span>
              </div>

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

                {/* 1. Shapes (dashed perimeter frames don't swallow clicks inside when lockFrames=true!) */}
                {active.shapes.map((sh) => {
                  const meta = BLUEPRINT_ROLE_META[sh.role] || BLUEPRINT_ROLE_META.casa;
                  const isSel = selectedRef?.type === 'shape' && selectedRef.id === sh.id;
                  const sprite = sh.pixelArtId ? pixelById.get(sh.pixelArtId) : undefined;
                  const cx = sh.x + sh.w / 2;
                  const cy = sh.y + sh.h / 2;
                  const isBackgroundFrame = Boolean(sh.dashed && sh.w >= 350 && sh.h >= 250);
                  const ignoreFillEvents = isBackgroundFrame && lockFrames;

                  const onShapeDown = (e: React.MouseEvent) => {
                    if (ignoreFillEvents) return;
                    if (tool === 'delete') {
                      e.stopPropagation();
                      deleteSelected('shape', sh.id);
                      return;
                    }
                    if (tool !== 'select') return;
                    e.stopPropagation();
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
                    <g
                      key={sh.id}
                      onMouseDown={onShapeDown}
                      style={{
                        pointerEvents: ignoreFillEvents ? 'none' : 'all',
                        cursor:
                          ignoreFillEvents
                            ? 'default'
                            : tool === 'delete'
                              ? 'pointer'
                              : tool === 'select'
                                ? 'move'
                                : 'crosshair',
                      }}
                    >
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

                      {sh.label && (
                        <text
                          x={isBackgroundFrame ? sh.x + 14 : cx}
                          y={isBackgroundFrame ? sh.y + 22 : sprite ? cy + 16 : cy + 4}
                          textAnchor={isBackgroundFrame ? 'start' : 'middle'}
                          fill={meta.stroke}
                          fontSize={isBackgroundFrame ? '12' : '11'}
                          fontWeight="700"
                          fontFamily="Silkscreen, monospace"
                          style={{ pointerEvents: 'none' }}
                        >
                          {sh.label}
                        </text>
                      )}

                      {isSel && tool === 'select' && (
                        <rect
                          x={sh.x + sh.w - 8}
                          y={sh.y + sh.h - 8}
                          width={16}
                          height={16}
                          fill="#ffd166"
                          stroke="#070811"
                          strokeWidth={2}
                          style={{ cursor: 'nwse-resize', pointerEvents: 'all' }}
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

                {/* 2. Arrows (with draggable start & end handles when selected!) */}
                {active.arrows.map((ar) => {
                  const isSel = selectedRef?.type === 'arrow' && selectedRef.id === ar.id;
                  const midX = (ar.x1 + ar.x2) / 2;
                  const midY = (ar.y1 + ar.y2) / 2;
                  return (
                    <g
                      key={ar.id}
                      onMouseDown={(e) => {
                        if (tool === 'delete') {
                          e.stopPropagation();
                          deleteSelected('arrow', ar.id);
                          return;
                        }
                        if (tool !== 'select') return;
                        e.stopPropagation();
                        setSelectedRef({ type: 'arrow', id: ar.id });
                      }}
                      style={{ cursor: tool === 'select' ? 'pointer' : undefined }}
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
                            x={midX - 66}
                            y={midY - 22}
                            width={132}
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
                      {isSel && tool === 'select' && (
                        <>
                          <circle
                            cx={ar.x1}
                            cy={ar.y1}
                            r={7}
                            fill="#ffd166"
                            stroke="#070811"
                            strokeWidth={2}
                            style={{ cursor: 'move' }}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              const pt = clientToSvg(e);
                              dragActionRef.current = {
                                mode: 'move-arrow-start',
                                id: ar.id,
                                startX: pt.x,
                                startY: pt.y,
                                origX: ar.x1,
                                origY: ar.y1,
                              };
                            }}
                          />
                          <circle
                            cx={ar.x2}
                            cy={ar.y2}
                            r={7}
                            fill="#00f5d4"
                            stroke="#070811"
                            strokeWidth={2}
                            style={{ cursor: 'move' }}
                            onMouseDown={(e) => {
                              e.stopPropagation();
                              const pt = clientToSvg(e);
                              dragActionRef.current = {
                                mode: 'move-arrow-end',
                                id: ar.id,
                                startX: pt.x,
                                startY: pt.y,
                                origX: ar.x2,
                                origY: ar.y2,
                              };
                            }}
                          />
                        </>
                      )}
                    </g>
                  );
                })}

                {/* 3. Callouts */}
                {active.callouts.map((co) => {
                  const isSel = selectedRef?.type === 'callout' && selectedRef.id === co.id;
                  const boxW = Math.max(115, co.text.length * 7.8 + 20);
                  const boxH = co.sublabel ? 36 : 24;
                  return (
                    <g key={co.id}>
                      <line
                        x1={co.anchorX}
                        y1={co.anchorY}
                        x2={co.labelX}
                        y2={co.labelY}
                        stroke={isSel ? '#ffffff' : co.color}
                        strokeWidth={2}
                      />
                      <circle
                        cx={co.anchorX}
                        cy={co.anchorY}
                        r={isSel ? 7 : 5}
                        fill={co.color}
                        stroke="#070811"
                        strokeWidth={2}
                        style={{ cursor: tool === 'select' ? 'move' : 'pointer' }}
                        onMouseDown={(e) => {
                          if (tool === 'delete') {
                            e.stopPropagation();
                            deleteSelected('callout', co.id);
                            return;
                          }
                          if (tool !== 'select') return;
                          e.stopPropagation();
                          setSelectedRef({ type: 'callout', id: co.id });
                          const pt = clientToSvg(e);
                          dragActionRef.current = {
                            mode: 'move-callout-anchor',
                            id: co.id,
                            startX: pt.x,
                            startY: pt.y,
                            origX: co.anchorX,
                            origY: co.anchorY,
                          };
                        }}
                      />
                      <g
                        style={{ cursor: tool === 'select' ? 'move' : 'pointer' }}
                        onMouseDown={(e) => {
                          if (tool === 'delete') {
                            e.stopPropagation();
                            deleteSelected('callout', co.id);
                            return;
                          }
                          if (tool !== 'select') return;
                          e.stopPropagation();
                          setSelectedRef({ type: 'callout', id: co.id });
                          const pt = clientToSvg(e);
                          dragActionRef.current = {
                            mode: 'move-callout-label',
                            id: co.id,
                            startX: pt.x,
                            startY: pt.y,
                            origX: co.labelX,
                            origY: co.labelY,
                          };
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
                '✋ MOVER: clic y arrastra cualquier casa, plaza, flecha o etiqueta • Estira el cuadro amarillo para cambiar tamaño.'}
              {(tool === 'rect' || tool === 'rounded' || tool === 'circle') &&
                '✏️ DIBUJAR: haz clic (o arrastra) en cualquier parte del plano — incluso dentro del perímetro.'}
              {tool === 'arrow' &&
                '➔ FLECHA: clic en origen y arrastra al destino (después puedes mover sus puntas).'}
              {tool === 'callout' &&
                '🏷 ETIQUETA: clic donde apunta la línea y arrastra hacia donde quieres el cartel.'}
              {tool === 'delete' &&
                '🗑 BORRAR: haz clic encima de cualquier figura, flecha o etiqueta para eliminarla.'}
            </span>
            <span style={{ fontFamily: 'var(--font-retro)', fontSize: 10, color: '#00f5d4' }}>
              {active.width}×{active.height} • {active.shapes.length} SECCIONES
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
