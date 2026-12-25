import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Camera,
  Circle,
  Copy,
  Eraser,
  Expand,
  FilePlus2,
  Lock,
  MousePointer2,
  RectangleHorizontal,
  Redo2,
  Save,
  Square,
  Tag,
  Trash2,
  Undo2,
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

const WORLD_TYPE_PRESETS = [
  'Aldea',
  'Fortaleza',
  'Campamento',
  'Mazmorra / Cueva',
  'Arena de Jefe',
  'Templo / Santuario',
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

type SelectionItem = { type: 'shape' | 'arrow' | 'callout'; id: string };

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
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);

  // Undo / Redo stacks (Ctrl+Z / Ctrl+Y)
  const [past, setPast] = useState<LevelBlueprint[]>([]);
  const [future, setFuture] = useState<LevelBlueprint[]>([]);

  // Multi-selection support + marquee selection box
  const [selection, setSelection] = useState<SelectionItem[]>([]);
  const [marquee, setMarquee] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(
    null
  );

  // Empty Blueprint / "Define what this structure is" setup prompt
  const [dismissedEmptyPrompt, setDismissedEmptyPrompt] = useState(false);
  const [emptyStructureName, setEmptyStructureName] = useState('');
  const [emptyStructureType, setEmptyStructureType] = useState('Fortaleza');
  const [emptyCreatePerimeter, setEmptyCreatePerimeter] = useState(true);

  const [draftRole, setDraftRole] = useState<BlueprintSectionRole>('casa');
  const [draftLabel, setDraftLabel] = useState('');
  const [draftSublabel, setDraftSublabel] = useState('');
  const [draftDashed, setDraftDashed] = useState(false);

  const [drawPreview, setDrawPreview] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  const dragActionRef = useRef<
    | null
    | {
        mode: 'move-multi';
        startX: number;
        startY: number;
        origShapes: Record<string, { x: number; y: number }>;
        origCallouts: Record<string, { ax: number; ay: number; lx: number; ly: number }>;
        origArrows: Record<string, { x1: number; y1: number; x2: number; y2: number }>;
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
        mode: 'marquee';
        startX: number;
        startY: number;
      }
    | {
        mode: 'draw';
        startX: number;
        startY: number;
      }
  >(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  const replaceActive = useCallback(
    (nextBp: LevelBlueprint) => {
      const base = blueprints.length > 0 ? blueprints : list;
      onChangeBlueprints(
        base.map((b) =>
          b.id === active.id ? { ...nextBp, updatedAt: new Date().toISOString() } : b
        )
      );
    },
    [active.id, blueprints, list, onChangeBlueprints]
  );

  const pushUndoSnapshot = useCallback((snapshot: LevelBlueprint) => {
    setPast((p) => [...p.slice(-39), snapshot]);
    setFuture([]);
  }, []);

  const commitActive = useCallback(
    (updater: (bp: LevelBlueprint) => LevelBlueprint, recordHistory = true) => {
      if (recordHistory) {
        pushUndoSnapshot(active);
      }
      replaceActive(updater(active));
    },
    [active, pushUndoSnapshot, replaceActive]
  );

  const handleUndo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [active, ...f.slice(0, 39)]);
    replaceActive(previous);
    setSelection([]);
    retroSfx.click();
    onNotify('Deshecho (Ctrl+Z)');
  }, [active, onNotify, past, replaceActive]);

  const handleRedo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-39), active]);
    replaceActive(next);
    setSelection([]);
    retroSfx.click();
    onNotify('Rehecho (Ctrl+Y)');
  }, [active, future, onNotify, replaceActive]);

  const deleteSelection = useCallback(() => {
    if (selection.length === 0) return;
    const shapeIds = new Set(selection.filter((s) => s.type === 'shape').map((s) => s.id));
    const arrowIds = new Set(selection.filter((s) => s.type === 'arrow').map((s) => s.id));
    const calloutIds = new Set(selection.filter((s) => s.type === 'callout').map((s) => s.id));
    commitActive(
      (bp) => ({
        ...bp,
        shapes: bp.shapes.filter((s) => !shapeIds.has(s.id)),
        arrows: bp.arrows.filter((a) => !arrowIds.has(a.id)),
        callouts: bp.callouts.filter((c) => !calloutIds.has(c.id)),
      }),
      true
    );
    setSelection([]);
    retroSfx.delete();
    onNotify(`${selection.length} elemento(s) eliminado(s) (Ctrl+Z para deshacer)`);
  }, [commitActive, onNotify, selection]);

  // Global Keyboard Shortcuts: Ctrl+Z, Ctrl+Y / Ctrl+Shift+Z, Delete/Backspace
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isInput) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selection.length > 0) {
        e.preventDefault();
        deleteSelection();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteSelection, handleRedo, handleUndo, selection.length]);

  const isSelected = (type: SelectionItem['type'], id: string) =>
    selection.some((s) => s.type === type && s.id === id);

  const snap = (v: number) => (snapEnabled ? Math.round(v / 10) * 10 : Math.round(v));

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
    commitActive((bp) => ({ ...bp, shapes: [...bp.shapes, created] }), true);
    setSelection([{ type: 'shape', id: created.id }]);
    setTool('select');
    setDraftLabel('');
    setDismissedEmptyPrompt(true);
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
    commitActive((bp) => ({ ...bp, arrows: [...bp.arrows, created] }), true);
    setSelection([{ type: 'arrow', id: created.id }]);
    setTool('select');
    setDraftLabel('');
    setDismissedEmptyPrompt(true);
    retroSfx.connect();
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
    commitActive((bp) => ({ ...bp, callouts: [...bp.callouts, created] }), true);
    setSelection([{ type: 'callout', id: created.id }]);
    setTool('select');
    setDraftLabel('');
    setDraftSublabel('');
    setDismissedEmptyPrompt(true);
    retroSfx.add();
  };

  const startMultiMove = (items: SelectionItem[], startPt: { x: number; y: number }) => {
    pushUndoSnapshot(active);
    const origShapes: Record<string, { x: number; y: number }> = {};
    const origCallouts: Record<string, { ax: number; ay: number; lx: number; ly: number }> = {};
    const origArrows: Record<string, { x1: number; y1: number; x2: number; y2: number }> = {};
    items.forEach((it) => {
      if (it.type === 'shape') {
        const s = active.shapes.find((x) => x.id === it.id);
        if (s) origShapes[s.id] = { x: s.x, y: s.y };
      } else if (it.type === 'callout') {
        const c = active.callouts.find((x) => x.id === it.id);
        if (c) origCallouts[c.id] = { ax: c.anchorX, ay: c.anchorY, lx: c.labelX, ly: c.labelY };
      } else if (it.type === 'arrow') {
        const a = active.arrows.find((x) => x.id === it.id);
        if (a) origArrows[a.id] = { x1: a.x1, y1: a.y1, x2: a.x2, y2: a.y2 };
      }
    });
    dragActionRef.current = {
      mode: 'move-multi',
      startX: startPt.x,
      startY: startPt.y,
      origShapes,
      origCallouts,
      origArrows,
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
      if (!e.shiftKey) setSelection([]);
      dragActionRef.current = { mode: 'marquee', startX: pt.x, startY: pt.y };
      setMarquee({ x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
    }
  };

  const handleSvgMouseMove = (e: React.MouseEvent) => {
    const pt = clientToSvg(e);
    setCursorCoords(pt);

    const action = dragActionRef.current;
    if (!action) return;

    if (action.mode === 'draw') {
      setDrawPreview({ x1: action.startX, y1: action.startY, x2: pt.x, y2: pt.y });
      return;
    }

    if (action.mode === 'marquee') {
      setMarquee({ x1: action.startX, y1: action.startY, x2: pt.x, y2: pt.y });
      return;
    }

    if (action.mode === 'move-multi') {
      const dx = pt.x - action.startX;
      const dy = pt.y - action.startY;
      commitActive(
        (bp) => ({
          ...bp,
          shapes: bp.shapes.map((s) =>
            action.origShapes[s.id]
              ? { ...s, x: action.origShapes[s.id].x + dx, y: action.origShapes[s.id].y + dy }
              : s
          ),
          callouts: bp.callouts.map((c) =>
            action.origCallouts[c.id]
              ? {
                  ...c,
                  anchorX: action.origCallouts[c.id].ax + dx,
                  anchorY: action.origCallouts[c.id].ay + dy,
                  labelX: action.origCallouts[c.id].lx + dx,
                  labelY: action.origCallouts[c.id].ly + dy,
                }
              : c
          ),
          arrows: bp.arrows.map((a) =>
            action.origArrows[a.id]
              ? {
                  ...a,
                  x1: action.origArrows[a.id].x1 + dx,
                  y1: action.origArrows[a.id].y1 + dy,
                  x2: action.origArrows[a.id].x2 + dx,
                  y2: action.origArrows[a.id].y2 + dy,
                }
              : a
          ),
        }),
        false
      );
      return;
    }

    if (action.mode === 'resize-shape') {
      const dx = pt.x - action.startX;
      const dy = pt.y - action.startY;
      commitActive(
        (bp) => ({
          ...bp,
          shapes: bp.shapes.map((s) =>
            s.id === action.id
              ? { ...s, w: Math.max(30, action.origW + dx), h: Math.max(30, action.origH + dy) }
              : s
          ),
        }),
        false
      );
      return;
    }

    if (action.mode === 'move-callout-label') {
      const dx = pt.x - action.startX;
      const dy = pt.y - action.startY;
      commitActive(
        (bp) => ({
          ...bp,
          callouts: bp.callouts.map((c) =>
            c.id === action.id ? { ...c, labelX: action.origX + dx, labelY: action.origY + dy } : c
          ),
        }),
        false
      );
      return;
    }

    if (action.mode === 'move-callout-anchor') {
      const dx = pt.x - action.startX;
      const dy = pt.y - action.startY;
      commitActive(
        (bp) => ({
          ...bp,
          callouts: bp.callouts.map((c) =>
            c.id === action.id
              ? { ...c, anchorX: action.origX + dx, anchorY: action.origY + dy }
              : c
          ),
        }),
        false
      );
      return;
    }

    if (action.mode === 'move-arrow-start') {
      const dx = pt.x - action.startX;
      const dy = pt.y - action.startY;
      commitActive(
        (bp) => ({
          ...bp,
          arrows: bp.arrows.map((a) =>
            a.id === action.id ? { ...a, x1: action.origX + dx, y1: action.origY + dy } : a
          ),
        }),
        false
      );
      return;
    }

    if (action.mode === 'move-arrow-end') {
      const dx = pt.x - action.startX;
      const dy = pt.y - action.startY;
      commitActive(
        (bp) => ({
          ...bp,
          arrows: bp.arrows.map((a) =>
            a.id === action.id ? { ...a, x2: action.origX + dx, y2: action.origY + dy } : a
          ),
        }),
        false
      );
    }
  };

  const handleSvgMouseUp = () => {
    const action = dragActionRef.current;
    dragActionRef.current = null;

    if (action?.mode === 'marquee' && marquee) {
      const minX = Math.min(marquee.x1, marquee.x2);
      const maxX = Math.max(marquee.x1, marquee.x2);
      const minY = Math.min(marquee.y1, marquee.y2);
      const maxY = Math.max(marquee.y1, marquee.y2);
      if (maxX - minX > 8 || maxY - minY > 8) {
        const picked: SelectionItem[] = [];
        active.shapes.forEach((s) => {
          const isBg = Boolean(s.dashed && s.w >= 350 && s.h >= 250);
          if (isBg && lockFrames) return;
          const cx = s.x + s.w / 2;
          const cy = s.y + s.h / 2;
          if (cx >= minX && cx <= maxX && cy >= minY && cy <= maxY) {
            picked.push({ type: 'shape', id: s.id });
          }
        });
        active.callouts.forEach((c) => {
          if (c.labelX >= minX && c.labelX <= maxX && c.labelY >= minY && c.labelY <= maxY) {
            picked.push({ type: 'callout', id: c.id });
          }
        });
        active.arrows.forEach((a) => {
          const mx = (a.x1 + a.x2) / 2;
          const my = (a.y1 + a.y2) / 2;
          if (mx >= minX && mx <= maxX && my >= minY && my <= maxY) {
            picked.push({ type: 'arrow', id: a.id });
          }
        });
        setSelection(picked);
      }
      setMarquee(null);
      return;
    }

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
        commitActive((bp) => ({ ...bp, shapes: [...bp.shapes, created] }), true);
        setSelection([{ type: 'shape', id: created.id }]);
        setTool('select');
        setDraftLabel('');
        setDismissedEmptyPrompt(true);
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
        commitActive((bp) => ({ ...bp, arrows: [...bp.arrows, created] }), true);
        setSelection([{ type: 'arrow', id: created.id }]);
        setTool('select');
        setDraftLabel('');
        setDismissedEmptyPrompt(true);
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
        commitActive((bp) => ({ ...bp, callouts: [...bp.callouts, created] }), true);
        setSelection([{ type: 'callout', id: created.id }]);
        setTool('select');
        setDraftLabel('');
        setDraftSublabel('');
        setDismissedEmptyPrompt(true);
        retroSfx.add();
      }
    }

    setDrawPreview(null);
  };

  const handleCreateEmptyBlueprint = () => {
    const created: LevelBlueprint = {
      id: `bp-${Date.now()}`,
      name: `Estructura ${list.length + 1}`,
      worldType: 'Sin definir',
      width: 1100,
      height: 740,
      shapes: [],
      arrows: [],
      callouts: [],
      updatedAt: new Date().toISOString(),
    };
    onChangeBlueprints([...list, created]);
    setActiveId(created.id);
    setSelection([]);
    setPast([]);
    setFuture([]);
    setDismissedEmptyPrompt(false);
    setEmptyStructureName(created.name);
    setEmptyStructureType('Fortaleza');
    retroSfx.add();
    onNotify('Plano vacío creado — define qué es la estructura para empezar');
  };

  const handleClearCurrentBlueprint = () => {
    commitActive(
      (bp) => ({
        ...bp,
        shapes: [],
        arrows: [],
        callouts: [],
      }),
      true
    );
    setSelection([]);
    setDismissedEmptyPrompt(false);
    setEmptyStructureName(active.name);
    setEmptyStructureType(active.worldType === 'Sin definir' ? 'Aldea' : active.worldType);
    retroSfx.delete();
    onNotify('Plano limpiado (Ctrl+Z para deshacer)');
  };

  const handleApplyEmptyStructure = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenType = emptyStructureType.trim() || 'Estructura';
    const chosenName = emptyStructureName.trim() || `Plano: ${chosenType}`;
    const roleMap: Record<string, BlueprintSectionRole> = {
      Aldea: 'aldea',
      Fortaleza: 'fortaleza',
      Campamento: 'aldea',
      'Mazmorra / Cueva': 'mazmorra',
      'Arena de Jefe': 'peligro',
      'Templo / Santuario': 'plaza',
      'Mundo Abierto': 'aldea',
    };
    const role: BlueprintSectionRole = roleMap[chosenType] || 'fortaleza';

    commitActive(
      (bp) => ({
        ...bp,
        name: chosenName,
        worldType: chosenType,
        shapes: emptyCreatePerimeter
          ? [
              {
                id: `sh-perim-${Date.now()}`,
                kind: 'rect',
                x: 80,
                y: 40,
                w: Math.max(300, bp.width - 160),
                h: Math.max(240, bp.height - 80),
                role,
                label: `PERÍMETRO: ${chosenType.toUpperCase()}`,
                description: `Estructura principal tipo ${chosenType}.`,
                dashed: true,
              },
            ]
          : [],
      }),
      true
    );
    setDismissedEmptyPrompt(true);
    retroSfx.exportOk();
    onNotify(`Estructura "${chosenType}" lista para diseñar`);
  };

  const handleResizeBlueprintCanvas = (dw: number, dh: number) => {
    commitActive(
      (bp) => ({
        ...bp,
        width: Math.min(4000, Math.max(600, bp.width + dw)),
        height: Math.min(3000, Math.max(450, bp.height + dh)),
      }),
      true
    );
    retroSfx.add();
  };

  const handleDuplicateSelectedShape = (sh: BlueprintShape) => {
    const copy: BlueprintShape = {
      ...sh,
      id: `sh-${Date.now()}`,
      x: sh.x + 30,
      y: sh.y + 30,
      label: `${sh.label} (copia)`,
    };
    commitActive((bp) => ({ ...bp, shapes: [...bp.shapes, copy] }), true);
    setSelection([{ type: 'shape', id: copy.id }]);
    retroSfx.add();
  };

  const moveShapeOrder = (id: string, dir: 'up' | 'down') => {
    commitActive((bp) => {
      const idx = bp.shapes.findIndex((s) => s.id === id);
      if (idx === -1) return bp;
      const next = [...bp.shapes];
      const swap = dir === 'up' ? idx + 1 : idx - 1;
      if (swap < 0 || swap >= next.length) return bp;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return { ...bp, shapes: next };
    }, true);
    retroSfx.click();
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

  const primarySelected = selection.length === 1 ? selection[0] : null;
  const selectedShape =
    primarySelected?.type === 'shape'
      ? active.shapes.find((s) => s.id === primarySelected.id) || null
      : null;
  const selectedArrow =
    primarySelected?.type === 'arrow'
      ? active.arrows.find((a) => a.id === primarySelected.id) || null
      : null;
  const selectedCallout =
    primarySelected?.type === 'callout'
      ? active.callouts.find((c) => c.id === primarySelected.id) || null
      : null;

  const isEmptyBlueprint =
    active.shapes.length === 0 && active.arrows.length === 0 && active.callouts.length === 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
      {/* Pro Top Bar: Select / Undo / Redo / Delete / Tools / Custom Size */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '7px 14px',
          background: '#161930',
          borderBottom: '2px solid #2c3158',
          flexWrap: 'wrap',
        }}
      >
        {/* Undo / Redo (Ctrl+Z / Ctrl+Y) */}
        <div className="pixel-panel-dark" style={{ display: 'flex', gap: 3, padding: 3 }}>
          <button
            className="pixel-btn pixel-btn-sm"
            disabled={past.length === 0}
            onClick={handleUndo}
            title="Deshacer (Ctrl+Z)"
          >
            <Undo2 size={12} />
          </button>
          <button
            className="pixel-btn pixel-btn-sm"
            disabled={future.length === 0}
            onClick={handleRedo}
            title="Rehacer (Ctrl+Y)"
          >
            <Redo2 size={12} />
          </button>
        </div>

        {/* Dedicated Select + Draw Tools */}
        <div className="pixel-panel-dark" style={{ display: 'flex', gap: 3, padding: 3, flexWrap: 'wrap' }}>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'select' ? 'pixel-btn-cyan' : ''}`}
            onClick={() => setTool('select')}
            title="Seleccionar (clic, Shift+clic o arrastra cuadro) y mover figuras"
          >
            <MousePointer2 size={12} /> SELECCIONAR
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'rect' ? 'pixel-btn-green' : ''}`}
            onClick={() => setTool('rect')}
            title="Dibujar rectángulo"
          >
            <Square size={12} /> RECT
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'rounded' ? 'pixel-btn-green' : ''}`}
            onClick={() => setTool('rounded')}
            title="Dibujar sala redondeada"
          >
            <RectangleHorizontal size={12} /> SALA
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'circle' ? 'pixel-btn-green' : ''}`}
            onClick={() => setTool('circle')}
            title="Dibujar círculo o plaza"
          >
            <Circle size={12} /> CÍRCULO
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'arrow' ? 'pixel-btn-purple' : ''}`}
            onClick={() => setTool('arrow')}
            title="Dibujar camino o flecha"
          >
            <ArrowRight size={12} /> FLECHA
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'callout' ? 'pixel-btn-gold' : ''}`}
            onClick={() => setTool('callout')}
            title="Etiquetador con línea de llamada"
          >
            <Tag size={12} /> ETIQUETA
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${tool === 'delete' ? 'pixel-btn-danger' : ''}`}
            onClick={() => setTool('delete')}
            title="Borrador: clic en cualquier figura para eliminarla"
          >
            <Eraser size={12} /> BORRADOR
          </button>
        </div>

        {/* Dedicated Delete Selected Button */}
        <button
          className="pixel-btn pixel-btn-sm pixel-btn-danger"
          disabled={selection.length === 0}
          onClick={deleteSelection}
          title="Eliminar elementos seleccionados (Tecla Supr / Delete)"
        >
          <Trash2 size={12} /> ELIMINAR{selection.length > 0 ? ` (${selection.length})` : ''}
        </button>

        {/* Blueprint Selector + New Blank + Clear */}
        <select
          className="pixel-select"
          style={{ width: 165, padding: '5px 6px', fontSize: 11 }}
          value={active.id}
          onChange={(e) => {
            setActiveId(e.target.value);
            setSelection([]);
            setPast([]);
            setFuture([]);
            setDismissedEmptyPrompt(false);
          }}
        >
          {list.map((b) => (
            <option key={b.id} value={b.id}>
              [{b.worldType}] {b.name}
            </option>
          ))}
        </select>

        <button
          className="pixel-btn pixel-btn-sm pixel-btn-cyan"
          onClick={handleCreateEmptyBlueprint}
          title="Crear un plano en blanco y definir qué estructura es"
        >
          <FilePlus2 size={12} /> NUEVO VACÍO
        </button>

        <button
          className="pixel-btn pixel-btn-sm"
          onClick={handleClearCurrentBlueprint}
          title="Limpiar este plano para empezar desde cero"
        >
          LIMPIAR
        </button>

        {/* Custom Blueprint Size Controls */}
        <div
          className="pixel-panel-dark"
          style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '2px 6px' }}
        >
          <span className="pixel-label" style={{ fontSize: 9 }}>
            MEDIDA:
          </span>
          <input
            type="number"
            className="pixel-input"
            style={{ width: 56, padding: '2px 4px', fontSize: 11 }}
            min={600}
            max={4000}
            step={50}
            value={active.width}
            onChange={(e) =>
              commitActive(
                (bp) => ({
                  ...bp,
                  width: Math.min(4000, Math.max(600, Number(e.target.value) || 960)),
                }),
                true
              )
            }
          />
          <span style={{ fontSize: 10, color: '#9da4d4' }}>×</span>
          <input
            type="number"
            className="pixel-input"
            style={{ width: 56, padding: '2px 4px', fontSize: 11 }}
            min={450}
            max={3000}
            step={50}
            value={active.height}
            onChange={(e) =>
              commitActive(
                (bp) => ({
                  ...bp,
                  height: Math.min(3000, Math.max(450, Number(e.target.value) || 660)),
                }),
                true
              )
            }
          />
          <button
            className="pixel-btn pixel-btn-sm pixel-btn-green"
            style={{ padding: '2px 5px', fontSize: 9 }}
            onClick={() => handleResizeBlueprintCanvas(240, 180)}
          >
            <Expand size={10} /> +GRANDE
          </button>
        </div>

        <button
          className={`pixel-btn pixel-btn-sm ${lockFrames ? 'pixel-btn-purple' : ''}`}
          onClick={() => setLockFrames((v) => !v)}
          title="Bloquear/desbloquear perímetros punteados de fondo"
        >
          {lockFrames ? <Lock size={11} /> : <Unlock size={11} />}
        </button>

        <button
          className={`pixel-btn pixel-btn-sm ${snapEnabled ? 'pixel-btn-gold' : ''}`}
          onClick={() => setSnapEnabled((v) => !v)}
          title="Ajuste automático a cuadrícula de 10px"
        >
          SNAP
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

      {/* Main Split: Left Pro Sidebar | Right Blueprint Canvas */}
      <div style={{ display: 'grid', gridTemplateColumns: '325px 1fr', flex: 1, minHeight: 0 }}>
        <aside
          style={{
            borderRight: '3px solid #2c3158',
            background: '#121426',
            padding: 12,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 11,
          }}
        >
          {/* Blueprint Identity (Always editable — what structure is this?) */}
          <div className="pixel-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div className="pixel-label" style={{ color: '#7bf1a8' }}>
              IDENTIDAD DE LA ESTRUCTURA
            </div>
            <input
              className="pixel-input"
              style={{ padding: '5px 7px', fontSize: 12 }}
              value={active.name}
              onChange={(e) => commitActive((bp) => ({ ...bp, name: e.target.value }), false)}
              placeholder="Nombre del plano"
            />
            <div style={{ display: 'flex', gap: 4 }}>
              <input
                className="pixel-input"
                style={{ padding: '4px 6px', fontSize: 11, flex: 1 }}
                value={active.worldType}
                onChange={(e) =>
                  commitActive((bp) => ({ ...bp, worldType: e.target.value }), false)
                }
                placeholder="Qué es: Aldea, Fortaleza, Templo..."
                list="blueprint-world-types"
              />
              <datalist id="blueprint-world-types">
                {WORLD_TYPE_PRESETS.map((wt) => (
                  <option key={wt} value={wt} />
                ))}
              </datalist>
            </div>
          </div>

          {/* 1-Click Creator */}
          <div className="pixel-panel" style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div className="pixel-title" style={{ fontSize: 10, color: '#00f5d4' }}>
              + AÑADIR SECCIÓN / ETIQUETA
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
              placeholder="Nombre (ej: Casa pescador, Plaza...)"
            />

            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#cbd5e1', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={draftDashed}
                onChange={(e) => setDraftDashed(e.target.checked)}
              />
              Borde punteado (perímetros / zonas)
            </label>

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

          {/* Selection Inspector */}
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
              🏷 ETIQUETADOR — SELECCIÓN ({selection.length})
            </div>

            {selection.length > 1 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 11, color: '#dbe2ff' }}>
                  Tienes <strong>{selection.length} elementos seleccionados</strong>. Arrastra cualquiera para moverlos todos juntos o elimínalos:
                </div>
                <button className="pixel-btn pixel-btn-sm pixel-btn-danger" onClick={deleteSelection}>
                  <Trash2 size={12} /> ELIMINAR LOS {selection.length} SELECCIONADOS
                </button>
              </div>
            )}

            {selectedShape && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                  <span className="pixel-label">SECCIÓN ({selectedShape.kind.toUpperCase()})</span>
                  <div style={{ display: 'flex', gap: 3 }}>
                    <button
                      className="pixel-btn pixel-btn-sm"
                      style={{ padding: '2px 5px' }}
                      title="Traer al frente"
                      onClick={() => moveShapeOrder(selectedShape.id, 'up')}
                    >
                      <ArrowUp size={11} />
                    </button>
                    <button
                      className="pixel-btn pixel-btn-sm"
                      style={{ padding: '2px 5px' }}
                      title="Enviar atrás"
                      onClick={() => moveShapeOrder(selectedShape.id, 'down')}
                    >
                      <ArrowDown size={11} />
                    </button>
                    <button
                      className="pixel-btn pixel-btn-sm pixel-btn-gold"
                      style={{ padding: '2px 5px' }}
                      title="Duplicar"
                      onClick={() => handleDuplicateSelectedShape(selectedShape)}
                    >
                      <Copy size={11} />
                    </button>
                    <button
                      className="pixel-btn pixel-btn-sm pixel-btn-danger"
                      style={{ padding: '2px 5px' }}
                      title="Eliminar"
                      onClick={deleteSelection}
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
                      commitActive(
                        (bp) => ({
                          ...bp,
                          shapes: bp.shapes.map((s) =>
                            s.id === selectedShape.id
                              ? { ...s, role: e.target.value as BlueprintSectionRole }
                              : s
                          ),
                        }),
                        true
                      )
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
                      commitActive(
                        (bp) => ({
                          ...bp,
                          shapes: bp.shapes.map((s) =>
                            s.id === selectedShape.id ? { ...s, label: e.target.value } : s
                          ),
                        }),
                        false
                      )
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
                      commitActive(
                        (bp) => ({
                          ...bp,
                          shapes: bp.shapes.map((s) =>
                            s.id === selectedShape.id ? { ...s, description: e.target.value } : s
                          ),
                        }),
                        false
                      )
                    }
                    placeholder="Qué hay dentro, quién vive aquí..."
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
                        commitActive(
                          (bp) => ({
                            ...bp,
                            shapes: bp.shapes.map((s) =>
                              s.id === selectedShape.id
                                ? { ...s, w: Math.max(30, Number(e.target.value)) }
                                : s
                            ),
                          }),
                          false
                        )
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
                        commitActive(
                          (bp) => ({
                            ...bp,
                            shapes: bp.shapes.map((s) =>
                              s.id === selectedShape.id
                                ? { ...s, h: Math.max(30, Number(e.target.value)) }
                                : s
                            ),
                          }),
                          false
                        )
                      }
                    />
                  </div>
                </div>

                <SpritePicker
                  selectedId={selectedShape.pixelArtId}
                  onSelect={(item) =>
                    commitActive(
                      (bp) => ({
                        ...bp,
                        shapes: bp.shapes.map((s) =>
                          s.id === selectedShape.id
                            ? { ...s, pixelArtId: item ? item.id : undefined }
                            : s
                        ),
                      }),
                      true
                    )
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
                    onClick={deleteSelection}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
                <input
                  className="pixel-input"
                  style={{ padding: '5px 7px', fontSize: 12 }}
                  value={selectedCallout.text}
                  onChange={(e) =>
                    commitActive(
                      (bp) => ({
                        ...bp,
                        callouts: bp.callouts.map((c) =>
                          c.id === selectedCallout.id ? { ...c, text: e.target.value } : c
                        ),
                      }),
                      false
                    )
                  }
                />
                <input
                  className="pixel-input"
                  style={{ padding: '5px 7px', fontSize: 11 }}
                  value={selectedCallout.sublabel || ''}
                  onChange={(e) =>
                    commitActive(
                      (bp) => ({
                        ...bp,
                        callouts: bp.callouts.map((c) =>
                          c.id === selectedCallout.id ? { ...c, sublabel: e.target.value } : c
                        ),
                      }),
                      false
                    )
                  }
                  placeholder="Subtítulo (Aldea, Fortaleza, NPC...)"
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
                    onClick={deleteSelection}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
                <input
                  className="pixel-input"
                  style={{ padding: '5px 7px', fontSize: 12 }}
                  value={selectedArrow.label}
                  onChange={(e) =>
                    commitActive(
                      (bp) => ({
                        ...bp,
                        arrows: bp.arrows.map((a) =>
                          a.id === selectedArrow.id ? { ...a, label: e.target.value } : a
                        ),
                      }),
                      false
                    )
                  }
                />
              </>
            )}

            {selection.length === 0 && (
              <div style={{ fontSize: 11, color: '#9da4d4', lineHeight: 1.45 }}>
                • <strong>Ctrl+Z / Ctrl+Y</strong> para deshacer o rehacer.<br />
                • En <strong>SELECCIONAR</strong>, arrastra un cuadro para elegir varias figuras juntas o pulsa <strong>Supr</strong> para eliminar.
              </div>
            )}
          </div>
        </aside>

        {/* Right Scrollable & Zoomable Blueprint Canvas */}
        <div
          style={{
            flex: 1,
            background: '#080a16',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            overflow: 'hidden',
            position: 'relative',
          }}
        >
          {/* Empty Blueprint Structure Setup Overlay ("si no hay nada yo poner qué es la estructura") */}
          {isEmptyBlueprint && !dismissedEmptyPrompt && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 30,
                background: 'rgba(8, 10, 22, 0.78)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 20,
              }}
            >
              <form
                onSubmit={handleApplyEmptyStructure}
                className="pixel-panel"
                style={{
                  width: '100%',
                  maxWidth: 480,
                  padding: 18,
                  borderColor: '#00f5d4',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div className="pixel-title" style={{ fontSize: 12, color: '#00f5d4' }}>
                  PLANO EN BLANCO — ¿QUÉ ES ESTA ESTRUCTURA?
                </div>
                <div style={{ fontSize: 12, color: '#cbd5e1', lineHeight: 1.45 }}>
                  Elige o escribe qué lugar vas a diseñar (Aldea, Fortaleza, Cueva de Duendes, Templo...) para preparar el plano a tu medida:
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {WORLD_TYPE_PRESETS.map((wt) => (
                    <button
                      key={wt}
                      type="button"
                      className={`pixel-btn pixel-btn-sm ${
                        emptyStructureType === wt ? 'pixel-btn-gold' : ''
                      }`}
                      onClick={() => setEmptyStructureType(wt)}
                    >
                      {wt}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
                    TIPO DE ESTRUCTURA (LIBRE)
                  </label>
                  <input
                    className="pixel-input"
                    value={emptyStructureType}
                    onChange={(e) => setEmptyStructureType(e.target.value)}
                    placeholder="Ej: Fortaleza Subterránea, Aldea Pesquera, Arena..."
                    required
                  />
                </div>

                <div>
                  <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
                    NOMBRE DEL PLANO
                  </label>
                  <input
                    className="pixel-input"
                    value={emptyStructureName}
                    onChange={(e) => setEmptyStructureName(e.target.value)}
                    placeholder="Ej: Fortaleza de los Duendes — Fase 2"
                  />
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={emptyCreatePerimeter}
                    onChange={(e) => setEmptyCreatePerimeter(e.target.checked)}
                  />
                  Crear automáticamente el perímetro punteado de la estructura
                </label>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                  <button
                    type="button"
                    className="pixel-btn pixel-btn-sm"
                    onClick={() => setDismissedEmptyPrompt(true)}
                  >
                    DEJAR COMPLETAMENTE VACÍO
                  </button>
                  <button type="submit" className="pixel-btn pixel-btn-cyan">
                    DEFINIR ESTRUCTURA Y EMPEZAR
                  </button>
                </div>
              </form>
            </div>
          )}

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
                onMouseLeave={() => {
                  setCursorCoords(null);
                  handleSvgMouseUp();
                }}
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

                {/* 1. Shapes */}
                {active.shapes.map((sh) => {
                  const meta = BLUEPRINT_ROLE_META[sh.role] || BLUEPRINT_ROLE_META.casa;
                  const sel = isSelected('shape', sh.id);
                  const sprite = sh.pixelArtId ? pixelById.get(sh.pixelArtId) : undefined;
                  const cx = sh.x + sh.w / 2;
                  const cy = sh.y + sh.h / 2;
                  const isBackgroundFrame = Boolean(sh.dashed && sh.w >= 350 && sh.h >= 250);
                  const ignoreFillEvents = isBackgroundFrame && lockFrames;

                  const onShapeDown = (e: React.MouseEvent) => {
                    if (ignoreFillEvents) return;
                    if (tool === 'delete') {
                      e.stopPropagation();
                      commitActive(
                        (bp) => ({ ...bp, shapes: bp.shapes.filter((s) => s.id !== sh.id) }),
                        true
                      );
                      setSelection((prev) => prev.filter((it) => it.id !== sh.id));
                      retroSfx.delete();
                      return;
                    }
                    if (tool !== 'select') return;
                    e.stopPropagation();

                    const pt = clientToSvg(e);
                    let nextSel: SelectionItem[];
                    if (e.shiftKey) {
                      nextSel = sel
                        ? selection.filter((it) => !(it.type === 'shape' && it.id === sh.id))
                        : [...selection, { type: 'shape', id: sh.id }];
                    } else if (sel && selection.length > 1) {
                      nextSel = selection;
                    } else {
                      nextSel = [{ type: 'shape', id: sh.id }];
                    }
                    setSelection(nextSel);
                    if (nextSel.length > 0) startMultiMove(nextSel, pt);
                  };

                  return (
                    <g
                      key={sh.id}
                      onMouseDown={onShapeDown}
                      style={{
                        pointerEvents: ignoreFillEvents ? 'none' : 'all',
                        cursor: ignoreFillEvents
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
                          stroke={sel ? '#ffffff' : meta.stroke}
                          strokeWidth={sel ? 3 : 2.5}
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
                          stroke={sel ? '#ffffff' : meta.stroke}
                          strokeWidth={sel ? 3 : 2.5}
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

                      {sel && selection.length === 1 && tool === 'select' && (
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
                            pushUndoSnapshot(active);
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

                {/* 2. Arrows */}
                {active.arrows.map((ar) => {
                  const sel = isSelected('arrow', ar.id);
                  const midX = (ar.x1 + ar.x2) / 2;
                  const midY = (ar.y1 + ar.y2) / 2;
                  return (
                    <g
                      key={ar.id}
                      onMouseDown={(e) => {
                        if (tool === 'delete') {
                          e.stopPropagation();
                          commitActive(
                            (bp) => ({ ...bp, arrows: bp.arrows.filter((a) => a.id !== ar.id) }),
                            true
                          );
                          setSelection((prev) => prev.filter((it) => it.id !== ar.id));
                          retroSfx.delete();
                          return;
                        }
                        if (tool !== 'select') return;
                        e.stopPropagation();
                        const pt = clientToSvg(e);
                        const nextSel: SelectionItem[] = e.shiftKey
                          ? [...selection, { type: 'arrow', id: ar.id }]
                          : [{ type: 'arrow', id: ar.id }];
                        setSelection(nextSel);
                        startMultiMove(nextSel, pt);
                      }}
                      style={{ cursor: tool === 'select' ? 'move' : undefined }}
                    >
                      <line
                        x1={ar.x1}
                        y1={ar.y1}
                        x2={ar.x2}
                        y2={ar.y2}
                        stroke={sel ? '#ffffff' : ar.color}
                        strokeWidth={sel ? 4.5 : 3.5}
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
                      {sel && selection.length === 1 && tool === 'select' && (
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
                              pushUndoSnapshot(active);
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
                              pushUndoSnapshot(active);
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
                  const sel = isSelected('callout', co.id);
                  const boxW = Math.max(115, co.text.length * 7.8 + 20);
                  const boxH = co.sublabel ? 36 : 24;
                  return (
                    <g key={co.id}>
                      <line
                        x1={co.anchorX}
                        y1={co.anchorY}
                        x2={co.labelX}
                        y2={co.labelY}
                        stroke={sel ? '#ffffff' : co.color}
                        strokeWidth={2}
                      />
                      <circle
                        cx={co.anchorX}
                        cy={co.anchorY}
                        r={sel ? 7 : 5}
                        fill={co.color}
                        stroke="#070811"
                        strokeWidth={2}
                        style={{ cursor: tool === 'select' ? 'move' : 'pointer' }}
                        onMouseDown={(e) => {
                          if (tool === 'delete') {
                            e.stopPropagation();
                            commitActive(
                              (bp) => ({ ...bp, callouts: bp.callouts.filter((c) => c.id !== co.id) }),
                              true
                            );
                            retroSfx.delete();
                            return;
                          }
                          if (tool !== 'select') return;
                          e.stopPropagation();
                          pushUndoSnapshot(active);
                          setSelection([{ type: 'callout', id: co.id }]);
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
                            commitActive(
                              (bp) => ({ ...bp, callouts: bp.callouts.filter((c) => c.id !== co.id) }),
                              true
                            );
                            retroSfx.delete();
                            return;
                          }
                          if (tool !== 'select') return;
                          e.stopPropagation();
                          pushUndoSnapshot(active);
                          setSelection([{ type: 'callout', id: co.id }]);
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
                          stroke={sel ? '#ffffff' : co.color}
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

                {/* Marquee Multi-Selection Rectangle */}
                {marquee && (
                  <rect
                    x={Math.min(marquee.x1, marquee.x2)}
                    y={Math.min(marquee.y1, marquee.y2)}
                    width={Math.abs(marquee.x2 - marquee.x1)}
                    height={Math.abs(marquee.y2 - marquee.y1)}
                    fill="rgba(0, 245, 212, 0.14)"
                    stroke="#00f5d4"
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                    style={{ pointerEvents: 'none' }}
                  />
                )}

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
              gap: 10,
            }}
          >
            <span>
              {tool === 'select' &&
                '🖱 SELECCIONAR: clic o arrastra cuadro para elegir 1 o varias figuras • Arrastra para mover • Ctrl+Z deshacer • Supr eliminar.'}
              {(tool === 'rect' || tool === 'rounded' || tool === 'circle') &&
                '✏️ DIBUJAR: clic o arrastra en cualquier lugar del plano.'}
              {tool === 'arrow' && '➔ FLECHA: clic en inicio y arrastra hacia el destino.'}
              {tool === 'callout' && '🏷 ETIQUETA: clic en el punto y arrastra hacia el cartel.'}
              {tool === 'delete' && '🧹 BORRADOR: clic encima de cualquier elemento para borrarlo.'}
            </span>
            <span style={{ fontFamily: 'var(--font-retro)', fontSize: 10, color: '#00f5d4' }}>
              {cursorCoords ? `X:${cursorCoords.x} Y:${cursorCoords.y} • ` : ''}
              {active.width}×{active.height} • {active.shapes.length} SECC.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
