import React, { useMemo, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  Camera,
  Check,
  CheckCircle2,
  Compass,
  Edit3,
  GitBranch,
  Hand,
  Image as ImageIcon,
  Link2,
  MessageSquare,
  Paintbrush,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  PlusCircle,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CATEGORY_META,
  STATUS_META,
  type AssetItem,
  type CardConnection,
  type DevProfile,
  type IdeaCard,
  type IdeaCategory,
  type IdeaStatus,
} from '../types/board';
import { uploadAssetFile, type SyncMode } from '../services/syncService';
import { PixelAvatar } from './PixelAvatar';
import { PixelSketchModal } from './PixelSketchModal';
import { SpritePicker } from './SpritePicker';
import { retroSfx } from '../utils/retroSfx';

interface WhiteboardViewProps {
  roomCode: string;
  syncMode: SyncMode;
  cards: IdeaCard[];
  connections: CardConnection[];
  assets: AssetItem[];
  designReminders: string[];
  profile: DevProfile;
  onChangeCards: (next: IdeaCard[]) => void;
  onChangeConnections: (next: CardConnection[]) => void;
  onChangeReminders: (next: string[]) => void;
  onAddAsset: (asset: AssetItem) => void;
  onSendIdeaToLab: (card: IdeaCard) => void;
  onNotify: (msg: string) => void;
}

const STATUS_ORDER: IdeaStatus[] = ['idea', 'en_proceso', 'solucionado'];

