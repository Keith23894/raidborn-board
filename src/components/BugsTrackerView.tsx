import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bug,
  Check,
  CheckCircle2,
  Copy,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AssetItem, DevProfile, IdeaCard, IdeaCategory } from '../types/board';
import { uploadAssetFile, type SyncMode } from '../services/syncService';
import { retroSfx } from '../utils/retroSfx';

interface BugsTrackerViewProps {
  roomCode: string;
  syncMode: SyncMode;
  cards: IdeaCard[];
  assets: AssetItem[];
  profile: DevProfile;
  onChangeCards: (next: IdeaCard[]) => void;
  onAddAsset: (asset: AssetItem) => void;
  onNotify: (msg: string) => void;
}

export const BugsTrackerView: React.FC<BugsTrackerViewProps> = ({
  roomCode,
  syncMode,
  cards,
  assets,
  profile,
  onChangeCards,
  onAddAsset,
  onNotify,
}) => {
  const [filterType, setFilterType] = useState<'all' | 'bug' | 'error_diseno'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'open' | 'solucionado'>('all');

  // Quick report form
  const [reportType, setReportType] = useState<'bug' | 'error_diseno'>('bug');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Resolve inline modal
  const [resolving, setResolving] = useState<IdeaCard | null>(null);
  const [resolutionText, setResolutionText] = useState('');
  const [zoomImg, setZoomImg] = useState<string | null>(null);
  const [copiedAi, setCopiedAi] = useState(false);

  const assetMap = useMemo(() => new Map(assets.map((a) => [a.id, a])), [assets]);

  const issueCards = useMemo(() => {
    return cards
      .filter((c) => c.category === 'bug' || c.category === 'error_diseno')
      .filter((c) => (filterType === 'all' ? true : c.category === filterType))
      .filter((c) => {
        if (filterStatus === 'all') return true;
        if (filterStatus === 'solucionado') return c.status === 'solucionado';
        return c.status !== 'solucionado';
      })
      .sort((a, b) => (a.status === 'solucionado' ? 1 : -1) - (b.status === 'solucionado' ? 1 : -1));
  }, [cards, filterType, filterStatus]);

  const allSolved = useMemo(
    () =>
      cards.filter(
        (c) => (c.category === 'bug' || c.category === 'error_diseno') && c.status === 'solucionado'
      ),
    [cards]
  );

  const allOpen = useMemo(
    () =>
      cards.filter(
        (c) => (c.category === 'bug' || c.category === 'error_diseno') && c.status !== 'solucionado'
      ),
    [cards]
  );

  const uploadScreenshot = async (file: File) => {
    setUploading(true);
    try {
      const url = await uploadAssetFile(roomCode, file, syncMode);
      setScreenshotUrl(url);
      onAddAsset({
        id: `asset-bug-${Date.now()}`,
        name: file.name.replace(/\.[^.]+$/, '') || 'Captura Bug',
        kind: 'image',
        category: 'Capturas Bug',
        url,
        notes: 'Captura subida desde el registro de Bugs & Errores de Diseño.',
        tags: ['bug', 'qa'],
        authorName: profile.name,
        createdAt: new Date().toISOString(),
        comments: [],
      });
      onNotify('Captura adjuntada al reporte');
    } finally {
      setUploading(false);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const it of Array.from(items)) {
      if (it.type.startsWith('image/')) {
        const f = it.getAsFile();
        if (f) await uploadScreenshot(f);
        break;
      }
    }
  };

  const handleCreateReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    const created: IdeaCard = {
      id: `card-qa-${Date.now()}`,
      title: title.trim(),
      body: body.trim() || 'Reporte sin descripción extra.',
      category: reportType as IdeaCategory,
      status: 'idea',
      x: 80 + (cards.length % 5) * 40,
      y: 420 + (cards.length % 4) * 40,
      width: 300,
      authorName: profile.name,
      authorAvatar: profile.avatarId,
      authorColor: profile.color,
      imageUrl: screenshotUrl || undefined,
      details: {},
      votes: [],
      comments: [],
      createdAt: now,
      updatedAt: now,
    };
    onChangeCards([created, ...cards]);
    setTitle('');
    setBody('');
    setScreenshotUrl('');
    retroSfx.add();
    onNotify('Reporte guardado (aparece aquí y también en el pizarrón)');
  };

  const handleConfirmResolve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolving) return;
    onChangeCards(
      cards.map((c) =>
        c.id === resolving.id
          ? {
              ...c,
              status: 'solucionado',
              updatedAt: new Date().toISOString(),
              details: {
                ...c.details,
                resolutionNote: resolutionText.trim() || 'Solucionado.',
                resolvedAt: new Date().toISOString(),
                resolvedBy: profile.name,
              },
            }
          : c
      )
    );
    setResolving(null);
    setResolutionText('');
    retroSfx.exportOk();
    onNotify('Guardado en el historial de solucionados (BD)');
  };

  const handleReopen = (id: string) => {
    onChangeCards(
      cards.map((c) =>
        c.id === id ? { ...c, status: 'en_proceso', updatedAt: new Date().toISOString() } : c
      )
    );
    retroSfx.click();
  };

  const handleCopyQaForAi = async () => {
    const lines: string[] = [
      '# Historial QA — Bugs y Errores de Diseño (Raidborn)',
      '',
      `## Pendientes (${allOpen.length})`,
      ...allOpen.map(
        (c) =>
          `- **[${c.category === 'bug' ? 'BUG' : 'ERROR DISEÑO'}] ${c.title}** _(por ${c.authorName})_: ${c.body}`
      ),
      '',
      `## Solucionados en Base de Datos (${allSolved.length})`,
      ...allSolved.map(
        (c) =>
          `- **[${c.category === 'bug' ? 'BUG' : 'ERROR DISEÑO'}] ${c.title}** — **Cómo se arregló:** ${c.details?.resolutionNote || 'Sin detalle'} _(resuelto por ${c.details?.resolvedBy || c.authorName})_`
      ),
    ];
    await navigator.clipboard.writeText(lines.join('\n'));
    setCopiedAi(true);
    retroSfx.exportOk();
    onNotify('Historial completo de Bugs y Soluciones copiado para la IA');
    setTimeout(() => setCopiedAi(false), 2000);
  };

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '340px 1fr',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
      }}
      onPaste={handlePaste}
    >
      {/* Left: New Bug / Design Flaw Report Form */}
      <aside
        style={{
          borderRight: '3px solid #2c3158',
          background: '#121426',
          padding: 16,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        <div className="pixel-title" style={{ fontSize: 12, color: '#ff5d8f' }}>
          REPORTAR BUG / ERROR DISEÑO
        </div>

        <form onSubmit={handleCreateReport} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <button
              type="button"
              className={`pixel-btn pixel-btn-sm ${reportType === 'bug' ? 'pixel-btn-danger' : ''}`}
              onClick={() => setReportType('bug')}
            >
              <Bug size={13} /> BUG
            </button>
            <button
              type="button"
              className={`pixel-btn pixel-btn-sm ${reportType === 'error_diseno' ? 'pixel-btn-gold' : ''}`}
              onClick={() => setReportType('error_diseno')}
            >
              <AlertTriangle size={13} /> ERROR DISEÑO
            </button>
          </div>

          <div>
            <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
              TÍTULO DEL PROBLEMA
            </label>
            <input
              className="pixel-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                reportType === 'bug'
                  ? 'Ej: El jefe Ciempiés se congela al cambiar de fase'
                  : 'Ej: Árbol flotando / esto no queda con el juego'
              }
              required
            />
          </div>

          <div>
            <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
              DESCRIPCIÓN (QUÉ VISTE)
            </label>
            <textarea
              className="pixel-textarea"
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Ej: Cuando el jugador hace dash hacia la pared, el jefe hace tal cosa... (puedes pegar una captura con Ctrl+V aquí mismo)"
              required
            />
          </div>

          <div>
            <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
              CAPTURA DE PANTALLA (ARCHIVO O CTRL+V)
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadScreenshot(f);
              }}
            />
            <button
              type="button"
              className="pixel-btn pixel-btn-sm pixel-btn-cyan"
              style={{ width: '100%' }}
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={13} /> {uploading ? 'SUBIENDO...' : 'ADJUNTAR CAPTURA'}
            </button>
            {screenshotUrl && (
              <div className="pixel-panel-dark" style={{ marginTop: 8, padding: 6, position: 'relative' }}>
                <img
                  src={screenshotUrl}
                  alt="Captura"
                  style={{ width: '100%', maxHeight: 140, objectFit: 'contain', display: 'block' }}
                />
                <button
                  type="button"
                  className="pixel-btn pixel-btn-sm pixel-btn-danger"
                  style={{ position: 'absolute', top: 4, right: 4, padding: '2px 5px' }}
                  onClick={() => setScreenshotUrl('')}
                >
                  <X size={10} />
                </button>
              </div>
            )}
          </div>

          <button type="submit" className="pixel-btn pixel-btn-pink" style={{ width: '100%' }}>
            <Plus size={14} /> GUARDAR REPORTE
          </button>
        </form>

        <div className="pixel-panel-dark" style={{ padding: 10, fontSize: 11, color: '#9da4d4', lineHeight: 1.5 }}>
          Cuando marques un bug como <strong style={{ color: '#4ade80' }}>SOLUCIONADO</strong>, te pedirá escribir <strong>cómo se arregló</strong> y quedará guardado en la base de datos de la sala para que tanto ustedes como la IA sepan todo el historial.
        </div>
      </aside>

      {/* Right: Database List of Open & Solved Bugs */}
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 16px',
            background: '#161930',
            borderBottom: '2px solid #2c3158',
            flexWrap: 'wrap',
          }}
        >
          <span className="tag-chip" style={{ color: '#ff4757' }}>
            PENDIENTES: {allOpen.length}
          </span>
          <span className="tag-chip" style={{ color: '#4ade80' }}>
            SOLUCIONADOS EN BD: {allSolved.length}
          </span>

          <div style={{ display: 'flex', gap: 4, marginLeft: 8 }}>
            <button
              className={`pixel-btn pixel-btn-sm ${filterType === 'all' ? 'pixel-btn-gold' : ''}`}
              onClick={() => setFilterType('all')}
            >
              TODOS
            </button>
            <button
              className={`pixel-btn pixel-btn-sm ${filterType === 'bug' ? 'pixel-btn-danger' : ''}`}
              onClick={() => setFilterType('bug')}
            >
              BUGS
            </button>
            <button
              className={`pixel-btn pixel-btn-sm ${filterType === 'error_diseno' ? 'pixel-btn-gold' : ''}`}
              onClick={() => setFilterType('error_diseno')}
            >
              ERRORES DISEÑO
            </button>
          </div>

          <div style={{ display: 'flex', gap: 4 }}>
            <button
              className={`pixel-btn pixel-btn-sm ${filterStatus === 'all' ? 'pixel-btn-cyan' : ''}`}
              onClick={() => setFilterStatus('all')}
            >
              TODOS ESTADOS
            </button>
            <button
              className={`pixel-btn pixel-btn-sm ${filterStatus === 'open' ? 'pixel-btn-pink' : ''}`}
              onClick={() => setFilterStatus('open')}
            >
              ABIERTOS
            </button>
            <button
              className={`pixel-btn pixel-btn-sm ${filterStatus === 'solucionado' ? 'pixel-btn-green' : ''}`}
              onClick={() => setFilterStatus('solucionado')}
            >
              SOLUCIONADOS
            </button>
          </div>

          <button
            className="pixel-btn pixel-btn-sm pixel-btn-gold"
            style={{ marginLeft: 'auto' }}
            onClick={handleCopyQaForAi}
          >
            {copiedAi ? <Check size={12} /> : <Copy size={12} />}
            {copiedAi ? 'COPIADO!' : 'COPIAR HISTORIAL PARA IA'}
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {issueCards.length === 0 ? (
            <div className="pixel-panel-dark" style={{ padding: 24, textAlign: 'center', color: '#9da4d4' }}>
              No hay reportes que coincidan con los filtros.
            </div>
          ) : (
            issueCards.map((card) => {
              const isBug = card.category === 'bug';
              const solved = card.status === 'solucionado';
              const imgSrc = card.imageUrl || (card.assetId ? assetMap.get(card.assetId)?.url : undefined);

              return (
                <div
                  key={card.id}
                  className="pixel-panel"
                  style={{
                    padding: 12,
                    borderColor: solved ? '#4ade80' : isBug ? '#ff4757' : '#ff9f1c',
                    background: solved ? '#11251b' : isBug ? '#261219' : '#261b10',
                    display: 'grid',
                    gridTemplateColumns: imgSrc ? '160px 1fr' : '1fr',
                    gap: 14,
                  }}
                >
                  {imgSrc && (
                    <div
                      className="pixel-panel-dark"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        padding: 4,
                      }}
                      onClick={() => setZoomImg(imgSrc)}
                      title="Clic para ampliar captura"
                    >
                      <img
                        src={imgSrc}
                        alt={card.title}
                        style={{ maxWidth: '100%', maxHeight: 120, objectFit: 'contain' }}
                      />
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="tag-chip" style={{ color: isBug ? '#ff4757' : '#ff9f1c' }}>
                          {isBug ? '🐞 BUG' : '⚠ ERROR DISEÑO'}
                        </span>
                        <span className="tag-chip" style={{ color: solved ? '#4ade80' : '#ffd166' }}>
                          {solved ? '✓ SOLUCIONADO' : 'ABIERTO'}
                        </span>
                        <span style={{ fontFamily: 'var(--font-retro)', fontSize: 13, color: '#fff' }}>
                          {card.title}
                        </span>
                      </div>
                      <span style={{ fontSize: 10, color: '#9da4d4' }}>
                        Reportado por {card.authorName}
                      </span>
                    </div>

                    <div style={{ fontSize: 12, color: '#e1e7ff', lineHeight: 1.5 }}>{card.body}</div>

                    {solved && (
                      <div
                        className="pixel-panel-dark"
                        style={{ padding: 9, borderColor: '#4ade80', fontSize: 12, color: '#d4ffe1' }}
                      >
                        <strong style={{ color: '#4ade80' }}>CÓMO SE ARREGLÓ: </strong>
                        {card.details?.resolutionNote || 'Solucionado.'}
                        {card.details?.resolvedBy && (
                          <span style={{ fontSize: 10, color: '#9da4d4', marginLeft: 8 }}>
                            — por {card.details.resolvedBy}
                            {card.details.resolvedAt
                              ? ` (${new Date(card.details.resolvedAt).toLocaleDateString('es-MX')})`
                              : ''}
                          </span>
                        )}
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                      {!solved ? (
                        <button
                          className="pixel-btn pixel-btn-sm pixel-btn-green"
                          onClick={() => {
                            setResolving(card);
                            setResolutionText(card.details?.resolutionNote || '');
                          }}
                        >
                          <CheckCircle2 size={12} /> MARCAR SOLUCIONADO Y GUARDAR CÓMO SE ARREGLÓ
                        </button>
                      ) : (
                        <button
                          className="pixel-btn pixel-btn-sm"
                          onClick={() => handleReopen(card.id)}
                        >
                          <RotateCcw size={12} /> REABRIR
                        </button>
                      )}
                      <button
                        className="pixel-btn pixel-btn-sm pixel-btn-danger"
                        style={{ marginLeft: 'auto' }}
                        onClick={() => {
                          onChangeCards(cards.filter((c) => c.id !== card.id));
                          retroSfx.delete();
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Resolve Modal */}
      {resolving && (
        <div className="modal-backdrop" onClick={() => setResolving(null)}>
          <form
            className="pixel-panel modal-box"
            style={{ maxWidth: 500 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleConfirmResolve}
          >
            <div className="modal-header">
              <span className="pixel-title" style={{ fontSize: 11, color: '#4ade80' }}>
                REGISTRAR SOLUCIÓN EN BASE DE DATOS
              </span>
              <button type="button" className="pixel-btn pixel-btn-sm" onClick={() => setResolving(null)}>
                <X size={13} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 13, color: '#fff' }}>
                <strong>{resolving.title}</strong>
              </div>
              <label className="pixel-label">MENSAJE DE CÓMO SE ARREGLÓ (PARA EQUIPO E IA)</label>
              <textarea
                className="pixel-textarea"
                rows={4}
                value={resolutionText}
                onChange={(e) => setResolutionText(e.target.value)}
                placeholder="Explica qué causaba el bug/error y cómo lo arreglaron..."
                required
              />
            </div>
            <div className="modal-footer">
              <button type="button" className="pixel-btn pixel-btn-sm" onClick={() => setResolving(null)}>
                CANCELAR
              </button>
              <button type="submit" className="pixel-btn pixel-btn-sm pixel-btn-green">
                <CheckCircle2 size={13} /> GUARDAR COMO SOLUCIONADO
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lightbox Screenshot */}
      {zoomImg && (
        <div className="modal-backdrop" onClick={() => setZoomImg(null)}>
          <div className="pixel-panel" style={{ padding: 10, maxWidth: '90vw', maxHeight: '90vh' }}>
            <img
              src={zoomImg}
              alt="Captura ampliada"
              style={{ maxWidth: '85vw', maxHeight: '82vh', display: 'block' }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
