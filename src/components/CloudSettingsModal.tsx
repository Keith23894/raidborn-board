import React, { useState } from 'react';
import { Check, Cloud, Copy, Database, Key, Save, X } from 'lucide-react';
import {
  getStoredCloudConfig,
  saveCloudConfig,
} from '../services/syncService';
import type { CloudConfig } from '../types/board';
import { retroSfx } from '../utils/retroSfx';

const SUPABASE_SQL_SNIPPET = `-- 1. Tabla principal para salas compartidas
create table if not exists public.rooms (
  room_code text primary key,
  passcode_hash text not null,
  project_title text not null default 'PROYECTO PIXEL',
  state jsonb not null,
  updated_at timestamptz not null default now()
);

-- 2. Activar sincronización en vivo (Realtime)
alter publication supabase_realtime add table public.rooms;

-- 3. Permisos abiertos controlados por Código de Sala + Hash de Clave
alter table public.rooms enable row level security;
create policy "rooms_select" on public.rooms for select using (true);
create policy "rooms_insert" on public.rooms for insert with check (true);
create policy "rooms_update" on public.rooms for update using (true);

-- 4. Bucket público para imágenes y modelos .glb (opcional)
insert into storage.buckets (id, name, public)
values ('room-assets', 'room-assets', true)
on conflict (id) do nothing;

create policy "assets_read" on storage.objects for select using (bucket_id = 'room-assets');
create policy "assets_insert" on storage.objects for insert with check (bucket_id = 'room-assets');`;

interface CloudSettingsModalProps {
  onClose: () => void;
  onSaved: () => void;
  onNotify: (msg: string) => void;
}

export const CloudSettingsModal: React.FC<CloudSettingsModalProps> = ({
  onClose,
  onSaved,
  onNotify,
}) => {
  const [config, setConfig] = useState<CloudConfig>(() => getStoredCloudConfig());
  const [copiedSql, setCopiedSql] = useState(false);

  const handleSave = () => {
    saveCloudConfig({
      supabaseUrl: config.supabaseUrl.trim(),
      supabaseAnonKey: config.supabaseAnonKey.trim(),
      geminiApiKey: config.geminiApiKey?.trim() || '',
      tripoApiKey: config.tripoApiKey?.trim() || '',
    });
    retroSfx.exportOk();
    onNotify('Configuración guardada. Si estás en una sala, recarga o vuelve a entrar para activar Nube.');
    onSaved();
    onClose();
  };

  const handleCopySql = async () => {
    await navigator.clipboard.writeText(SUPABASE_SQL_SNIPPET);
    setCopiedSql(true);
    retroSfx.click();
    setTimeout(() => setCopiedSql(false), 2000);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="pixel-panel modal-box"
        style={{ maxWidth: 740 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Cloud size={16} color="#00f5d4" />
            <span className="pixel-title" style={{ fontSize: 12, color: '#00f5d4' }}>
              CONFIGURACIÓN NUBE (SUPABASE) Y CLAVES IA
            </span>
          </div>
          <button className="pixel-btn pixel-btn-sm" onClick={onClose}>
            <X size={14} />
          </button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="pixel-panel-dark" style={{ padding: 12, fontSize: 12, lineHeight: 1.5 }}>
            <strong style={{ color: '#ffd166' }}>¿Cómo sincronizar entre las 2 PCs gratis?</strong>
            <br />
            1. Crea un proyecto gratis en <strong>supabase.com</strong>.<br />
            2. Abre el <strong>SQL Editor</strong> de Supabase, pega el código de abajo y dale <strong>Run</strong>.<br />
            3. Copia tu <strong>Project URL</strong> y <strong>anon public key</strong> aquí (o en tu archivo <code>.env</code> al desplegar en Vercel).
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 10 }}>
            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
                <Database size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                SUPABASE PROJECT URL
              </label>
              <input
                className="pixel-input"
                value={config.supabaseUrl}
                onChange={(e) => setConfig({ ...config, supabaseUrl: e.target.value })}
                placeholder="https://tu-proyecto.supabase.co"
              />
            </div>

            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
                <Key size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                SUPABASE ANON KEY
              </label>
              <input
                className="pixel-input"
                type="password"
                value={config.supabaseAnonKey}
                onChange={(e) => setConfig({ ...config, supabaseAnonKey: e.target.value })}
                placeholder="eyJhbGciOiJIUzI1NiIs..."
              />
            </div>
          </div>

          <div
            style={{
              borderTop: '2px solid #2c3158',
              paddingTop: 12,
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
            }}
          >
            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
                TRIPO 3D API KEY (OPCIONAL)
              </label>
              <input
                className="pixel-input"
                type="password"
                value={config.tripoApiKey || ''}
                onChange={(e) => setConfig({ ...config, tripoApiKey: e.target.value })}
                placeholder="tsk_... (para generar .glb con IA)"
              />
            </div>
            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
                GEMINI API KEY (OPCIONAL)
              </label>
              <input
                className="pixel-input"
                type="password"
                value={config.geminiApiKey || ''}
                onChange={(e) => setConfig({ ...config, geminiApiKey: e.target.value })}
                placeholder="AIza... (o usa generador 2D gratis)"
              />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span className="pixel-label">SQL PARA PEGAR EN SUPABASE (1 SOLO PASO)</span>
              <button className="pixel-btn pixel-btn-sm pixel-btn-cyan" onClick={handleCopySql}>
                {copiedSql ? <Check size={12} /> : <Copy size={12} />}
                {copiedSql ? 'COPIADO' : 'COPIAR SQL'}
              </button>
            </div>
            <pre
              className="pixel-panel-dark"
              style={{
                margin: 0,
                padding: 10,
                fontSize: 11,
                overflowX: 'auto',
                color: '#7bf1a8',
                maxHeight: 160,
              }}
            >
              {SUPABASE_SQL_SNIPPET}
            </pre>
          </div>
        </div>

        <div className="modal-footer">
          <button className="pixel-btn" onClick={onClose}>
            CANCELAR
          </button>
          <button className="pixel-btn pixel-btn-green" onClick={handleSave}>
            <Save size={14} /> GUARDAR CONFIGURACIÓN
          </button>
        </div>
      </div>
    </div>
  );
};
