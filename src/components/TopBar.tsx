import React from 'react';
import {
  Box,
  Bug,
  Cloud,
  CloudOff,
  Grid,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Monitor,
  Server,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { OnlineMember } from '../types/board';
import type { SyncMode } from '../services/syncService';
import { PixelAvatar } from './PixelAvatar';

export type AppTab = 'whiteboard' | 'map' | 'rpg' | 'bugs' | 'gallery' | 'scene2d' | 'lab3d';

interface TopBarProps {
  projectTitle: string;
  onChangeProjectTitle: (title: string) => void;
  roomCode: string;
  syncMode: SyncMode;
  savingState: 'saved' | 'saving' | 'error';
  activeTab: AppTab;
  openIssuesCount: number;
  onTabChange: (tab: AppTab) => void;
  members: OnlineMember[];
  crtEnabled: boolean;
  onToggleCrt: () => void;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  onOpenAiExport: () => void;
  onOpenCloudSettings: () => void;
  onLeaveRoom: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  projectTitle,
  onChangeProjectTitle,
  roomCode,
  syncMode,
  savingState,
  activeTab,
  openIssuesCount,
  onTabChange,
  members,
  crtEnabled,
  onToggleCrt,
  sfxEnabled,
  onToggleSfx,
  onOpenAiExport,
  onOpenCloudSettings,
  onLeaveRoom,
}) => {
  return (
    <header className="top-bar">
      <div className="top-brand">
        <div className="brand-badge">PF-BOARD</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <input
            value={projectTitle}
            onChange={(e) => onChangeProjectTitle(e.target.value)}
            aria-label="Título del proyecto"
            style={{
              background: 'transparent',
              border: 'none',
              color: '#f4f6ff',
              fontFamily: 'var(--font-retro)',
              fontSize: 13,
              fontWeight: 700,
              padding: 0,
              width: 190,
              outline: 'none',
            }}
            title="Haz clic para renombrar el proyecto"
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 10, color: '#9da4d4' }}>
            <span>SALA: {roomCode}</span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                color: syncMode === 'server' || syncMode === 'cloud' ? '#4ade80' : '#ffd166',
              }}
            >
              {syncMode === 'server' ? (
                <Server size={11} />
              ) : syncMode === 'cloud' ? (
                <Cloud size={11} />
              ) : (
                <CloudOff size={11} />
              )}
              {syncMode === 'server' ? 'SERVIDOR WS' : syncMode === 'cloud' ? 'SUPABASE' : 'LOCAL'}
            </span>
            <span
              style={{
                color:
                  savingState === 'error'
                    ? '#ff4757'
                    : savingState === 'saving'
                      ? '#ffd166'
                      : '#4ade80',
              }}
            >
              {savingState === 'saving'
                ? 'GUARDANDO...'
                : savingState === 'error'
                  ? 'ERROR SYNC'
                  : 'GUARDADO'}
            </span>
          </div>
        </div>
      </div>

      <nav className="nav-tabs" aria-label="Secciones del tablero">
        <button
          className={`nav-tab ${activeTab === 'whiteboard' ? 'active' : ''}`}
          onClick={() => onTabChange('whiteboard')}
        >
          <LayoutDashboard size={14} /> PIZARRÓN
        </button>
        <button
          className={`nav-tab ${activeTab === 'map' ? 'active' : ''}`}
          onClick={() => onTabChange('map')}
        >
          <MapIcon size={14} /> MAPA / EXTENSIÓN
        </button>
        <button
          className={`nav-tab ${activeTab === 'rpg' ? 'active' : ''}`}
          onClick={() => onTabChange('rpg')}
        >
          <Grid size={14} /> PLANOS / RPG 3/4
        </button>
        <button
          className={`nav-tab ${activeTab === 'bugs' ? 'active' : ''}`}
          onClick={() => onTabChange('bugs')}
        >
          <Bug size={14} /> BUGS / DISEÑO
          {openIssuesCount > 0 && (
            <span
              style={{
                background: '#ff4757',
                color: '#fff',
                padding: '1px 5px',
                fontSize: 10,
                lineHeight: 1.2,
              }}
            >
              {openIssuesCount}
            </span>
          )}
        </button>
        <button
          className={`nav-tab ${activeTab === 'gallery' ? 'active' : ''}`}
          onClick={() => onTabChange('gallery')}
        >
          <ImageIcon size={14} /> GALERÍA
        </button>
        <button
          className={`nav-tab ${activeTab === 'scene2d' ? 'active' : ''}`}
          onClick={() => onTabChange('scene2d')}
        >
          <Layers size={14} /> ESCENAS 2D
        </button>
        <button
          className={`nav-tab ${activeTab === 'lab3d' ? 'active' : ''}`}
          onClick={() => onTabChange('lab3d')}
        >
          <Box size={14} /> MODELAR IA / 3D
        </button>
      </nav>

      <div className="top-actions">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {members.map((m) => (
            <div key={m.id} className="member-pill" title={`${m.name} (${m.activeTab})`}>
              <PixelAvatar avatarId={m.avatarId} size={22} borderColor={m.color} />
              <span style={{ color: m.color }}>{m.name}</span>
              <span className="online-dot" />
            </div>
          ))}
        </div>

        <button className="pixel-btn pixel-btn-gold" onClick={onOpenAiExport}>
          <Sparkles size={14} /> EXPORTAR IA
        </button>

        <button
          className={`pixel-btn pixel-btn-sm ${crtEnabled ? 'pixel-btn-cyan' : ''}`}
          onClick={onToggleCrt}
          title="Activar/Desactivar filtro CRT retro"
        >
          <Monitor size={13} /> CRT
        </button>

        <button
          className="pixel-btn pixel-btn-sm"
          onClick={onToggleSfx}
          title={sfxEnabled ? 'Silenciar sonidos 8-bit' : 'Activar sonidos 8-bit'}
        >
          {sfxEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
        </button>

        <button
          className="pixel-btn pixel-btn-sm pixel-btn-purple"
          onClick={onOpenCloudSettings}
          title="Configuración de Nube Supabase y claves de IA"
        >
          <Settings size={13} />
        </button>

        <button
          className="pixel-btn pixel-btn-sm pixel-btn-danger"
          onClick={onLeaveRoom}
          title="Salir de la sala"
        >
          <LogOut size={13} />
        </button>
      </div>
    </header>
  );
};
