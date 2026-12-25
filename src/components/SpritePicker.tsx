import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  getGamePixelArtPack,
  SPRITE_GROUP_LABELS,
  type PixelArtPackItem,
  type SpriteGroup,
} from '../utils/pixelSprites';

interface SpritePickerProps {
  selectedId?: string;
  selectedUrl?: string;
  onSelect: (item: PixelArtPackItem | null) => void;
  compact?: boolean;
}

const GROUPS = Object.keys(SPRITE_GROUP_LABELS) as SpriteGroup[];

export const SpritePicker: React.FC<SpritePickerProps> = ({
  selectedId,
  selectedUrl,
  onSelect,
  compact = false,
}) => {
  const pack = useMemo(() => getGamePixelArtPack(), []);
  const [activeGroup, setActiveGroup] = useState<SpriteGroup | 'all'>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pack.filter((item) => {
      if (activeGroup !== 'all' && item.group !== activeGroup) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.shortLabel.toLowerCase().includes(q) &&
        !item.tags.some((t) => t.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });
  }, [pack, activeGroup, query]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <span className="pixel-label">PACK 50 SPRITES PIXEL-ART</span>
        <div style={{ position: 'relative', width: 112 }}>
          <Search size={10} style={{ position: 'absolute', left: 5, top: 6, color: '#9da4d4' }} />
          <input
            className="pixel-input"
            style={{ padding: '2px 5px 2px 18px', fontSize: 10 }}
            placeholder="Buscar..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`pixel-btn pixel-btn-sm ${activeGroup === 'all' ? 'pixel-btn-gold' : ''}`}
          style={{ padding: '2px 5px', fontSize: 9 }}
          onClick={() => setActiveGroup('all')}
        >
          Todos ({pack.length})
        </button>
        {GROUPS.map((g) => (
          <button
            key={g}
            type="button"
            className={`pixel-btn pixel-btn-sm ${activeGroup === g ? 'pixel-btn-cyan' : ''}`}
            style={{ padding: '2px 5px', fontSize: 9 }}
            onClick={() => setActiveGroup(g)}
          >
            {SPRITE_GROUP_LABELS[g]}
          </button>
        ))}
      </div>

      {/* Scrollable Pixel Sprite Grid */}
      <div
        className="pixel-panel-dark"
        style={{
          padding: 5,
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 4,
          maxHeight: compact ? 132 : 176,
          overflowY: 'auto',
        }}
      >
        {filtered.map((item) => {
          const isSelected =
            (selectedId && selectedId === item.id) ||
            (selectedUrl && selectedUrl === item.url);
          return (
            <button
              key={item.id}
              type="button"
              title={item.name}
              onClick={() => onSelect(isSelected ? null : item)}
              style={{
                background: isSelected ? '#133a3d' : '#15182d',
                border: isSelected ? '2px solid #00f5d4' : '1px solid #30365e',
                padding: '3px 2px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 2,
                color: isSelected ? '#00f5d4' : '#b8c0eb',
              }}
            >
              <img
                src={item.url}
                alt={item.name}
                className="pixel-img"
                style={{ width: 28, height: 22, objectFit: 'contain' }}
              />
              <span
                style={{
                  fontSize: 7.5,
                  lineHeight: 1.1,
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.shortLabel}
              </span>
            </button>
          );
        })}
        {filtered.length === 0 && (
          <div style={{ gridColumn: '1 / -1', textAlign: 'center', fontSize: 10, color: '#9da4d4', padding: 10 }}>
            Sin sprites con "{query}"
          </div>
        )}
      </div>
    </div>
  );
};
