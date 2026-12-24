import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, FileJson, Sparkles, Upload, X } from 'lucide-react';
import {
  CATEGORY_META,
  STATUS_META,
  type IdeaCategory,
  type IdeaStatus,
  type RoomState,
} from '../types/board';
import {
  downloadTextFile,
  generateAiMarkdown,
  type AiPromptGoal,
} from '../utils/aiExporter';
import { retroSfx } from '../utils/retroSfx';

interface AiExportModalProps {
  roomState: RoomState;
  onImportState: (next: RoomState) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

const ALL_CATS = Object.keys(CATEGORY_META) as IdeaCategory[];
const ALL_STATUSES = Object.keys(STATUS_META) as IdeaStatus[];

export const AiExportModal: React.FC<AiExportModalProps> = ({
  roomState,
  onImportState,
  onClose,
  onNotify,
}) => {
  const [goal, setGoal] = useState<AiPromptGoal>('gdd');
  const [categories, setCategories] = useState<IdeaCategory[]>(ALL_CATS);
  const [statuses, setStatuses] = useState<IdeaStatus[]>(ALL_STATUSES);
  const [includeConnections, setIncludeConnections] = useState(true);
  const [includeScenes, setIncludeScenes] = useState(true);
  const [includeAssets, setIncludeAssets] = useState(true);
  const [includeModelingRequests, setIncludeModelingRequests] = useState(true);
  const [extraInstructions, setExtraInstructions] = useState('');
  const [copied, setCopied] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  const markdown = useMemo(
    () =>
      generateAiMarkdown(roomState, {
        goal,
        categories,
        statuses,
        includeConnections,
        includeAssets,
        includeScenes,
        includeModelingRequests,
        extraInstructions,
      }),
    [
      roomState,
      goal,
      categories,
      statuses,
      includeConnections,
      includeAssets,
      includeScenes,
      includeModelingRequests,
      extraInstructions,
    ]
  );

  const toggleCat = (cat: IdeaCategory) => {
    setCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleStatus = (st: IdeaStatus) => {
    setStatuses((prev) =>
      prev.includes(st) ? prev.filter((s) => s !== st) : [...prev, st]
    );
  };

  const handleCopy = async () => {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    retroSfx.exportOk();
    onNotify('Prompt Markdown copiado — pégalo directo en tu IA favorita');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadMd = () => {
    const slug = (roomState.projectTitle || 'juego').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadTextFile(`${slug}-para-ia.md`, markdown);
    retroSfx.exportOk();
    onNotify('Archivo Markdown (.md) descargado');
  };

  const handleExportJson = () => {
    const slug = (roomState.roomCode || 'sala').toLowerCase();
    downloadTextFile(
      `respaldo-${slug}.json`,
      JSON.stringify(roomState, null, 2),
      'application/json;charset=utf-8'
    );
    retroSfx.exportOk();
    onNotify('Respaldo JSON del tablero descargado');
  };

  const handleImportJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as RoomState;
      if (!Array.isArray(parsed.cards) || !Array.isArray(parsed.assets)) {
        throw new Error('Formato inválido');
      }
      onImportState({
        ...parsed,
        roomCode: roomState.roomCode,
        updatedAt: new Date().toISOString(),
      });
      retroSfx.exportOk();
      onNotify('Respaldo JSON restaurado en el tablero');
      onClose();
    } catch {
      onNotify('El archivo JSON no tiene un formato válido de PixelForge Board.');
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="pixel-panel modal-box"
        style={{ maxWidth: 880 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={16} color="#ffd166" />
            <span className="pixel-title" style={{ fontSize: 12, color: '#ffd166' }}>
              EXPORTADOR PARA IA & RESPALDO
            </span>
          </div>
          <button className="pixel-btn pixel-btn-sm" onClick={onClose}>
            <X size={14} />
          </button>
        </div>

        <div
          className="modal-body"
          style={{ display: 'grid', gridTemplateColumns: '300px 1fr', gap: 16 }}
        >
          {/* Left Controls */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 6 }}>
                OBJETIVO DEL PROMPT
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {(
                  [
                    ['gdd', 'GDD / Escenarios'],
                    ['story_world', 'Historia y NPCs'],
                    ['qa_bugs', 'Bugs & QA (BD)'],
                    ['raidborn_json', 'JSON Raidborn'],
                    ['code', 'Programar'],
                  ] as [AiPromptGoal, string][]
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    className={`pixel-btn pixel-btn-sm ${goal === k ? 'pixel-btn-gold' : ''}`}
                    onClick={() => setGoal(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 6 }}>
                CATEGORÍAS A INCLUIR
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {ALL_CATS.map((cat) => {
                  const active = categories.includes(cat);
                  return (
                    <button
                      key={cat}
                      className="pixel-btn pixel-btn-sm"
                      style={{
                        borderColor: active ? CATEGORY_META[cat].color : '#3a3f6b',
                        color: active ? CATEGORY_META[cat].color : '#6e75a8',
                      }}
                      onClick={() => toggleCat(cat)}
                    >
                      {CATEGORY_META[cat].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 6 }}>
                ESTADOS
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {ALL_STATUSES.map((st) => (
                  <button
                    key={st}
                    className={`pixel-btn pixel-btn-sm ${statuses.includes(st) ? 'pixel-btn-cyan' : ''}`}
                    onClick={() => toggleStatus(st)}
                  >
                    {STATUS_META[st].label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includeConnections}
                  onChange={(e) => setIncludeConnections(e.target.checked)}
                />
                Incluir conexiones entre ideas
              </label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includeScenes}
                  onChange={(e) => setIncludeScenes(e.target.checked)}
                />
                Incluir escenas 2D armadas
              </label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includeAssets}
                  onChange={(e) => setIncludeAssets(e.target.checked)}
                />
                Incluir listado de assets/referencias
              </label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={includeModelingRequests}
                  onChange={(e) => setIncludeModelingRequests(e.target.checked)}
                />
                Incluir prompts de modelado
              </label>
            </div>

            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
                INSTRUCCIÓN EXTRA (OPCIONAL)
              </label>
              <textarea
                className="pixel-textarea"
                rows={3}
                value={extraInstructions}
                onChange={(e) => setExtraInstructions(e.target.value)}
                placeholder="Ej: Estamos usando Godot 4 / Unity 2D, dame scripts en GDScript..."
              />
            </div>
          </div>

          {/* Right Live Markdown Preview */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="pixel-label">VISTA PREVIA DEL PROMPT MARKDOWN</span>
              <span style={{ fontSize: 11, color: '#9da4d4' }}>{markdown.length} caracteres</span>
            </div>
            <textarea
              className="pixel-textarea"
              readOnly
              value={markdown}
              style={{
                flex: 1,
                minHeight: 360,
                fontSize: 12,
                lineHeight: 1.5,
                resize: 'none',
              }}
            />
          </div>
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="pixel-btn pixel-btn-sm" onClick={handleExportJson}>
              <FileJson size={13} /> RESPALDO .JSON
            </button>
            <input
              ref={importRef}
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={(e) => handleImportJson(e.target.files?.[0])}
            />
            <button
              className="pixel-btn pixel-btn-sm"
              onClick={() => importRef.current?.click()}
            >
              <Upload size={13} /> IMPORTAR .JSON
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button className="pixel-btn pixel-btn-cyan" onClick={handleDownloadMd}>
              <Download size={14} /> DESCARGAR .MD
            </button>
            <button className="pixel-btn pixel-btn-gold" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'COPIADO!' : 'COPIAR PARA IA'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
