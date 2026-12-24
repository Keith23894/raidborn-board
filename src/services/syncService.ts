import { createClient, type SupabaseClient, type RealtimeChannel } from '@supabase/supabase-js';
import type { CloudConfig, DevProfile, OnlineMember, RoomState } from '../types/board';
import { createInitialRoomState } from '../data/initialState';

export type SyncMode = 'server' | 'cloud' | 'local';

const CONFIG_STORAGE_KEY = 'pixelforge_cloud_config_v1';
const DB_NAME = 'pixelforge_board_idb';
const STORE_NAME = 'rooms';

let serverAvailableCache: boolean | null = null;

export async function checkSelfHostedServer(force = false): Promise<boolean> {
  if (serverAvailableCache !== null && !force) return serverAvailableCache;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1800);
    const res = await fetch('/api/health', { signal: controller.signal });
    window.clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as { ok?: boolean; mode?: string };
      serverAvailableCache = Boolean(data?.ok && data?.mode === 'server');
      return serverAvailableCache;
    }
  } catch {
    // not running behind self-hosted Node server
  }
  serverAvailableCache = false;
  return false;
}

export function getStoredCloudConfig(): CloudConfig {
  const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || '';
  const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CloudConfig>;
      return {
        supabaseUrl: parsed.supabaseUrl ?? envUrl,
        supabaseAnonKey: parsed.supabaseAnonKey ?? envKey,
        geminiApiKey: parsed.geminiApiKey ?? '',
        tripoApiKey: parsed.tripoApiKey ?? '',
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    supabaseUrl: envUrl,
    supabaseAnonKey: envKey,
    geminiApiKey: '',
    tripoApiKey: '',
  };
}

export function saveCloudConfig(config: CloudConfig) {
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
  resetSupabaseClient();
}

export function isCloudConfigured(config?: CloudConfig): boolean {
  const cfg = config || getStoredCloudConfig();
  return Boolean(cfg.supabaseUrl?.trim() && cfg.supabaseAnonKey?.trim());
}

let cachedClient: SupabaseClient | null = null;
let cachedClientKey = '';

export function resetSupabaseClient() {
  cachedClient = null;
  cachedClientKey = '';
}

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getStoredCloudConfig();
  if (!cfg.supabaseUrl?.trim() || !cfg.supabaseAnonKey?.trim()) return null;
  const key = `${cfg.supabaseUrl}|${cfg.supabaseAnonKey}`;
  if (cachedClient && cachedClientKey === key) return cachedClient;
  cachedClient = createClient(cfg.supabaseUrl.trim(), cfg.supabaseAnonKey.trim());
  cachedClientKey = key;
  return cachedClient;
}

