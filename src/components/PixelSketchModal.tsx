import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Grid, PaintBucket, Pencil, Save, Trash2, Undo2, X } from 'lucide-react';

// Classic Retro PICO-8 inspired 16-color palette
const RETRO_PALETTE = [
  '#000000',
  '#1d2b53',
  '#7e2553',
  '#008751',
  '#ab5236',
  '#5f574f',
  '#c2c3c7',
  '#fff1e8',
  '#ff004d',
  '#ffa300',
  '#ffec27',
  '#00e436',
  '#29adff',
  '#83769c',
  '#ff77a8',
  '#ffccaa',
];

interface PixelSketchModalProps {
  initialDataUrl?: string;
  onSave: (dataUrl: string) => void;
  onClose: () => void;
}

export const PixelSketchModal: React.FC<PixelSketchModalProps> = ({
  initialDataUrl,
  onSave,
  onClose,
}) => {
  const [gridSize, setGridSize] = useState<16 | 32>(16);
  const [pixels, setPixels] = useState<(string | null)[]>(() => Array(16 * 16).fill(null));
  const [history, setHistory] = useState<(string | null)[][]>([]);
  const [color, setColor] = useState('#00e436');
  const [tool, setTool] = useState<'pencil' | 'eraser' | 'fill'>('pencil');
  const [showGrid, setShowGrid] = useState(true);
  const drawingRef = useRef(false);

  // Load initialDataUrl into grid if present
  useEffect(() => {
    if (!initialDataUrl) return;
    const img = new Image();
    img.onload = () => {
      const size: 16 | 32 = img.width >= 128 ? 32 : 16;
      setGridSize(size);
      const tmp = document.createElement('canvas');
      tmp.width = size;
      tmp.height = size;
      const ctx = tmp.getContext('2d');
      if (!ctx) return;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0, size, size);
      const imgData = ctx.getImageData(0, 0, size, size).data;
      const next: (string | null)[] = [];
      for (let i = 0; i < size * size; i++) {
        const a = imgData[i * 4 + 3];
        if (a < 20) {
          next.push(null);
        } else {
          const r = imgData[i * 4].toString(16).padStart(2, '0');
          const g = imgData[i * 4 + 1].toString(16).padStart(2, '0');
          const b = imgData[i * 4 + 2].toString(16).padStart(2, '0');
          next.push(`#${r}${g}${b}`);
        }
      }
      setPixels(next);
    };
    img.src = initialDataUrl;
  }, [initialDataUrl]);

  const pushHistory = (prev: (string | null)[]) => {
    setHistory((h) => [...h.slice(-19), prev]);
  };

  const applyTool = (idx: number, isStart: boolean) => {
    setPixels((prev) => {
      if (tool === 'fill') {
        if (!isStart) return prev;
        const target = prev[idx];
        if (target === color) return prev;
        pushHistory(prev);
        const next = [...prev];
        const stack = [idx];
        while (stack.length > 0) {
          const curr = stack.pop()!;
          if (next[curr] !== target) continue;
          next[curr] = color;
          const x = curr % gridSize;
          const y = Math.floor(curr / gridSize);
          if (x > 0) stack.push(curr - 1);
          if (x < gridSize - 1) stack.push(curr + 1);
          if (y > 0) stack.push(curr - gridSize);
          if (y < gridSize - 1) stack.push(curr + gridSize);
        }
        return next;
      }

      const nextVal = tool === 'eraser' ? null : color;
      if (prev[idx] === nextVal) return prev;
      if (isStart) pushHistory(prev);
      const next = [...prev];
      next[idx] = nextVal;
      return next;
    });
  };

  const handleResize = (nextSize: 16 | 32) => {
    if (nextSize === gridSize) return;
    setGridSize(nextSize);
    setPixels(Array(nextSize * nextSize).fill(null));
    setHistory([]);
  };

  const handleSave = () => {
    const scale = gridSize === 16 ? 6 : 4;
    const canvas = document.createElement('canvas');
    canvas.width = gridSize * scale;
    canvas.height = gridSize * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    pixels.forEach((p, idx) => {
      if (!p) return;
      const x = idx % gridSize;
      const y = Math.floor(idx / gridSize);
      ctx.fillStyle = p;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    });
    onSave(canvas.toDataURL('image/png'));
  };

  const cellPx = gridSize === 16 ? 20 : 11;

  return (
    <div
      className="modal-backdrop"
      onMouseUp={() => {
        drawingRef.current = false;
      }}
    >
      <div className="pixel-panel modal-box" style={{ maxWidth: 600 }}>
        <div className="modal-header">
          <div className="pixel-title" style={{ fontSize: 12, color: '#00f5d4' }}>
            EDITOR DE BOCETO PIXEL-ART
          </div>
          <button className="pixel-btn pixel-btn-sm" onClick={onClose}>
            <X size={14} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <button
              className={`pixel-btn pixel-btn-sm ${tool === 'pencil' ? 'pixel-btn-cyan' : ''}`}
              onClick={() => setTool('pencil')}
            >
              <Pencil size={13} /> PINCEL
            </button>
            <button
              className={`pixel-btn pixel-btn-sm ${tool === 'fill' ? 'pixel-btn-cyan' : ''}`}
              onClick={() => setTool('fill')}
            >
              <PaintBucket size={13} /> RELLENO
            </button>
            <button
              className={`pixel-btn pixel-btn-sm ${tool === 'eraser' ? 'pixel-btn-pink' : ''}`}
              onClick={() => setTool('eraser')}
            >
              <Eraser size={13} /> BORRAR
            </button>
            <button
              className="pixel-btn pixel-btn-sm"
              disabled={history.length === 0}
              onClick={() => {
                const prev = history[history.length - 1];
                if (prev) {
                  setPixels(prev);
                  setHistory((h) => h.slice(0, -1));
                }
              }}
            >
              <Undo2 size={13} /> DESHACER
            </button>
            <button
              className={`pixel-btn pixel-btn-sm ${showGrid ? 'pixel-btn-gold' : ''}`}
              onClick={() => setShowGrid((g) => !g)}
            >
              <Grid size={13} /> GRILLA
            </button>
            <button
              className="pixel-btn pixel-btn-sm pixel-btn-danger"
              onClick={() => {
                pushHistory(pixels);
                setPixels(Array(gridSize * gridSize).fill(null));
              }}
            >
              <Trash2 size={13} /> LIMPIAR
            </button>

            <div style={{ marginLeft: 'auto', display: 'flex', gap: 4 }}>
              <button
                className={`pixel-btn pixel-btn-sm ${gridSize === 16 ? 'pixel-btn-purple' : ''}`}
                onClick={() => handleResize(16)}
              >
                16×16
              </button>
              <button
                className={`pixel-btn pixel-btn-sm ${gridSize === 32 ? 'pixel-btn-purple' : ''}`}
                onClick={() => handleResize(32)}
              >
                32×32
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
            <div
              className="pixel-panel-dark"
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${gridSize}, ${cellPx}px)`,
                width: gridSize * cellPx + 4,
                height: gridSize * cellPx + 4,
                backgroundImage:
                  'conic-gradient(#1a1d33 90deg, #121426 90deg 180deg, #1a1d33 180deg 270deg, #121426 270deg)',
                backgroundSize: '16px 16px',
                userSelect: 'none',
                touchAction: 'none',
              }}
              onMouseLeave={() => {
                drawingRef.current = false;
              }}
            >
              {pixels.map((p, idx) => (
                <div
                  key={idx}
                  onMouseDown={() => {
                    drawingRef.current = true;
                    applyTool(idx, true);
                  }}
                  onMouseEnter={() => {
                    if (drawingRef.current) applyTool(idx, false);
                  }}
                  style={{
                    width: cellPx,
                    height: cellPx,
                    background: p || 'transparent',
                    borderRight: showGrid ? '1px solid rgba(255,255,255,0.06)' : 'none',
                    borderBottom: showGrid ? '1px solid rgba(255,255,255,0.06)' : 'none',
                    cursor: 'crosshair',
                  }}
                />
              ))}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: 150 }}>
              <div className="pixel-label">PALETA RETRO (PICO-8)</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                {RETRO_PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setColor(c);
                      if (tool === 'eraser') setTool('pencil');
                    }}
                    style={{
                      height: 28,
                      background: c,
                      border: color === c ? '3px solid #ffffff' : '2px solid #070811',
                      cursor: 'pointer',
                    }}
                    title={c}
                  />
                ))}
              </div>
              <div style={{ marginTop: 6 }}>
                <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
                  COLOR CUSTOM
                </label>
                <input
                  type="color"
                  value={color}
                  onChange={(e) => {
                    setColor(e.target.value);
                    if (tool === 'eraser') setTool('pencil');
                  }}
                  style={{ width: '100%', height: 32, background: '#0c0e1c', border: '2px solid #3a3f6b' }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="pixel-btn" onClick={onClose}>
            CANCELAR
          </button>
          <button className="pixel-btn pixel-btn-green" onClick={handleSave}>
            <Save size={14} /> GUARDAR BOCETO
          </button>
        </div>
      </div>
    </div>
  );
};