export const WhiteboardView: React.FC<WhiteboardViewProps> = ({
  roomCode,
  syncMode,
  cards,
  connections,
  assets,
  designReminders,
  profile,
  onChangeCards,
  onChangeConnections,
  onChangeReminders,
  onAddAsset,
  onSendIdeaToLab,
  onNotify,
}) => {
  const [pan, setPan] = useState({ x: 24, y: 20 });
  const [zoom, setZoom] = useState(0.95);
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ mx: 0, my: 0, px: 0, py: 0 });

  const [draggingCard, setDraggingCard] = useState<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const [showLeftDock, setShowLeftDock] = useState(true);
  const [boardTool, setBoardTool] = useState<'move' | 'add' | 'delete'>('move');
  const [showReminderFloating, setShowReminderFloating] = useState(true);
  const [newReminderDraft, setNewReminderDraft] = useState('');

  // Quick Card Creator Form state (below ADD CARD)
  const [newCat, setNewCat] = useState<IdeaCategory>('escenario');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newWhatGreat, setNewWhatGreat] = useState('');
  const [newProgressionUnlock, setNewProgressionUnlock] = useState('');
  const [newEnemyTier, setNewEnemyTier] = useState<'Enemigo' | 'Subjefe' | 'Jefe'>('Subjefe');
  const [newEnemyMoves, setNewEnemyMoves] = useState('');
  const [newNpcWhy, setNewNpcWhy] = useState('');
  const [newNpcRole, setNewNpcRole] = useState('');
  const [newDeepLore, setNewDeepLore] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newAssetId, setNewAssetId] = useState('');
  const [newParentId, setNewParentId] = useState('');
  const [newConnLabel, setNewConnLabel] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const creatorFileRef = useRef<HTMLInputElement>(null);

  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [connectingFromId, setConnectingFromId] = useState<string | null>(null);
  const [editingConn, setEditingConn] = useState<CardConnection | null>(null);
  const [openCommentsCardId, setOpenCommentsCardId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [sketchCardId, setSketchCardId] = useState<string | null>(null);

  // Resolution modal for marking Bug / Error de Diseño as solved
  const [resolvingCard, setResolvingCard] = useState<IdeaCard | null>(null);
  const [resolutionDraft, setResolutionDraft] = useState('');

  const [filterCat, setFilterCat] = useState<IdeaCategory | 'all'>('all');
  const [searchText, setSearchText] = useState('');

  const stageRef = useRef<HTMLDivElement>(null);

  const assetMap = useMemo(() => new Map(assets.map((a) => [a.id, a])), [assets]);

  const visibleCards = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return cards.filter((c) => {
      if (filterCat !== 'all' && c.category !== filterCat) return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.body.toLowerCase().includes(q) &&
        !(c.details?.deepLore || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [cards, filterCat, searchText]);

  const visibleIds = useMemo(() => new Set(visibleCards.map((c) => c.id)), [visibleCards]);

  const handleUploadCardImage = async (
    file: File,
    categoryForGallery: IdeaCategory
  ): Promise<string> => {
    const url = await uploadAssetFile(roomCode, file, syncMode);
    onAddAsset({
      id: `asset-card-${Date.now()}`,
      name: file.name.replace(/\.[^.]+$/, '') || 'Captura tablero',
      kind: 'image',
      category:
        categoryForGallery === 'bug' || categoryForGallery === 'error_diseno'
          ? 'Capturas Bug'
          : categoryForGallery === 'personaje'
            ? 'Personajes'
            : 'Escenarios',
      url,
      notes: 'Subida directamente desde una tarjeta del pizarrón.',
      tags: [categoryForGallery],
      authorName: profile.name,
      createdAt: new Date().toISOString(),
      comments: [],
    });
    return url;
  };

  const handleCreatorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const now = new Date().toISOString();
    const parentCard = newParentId ? cards.find((c) => c.id === newParentId) : undefined;
    const offset = (cards.length % 5) * 28;
    const x = parentCard
      ? parentCard.x + parentCard.width + 80
      : Math.round((-pan.x + 80 + offset) / zoom);
    const y = parentCard ? parentCard.y + 20 : Math.round((-pan.y + 60 + offset) / zoom);

    const created: IdeaCard = {
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: newTitle.trim(),
      body: newBody.trim() || 'Describe los detalles aquí...',
      category: newCat,
      status: 'idea',
      x,
      y,
      width: 300,
      authorName: profile.name,
      authorAvatar: profile.avatarId,
      authorColor: profile.color,
      imageUrl: newImageUrl || undefined,
      assetId: newAssetId || undefined,
      details: {
        whatMakesItGreat: newWhatGreat.trim() || undefined,
        progressionUnlock: newProgressionUnlock.trim() || undefined,
        enemyTier: newCat === 'enemigo' ? newEnemyTier : undefined,
        enemyMoves: newCat === 'enemigo' && newEnemyMoves.trim() ? newEnemyMoves.trim() : undefined,
        npcWhyHere: newNpcWhy.trim() || undefined,
        npcRoleAction: newNpcRole.trim() || undefined,
        deepLore: newDeepLore.trim() || undefined,
      },
      votes: [],
      comments: [],
      createdAt: now,
      updatedAt: now,
    };

    const nextCards = [...cards, created];
    onChangeCards(nextCards);

    if (parentCard) {
      onChangeConnections([
        ...connections,
        {
          id: `conn-${Date.now()}`,
          fromId: parentCard.id,
          toId: created.id,
          label:
            newConnLabel.trim() ||
            (newCat === 'historia'
              ? 'Historia del lugar'
              : newCat === 'personaje'
                ? 'Habita / aparece aquí'
                : newCat === 'escenario'
                  ? 'Conecta camino a'
                  : 'Relacionado'),
          color: CATEGORY_META[newCat].color,
        },
      ]);
      retroSfx.connect();
    } else {
      retroSfx.add();
    }

    setSelectedCardId(created.id);
    setNewTitle('');
    setNewBody('');
    setNewWhatGreat('');
    setNewProgressionUnlock('');
    setNewEnemyMoves('');
    setNewNpcWhy('');
    setNewNpcRole('');
    setNewDeepLore('');
    setNewImageUrl('');
    setNewAssetId('');
    setNewConnLabel('');
    onNotify(`Tarjeta "${created.title}" añadida al pizarrón`);
  };

  // One-click spawn a connected child card (e.g. Escenario -> Historia / NPC / Escenario)
  const spawnConnectedCard = (parent: IdeaCard, childCat: IdeaCategory, defaultLabel: string) => {
    const now = new Date().toISOString();
    const siblingsCount = connections.filter((c) => c.fromId === parent.id).length;
    const child: IdeaCard = {
      id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title:
        childCat === 'historia'
          ? `Historia de: ${parent.title}`
          : childCat === 'personaje'
            ? `NPC en: ${parent.title}`
            : childCat === 'enemigo'
              ? `Jefe / Enemigo en: ${parent.title}`
              : `Zona conectada a: ${parent.title}`,
      body:
        childCat === 'historia'
          ? '¿Por qué existe este lugar? ¿Qué ocurrió aquí antes?'
          : childCat === 'personaje'
            ? 'Describe al personaje, por qué está aquí y qué hace en el juego.'
            : childCat === 'enemigo'
              ? 'Describe ataques, fases, debilidad y qué suelta o desbloquea al derrotarlo.'
              : 'Describe cómo se conecta este nuevo escenario y qué lo haría quedar bien.',
      category: childCat,
      status: 'idea',
      x: parent.x + parent.width + 90,
      y: parent.y + siblingsCount * 150,
      width: 300,
      authorName: profile.name,
      authorAvatar: profile.avatarId,
      authorColor: profile.color,
      details: {},
      votes: [],
      comments: [],
      createdAt: now,
      updatedAt: now,
    };

    onChangeCards([...cards, child]);
    onChangeConnections([
      ...connections,
      {
        id: `conn-${Date.now()}`,
        fromId: parent.id,
        toId: child.id,
        label: defaultLabel,
        color: CATEGORY_META[childCat].color,
      },
    ]);
    setSelectedCardId(child.id);
    setEditingCardId(child.id);
    retroSfx.connect();
    onNotify(`Tarjeta conectada (${CATEGORY_META[childCat].label}) creada`);
  };

  const updateCard = (id: string, patch: Partial<IdeaCard>) => {
    onChangeCards(
      cards.map((c) =>
        c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
      )
    );
  };

  const deleteCard = (id: string) => {
    retroSfx.delete();
    onChangeCards(cards.filter((c) => c.id !== id));
    onChangeConnections(connections.filter((cn) => cn.fromId !== id && cn.toId !== id));
    if (selectedCardId === id) setSelectedCardId(null);
    if (editingCardId === id) setEditingCardId(null);
  };

  const handleCardPointerDown = (e: React.MouseEvent, card: IdeaCard) => {
    e.stopPropagation();
    if (boardTool === 'delete') {
      deleteCard(card.id);
      return;
    }
    if (connectingFromId) {
      if (connectingFromId !== card.id) {
        const exists = connections.some(
          (cn) =>
            (cn.fromId === connectingFromId && cn.toId === card.id) ||
            (cn.fromId === card.id && cn.toId === connectingFromId)
        );
        if (!exists) {
          const fromCard = cards.find((c) => c.id === connectingFromId);
          const color = fromCard ? CATEGORY_META[fromCard.category].color : '#00f5d4';
          const newConn: CardConnection = {
            id: `conn-${Date.now()}`,
            fromId: connectingFromId,
            toId: card.id,
            label:
              card.category === 'historia'
                ? 'Historia del lugar'
                : card.category === 'personaje'
                  ? 'Personaje aquí'
                  : 'Conecta hacia',
            color,
          };
          onChangeConnections([...connections, newConn]);
          setEditingConn(newConn);
          retroSfx.connect();
          onNotify('Tarjetas conectadas — personaliza la etiqueta si deseas');
        }
      }
      setConnectingFromId(null);
      return;
    }

    setSelectedCardId(card.id);
    setDraggingCard({
      id: card.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: card.x,
      origY: card.y,
    });
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    if (connectingFromId) {
      setConnectingFromId(null);
      return;
    }
    if (boardTool === 'add' && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const x = Math.round(((e.clientX - rect.left - pan.x) / zoom) / 8) * 8;
      const y = Math.round(((e.clientY - rect.top - pan.y) / zoom) / 8) * 8;
      const now = new Date().toISOString();
      const quick: IdeaCard = {
        id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title: newTitle.trim() || `Nueva tarjeta (${CATEGORY_META[newCat].label})`,
        body: newBody.trim() || 'Haz doble clic para editar esta tarjeta...',
        category: newCat,
        status: 'idea',
        x,
        y,
        width: 300,
        authorName: profile.name,
        authorAvatar: profile.avatarId,
        authorColor: profile.color,
        imageUrl: newImageUrl || undefined,
        assetId: newAssetId || undefined,
        details: {
          enemyTier: newCat === 'enemigo' ? newEnemyTier : undefined,
        },
        votes: [],
        comments: [],
        createdAt: now,
        updatedAt: now,
      };
      onChangeCards([...cards, quick]);
      setSelectedCardId(quick.id);
      setEditingCardId(quick.id);
      retroSfx.add();
      return;
    }
    setSelectedCardId(null);
    setIsPanning(true);
    panStartRef.current = {
      mx: e.clientX,
      my: e.clientY,
      px: pan.x,
      py: pan.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (draggingCard) {
      const dx = (e.clientX - draggingCard.startX) / zoom;
      const dy = (e.clientY - draggingCard.startY) / zoom;
      const snappedX = Math.round((draggingCard.origX + dx) / 8) * 8;
      const snappedY = Math.round((draggingCard.origY + dy) / 8) * 8;
      onChangeCards(
        cards.map((c) =>
          c.id === draggingCard.id ? { ...c, x: snappedX, y: snappedY } : c
        )
      );
      return;
    }
    if (isPanning) {
      const dx = e.clientX - panStartRef.current.mx;
      const dy = e.clientY - panStartRef.current.my;
      setPan({ x: panStartRef.current.px + dx, y: panStartRef.current.py + dy });
    }
  };

  const handleMouseUp = () => {
    setDraggingCard(null);
    setIsPanning(false);
  };

  const handleExportPng = async () => {
    if (!stageRef.current) return;
    try {
      const dataUrl = await toPng(stageRef.current, {
        backgroundColor: '#0e1022',
        pixelRatio: 2,
      });
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `pizarron-raidborn-${Date.now()}.png`;
      a.click();
      retroSfx.exportOk();
      onNotify('Captura PNG del pizarrón descargada (lista para IA)');
    } catch {
      onNotify('No se pudo exportar la imagen PNG.');
    }
  };

  const handleCycleStatus = (card: IdeaCard) => {
    const nextIdx = (STATUS_ORDER.indexOf(card.status) + 1) % STATUS_ORDER.length;
    const nextStatus = STATUS_ORDER[nextIdx];
    if (
      nextStatus === 'solucionado' &&
      (card.category === 'bug' || card.category === 'error_diseno')
    ) {
      setResolvingCard(card);
      setResolutionDraft(card.details?.resolutionNote || '');
      return;
    }
    updateCard(card.id, { status: nextStatus });
    retroSfx.click();
  };

  const handleConfirmResolve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingCard) return;
    updateCard(resolvingCard.id, {
      status: 'solucionado',
      details: {
        ...resolvingCard.details,
        resolutionNote: resolutionDraft.trim() || 'Solucionado.',
        resolvedAt: new Date().toISOString(),
        resolvedBy: profile.name,
      },
    });
    retroSfx.exportOk();
    onNotify('Guardado en la base de datos de Bugs/Diseño solucionados');
    setResolvingCard(null);
    setResolutionDraft('');
  };

  const handleAddComment = (card: IdeaCard) => {
    if (!commentDraft.trim()) return;
    updateCard(card.id, {
      comments: [
        ...card.comments,
        {
          id: `cm-${Date.now()}`,
          authorName: profile.name,
          authorColor: profile.color,
          text: commentDraft.trim(),
          createdAt: new Date().toISOString(),
        },
      ],
    });
    setCommentDraft('');
    retroSfx.click();
  };

  const toggleVote = (card: IdeaCard) => {
    const has = card.votes.includes(profile.name);
    updateCard(card.id, {
      votes: has ? card.votes.filter((v) => v !== profile.name) : [...card.votes, profile.name],
    });
    retroSfx.click();
  };

  const handlePasteCreatorImage = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          setUploadingImg(true);
          try {
            const url = await handleUploadCardImage(file, newCat);
            setNewImageUrl(url);
            onNotify('Captura pegada en la nueva tarjeta');
          } finally {
            setUploadingImg(false);
          }
        }
        break;
      }
    }
  };

  const sketchCard = sketchCardId ? cards.find((c) => c.id === sketchCardId) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
      {/* Top Filter & Zoom Toolbar */}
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
        <div
          className="pixel-panel-dark"
          style={{ display: 'flex', gap: 4, padding: 3, alignItems: 'center' }}
        >
          <button
            className={`pixel-btn pixel-btn-sm ${boardTool === 'move' ? 'pixel-btn-cyan' : ''}`}
            onClick={() => {
              setBoardTool('move');
              retroSfx.click();
            }}
            title="Modo Mover: arrastra el pizarrón y las tarjetas"
          >
            <Hand size={13} /> MOVER
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${boardTool === 'add' ? 'pixel-btn-green' : ''}`}
            onClick={() => {
              setBoardTool('add');
              setShowLeftDock(true);
              retroSfx.click();
            }}
            title="Modo Agregar: haz clic en cualquier espacio del pizarrón para soltar una tarjeta nueva"
          >
            <PlusCircle size={13} /> AGREGAR
          </button>
          <button
            className={`pixel-btn pixel-btn-sm ${boardTool === 'delete' ? 'pixel-btn-danger' : ''}`}
            onClick={() => {
              setBoardTool('delete');
              retroSfx.click();
            }}
            title="Modo Borrar: haz clic en la cabecera de una tarjeta para borrarla"
          >
            <Trash2 size={13} /> BORRAR
          </button>
        </div>

        <button
          className={`pixel-btn pixel-btn-sm ${showLeftDock ? 'pixel-btn-cyan' : ''}`}
          onClick={() => setShowLeftDock((v) => !v)}
          title="Mostrar/ocultar panel Add Card"
        >
          {showLeftDock ? <PanelLeftClose size={13} /> : <PanelLeftOpen size={13} />}
          PANEL
        </button>

        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          <button
            className={`pixel-btn pixel-btn-sm ${filterCat === 'all' ? 'pixel-btn-gold' : ''}`}
            onClick={() => setFilterCat('all')}
          >
            TODAS ({cards.length})
          </button>
          {(Object.keys(CATEGORY_META) as IdeaCategory[]).map((cat) => (
            <button
              key={cat}
              className="pixel-btn pixel-btn-sm"
              style={{
                borderColor: filterCat === cat ? CATEGORY_META[cat].color : '#3a3f6b',
                color: filterCat === cat ? CATEGORY_META[cat].color : '#9da4d4',
                background: filterCat === cat ? CATEGORY_META[cat].bg : '#1a1e38',
              }}
              onClick={() => setFilterCat(filterCat === cat ? 'all' : cat)}
            >
              {CATEGORY_META[cat].badge} {CATEGORY_META[cat].label}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', width: 160, marginLeft: 'auto' }}>
          <Search size={13} style={{ position: 'absolute', left: 8, top: 9, color: '#9da4d4' }} />
          <input
            className="pixel-input"
            style={{ padding: '5px 8px 5px 26px', fontSize: 12 }}
            placeholder="Buscar..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <button
            className="pixel-btn pixel-btn-sm"
            onClick={() => setZoom((z) => Math.max(0.45, +(z - 0.12).toFixed(2)))}
            title="Alejar"
          >
            <ZoomOut size={13} />
          </button>
          <span
            style={{
              fontFamily: 'var(--font-retro)',
              fontSize: 11,
              minWidth: 40,
              textAlign: 'center',
            }}
          >
            {Math.round(zoom * 100)}%
          </span>
          <button
            className="pixel-btn pixel-btn-sm"
            onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.12).toFixed(2)))}
            title="Acercar"
          >
            <ZoomIn size={13} />
          </button>
          <button
            className="pixel-btn pixel-btn-sm"
            onClick={() => {
              setPan({ x: 24, y: 20 });
              setZoom(0.95);
            }}
            title="Centrar vista"
          >
            <RotateCcw size={13} />
          </button>
        </div>

        <button
          className={`pixel-btn pixel-btn-sm ${showReminderFloating ? 'pixel-btn-gold' : ''}`}
          onClick={() => setShowReminderFloating((v) => !v)}
          title="Mostrar/ocultar tarjetita de recordatorio"
        >
          <Compass size={13} /> PREGUNTAS
        </button>

        <button className="pixel-btn pixel-btn-sm pixel-btn-pink" onClick={handleExportPng}>
          <Camera size={13} /> PNG
        </button>
      </div>

      {connectingFromId && (
        <div
          style={{
            padding: '6px 14px',
            background: '#17383a',
            borderBottom: '2px solid #00f5d4',
            color: '#00f5d4',
            fontFamily: 'var(--font-retro)',
            fontSize: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>
            MODO CONEXIÓN: Haz clic en otra tarjeta (Escenario, Historia, NPC...) para unirla con flecha.
          </span>
          <button
            className="pixel-btn pixel-btn-sm pixel-btn-danger"
            onClick={() => setConnectingFromId(null)}
          >
            CANCELAR
          </button>
        </div>
      )}

      {/* Body: Left Add-Card Dock + Infinite Canvas */}
      <div style={{ display: 'flex', flex: 1, minHeight: 0, position: 'relative' }}>
        {showLeftDock && (
          <aside
            style={{
              width: 315,
              borderRight: '3px solid #2c3158',
              background: '#121426',
              display: 'flex',
              flexDirection: 'column',
              overflowY: 'auto',
              padding: 12,
              gap: 12,
              zIndex: 15,
            }}
            onPaste={handlePasteCreatorImage}
          >
            {/* ADD CARD PANEL */}
            <form
              onSubmit={handleCreatorSubmit}
              className="pixel-panel"
              style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 9 }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '2px solid #2c3158',
                  paddingBottom: 6,
                }}
              >
                <span className="pixel-title" style={{ fontSize: 11, color: '#00f5d4' }}>
                  + ADD CARD (NUEVA IDEA)
                </span>
                <span style={{ fontSize: 10, color: '#9da4d4' }}>Ctrl+V captura</span>
              </div>

              <div>
                <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
                  APARTADO / TIPO
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                  {(Object.keys(CATEGORY_META) as IdeaCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className="pixel-btn pixel-btn-sm"
                      style={{
                        justifyContent: 'flex-start',
                        borderColor: newCat === cat ? CATEGORY_META[cat].color : '#3a3f6b',
                        color: newCat === cat ? CATEGORY_META[cat].color : '#9da4d4',
                        background: newCat === cat ? CATEGORY_META[cat].bg : '#101224',
                        fontSize: 10,
                        padding: '4px 6px',
                      }}
                      onClick={() => setNewCat(cat)}
                    >
                      {CATEGORY_META[cat].badge} {CATEGORY_META[cat].label}
                    </button>
                  ))}
                </div>
                <div style={{ fontSize: 10, color: '#9da4d4', marginTop: 5, lineHeight: 1.35 }}>
                  {CATEGORY_META[newCat].hint}
                </div>
              </div>

              <div>
                <label className="pixel-label" style={{ display: 'block', marginBottom: 3 }}>
                  TÍTULO
                </label>
                <input
                  className="pixel-input"
                  style={{ padding: '6px 8px', fontSize: 12 }}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder={
                    newCat === 'escenario'
                      ? 'Ej: Fase 2 — Campamento de Duendes'
                      : newCat === 'personaje'
                        ? 'Ej: NPC — Herrero del Campamento'
                        : newCat === 'historia'
                          ? 'Ej: Por qué construyeron la fortaleza'
                          : newCat === 'bug'
                            ? 'Ej: Bug — Jefe Ciempiés atraviesa muro'
                            : newCat === 'error_diseno'
                              ? 'Ej: Diseño — Árbol flotando en claro'
                              : 'Ej: Fase 2 — Tras derrotar al jefe'
                  }
                  required
                />
              </div>

              <div>
                <label className="pixel-label" style={{ display: 'block', marginBottom: 3 }}>
                  DESCRIPCIÓN / CÓMO TE LO IMAGINAS
                </label>
                <textarea
                  className="pixel-textarea"
                  rows={3}
                  style={{ padding: '6px 8px', fontSize: 12 }}
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder={
                    newCat === 'escenario'
                      ? 'Ej: Una vez derrotado al Ciempiés se abre un segundo camino a un campamento grande...'
                      : newCat === 'bug'
                        ? 'Qué pasó exactamente, dónde y cómo reproducirlo...'
                        : 'Describe la idea, lore, mecánica o problema...'
                  }
                />
              </div>

              {/* Dynamic deep fields per category */}
              {newCat === 'enemigo' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4 }}>
                    {(['Enemigo', 'Subjefe', 'Jefe'] as const).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        className={`pixel-btn pixel-btn-sm ${
                          newEnemyTier === tier ? 'pixel-btn-purple' : ''
                        }`}
                        style={{ padding: '3px 4px', fontSize: 10 }}
                        onClick={() => setNewEnemyTier(tier)}
                      >
                        {tier}
                      </button>
                    ))}
                  </div>
                  <input
                    className="pixel-input"
                    style={{ padding: '5px 8px', fontSize: 11 }}
                    value={newEnemyMoves}
                    onChange={(e) => setNewEnemyMoves(e.target.value)}
                    placeholder="Ataques / Fases / Telegraphs..."
                  />
                  <input
                    className="pixel-input"
                    style={{ padding: '5px 8px', fontSize: 11 }}
                    value={newProgressionUnlock}
                    onChange={(e) => setNewProgressionUnlock(e.target.value)}
                    placeholder="¿Qué suelta o desbloquea al derrotarlo?"
                  />
                </div>
              )}

              {newCat === 'mecanica' && (
                <div>
                  <label className="pixel-label" style={{ display: 'block', marginBottom: 3 }}>
                    PROGRESIÓN / ¿QUÉ DESBLOQUEA?
                  </label>
                  <input
                    className="pixel-input"
                    style={{ padding: '5px 8px', fontSize: 11 }}
                    value={newProgressionUnlock}
                    onChange={(e) => setNewProgressionUnlock(e.target.value)}
                    placeholder="Ej: Con carbón + mineral bruto de cristal se forja llave de Fase 2..."
                  />
                </div>
              )}

              {(newCat === 'escenario' || newCat === 'mecanica' || newCat === 'error_diseno') && (
                <div>
                  <label className="pixel-label" style={{ display: 'block', marginBottom: 3 }}>
                    {newCat === 'error_diseno'
                      ? '¿POR QUÉ NO QUEDA / CÓMO CORREGIRLO?'
                      : '¿QUÉ LO HARÍA QUEDAR BIEN EN EL JUEGO?'}
                  </label>
                  <input
                    className="pixel-input"
                    style={{ padding: '5px 8px', fontSize: 11 }}
                    value={newWhatGreat}
                    onChange={(e) => setNewWhatGreat(e.target.value)}
                    placeholder="Ej: Antorchas dinámicas, caminos alternos, sombra..."
                  />
                </div>
              )}

              {newCat === 'personaje' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <input
                    className="pixel-input"
                    style={{ padding: '5px 8px', fontSize: 11 }}
                    value={newNpcWhy}
                    onChange={(e) => setNewNpcWhy(e.target.value)}
                    placeholder="¿Por qué está ahí?"
                  />
                  <input
                    className="pixel-input"
                    style={{ padding: '5px 8px', fontSize: 11 }}
                    value={newNpcRole}
                    onChange={(e) => setNewNpcRole(e.target.value)}
                    placeholder="¿Qué hace en el juego? (comercio, pista, jefe...)"
                  />
                  <textarea
                    className="pixel-textarea"
                    rows={2}
                    style={{ padding: '5px 8px', fontSize: 11 }}
                    value={newDeepLore}
                    onChange={(e) => setNewDeepLore(e.target.value)}
                    placeholder="¿Cuál es su historia a fondo?"
                  />
                </div>
              )}

              {newCat === 'historia' && (
                <div>
                  <label className="pixel-label" style={{ display: 'block', marginBottom: 3 }}>
                    LORE / DETALLE PROFUNDO
                  </label>
                  <textarea
                    className="pixel-textarea"
                    rows={2}
                    style={{ padding: '5px 8px', fontSize: 11 }}
                    value={newDeepLore}
                    onChange={(e) => setNewDeepLore(e.target.value)}
                    placeholder="¿Qué conecta este lore con el resto del mundo?"
                  />
                </div>
              )}

              {/* 50-Sprite Visual Picker + Image / Screenshot upload */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <SpritePicker
                  selectedUrl={newImageUrl}
                  onSelect={(item) => {
                    setNewImageUrl(item ? item.url : '');
                    if (item) setNewAssetId('');
                    retroSfx.click();
                  }}
                  compact
                />

                <label className="pixel-label">O SUBIR IMAGEN / CAPTURA</label>
                <div style={{ display: 'flex', gap: 5 }}>
                  <input
                    ref={creatorFileRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setUploadingImg(true);
                      try {
                        const url = await handleUploadCardImage(f, newCat);
                        setNewImageUrl(url);
                      } finally {
                        setUploadingImg(false);
                        if (creatorFileRef.current) creatorFileRef.current.value = '';
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="pixel-btn pixel-btn-sm"
                    style={{ flex: 1 }}
                    disabled={uploadingImg}
                    onClick={() => creatorFileRef.current?.click()}
                  >
                    <Upload size={12} /> {uploadingImg ? 'SUBIENDO...' : 'SUBIR IMAGEN'}
                  </button>
                  <select
                    className="pixel-select"
                    style={{ flex: 1, padding: '4px 6px', fontSize: 11 }}
                    value={newAssetId}
                    onChange={(e) => {
                      setNewAssetId(e.target.value);
                      if (e.target.value) setNewImageUrl('');
                    }}
                  >
                    <option value="">O de Galería...</option>
                    {assets
                      .filter((a) => a.kind === 'image')
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                  </select>
                </div>
                {newImageUrl && (
                  <div style={{ position: 'relative', textAlign: 'center' }} className="pixel-panel-dark">
                    <img
                      src={newImageUrl}
                      alt="Preview"
                      className="pixel-img"
                      style={{ maxWidth: '100%', maxHeight: 86, objectFit: 'contain', display: 'block', margin: '4px auto' }}
                    />
                    <button
                      type="button"
                      className="pixel-btn pixel-btn-sm pixel-btn-danger"
                      style={{ position: 'absolute', top: 3, right: 3, padding: '1px 4px' }}
                      onClick={() => setNewImageUrl('')}
                    >
                      <X size={10} />
                    </button>
                  </div>
                )}
              </div>

              {/* Optional direct connection when creating */}
              <div style={{ borderTop: '1px solid #2c3158', paddingTop: 7, display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label className="pixel-label">CONECTAR CON TARJETA EXISTENTE (OPCIONAL)</label>
                <select
                  className="pixel-select"
                  style={{ padding: '4px 6px', fontSize: 11 }}
                  value={newParentId}
                  onChange={(e) => setNewParentId(e.target.value)}
                >
                  <option value="">-- Sin conexión inicial --</option>
                  {cards.map((c) => (
                    <option key={c.id} value={c.id}>
                      [{CATEGORY_META[c.category].label}] {c.title}
                    </option>
                  ))}
                </select>
                {newParentId && (
                  <input
                    className="pixel-input"
                    style={{ padding: '4px 6px', fontSize: 11 }}
                    value={newConnLabel}
                    onChange={(e) => setNewConnLabel(e.target.value)}
                    placeholder="Etiqueta flecha (ej: Abre camino hacia...)"
                  />
                )}
              </div>

              <button type="submit" className="pixel-btn pixel-btn-cyan" style={{ width: '100%' }}>
                <Plus size={14} /> CREAR EN EL PIZARRÓN
              </button>
            </form>
          </aside>
        )}

        {/* Infinite Pan/Zoom Pixel Canvas */}
        <div
          ref={stageRef}
          className={`whiteboard-canvas ${isPanning ? 'panning' : ''}`}
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={(e) => {
            if (e.ctrlKey) {
              e.preventDefault();
              const delta = e.deltaY > 0 ? -0.1 : 0.1;
              setZoom((z) => Math.min(1.5, Math.max(0.45, +(z + delta).toFixed(2))));
            }
          }}
        >
          {/* Floating Reminder Card ("Hazte estas preguntas") */}
          {showReminderFloating && (
            <div
              className="pixel-panel"
              onMouseDown={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                top: 12,
                right: 12,
                width: 265,
                zIndex: 25,
                background: '#221c10',
                borderColor: '#ffd166',
                padding: 10,
                display: 'flex',
                flexDirection: 'column',
                gap: 7,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-retro)',
                    fontSize: 11,
                    color: '#ffd166',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Compass size={13} /> HAZTE ESTAS PREGUNTAS
                </span>
                <button
                  className="pixel-btn pixel-btn-sm"
                  style={{ padding: '1px 4px' }}
                  onClick={() => setShowReminderFloating(false)}
                >
                  <X size={10} />
                </button>
              </div>
              <ul
                style={{
                  margin: 0,
                  paddingLeft: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  fontSize: 11,
                  color: '#fff3d1',
                  lineHeight: 1.35,
                }}
              >
                {designReminders.map((q, idx) => (
                  <li key={idx} style={{ position: 'relative', paddingRight: 16 }}>
                    {q}
                    <button
                      type="button"
                      title="Quitar recordatorio"
                      onClick={() =>
                        onChangeReminders(designReminders.filter((_, i) => i !== idx))
                      }
                      style={{
                        position: 'absolute',
                        right: 0,
                        top: 1,
                        background: 'transparent',
                        border: 'none',
                        color: '#ff9f1c',
                        cursor: 'pointer',
                        fontSize: 10,
                        padding: 0,
                      }}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', gap: 4 }}>
                <input
                  className="pixel-input"
                  style={{ padding: '3px 6px', fontSize: 10 }}
                  placeholder="+ Nueva pregunta..."
                  value={newReminderDraft}
                  onChange={(e) => setNewReminderDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newReminderDraft.trim()) {
                      e.preventDefault();
                      onChangeReminders([...designReminders, newReminderDraft.trim()]);
                      setNewReminderDraft('');
                      retroSfx.click();
                    }
                  }}
                />
                <button
                  type="button"
                  className="pixel-btn pixel-btn-sm pixel-btn-gold"
                  style={{ padding: '2px 6px' }}
                  onClick={() => {
                    if (!newReminderDraft.trim()) return;
                    onChangeReminders([...designReminders, newReminderDraft.trim()]);
                    setNewReminderDraft('');
                    retroSfx.click();
                  }}
                >
                  +
                </button>
              </div>
            </div>
          )}

          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0',
            }}
          >
            {/* SVG Connections Layer */}
            <svg
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: 5000,
                height: 5000,
                overflow: 'visible',
                pointerEvents: 'none',
              }}
            >
              <defs>
                <marker
                  id="retro-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#ffd166" />
                </marker>
              </defs>
              {connections
                .filter((cn) => visibleIds.has(cn.fromId) && visibleIds.has(cn.toId))
                .map((cn) => {
                  const a = cards.find((c) => c.id === cn.fromId);
                  const b = cards.find((c) => c.id === cn.toId);
                  if (!a || !b) return null;
                  const x1 = a.x + a.width / 2;
                  const y1 = a.y + 85;
                  const x2 = b.x + b.width / 2;
                  const y2 = b.y + 85;
                  const midX = (x1 + x2) / 2;
                  const midY = (y1 + y2) / 2;
                  const pathD = `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
                  return (
                    <g key={cn.id} style={{ pointerEvents: 'auto' }}>
                      <path
                        d={pathD}
                        fill="none"
                        stroke={cn.color || '#00f5d4'}
                        strokeWidth={3}
                        strokeDasharray="6 4"
                        markerEnd="url(#retro-arrow)"
                      />
                      <foreignObject x={midX - 82} y={midY - 15} width={164} height={30}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 4,
                            background: '#121428',
                            border: `2px solid ${cn.color || '#00f5d4'}`,
                            padding: '2px 7px',
                            fontSize: 10,
                            fontFamily: 'var(--font-retro)',
                            color: '#f4f6ff',
                            cursor: 'pointer',
                          }}
                          title="Clic para editar etiqueta o eliminar flecha"
                          onMouseDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingConn(cn);
                          }}
                        >
                          <span
                            style={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {cn.label || '→'}
                          </span>
                          <Edit3 size={9} color="#ffd166" />
                        </div>
                      </foreignObject>
                    </g>
                  );
                })}
            </svg>

            {/* Idea Cards */}
            {visibleCards.map((card) => {
              const cat = CATEGORY_META[card.category] || CATEGORY_META.escenario;
              const stat = STATUS_META[card.status] || STATUS_META.idea;
              const isEditing = editingCardId === card.id;
              const isSelected = selectedCardId === card.id;
              const linkedAsset = card.assetId ? assetMap.get(card.assetId) : undefined;
              const cardImageSrc = card.imageUrl || linkedAsset?.url;
              const commentsOpen = openCommentsCardId === card.id;
              const isBugOrFlaw = card.category === 'bug' || card.category === 'error_diseno';

              return (
                <div
                  key={card.id}
                  className={`idea-card ${isSelected ? 'selected' : ''}`}
                  style={{
                    left: card.x,
                    top: card.y,
                    width: card.width,
                    background: cat.bg,
                    borderColor: connectingFromId === card.id ? '#ffd166' : cat.color,
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  {/* Drag Handle Header */}
                  <div
                    className="idea-card-header"
                    style={{ background: 'rgba(0,0,0,0.38)' }}
                    onMouseDown={(e) => handleCardPointerDown(e, card)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                      <span className="tag-chip" style={{ color: cat.color }}>
                        {cat.badge} {cat.label}
                      </span>
                      <button
                        type="button"
                        className="tag-chip"
                        style={{ color: stat.color, cursor: 'pointer' }}
                        title="Clic para cambiar estado"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={() => handleCycleStatus(card)}
                      >
                        {stat.label}
                      </button>
                    </div>

                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: 4 }}
                      onMouseDown={(e) => e.stopPropagation()}
                    >
                      <button
                        className="pixel-btn pixel-btn-sm"
                        style={{ padding: '2px 5px' }}
                        title="Editar tarjeta"
                        onClick={() => setEditingCardId(isEditing ? null : card.id)}
                      >
                        {isEditing ? <Check size={12} color="#4ade80" /> : <Edit3 size={12} />}
                      </button>
                      <button
                        className="pixel-btn pixel-btn-sm pixel-btn-danger"
                        style={{ padding: '2px 5px' }}
                        title="Eliminar tarjeta"
                        onClick={() => deleteCard(card.id)}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Body */}
                  <div className="idea-card-body">
                    {isEditing ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                        <input
                          className="pixel-input"
                          value={card.title}
                          onChange={(e) => updateCard(card.id, { title: e.target.value })}
                          placeholder="Título"
                        />
                        <textarea
                          className="pixel-textarea"
                          rows={3}
                          value={card.body}
                          onChange={(e) => updateCard(card.id, { body: e.target.value })}
                          placeholder="Descripción principal..."
                        />

                        {card.category === 'personaje' ? (
                          <>
                            <input
                              className="pixel-input"
                              style={{ fontSize: 11, padding: '5px 7px' }}
                              value={card.details?.npcWhyHere || ''}
                              onChange={(e) =>
                                updateCard(card.id, {
                                  details: { ...card.details, npcWhyHere: e.target.value },
                                })
                              }
                              placeholder="¿Por qué está aquí?"
                            />
                            <input
                              className="pixel-input"
                              style={{ fontSize: 11, padding: '5px 7px' }}
                              value={card.details?.npcRoleAction || ''}
                              onChange={(e) =>
                                updateCard(card.id, {
                                  details: { ...card.details, npcRoleAction: e.target.value },
                                })
                              }
                              placeholder="¿Qué hace / Rol?"
                            />
                            <textarea
                              className="pixel-textarea"
                              rows={2}
                              style={{ fontSize: 11, padding: '5px 7px' }}
                              value={card.details?.deepLore || ''}
                              onChange={(e) =>
                                updateCard(card.id, {
                                  details: { ...card.details, deepLore: e.target.value },
                                })
                              }
                              placeholder="Historia del personaje..."
                            />
                          </>
                        ) : card.category === 'enemigo' ? (
                          <>
                            <select
                              className="pixel-select"
                              style={{ fontSize: 11, padding: '4px 6px' }}
                              value={card.details?.enemyTier || 'Subjefe'}
                              onChange={(e) =>
                                updateCard(card.id, {
                                  details: {
                                    ...card.details,
                                    enemyTier: e.target.value as 'Enemigo' | 'Subjefe' | 'Jefe',
                                  },
                                })
                              }
                            >
                              <option value="Enemigo">Rango: Enemigo</option>
                              <option value="Subjefe">Rango: Subjefe</option>
                              <option value="Jefe">Rango: Jefe</option>
                            </select>
                            <input
                              className="pixel-input"
                              style={{ fontSize: 11, padding: '5px 7px' }}
                              value={card.details?.enemyMoves || ''}
                              onChange={(e) =>
                                updateCard(card.id, {
                                  details: { ...card.details, enemyMoves: e.target.value },
                                })
                              }
                              placeholder="Ataques / Fases / Telegraphs..."
                            />
                            <input
                              className="pixel-input"
                              style={{ fontSize: 11, padding: '5px 7px' }}
                              value={card.details?.progressionUnlock || ''}
                              onChange={(e) =>
                                updateCard(card.id, {
                                  details: { ...card.details, progressionUnlock: e.target.value },
                                })
                              }
                              placeholder="Botín / Qué desbloquea al derrotarlo..."
                            />
                          </>
                        ) : (
                          <>
                            <input
                              className="pixel-input"
                              style={{ fontSize: 11, padding: '5px 7px' }}
                              value={card.details?.whatMakesItGreat || ''}
                              onChange={(e) =>
                                updateCard(card.id, {
                                  details: { ...card.details, whatMakesItGreat: e.target.value },
                                })
                              }
                              placeholder="¿Qué lo haría quedar bien / mejora?"
                            />
                            <textarea
                              className="pixel-textarea"
                              rows={2}
                              style={{ fontSize: 11, padding: '5px 7px' }}
                              value={card.details?.deepLore || ''}
                              onChange={(e) =>
                                updateCard(card.id, {
                                  details: { ...card.details, deepLore: e.target.value },
                                })
                              }
                              placeholder="Historia / Lore extra (opcional)..."
                            />
                          </>
                        )}

                        {isBugOrFlaw && (
                          <textarea
                            className="pixel-textarea"
                            rows={2}
                            style={{ fontSize: 11, padding: '5px 7px', borderColor: '#4ade80' }}
                            value={card.details?.resolutionNote || ''}
                            onChange={(e) =>
                              updateCard(card.id, {
                                details: { ...card.details, resolutionNote: e.target.value },
                              })
                            }
                            placeholder="¿Cómo se arregló? (se guarda en BD para la IA)"
                          />
                        )}

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
                          <select
                            className="pixel-select"
                            style={{ fontSize: 11, padding: '4px 6px' }}
                            value={card.category}
                            onChange={(e) =>
                              updateCard(card.id, { category: e.target.value as IdeaCategory })
                            }
                          >
                            {(Object.keys(CATEGORY_META) as IdeaCategory[]).map((k) => (
                              <option key={k} value={k}>
                                {CATEGORY_META[k].label}
                              </option>
                            ))}
                          </select>
                          <select
                            className="pixel-select"
                            style={{ fontSize: 11, padding: '4px 6px' }}
                            value={card.assetId || ''}
                            onChange={(e) =>
                              updateCard(card.id, { assetId: e.target.value || undefined })
                            }
                          >
                            <option value="">Sin imagen galería</option>
                            {assets
                              .filter((a) => a.kind === 'image')
                              .map((a) => (
                                <option key={a.id} value={a.id}>
                                  🖼 {a.name}
                                </option>
                              ))}
                          </select>
                        </div>

                        <SpritePicker
                          selectedUrl={card.imageUrl}
                          onSelect={(item) => {
                            updateCard(card.id, {
                              imageUrl: item ? item.url : undefined,
                              assetId: undefined,
                            });
                            retroSfx.click();
                          }}
                          compact
                        />

                        <label className="pixel-btn pixel-btn-sm" style={{ cursor: 'pointer' }}>
                          <ImageIcon size={12} /> SUBIR CAPTURA / IMAGEN A ESTA TARJETA
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = await handleUploadCardImage(f, card.category);
                              updateCard(card.id, { imageUrl: url });
                              onNotify('Imagen adjuntada a la tarjeta');
                            }}
                          />
                        </label>
                      </div>
                    ) : (
                      <>
                        <div
                          style={{
                            fontFamily: 'var(--font-retro)',
                            fontSize: 13,
                            color: '#ffffff',
                            lineHeight: 1.35,
                            cursor: 'pointer',
                          }}
                          onDoubleClick={() => setEditingCardId(card.id)}
                        >
                          {card.title}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: '#e1e7ff',
                            lineHeight: 1.48,
                            whiteSpace: 'pre-wrap',
                          }}
                          onDoubleClick={() => setEditingCardId(card.id)}
                        >
                          {card.body}
                        </div>

                        {/* Deep structured fields display */}
                        {(card.details?.enemyTier || card.details?.enemyMoves) && (
                          <div
                            className="pixel-panel-dark"
                            style={{ padding: '6px 8px', fontSize: 11, color: '#f5d0fe', borderColor: '#e879f9' }}
                          >
                            {card.details.enemyTier && (
                              <div>
                                <strong style={{ color: '#e879f9' }}>Rango: </strong>
                                {card.details.enemyTier}
                              </div>
                            )}
                            {card.details.enemyMoves && (
                              <div>
                                <strong style={{ color: '#e879f9' }}>Ataques / Fases: </strong>
                                {card.details.enemyMoves}
                              </div>
                            )}
                          </div>
                        )}
                        {card.details?.progressionUnlock && (
                          <div
                            className="pixel-panel-dark"
                            style={{ padding: '6px 8px', fontSize: 11, color: '#c7fff9', borderColor: '#00f5d4' }}
                          >
                            <strong style={{ color: '#00f5d4' }}>Progresión / Desbloqueo: </strong>
                            {card.details.progressionUnlock}
                          </div>
                        )}
                        {card.details?.whatMakesItGreat && (
                          <div
                            className="pixel-panel-dark"
                            style={{ padding: '6px 8px', fontSize: 11, color: '#9bf6ff' }}
                          >
                            <strong style={{ color: '#00f5d4' }}>Qué lo hace quedar bien: </strong>
                            {card.details.whatMakesItGreat}
                          </div>
                        )}
                        {(card.details?.npcWhyHere || card.details?.npcRoleAction) && (
                          <div
                            className="pixel-panel-dark"
                            style={{
                              padding: '6px 8px',
                              fontSize: 11,
                              color: '#ffd6e7',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: 3,
                            }}
                          >
                            {card.details.npcWhyHere && (
                              <div>
                                <strong style={{ color: '#ff5d8f' }}>Por qué está: </strong>
                                {card.details.npcWhyHere}
                              </div>
                            )}
                            {card.details.npcRoleAction && (
                              <div>
                                <strong style={{ color: '#ff5d8f' }}>Qué hace: </strong>
                                {card.details.npcRoleAction}
                              </div>
                            )}
                          </div>
                        )}
                        {card.details?.deepLore && (
                          <div
                            className="pixel-panel-dark"
                            style={{ padding: '6px 8px', fontSize: 11, color: '#fff1c9' }}
                          >
                            <strong style={{ color: '#ffd166' }}>Historia / Lore: </strong>
                            {card.details.deepLore}
                          </div>
                        )}
                        {card.details?.resolutionNote && (
                          <div
                            className="pixel-panel-dark"
                            style={{
                              padding: '6px 8px',
                              fontSize: 11,
                              color: '#c9ffd9',
                              borderColor: '#4ade80',
                            }}
                          >
                            <strong style={{ color: '#4ade80' }}>✓ Solución guardada: </strong>
                            {card.details.resolutionNote}
                          </div>
                        )}
                      </>
                    )}

                    {/* Optional Pixel Sketch */}
                    {card.sketchDataUrl && (
                      <div
                        className="pixel-panel-dark"
                        style={{
                          padding: 6,
                          display: 'flex',
                          justifyContent: 'center',
                          background: '#0b0d1b',
                        }}
                      >
                        <img
                          src={card.sketchDataUrl}
                          alt="Boceto pixel art"
                          className="pixel-img"
                          style={{ maxWidth: '100%', maxHeight: 115 }}
                        />
                      </div>
                    )}

                    {/* Optional Direct Image or Linked Gallery Asset */}
                    {cardImageSrc && (
                      <div
                        className="pixel-panel-dark"
                        style={{
                          padding: 6,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 3,
                        }}
                      >
                        <img
                          src={cardImageSrc}
                          alt={card.title}
                          className="pixel-img"
                          style={{ maxWidth: '100%', maxHeight: 120, objectFit: 'contain' }}
                        />
                        {linkedAsset && (
                          <span style={{ fontSize: 10, color: '#9da4d4' }}>{linkedAsset.name}</span>
                        )}
                      </div>
                    )}

                    {/* Quick Interconnect Bar (Escenario -> Historia / NPC / Escenario) */}
                    {!isBugOrFlaw && (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        <button
                          className="pixel-btn pixel-btn-sm"
                          style={{ padding: '2px 5px', fontSize: 10, color: '#ffd166' }}
                          title="Crear tarjeta de Historia conectada a esta"
                          onClick={() => spawnConnectedCard(card, 'historia', 'Historia del lugar')}
                        >
                          <GitBranch size={10} /> +Historia
                        </button>
                        <button
                          className="pixel-btn pixel-btn-sm"
                          style={{ padding: '2px 5px', fontSize: 10, color: '#ff5d8f' }}
                          title="Crear tarjeta de NPC/Personaje conectada a esta"
                          onClick={() => spawnConnectedCard(card, 'personaje', 'Personaje aquí')}
                        >
                          <GitBranch size={10} /> +NPC
                        </button>
                        <button
                          className="pixel-btn pixel-btn-sm"
                          style={{ padding: '2px 5px', fontSize: 10, color: '#7bf1a8' }}
                          title="Crear Escenario conectado (ej: camino hacia...)"
                          onClick={() => spawnConnectedCard(card, 'escenario', 'Abre camino a')}
                        >
                          <GitBranch size={10} /> +Escenario
                        </button>
                        <button
                          className="pixel-btn pixel-btn-sm"
                          style={{ padding: '2px 5px', fontSize: 10, color: '#e879f9' }}
                          title="Crear Enemigo / Subjefe / Jefe conectado"
                          onClick={() => spawnConnectedCard(card, 'enemigo', 'Jefe / enemigo aquí')}
                        >
                          <GitBranch size={10} /> +Jefe
                        </button>
                      </div>
                    )}

                    {/* Solve button for Bugs & Design Flaws */}
                    {isBugOrFlaw && card.status !== 'solucionado' && (
                      <button
                        className="pixel-btn pixel-btn-sm pixel-btn-green"
                        style={{ width: '100%' }}
                        onClick={() => {
                          setResolvingCard(card);
                          setResolutionDraft(card.details?.resolutionNote || '');
                        }}
                      >
                        <CheckCircle2 size={12} /> MARCAR SOLUCIONADO (GUARDAR CÓMO SE ARREGLÓ)
                      </button>
                    )}

                    {/* Footer Actions */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingTop: 6,
                        borderTop: '1px solid rgba(255,255,255,0.1)',
                        gap: 4,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <PixelAvatar
                          avatarId={card.authorAvatar}
                          size={20}
                          borderColor={card.authorColor}
                        />
                        <span
                          style={{
                            fontSize: 10,
                            color: card.authorColor,
                            fontFamily: 'var(--font-retro)',
                          }}
                        >
                          {card.authorName}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <button
                          className="pixel-btn pixel-btn-sm"
                          style={{ padding: '2px 6px' }}
                          title="Votar / destacar idea"
                          onClick={() => toggleVote(card)}
                        >
                          <Star
                            size={11}
                            color="#ffd166"
                            fill={card.votes.includes(profile.name) ? '#ffd166' : 'none'}
                          />
                          {card.votes.length}
                        </button>
                        <button
                          className="pixel-btn pixel-btn-sm"
                          style={{ padding: '2px 6px' }}
                          title="Dibujar boceto pixel-art"
                          onClick={() => setSketchCardId(card.id)}
                        >
                          <Paintbrush size={11} color="#ff5d8f" />
                        </button>
                        <button
                          className={`pixel-btn pixel-btn-sm ${
                            connectingFromId === card.id ? 'pixel-btn-gold' : ''
                          }`}
                          style={{ padding: '2px 6px' }}
                          title="Conectar manualmente con otra tarjeta"
                          onClick={() =>
                            setConnectingFromId(connectingFromId === card.id ? null : card.id)
                          }
                        >
                          <Link2 size={11} color="#00f5d4" />
                        </button>
                        <button
                          className="pixel-btn pixel-btn-sm"
                          style={{ padding: '2px 6px' }}
                          title="Comentarios del equipo"
                          onClick={() => setOpenCommentsCardId(commentsOpen ? null : card.id)}
                        >
                          <MessageSquare size={11} /> {card.comments.length}
                        </button>
                        <button
                          className="pixel-btn pixel-btn-sm pixel-btn-purple"
                          style={{ padding: '2px 6px' }}
                          title="Mandar al Laboratorio de Escenarios IA / 3D"
                          onClick={() => onSendIdeaToLab(card)}
                        >
                          <Sparkles size={11} />
                        </button>
                      </div>
                    </div>

                    {/* Comments Drawer */}
                    {commentsOpen && (
                      <div
                        className="pixel-panel-dark"
                        style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 6 }}
                      >
                        {card.comments.length === 0 ? (
                          <div style={{ fontSize: 11, color: '#9da4d4' }}>
                            Sin comentarios aún. ¡Deja una nota para tu compañero!
                          </div>
                        ) : (
                          card.comments.map((cm) => (
                            <div key={cm.id} style={{ fontSize: 11, lineHeight: 1.4 }}>
                              <strong style={{ color: cm.authorColor }}>{cm.authorName}: </strong>
                              <span>{cm.text}</span>
                            </div>
                          ))
                        )}
                        <div style={{ display: 'flex', gap: 4 }}>
                          <input
                            className="pixel-input"
                            style={{ padding: '4px 6px', fontSize: 11 }}
                            placeholder="Escribir nota..."
                            value={commentDraft}
                            onChange={(e) => setCommentDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleAddComment(card);
                            }}
                          />
                          <button
                            className="pixel-btn pixel-btn-sm pixel-btn-cyan"
                            onClick={() => handleAddComment(card)}
                          >
                            <Send size={11} />
                          </button>
                        </div>
                      </div>
                    )}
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
              background: 'rgba(11, 12, 24, 0.86)',
              border: '1px solid #3a3f6b',
              fontSize: 11,
              color: '#9da4d4',
              pointerEvents: 'none',
            }}
          >
            Arrastra el fondo para moverte • Doble clic para editar • Clic en una flecha para cambiar su texto o borrarla
          </div>
        </div>
      </div>

      {/* Edit Connection Label Modal */}
      {editingConn && (
        <div className="modal-backdrop" onClick={() => setEditingConn(null)}>
          <div
            className="pixel-panel modal-box"
            style={{ maxWidth: 420 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <span className="pixel-title" style={{ fontSize: 11, color: '#00f5d4' }}>
                EDITAR CONEXIÓN ENTRE TARJETAS
              </span>
              <button className="pixel-btn pixel-btn-sm" onClick={() => setEditingConn(null)}>
                <X size={13} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <label className="pixel-label">TEXTO DE LA FLECHA</label>
              <input
                className="pixel-input"
                value={editingConn.label}
                onChange={(e) => setEditingConn({ ...editingConn, label: e.target.value })}
                placeholder="Ej: Al derrotar al Ciempiés abre camino"
              />
            </div>
            <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
              <button
                className="pixel-btn pixel-btn-sm pixel-btn-danger"
                onClick={() => {
                  onChangeConnections(connections.filter((c) => c.id !== editingConn.id));
                  setEditingConn(null);
                  retroSfx.delete();
                }}
              >
                <Trash2 size={12} /> ELIMINAR FLECHA
              </button>
              <button
                className="pixel-btn pixel-btn-sm pixel-btn-green"
                onClick={() => {
                  onChangeConnections(
                    connections.map((c) => (c.id === editingConn.id ? editingConn : c))
                  );
                  setEditingConn(null);
                  retroSfx.click();
                }}
              >
                <Check size={12} /> GUARDAR
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Resolve Bug / Design Flaw Modal */}
      {resolvingCard && (
        <div className="modal-backdrop" onClick={() => setResolvingCard(null)}>
          <form
            className="pixel-panel modal-box"
            style={{ maxWidth: 500 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleConfirmResolve}
          >
            <div className="modal-header">
              <span className="pixel-title" style={{ fontSize: 11, color: '#4ade80' }}>
                GUARDAR SOLUCIÓN EN BASE DE DATOS
              </span>
              <button
                type="button"
                className="pixel-btn pixel-btn-sm"
                onClick={() => setResolvingCard(null)}
              >
                <X size={13} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 12, color: '#fff' }}>
                <strong>{resolvingCard.title}</strong>
              </div>
              <label className="pixel-label">
                ¿CÓMO SE ARREGLÓ? (QUEDA GUARDADO PARA EL EQUIPO Y LA IA)
              </label>
              <textarea
                className="pixel-textarea"
                rows={4}
                value={resolutionDraft}
                onChange={(e) => setResolutionDraft(e.target.value)}
                placeholder="Ej: Se ajustó el collider del jefe en fase 2 y se corrigió la altura Y del prop para que no flote..."
                required
              />
            </div>
            <div className="modal-footer">
              <button
                type="button"
                className="pixel-btn pixel-btn-sm"
                onClick={() => setResolvingCard(null)}
              >
                CANCELAR
              </button>
              <button type="submit" className="pixel-btn pixel-btn-sm pixel-btn-green">
                <CheckCircle2 size={13} /> MARCAR SOLUCIONADO
              </button>
            </div>
          </form>
        </div>
      )}

      {sketchCard && (
        <PixelSketchModal
          initialDataUrl={sketchCard.sketchDataUrl}
          onSave={(dataUrl) => {
            updateCard(sketchCard.id, { sketchDataUrl: dataUrl });
            setSketchCardId(null);
            retroSfx.add();
            onNotify('Boceto pixel-art guardado en la tarjeta');
          }}
          onClose={() => setSketchCardId(null)}
        />
      )}
    </div>
  );
};
