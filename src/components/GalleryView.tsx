import React, { useRef, useState } from 'react';
import {
  Box,
  Layers,
  Paintbrush,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import type { AssetCategory, AssetItem, DevProfile } from '../types/board';
import { uploadAssetFile, type SyncMode } from '../services/syncService';
import { getGamePixelArtPack } from '../utils/pixelSprites';
import { PixelSketchModal } from './PixelSketchModal';
import { retroSfx } from '../utils/retroSfx';

const ASSET_CATEGORIES: AssetCategory[] = [
  'Escenarios',
  'Personajes',
  'Tilesets',
  'UI',
  'Referencias',
  'Capturas Bug',
  'Modelos 3D',
];

interface GalleryViewProps {
  roomCode: string;
  syncMode: SyncMode;
  assets: AssetItem[];
  profile: DevProfile;
  onChangeAssets: (next: AssetItem[]) => void;
  onSendToScene2D: (asset: AssetItem) => void;
  onSendToLab3D: (asset: AssetItem) => void;
  onNotify: (msg: string) => void;
}

export const GalleryView: React.FC<GalleryViewProps> = ({
  roomCode,
  syncMode,
  assets,
  profile,
  onChangeAssets,
  onSendToScene2D,
  onSendToLab3D,
  onNotify,
}) => {
  const [selectedCat, setSelectedCat] = useState<AssetCategory | 'all'>('all');
  const [uploadCat, setUploadCat] = useState<AssetCategory>('Escenarios');
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [previewAsset, setPreviewAsset] = useState<AssetItem | null>(null);
  const [pixelZoom, setPixelZoom] = useState<1 | 2 | 4>(2);
  const [showSketchCreator, setShowSketchCreator] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filtered = assets.filter((a) => {
    if (selectedCat !== 'all' && a.category !== selectedCat) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        a.name.toLowerCase().includes(q) ||
        a.notes.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      const added: AssetItem[] = [];
      for (const file of Array.from(fileList)) {
        const lower = file.name.toLowerCase();
        const is3D = lower.endsWith('.glb') || lower.endsWith('.gltf');
        const url = await uploadAssetFile(roomCode, file, syncMode);
        added.push({
          id: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name.replace(/\.[^.]+$/, ''),
          kind: is3D ? 'model3d' : 'image',
          category: is3D ? 'Modelos 3D' : uploadCat,
          url,
          notes: is3D ? 'Modelo 3D subido para visor de escenarios.' : '',
          tags: [is3D ? '3d' : 'imagen'],
          authorName: profile.name,
          createdAt: new Date().toISOString(),
          comments: [],
        });
      }
      onChangeAssets([...added, ...assets]);
      retroSfx.add();
      onNotify(`${added.length} archivo(s) subidos y compartidos con el equipo`);
    } catch {
      onNotify('Error al subir archivo. Intenta de nuevo.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const updateAsset = (id: string, patch: Partial<AssetItem>) => {
    const next = assets.map((a) => (a.id === id ? { ...a, ...patch } : a));
    onChangeAssets(next);
    if (previewAsset?.id === id) {
      setPreviewAsset({ ...previewAsset, ...patch });
    }
  };

  const deleteAsset = (id: string) => {
    retroSfx.delete();
    onChangeAssets(assets.filter((a) => a.id !== id));
    if (previewAsset?.id === id) setPreviewAsset(null);
  };

  const handleLoadPixelPack = () => {
    const existingIds = new Set(assets.map((a) => a.id));
    const pack = getGamePixelArtPack();
    const toAdd: AssetItem[] = pack
      .filter((p) => !existingIds.has(p.id))
      .map((p) => ({
        id: p.id,
        name: p.name,
        kind: 'image',
        category: p.category,
        url: p.url,
        notes: p.notes,
        tags: p.tags,
        authorName: profile.name,
        createdAt: new Date().toISOString(),
        comments: [],
      }));
    if (toAdd.length === 0) {
      onNotify('Ya tienes todo el Pack Pixel-Art en la Galería');
      return;
    }
    onChangeAssets([...toAdd, ...assets]);
    retroSfx.add();
    onNotify(`${toAdd.length} assets del Pack Pixel-Art añadidos a la Galería`);
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
      }}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        handleFiles(e.dataTransfer.files);
      }}
    >
      {/* Toolbar */}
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
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.glb,.gltf"
          style={{ display: 'none' }}
          onChange={(e) => handleFiles(e.target.files)}
        />
        <select
          className="pixel-select"
          style={{ width: 155, padding: '6px 8px' }}
          value={uploadCat}
          onChange={(e) => setUploadCat(e.target.value as AssetCategory)}
          title="Categoría al subir archivos"
        >
          {ASSET_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              Subir a: {c}
            </option>
          ))}
        </select>

        <button
          className="pixel-btn pixel-btn-cyan"
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload size={14} /> {uploading ? 'SUBIENDO...' : 'SUBIR IMAGEN / .GLB'}
        </button>

        <button
          className="pixel-btn pixel-btn-pink"
          onClick={() => setShowSketchCreator(true)}
        >
          <Paintbrush size={14} /> CREAR SPRITE PIXEL
        </button>

        <button
          className="pixel-btn pixel-btn-green"
          onClick={handleLoadPixelPack}
          title="Añadir Mineral de hierro, Cristales, Leña, Árbol, Cueva, Paisaje y Personaje"
        >
          <Sparkles size={14} /> PACK PIXEL-ART
        </button>

        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginLeft: 8 }}>
          <button
            className={`pixel-btn pixel-btn-sm ${selectedCat === 'all' ? 'pixel-btn-gold' : ''}`}
            onClick={() => setSelectedCat('all')}
          >
            TODOS ({assets.length})
          </button>
          {ASSET_CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`pixel-btn pixel-btn-sm ${selectedCat === cat ? 'pixel-btn-gold' : ''}`}
              onClick={() => setSelectedCat(selectedCat === cat ? 'all' : cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', width: 180, marginLeft: 'auto' }}>
          <Search size={13} style={{ position: 'absolute', left: 8, top: 9, color: '#9da4d4' }} />
          <input
            className="pixel-input"
            style={{ padding: '5px 8px 5px 26px', fontSize: 12 }}
            placeholder="Buscar asset..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Grid Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
        <div
          className="pixel-panel-dark"
          style={{
            padding: '10px 14px',
            marginBottom: 16,
            borderStyle: 'dashed',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 12,
            color: '#9da4d4',
          }}
        >
          <span>
            Arrastra y suelta aquí tus sprites PNG, referencias JPG/WebP o modelos 3D <strong>.glb / .gltf</strong>. Se guardan automáticamente para ambos desarrolladores.
          </span>
          <span style={{ color: '#00f5d4', fontFamily: 'var(--font-retro)' }}>
            {filtered.length} MOSTRADOS
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
            gap: 14,
          }}
        >
          {filtered.map((asset) => (
            <div
              key={asset.id}
              className="pixel-panel"
              style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
            >
              <div
                style={{
                  height: 150,
                  background:
                    'conic-gradient(#171a30 90deg, #101224 90deg 180deg, #171a30 180deg 270deg, #101224 270deg)',
                  backgroundSize: '20px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  position: 'relative',
                  padding: 8,
                }}
                onClick={() => setPreviewAsset(asset)}
              >
                {asset.kind === 'model3d' ? (
                  <div style={{ textAlign: 'center', color: '#b388ff' }}>
                    <Box size={44} />
                    <div style={{ fontFamily: 'var(--font-retro)', fontSize: 11, marginTop: 6 }}>
                      MODELO 3D (.GLB)
                    </div>
                  </div>
                ) : (
                  <img
                    src={asset.url}
                    alt={asset.name}
                    className="pixel-img"
                    style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                  />
                )}
                <span
                  className="tag-chip"
                  style={{
                    position: 'absolute',
                    top: 6,
                    left: 6,
                    color: asset.kind === 'model3d' ? '#b388ff' : '#ffd166',
                  }}
                >
                  {asset.category}
                </span>
              </div>

              <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                <div style={{ fontFamily: 'var(--font-retro)', fontSize: 12, color: '#fff' }}>
                  {asset.name}
                </div>
                <div style={{ fontSize: 11, color: '#9da4d4', flex: 1 }}>
                  {asset.notes || 'Sin notas — haz clic en la imagen para editar'}
                </div>
                <div style={{ fontSize: 10, color: '#7dd3fc' }}>Subido por: {asset.authorName}</div>

                <div style={{ display: 'flex', gap: 5, marginTop: 4, flexWrap: 'wrap' }}>
                  {asset.kind === 'image' && (
                    <button
                      className="pixel-btn pixel-btn-sm pixel-btn-green"
                      style={{ flex: 1 }}
                      onClick={() => onSendToScene2D(asset)}
                      title="Agregar al Armador de Escenas 2D"
                    >
                      <Layers size={12} /> ESCENA 2D
                    </button>
                  )}
                  <button
                    className="pixel-btn pixel-btn-sm pixel-btn-purple"
                    style={{ flex: 1 }}
                    onClick={() => onSendToLab3D(asset)}
                    title={
                      asset.kind === 'model3d'
                        ? 'Abrir en Visor 3D'
                        : 'Usar en Visor 3D / Modelado IA'
                    }
                  >
                    <Sparkles size={12} /> {asset.kind === 'model3d' ? 'VISOR 3D' : 'IA / 3D'}
                  </button>
                  <button
                    className="pixel-btn pixel-btn-sm pixel-btn-danger"
                    onClick={() => deleteAsset(asset.id)}
                    title="Eliminar asset"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox & Asset Inspector Modal */}
      {previewAsset && (
        <div className="modal-backdrop" onClick={() => setPreviewAsset(null)}>
          <div
            className="pixel-panel modal-box"
            style={{ maxWidth: 680 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="pixel-title" style={{ fontSize: 12, color: '#ffd166' }}>
                INSPECTOR DE ASSET
              </div>
              <button className="pixel-btn pixel-btn-sm" onClick={() => setPreviewAsset(null)}>
                <X size={14} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {previewAsset.kind === 'image' ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="pixel-label">VISTA PIXEL-PERFECT</span>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {([1, 2, 4] as const).map((z) => (
                        <button
                          key={z}
                          className={`pixel-btn pixel-btn-sm ${pixelZoom === z ? 'pixel-btn-cyan' : ''}`}
                          onClick={() => setPixelZoom(z)}
                        >
                          <ZoomIn size={11} /> {z}x
                        </button>
                      ))}
                    </div>
                  </div>
                  <div
                    className="pixel-panel-dark"
                    style={{
                      minHeight: 200,
                      maxHeight: 320,
                      overflow: 'auto',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: 16,
                    }}
                  >
                    <img
                      src={previewAsset.url}
                      alt={previewAsset.name}
                      className="pixel-img"
                      style={{
                        transform: `scale(${pixelZoom})`,
                        transformOrigin: 'center',
                        maxWidth: '100%',
                        maxHeight: 240,
                      }}
                    />
                  </div>
                </>
              ) : (
                <div className="pixel-panel-dark" style={{ padding: 28, textAlign: 'center', color: '#b388ff' }}>
                  <Box size={48} />
                  <p style={{ fontSize: 12 }}>
                    Modelo 3D listo para cargar en el Visor Retro 3D.
                  </p>
                  <button
                    className="pixel-btn pixel-btn-purple"
                    onClick={() => {
                      onSendToLab3D(previewAsset);
                      setPreviewAsset(null);
                    }}
                  >
                    ABRIR EN VISOR 3D
                  </button>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 180px', gap: 10 }}>
                <div>
                  <label className="pixel-label">NOMBRE</label>
                  <input
                    className="pixel-input"
                    value={previewAsset.name}
                    onChange={(e) => updateAsset(previewAsset.id, { name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="pixel-label">CATEGORÍA</label>
                  <select
                    className="pixel-select"
                    value={previewAsset.category}
                    onChange={(e) =>
                      updateAsset(previewAsset.id, { category: e.target.value as AssetCategory })
                    }
                  >
                    {ASSET_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="pixel-label">NOTAS PARA EL EQUIPO / IA</label>
                <textarea
                  className="pixel-textarea"
                  rows={3}
                  value={previewAsset.notes}
                  onChange={(e) => updateAsset(previewAsset.id, { notes: e.target.value })}
                  placeholder="Ej: Usar este estilo de iluminación para la zona del templo..."
                />
              </div>
            </div>
            <div className="modal-footer">
              <button className="pixel-btn" onClick={() => setPreviewAsset(null)}>
                CERRAR
              </button>
            </div>
          </div>
        </div>
      )}

      {showSketchCreator && (
        <PixelSketchModal
          onSave={(dataUrl) => {
            const created: AssetItem = {
              id: `asset-${Date.now()}`,
              name: `Sprite Pixel ${assets.length + 1}`,
              kind: 'image',
              category: uploadCat === 'Modelos 3D' ? 'Personajes' : uploadCat,
              url: dataUrl,
              notes: 'Sprite creado directamente en el editor pixel-art del tablero.',
              tags: ['pixelart', 'propio'],
              authorName: profile.name,
              createdAt: new Date().toISOString(),
              comments: [],
            };
            onChangeAssets([created, ...assets]);
            setShowSketchCreator(false);
            retroSfx.add();
            onNotify('Nuevo sprite pixel-art guardado en la Galería');
          }}
          onClose={() => setShowSketchCreator(false)}
        />
      )}
    </div>
  );
};
