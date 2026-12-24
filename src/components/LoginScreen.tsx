import React, { useEffect, useState } from 'react';
import { Cloud, CloudOff, KeyRound, Play, Server, Settings, Users } from 'lucide-react';
import type { AvatarId, DevProfile } from '../types/board';
import { AVATAR_MATRICES } from '../utils/pixelSprites';
import { PixelAvatar } from './PixelAvatar';
import { checkSelfHostedServer, isCloudConfigured } from '../services/syncService';

const DEV_COLORS = ['#00f5d4', '#ffd166', '#ff5d8f', '#7bf1a8', '#b388ff', '#ff9f1c'];

interface LoginScreenProps {
  onJoin: (roomCode: string, passcode: string, profile: DevProfile) => Promise<void>;
  onOpenCloudSettings: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onJoin, onOpenCloudSettings }) => {
  const [devName, setDevName] = useState(() => localStorage.getItem('pf_dev_name') || 'Dev 1');
  const [avatarId, setAvatarId] = useState<AvatarId>(
    () => (localStorage.getItem('pf_dev_avatar') as AvatarId) || 'knight'
  );
  const [color, setColor] = useState(() => localStorage.getItem('pf_dev_color') || '#00f5d4');
  const [roomCode, setRoomCode] = useState(
    () => localStorage.getItem('pf_room_code') || 'JUEGO-PIXEL-01'
  );
  const [passcode, setPasscode] = useState(() => localStorage.getItem('pf_passcode') || '1234');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [serverReady, setServerReady] = useState(false);

  useEffect(() => {
    checkSelfHostedServer(true).then(setServerReady);
  }, []);

  const cloudReady = isCloudConfigured();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!devName.trim()) {
      setError('Escribe tu nombre o apodo de desarrollador.');
      return;
    }
    setLoading(true);
    try {
      const profileId =
        localStorage.getItem('pf_dev_id') ||
        `dev-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem('pf_dev_id', profileId);
      localStorage.setItem('pf_dev_name', devName.trim());
      localStorage.setItem('pf_dev_avatar', avatarId);
      localStorage.setItem('pf_dev_color', color);
      localStorage.setItem('pf_room_code', roomCode.trim().toUpperCase());
      localStorage.setItem('pf_passcode', passcode.trim());

      await onJoin(roomCode.trim().toUpperCase(), passcode.trim(), {
        id: profileId,
        name: devName.trim(),
        avatarId,
        color,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo entrar a la sala.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-screen">
      <div className="pixel-panel login-card">
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div
            className="pixel-title"
            style={{
              fontSize: 18,
              color: '#00f5d4',
              textShadow: '3px 3px 0 #070811',
              marginBottom: 8,
            }}
          >
            PIXELFORGE BOARD
          </div>
          <div style={{ color: '#ffd166', fontFamily: 'var(--font-retro)', fontSize: 12 }}>
            TABLERO COMPARTIDO PARA DESARROLLO DE VIDEOJUEGOS
          </div>
        </div>

        <div
          className="pixel-panel-dark"
          style={{
            padding: '10px 12px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
            {serverReady ? (
              <>
                <Server size={16} color="#4ade80" />
                <span style={{ color: '#4ade80', fontFamily: 'var(--font-retro)' }}>
                  SERVIDOR PROPIO CONECTADO (SYNC EN VIVO)
                </span>
              </>
            ) : cloudReady ? (
              <>
                <Cloud size={16} color="#4ade80" />
                <span style={{ color: '#4ade80', fontFamily: 'var(--font-retro)' }}>
                  NUBE SUPABASE LISTA (SYNC EN VIVO)
                </span>
              </>
            ) : (
              <>
                <CloudOff size={16} color="#ffd166" />
                <span style={{ color: '#ffd166', fontFamily: 'var(--font-retro)' }}>
                  MODO LOCAL ACTIVO (DESPLIEGA EN COOLIFY PARA 2 PCS)
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            className="pixel-btn pixel-btn-sm pixel-btn-purple"
            onClick={onOpenCloudSettings}
          >
            <Settings size={13} /> CONFIG NUBE
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 6 }}>
                <Users size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                CÓDIGO DE SALA
              </label>
              <input
                className="pixel-input"
                value={roomCode}
                onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                placeholder="EJ: MI-JUEGO-01"
                required
              />
            </div>

            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 6 }}>
                <KeyRound size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                CLAVE SECRETA
              </label>
              <input
                className="pixel-input"
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Clave para los 2 devs"
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'end' }}>
            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 6 }}>
                TU NOMBRE / APODO DEV
              </label>
              <input
                className="pixel-input"
                value={devName}
                onChange={(e) => setDevName(e.target.value)}
                placeholder="Ej: Alex / Dev 1"
                maxLength={20}
                required
              />
            </div>
            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 6 }}>
                COLOR
              </label>
              <div style={{ display: 'flex', gap: 6 }}>
                {DEV_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    style={{
                      width: 28,
                      height: 34,
                      background: c,
                      border: color === c ? '3px solid #ffffff' : '2px solid #070811',
                      cursor: 'pointer',
                    }}
                    title={c}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="pixel-label" style={{ display: 'block', marginBottom: 6 }}>
              ELIGE TU AVATAR PIXEL-ART
            </label>
            <div className="avatar-grid">
              {(Object.keys(AVATAR_MATRICES) as AvatarId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`avatar-option ${avatarId === id ? 'selected' : ''}`}
                  onClick={() => setAvatarId(id)}
                >
                  <PixelAvatar avatarId={id} size={36} borderColor={avatarId === id ? '#00f5d4' : '#3a3f6b'} />
                  <span>{AVATAR_MATRICES[id].label}</span>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div
              style={{
                padding: '8px 10px',
                background: '#3d101b',
                border: '2px solid #ff4757',
                color: '#ffd6db',
                fontSize: 12,
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="pixel-btn pixel-btn-cyan"
            style={{ width: '100%', padding: '12px 16px', fontSize: 13 }}
          >
            <Play size={15} />
            {loading ? 'CARGANDO SALA...' : 'PRESS START — ENTRAR AL TABLERO'}
          </button>

          <div style={{ fontSize: 11, color: '#9da4d4', textAlign: 'center', lineHeight: 1.5 }}>
            Si la sala no existe, se crea automáticamente con tu clave. Comparte el mismo
            <strong> Código de Sala</strong> y <strong>Clave Secreta</strong> con tu compañero.
          </div>
        </form>
      </div>
    </div>
  );
};
