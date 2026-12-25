import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  joinOrCreateRoom,
  persistRoomState,
  subscribeToRoom,
  type SyncMode,
} from './services/syncService';
import {
  DEFAULT_DESIGN_REMINDERS,
  type AssetItem,
  type DevProfile,
  type IdeaCard,
  type OnlineMember,
  type RoomState,
} from './types/board';
import { LoginScreen } from './components/LoginScreen';
import { TopBar, type AppTab } from './components/TopBar';
import { WhiteboardView } from './components/WhiteboardView';
import { MapExtensionView } from './components/MapExtensionView';
import { RpgMapEditorView } from './components/RpgMapEditorView';
import { BlueprintArchitectView } from './components/BlueprintArchitectView';
import { BugsTrackerView } from './components/BugsTrackerView';
import { GalleryView } from './components/GalleryView';
import { SceneComposer2D } from './components/SceneComposer2D';
import { StageLab3DView } from './components/StageLab3DView';
import { AiExportModal } from './components/AiExportModal';
import { CloudSettingsModal } from './components/CloudSettingsModal';
import { retroSfx } from './utils/retroSfx';

export const App: React.FC = () => {
  const [profile, setProfile] = useState<DevProfile | null>(null);
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [passcodeHash, setPasscodeHash] = useState('');
  const [syncMode, setSyncMode] = useState<SyncMode>('local');
  const [savingState, setSavingState] = useState<'saved' | 'saving' | 'error'>('saved');

  const [activeTab, setActiveTab] = useState<AppTab>('whiteboard');
  const [rpgSubMode, setRpgSubMode] = useState<'blueprint' | 'tiles'>('blueprint');
  const [members, setMembers] = useState<OnlineMember[]>([]);
  const [crtEnabled, setCrtEnabled] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(true);

  const [showAiExport, setShowAiExport] = useState(false);
  const [showCloudSettings, setShowCloudSettings] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [labPrefillIdea, setLabPrefillIdea] = useState<IdeaCard | null>(null);
  const [labPrefillAsset, setLabPrefillAsset] = useState<AssetItem | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const subRef = useRef<{ updateTab: (tab: string) => void; cleanup: () => void } | null>(null);
  const lastLocalUpdatedAtRef = useRef<string>('');

  const notify = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    retroSfx.setEnabled(sfxEnabled);
  }, [sfxEnabled]);

  useEffect(() => {
    if (!roomState || !profile) return;
    const sub = subscribeToRoom(
      roomState.roomCode,
      syncMode,
      profile,
      activeTab,
      (remoteState) => {
        if (remoteState.updatedAt && remoteState.updatedAt === lastLocalUpdatedAtRef.current) {
          return;
        }
        setRoomState({
          ...remoteState,
          designReminders: remoteState.designReminders || DEFAULT_DESIGN_REMINDERS,
        });
      },
      (onlineMembers) => {
        setMembers(onlineMembers);
      }
    );
    subRef.current = sub;
    return () => {
      sub.cleanup();
      subRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomState?.roomCode, syncMode, profile?.id]);

  useEffect(() => {
    subRef.current?.updateTab(activeTab);
  }, [activeTab]);

  const commitState = useCallback(
    (updater: (prev: RoomState) => RoomState) => {
      setRoomState((prev) => {
        if (!prev) return prev;
        const next: RoomState = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };
        lastLocalUpdatedAtRef.current = next.updatedAt;
        setSavingState('saving');

        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = window.setTimeout(async () => {
          const res = await persistRoomState(
            next.roomCode,
            passcodeHash,
            next,
            syncMode,
            profile?.id || ''
          );
          setSavingState(res.ok ? 'saved' : 'error');
        }, 320);

        return next;
      });
    },
    [passcodeHash, syncMode, profile?.id]
  );

  const handleJoinRoom = async (code: string, passcode: string, devProfile: DevProfile) => {
    const res = await joinOrCreateRoom(code, passcode, devProfile.name);
    const normalized: RoomState = {
      ...res.state,
      designReminders: res.state.designReminders || [...DEFAULT_DESIGN_REMINDERS],
    };
    setProfile(devProfile);
    setRoomState(normalized);
    setPasscodeHash(res.passcodeHash);
    setSyncMode(res.mode);
    lastLocalUpdatedAtRef.current = normalized.updatedAt;
    retroSfx.exportOk();
    if (res.warning) {
      notify(res.warning);
    } else {
      notify(
        res.mode === 'server'
          ? `Sala ${code} conectada en tiempo real (Servidor WebSocket)`
          : res.mode === 'cloud'
            ? `Conectado a sala ${code} en la Nube (Supabase)`
            : `Sala ${code} lista en Modo Local (multi-pestaña en vivo)`
      );
    }
  };

  const handleLeaveRoom = () => {
    retroSfx.click();
    setRoomState(null);
    setProfile(null);
    setMembers([]);
  };

  const handleSendAssetToScene2D = (asset: AssetItem) => {
    commitState((prev) => {
      const targetScene = prev.scenes[0];
      if (!targetScene) return prev;
      const maxZ = targetScene.items.reduce((m, i) => Math.max(m, i.zIndex), 0);
      const nextScene = {
        ...targetScene,
        items: [
          ...targetScene.items,
          {
            id: `si-${Date.now()}`,
            assetId: asset.id,
            name: asset.name,
            x: 60,
            y: 40,
            scale: 1,
            flipX: false,
            flipY: false,
            opacity: 1,
            layer: 'objects' as const,
            visible: true,
            zIndex: maxZ + 1,
          },
        ],
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        scenes: [nextScene, ...prev.scenes.slice(1)],
      };
    });
    setActiveTab('scene2d');
    retroSfx.add();
    notify(`"${asset.name}" añadido al Armador de Escenas 2D`);
  };

  const handleSaveSnapshotToGallery = (dataUrl: string, title: string) => {
    if (!profile) return;
    const created: AssetItem = {
      id: `asset-snap-${Date.now()}`,
      name: title,
      kind: 'image',
      category: 'Escenarios',
      url: dataUrl,
      notes: 'Captura exportada desde el Armador de Escenarios 2D.',
      tags: ['escena', 'captura'],
      authorName: profile.name,
      createdAt: new Date().toISOString(),
      comments: [],
    };
    commitState((prev) => ({ ...prev, assets: [created, ...prev.assets] }));
  };

  const openIssuesCount = useMemo(() => {
    if (!roomState) return 0;
    return roomState.cards.filter(
      (c) => (c.category === 'bug' || c.category === 'error_diseno') && c.status !== 'solucionado'
    ).length;
  }, [roomState]);

  return (
    <div className={`app-shell ${crtEnabled ? 'crt-enabled' : ''}`}>
      {!roomState || !profile ? (
        <LoginScreen
          onJoin={handleJoinRoom}
          onOpenCloudSettings={() => setShowCloudSettings(true)}
        />
      ) : (
        <>
          <TopBar
            projectTitle={roomState.projectTitle}
            onChangeProjectTitle={(title) =>
              commitState((prev) => ({ ...prev, projectTitle: title }))
            }
            roomCode={roomState.roomCode}
            syncMode={syncMode}
            savingState={savingState}
            activeTab={activeTab}
            openIssuesCount={openIssuesCount}
            onTabChange={(t) => {
              retroSfx.click();
              setActiveTab(t);
            }}
            members={members}
            crtEnabled={crtEnabled}
            onToggleCrt={() => {
              retroSfx.click();
              setCrtEnabled((v) => !v);
            }}
            sfxEnabled={sfxEnabled}
            onToggleSfx={() => setSfxEnabled((v) => !v)}
            onOpenAiExport={() => {
              retroSfx.click();
              setShowAiExport(true);
            }}
            onOpenCloudSettings={() => {
              retroSfx.click();
              setShowCloudSettings(true);
            }}
            onLeaveRoom={handleLeaveRoom}
          />

          <main className="main-workspace">
            {activeTab === 'whiteboard' && (
              <WhiteboardView
                roomCode={roomState.roomCode}
                syncMode={syncMode}
                cards={roomState.cards}
                connections={roomState.connections}
                assets={roomState.assets}
                designReminders={roomState.designReminders || DEFAULT_DESIGN_REMINDERS}
                profile={profile}
                onChangeCards={(cards) => commitState((prev) => ({ ...prev, cards }))}
                onChangeConnections={(connections) =>
                  commitState((prev) => ({ ...prev, connections }))
                }
                onChangeReminders={(designReminders) =>
                  commitState((prev) => ({ ...prev, designReminders }))
                }
                onAddAsset={(asset) =>
                  commitState((prev) => ({ ...prev, assets: [asset, ...prev.assets] }))
                }
                onSendIdeaToLab={(card) => {
                  setLabPrefillIdea(card);
                  setActiveTab('lab3d');
                  retroSfx.click();
                }}
                onNotify={notify}
              />
            )}

            {activeTab === 'map' && (
              <MapExtensionView
                roomCode={roomState.roomCode}
                syncMode={syncMode}
                workspace={
                  roomState.mapWorkspace || {
                    selectedMapKey: 'paso_del_roble:0:main',
                    paddingByMap: {},
                    extensions: [],
                  }
                }
                profile={profile}
                onChangeWorkspace={(mapWorkspace) =>
                  commitState((prev) => ({ ...prev, mapWorkspace }))
                }
                onNotify={notify}
              />
            )}

            {activeTab === 'rpg' && (
              <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '6px 14px',
                    background: '#111426',
                    borderBottom: '2px solid #2c3158',
                  }}
                >
                  <span className="pixel-label">MODO DE DISEÑO:</span>
                  <button
                    className={`pixel-btn pixel-btn-sm ${rpgSubMode === 'blueprint' ? 'pixel-btn-gold' : ''}`}
                    onClick={() => {
                      setRpgSubMode('blueprint');
                      retroSfx.click();
                    }}
                  >
                    📐 PLANOS / SECCIONES (BLOCKOUT)
                  </button>
                  <button
                    className={`pixel-btn pixel-btn-sm ${rpgSubMode === 'tiles' ? 'pixel-btn-cyan' : ''}`}
                    onClick={() => {
                      setRpgSubMode('tiles');
                      retroSfx.click();
                    }}
                  >
                    🧱 BALDOSAS RPG 3/4
                  </button>
                </div>
                <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
                  {rpgSubMode === 'blueprint' ? (
                    <BlueprintArchitectView
                      blueprints={roomState.blueprints || []}
                      onChangeBlueprints={(blueprints) =>
                        commitState((prev) => ({ ...prev, blueprints }))
                      }
                      onSaveSnapshotToGallery={handleSaveSnapshotToGallery}
                      onNotify={notify}
                    />
                  ) : (
                    <RpgMapEditorView
                      maps={roomState.rpgMaps || []}
                      onChangeMaps={(rpgMaps) => commitState((prev) => ({ ...prev, rpgMaps }))}
                      onSaveSnapshotToGallery={handleSaveSnapshotToGallery}
                      onNotify={notify}
                    />
                  )}
                </div>
              </div>
            )}

            {activeTab === 'bugs' && (
              <BugsTrackerView
                roomCode={roomState.roomCode}
                syncMode={syncMode}
                cards={roomState.cards}
                assets={roomState.assets}
                profile={profile}
                onChangeCards={(cards) => commitState((prev) => ({ ...prev, cards }))}
                onAddAsset={(asset) =>
                  commitState((prev) => ({ ...prev, assets: [asset, ...prev.assets] }))
                }
                onNotify={notify}
              />
            )}

            {activeTab === 'gallery' && (
              <GalleryView
                roomCode={roomState.roomCode}
                syncMode={syncMode}
                assets={roomState.assets}
                profile={profile}
                onChangeAssets={(assets) => commitState((prev) => ({ ...prev, assets }))}
                onSendToScene2D={handleSendAssetToScene2D}
                onSendToLab3D={(asset) => {
                  setLabPrefillAsset(asset);
                  setActiveTab('lab3d');
                  retroSfx.click();
                }}
                onNotify={notify}
              />
            )}

            {activeTab === 'scene2d' && (
              <SceneComposer2D
                scenes={roomState.scenes}
                assets={roomState.assets}
                profile={profile}
                onChangeScenes={(scenes) => commitState((prev) => ({ ...prev, scenes }))}
                onSaveSnapshotToGallery={handleSaveSnapshotToGallery}
                onNotify={notify}
              />
            )}

            {activeTab === 'lab3d' && (
              <StageLab3DView
                roomCode={roomState.roomCode}
                syncMode={syncMode}
                cards={roomState.cards}
                assets={roomState.assets}
                requests={roomState.modelingRequests}
                profile={profile}
                prefillIdea={labPrefillIdea}
                prefillAsset={labPrefillAsset}
                onChangeRequests={(modelingRequests) =>
                  commitState((prev) => ({ ...prev, modelingRequests }))
                }
                onAddAsset={(asset) =>
                  commitState((prev) => ({ ...prev, assets: [asset, ...prev.assets] }))
                }
                onSendAssetTo2D={handleSendAssetToScene2D}
                onNotify={notify}
              />
            )}
          </main>

          {showAiExport && (
            <AiExportModal
              roomState={roomState}
              onImportState={(imported) => commitState(() => imported)}
              onClose={() => setShowAiExport(false)}
              onNotify={notify}
            />
          )}
        </>
      )}

      {showCloudSettings && (
        <CloudSettingsModal
          onClose={() => setShowCloudSettings(false)}
          onSaved={() => {}}
          onNotify={notify}
        />
      )}

      {toast && <div className="retro-toast">{toast}</div>}
    </div>
  );
};
