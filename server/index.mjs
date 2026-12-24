import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { WebSocketServer } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT_DIR, 'data'));
const ROOMS_DIR = path.join(DATA_DIR, 'rooms');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const PORT = Number(process.env.PORT || 3000);

await fs.mkdir(ROOMS_DIR, { recursive: true });
await fs.mkdir(UPLOADS_DIR, { recursive: true });

function sanitizeRoomCode(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 48);
}

function sanitizeExt(filename) {
  const ext = String(filename || '')
    .split('.')
    .pop()
    ?.toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  const allowed = new Set(['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'glb', 'gltf']);
  return ext && allowed.has(ext) ? ext : 'bin';
}

function roomFilePath(roomCode) {
  return path.join(ROOMS_DIR, `${roomCode}.json`);
}

async function readRoomRecord(roomCode) {
  try {
    const raw = await fs.readFile(roomFilePath(roomCode), 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    if (err && err.code === 'ENOENT') return null;
    throw err;
  }
}

async function writeRoomRecord(roomCode, record) {
  const target = roomFilePath(roomCode);
  const tmp = `${target}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(record), 'utf8');
  await fs.rename(tmp, target);
}

const app = express();
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
app.use(express.json({ limit: '45mb' }));

// Health check (also tells the frontend the self-hosted server is active)
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mode: 'server', storage: 'disk', realtime: 'ws' });
});

// Serve uploaded images & 3D .glb/.gltf files
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    maxAge: '30d',
    immutable: true,
  })
);

// Join or create a room protected by passcodeHash
app.post('/api/rooms/join', async (req, res) => {
  try {
    const roomCode = sanitizeRoomCode(req.body?.roomCode);
    const passcodeHash = String(req.body?.passcodeHash || '').trim();
    const initialState = req.body?.initialState;

    if (!roomCode) return res.status(400).json({ error: 'Código de sala inválido.' });
    if (!passcodeHash) return res.status(400).json({ error: 'Clave secreta requerida.' });

    const existing = await readRoomRecord(roomCode);
    if (existing) {
      if (existing.passcodeHash !== passcodeHash) {
        return res.status(403).json({ error: 'Clave secreta incorrecta para esta sala.' });
      }
      return res.json({ state: existing.state, created: false });
    }

    if (!initialState || typeof initialState !== 'object') {
      return res.status(400).json({ error: 'Estado inicial inválido.' });
    }

    const record = {
      roomCode,
      passcodeHash,
      state: { ...initialState, roomCode },
      updatedAt: new Date().toISOString(),
    };
    await writeRoomRecord(roomCode, record);
    return res.json({ state: record.state, created: true });
  } catch (err) {
    console.error('[join error]', err);
    return res.status(500).json({ error: 'Error interno al abrir la sala.' });
  }
});

// Save room state and broadcast live to all connected WebSocket clients
app.put('/api/rooms/:roomCode', async (req, res) => {
  try {
    const roomCode = sanitizeRoomCode(req.params.roomCode);
    const passcodeHash = String(req.body?.passcodeHash || '').trim();
    const state = req.body?.state;
    const senderId = String(req.body?.senderId || '');

    if (!roomCode || !passcodeHash || !state) {
      return res.status(400).json({ error: 'Datos incompletos.' });
    }

    const existing = await readRoomRecord(roomCode);
    if (existing && existing.passcodeHash !== passcodeHash) {
      return res.status(403).json({ error: 'No autorizado para editar esta sala.' });
    }

    const record = {
      roomCode,
      passcodeHash,
      state: { ...state, roomCode },
      updatedAt: state.updatedAt || new Date().toISOString(),
    };
    await writeRoomRecord(roomCode, record);
    broadcastToRoom(roomCode, { type: 'state_update', state: record.state, senderId }, senderId);

    return res.json({ ok: true, updatedAt: record.updatedAt });
  } catch (err) {
    console.error('[save error]', err);
    return res.status(500).json({ error: 'Error guardando cambios en el servidor.' });
  }
});

// Upload image or 3D .glb/.gltf model to persistent /data/uploads/<roomCode>/
app.post('/api/upload/:roomCode', async (req, res) => {
  try {
    const roomCode = sanitizeRoomCode(req.params.roomCode);
    const filename = String(req.body?.filename || 'asset.png');
    const base64 = String(req.body?.base64 || '');

    if (!roomCode || !base64) {
      return res.status(400).json({ error: 'Archivo inválido.' });
    }

    const cleanB64 = base64.includes(',') ? base64.split(',').pop() : base64;
    const buf = Buffer.from(cleanB64, 'base64');
    if (buf.length > 35 * 1024 * 1024) {
      return res.status(413).json({ error: 'Archivo demasiado grande (máx 35MB).' });
    }

    const ext = sanitizeExt(filename);
    const roomUploadDir = path.join(UPLOADS_DIR, roomCode);
    await fs.mkdir(roomUploadDir, { recursive: true });

    const outName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    await fs.writeFile(path.join(roomUploadDir, outName), buf);

    return res.json({ url: `/uploads/${roomCode}/${outName}` });
  } catch (err) {
    console.error('[upload error]', err);
    return res.status(500).json({ error: 'No se pudo subir el archivo.' });
  }
});

// Serve built Vite frontend
app.use(express.static(DIST_DIR));
app.get('/{*splat}', async (_req, res) => {
  try {
    await fs.access(path.join(DIST_DIR, 'index.html'));
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  } catch {
    res
      .status(503)
      .send('Frontend no compilado aún. Ejecuta `npm run build` primero.');
  }
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

/** @type {Map<string, Set<import('ws').WebSocket & { meta?: any }>>} */
const roomSockets = new Map();

function broadcastToRoom(roomCode, payload, excludeMemberId = '') {
  const peers = roomSockets.get(roomCode);
  if (!peers) return;
  const serialized = JSON.stringify(payload);
  for (const ws of peers) {
    if (ws.readyState === 1) {
      if (excludeMemberId && ws.meta?.id === excludeMemberId) continue;
      ws.send(serialized);
    }
  }
}

function broadcastPresence(roomCode) {
  const peers = roomSockets.get(roomCode);
  if (!peers) return;
  const byId = new Map();
  for (const ws of peers) {
    if (ws.readyState === 1 && ws.meta) {
      byId.set(ws.meta.id, { ...ws.meta, lastSeen: Date.now() });
    }
  }
  const members = Array.from(byId.values());
  const msg = JSON.stringify({ type: 'presence_update', members });
  for (const ws of peers) {
    if (ws.readyState === 1) ws.send(msg);
  }
}

wss.on('connection', (ws, req) => {
  const url = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
  const roomCode = sanitizeRoomCode(url.searchParams.get('room'));
  if (!roomCode) {
    ws.close(1008, 'room required');
    return;
  }

  ws.meta = {
    id: url.searchParams.get('id') || `dev-${Math.random().toString(36).slice(2, 8)}`,
    name: (url.searchParams.get('name') || 'Dev').slice(0, 24),
    avatarId: url.searchParams.get('avatar') || 'knight',
    color: url.searchParams.get('color') || '#00f5d4',
    activeTab: url.searchParams.get('tab') || 'whiteboard',
    lastSeen: Date.now(),
  };

  if (!roomSockets.has(roomCode)) roomSockets.set(roomCode, new Set());
  roomSockets.get(roomCode).add(ws);
  broadcastPresence(roomCode);

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(String(raw));
      if (msg.type === 'tab_change' && typeof msg.activeTab === 'string') {
        ws.meta.activeTab = msg.activeTab;
        ws.meta.lastSeen = Date.now();
        broadcastPresence(roomCode);
      } else if (msg.type === 'ping') {
        ws.meta.lastSeen = Date.now();
      }
    } catch {
      // ignore malformed messages
    }
  });

  ws.on('close', () => {
    const set = roomSockets.get(roomCode);
    if (set) {
      set.delete(ws);
      if (set.size === 0) roomSockets.delete(roomCode);
      else broadcastPresence(roomCode);
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`PixelForge Board Server listening on http://0.0.0.0:${PORT} (DATA_DIR=${DATA_DIR})`);
});