export async function hashPasscode(roomCode: string, passcode: string): Promise<string> {
  const clean = `${roomCode.trim().toUpperCase()}::${passcode.trim()}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(clean));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 0;
  for (let i = 0; i < clean.length; i++) {
    h = (Math.imul(31, h) + clean.charCodeAt(i)) | 0;
  }
  return `fb_${Math.abs(h).toString(16)}`;
}

// IndexedDB local backup / fallback
function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'roomCode' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

interface LocalRoomRecord {
  roomCode: string;
  passcodeHash: string;
  state: RoomState;
}

async function idbGetRoom(roomCode: string): Promise<LocalRoomRecord | null> {
  try {
    const db = await openIdb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(roomCode);
      req.onsuccess = () => resolve((req.result as LocalRoomRecord) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function idbSaveRoom(record: LocalRoomRecord): Promise<void> {
  try {
    const db = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}

export interface JoinRoomResult {
  state: RoomState;
  mode: SyncMode;
  passcodeHash: string;
  warning?: string;
}

export async function joinOrCreateRoom(
  rawRoomCode: string,
  passcode: string,
  devName: string
): Promise<JoinRoomResult> {
  const roomCode = rawRoomCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!roomCode) throw new Error('Ingresa un código de sala válido.');
  if (!passcode.trim()) throw new Error('Ingresa una clave secreta para la sala.');

  const passcodeHash = await hashPasscode(roomCode, passcode);

  // 1. Prefer built-in self-hosted Node/Coolify server if reachable
  const hasServer = await checkSelfHostedServer(true);
  if (hasServer) {
    const initial = createInitialRoomState(roomCode, devName);
    const res = await fetch('/api/rooms/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roomCode, passcodeHash, initialState: initial }),
    });
    const payload = (await res.json()) as { state?: RoomState; error?: string };
    if (!res.ok) {
      throw new Error(payload.error || 'No se pudo entrar a la sala en el servidor.');
    }
    const serverState = payload.state!;
    await idbSaveRoom({ roomCode, passcodeHash, state: serverState });
    return { state: serverState, mode: 'server', passcodeHash };
  }

  // 2. Otherwise use Supabase if configured
  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('rooms')
        .select('room_code, passcode_hash, state')
        .eq('room_code', roomCode)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        if (data.passcode_hash !== passcodeHash) {
          throw new Error('Clave secreta incorrecta para esta sala en la nube.');
        }
        const cloudState = data.state as RoomState;
        await idbSaveRoom({ roomCode, passcodeHash, state: cloudState });
        return { state: cloudState, mode: 'cloud', passcodeHash };
      }

      const initial = createInitialRoomState(roomCode, devName);
      const { error: insertErr } = await supabase.from('rooms').insert({
        room_code: roomCode,
        passcode_hash: passcodeHash,
        project_title: initial.projectTitle,
        state: initial,
        updated_at: initial.updatedAt,
      });

      if (insertErr) throw insertErr;
      await idbSaveRoom({ roomCode, passcodeHash, state: initial });
      return { state: initial, mode: 'cloud', passcodeHash };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error conectando a Supabase';
      if (msg.includes('Clave secreta incorrecta')) throw err;
      const localRes = await joinOrCreateLocalRoom(roomCode, passcodeHash, devName);
      return {
        ...localRes,
        warning: `No se pudo conectar a Supabase (${msg}). Entraste en Modo Local.`,
      };
    }
  }

  // 3. Local IndexedDB + BroadcastChannel fallback
  return joinOrCreateLocalRoom(roomCode, passcodeHash, devName);
}

async function joinOrCreateLocalRoom(
  roomCode: string,
  passcodeHash: string,
  devName: string
): Promise<JoinRoomResult> {
  const existing = await idbGetRoom(roomCode);
  if (existing) {
    if (existing.passcodeHash !== passcodeHash) {
      throw new Error('Clave secreta incorrecta para esta sala local.');
    }
    return { state: existing.state, mode: 'local', passcodeHash };
  }
  const initial = createInitialRoomState(roomCode, devName);
  await idbSaveRoom({ roomCode, passcodeHash, state: initial });
  return { state: initial, mode: 'local', passcodeHash };
}

export async function persistRoomState(
  roomCode: string,
  passcodeHash: string,
  state: RoomState,
  mode: SyncMode,
  senderId = ''
): Promise<{ ok: boolean; error?: string }> {
  await idbSaveRoom({ roomCode, passcodeHash, state });

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const bc = new BroadcastChannel(`pixelforge_room_${roomCode}`);
      bc.postMessage({ type: 'state_update', state });
      bc.close();
    } catch {
      // ignore
    }
  }

  if (mode === 'server') {
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(roomCode)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcodeHash, state, senderId }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        return { ok: false, error: err.error || `HTTP ${res.status}` };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Error de red' };
    }
  }

  if (mode === 'cloud') {
    const supabase = getSupabaseClient();
    if (supabase) {
      const { error } = await supabase
        .from('rooms')
        .update({
          project_title: state.projectTitle,
          state,
          updated_at: state.updatedAt,
        })
        .eq('room_code', roomCode)
        .eq('passcode_hash', passcodeHash);

      if (error) return { ok: false, error: error.message };
    }
  }
  return { ok: true };
}

export function subscribeToRoom(
  roomCode: string,
  mode: SyncMode,
  profile: DevProfile,
  activeTab: string,
  onRemoteState: (state: RoomState) => void,
  onPresenceChange: (members: OnlineMember[]) => void
): { updateTab: (tab: string) => void; cleanup: () => void } {
  let bc: BroadcastChannel | null = null;
  let channel: RealtimeChannel | null = null;
  let ws: WebSocket | null = null;
  let wsClosedByUs = false;
  let wsReconnectTimer: number | undefined;
  let wsHeartbeat: number | undefined;
  let localHeartbeat: number | undefined;
  const localPeers = new Map<string, OnlineMember>();
  let currentTab = activeTab;

  const selfMember = (): OnlineMember => ({
    id: profile.id,
    name: profile.name,
    avatarId: profile.avatarId,
    color: profile.color,
    activeTab: currentTab,
    lastSeen: Date.now(),
  });

  const emitLocalPresence = () => {
    const now = Date.now();
    for (const [id, m] of localPeers.entries()) {
      if (now - m.lastSeen > 12000) localPeers.delete(id);
    }
    localPeers.set(profile.id, selfMember());
    onPresenceChange(Array.from(localPeers.values()));
  };

  if (mode === 'server') {
    const connectWs = () => {
      if (wsClosedByUs) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const params = new URLSearchParams({
        room: roomCode,
        id: profile.id,
        name: profile.name,
        avatar: profile.avatarId,
        color: profile.color,
        tab: currentTab,
      });
      const socket = new WebSocket(`${proto}//${window.location.host}/ws?${params.toString()}`);
      ws = socket;

      socket.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as {
            type: string;
            state?: RoomState;
            members?: OnlineMember[];
          };
          if (msg.type === 'state_update' && msg.state) {
            onRemoteState(msg.state);
          } else if (msg.type === 'presence_update' && Array.isArray(msg.members)) {
            onPresenceChange(msg.members);
          }
        } catch {
          // ignore
        }
      };

      socket.onclose = () => {
        if (!wsClosedByUs) {
          wsReconnectTimer = window.setTimeout(connectWs, 2500);
        }
      };
    };

    connectWs();
    onPresenceChange([selfMember()]);
    wsHeartbeat = window.setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 15000);
  } else {
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(`pixelforge_room_${roomCode}`);
      bc.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg) return;
        if (msg.type === 'state_update' && msg.state) {
          onRemoteState(msg.state as RoomState);
        } else if (msg.type === 'presence_ping' && msg.member) {
          localPeers.set(msg.member.id, msg.member);
          emitLocalPresence();
        }
      };
      bc.postMessage({ type: 'presence_ping', member: selfMember() });
      emitLocalPresence();
      localHeartbeat = window.setInterval(() => {
        bc?.postMessage({ type: 'presence_ping', member: selfMember() });
        emitLocalPresence();
      }, 4000);
    }

    if (mode === 'cloud') {
      const supabase = getSupabaseClient();
      if (supabase) {
        channel = supabase
          .channel(`room:${roomCode}`, {
            config: { presence: { key: profile.id } },
          })
          .on(
            'postgres_changes',
            {
              event: 'UPDATE',
              schema: 'public',
              table: 'rooms',
              filter: `room_code=eq.${roomCode}`,
            },
            (payload) => {
              const nextState = (payload.new as { state?: RoomState })?.state;
              if (nextState) onRemoteState(nextState);
            }
          )
          .on('presence', { event: 'sync' }, () => {
            if (!channel) return;
            const presenceState = channel.presenceState<OnlineMember>();
            const members: OnlineMember[] = [];
            Object.values(presenceState).forEach((entries) => {
              if (entries[0]) members.push(entries[0]);
            });
            if (members.length > 0) onPresenceChange(members);
          })
          .subscribe(async (status) => {
            if (status === 'SUBSCRIBED' && channel) {
              await channel.track(selfMember());
            }
          });
      }
    }
  }

  return {
    updateTab: (tab: string) => {
      currentTab = tab;
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'tab_change', activeTab: tab }));
      }
      bc?.postMessage({ type: 'presence_ping', member: selfMember() });
      if (channel) channel.track(selfMember()).catch(() => {});
      if (mode !== 'server') emitLocalPresence();
    },
    cleanup: () => {
      wsClosedByUs = true;
      if (wsReconnectTimer) clearTimeout(wsReconnectTimer);
      if (wsHeartbeat) clearInterval(wsHeartbeat);
      if (localHeartbeat) clearInterval(localHeartbeat);
      ws?.close();
      bc?.close();
      if (channel) {
        const supabase = getSupabaseClient();
        supabase?.removeChannel(channel);
      }
    },
  };
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function uploadAssetFile(
  roomCode: string,
  file: File,
  mode: SyncMode
): Promise<string> {
  if (mode === 'server') {
    try {
      const base64 = await fileToDataUrl(file);
      const res = await fetch(`/api/upload/${encodeURIComponent(roomCode)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name, base64 }),
      });
      if (res.ok) {
        const data = (await res.json()) as { url?: string };
        if (data.url) return data.url;
      }
    } catch {
      // fallback smoothly
    }
  }

  if (mode === 'cloud') {
    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const ext = file.name.split('.').pop()?.toLowerCase() || 'bin';
        const path = `${roomCode}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error } = await supabase.storage.from('room-assets').upload(path, file, {
          cacheControl: '3600',
          upsert: false,
        });
        if (!error) {
          const { data } = supabase.storage.from('room-assets').getPublicUrl(path);
          if (data?.publicUrl) return data.publicUrl;
        }
      } catch {
        // Fallback smoothly to Data URL
      }
    }
  }

  return fileToDataUrl(file);
}
