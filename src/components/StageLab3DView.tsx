import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  Box,
  Camera,
  Check,
  Copy,
  Image as ImageIcon,
  Layers,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import type {
  AssetItem,
  DevProfile,
  IdeaCard,
  ModelingMode,
  ModelingRequest,
} from '../types/board';
import { uploadAssetFile, type SyncMode } from '../services/syncService';
import { retroSfx } from '../utils/retroSfx';

interface StageLab3DViewProps {
  roomCode: string;
  syncMode: SyncMode;
  cards: IdeaCard[];
  assets: AssetItem[];
  requests: ModelingRequest[];
  profile: DevProfile;
  prefillIdea: IdeaCard | null;
  prefillAsset: AssetItem | null;
  onChangeRequests: (next: ModelingRequest[]) => void;
  onAddAsset: (asset: AssetItem) => void;
  onSendAssetTo2D: (asset: AssetItem) => void;
  onNotify: (msg: string) => void;
}

type DioramaPreset = 'forest' | 'dungeon' | 'ruins' | 'empty';
type PixelResPreset = 'hd' | '360p' | '240p' | '160p';

const STYLE_PRESETS = [
  'Pixel Art 16-bit',
  'Isométrico Retro',
  'HD-2D (Octopath Style)',
  'Low-Poly PS1',
  'Voxel 3D',
];

function buildDioramaGroup(preset: DioramaPreset): THREE.Group {
  const group = new THREE.Group();
  group.name = 'diorama_root';

  if (preset === 'empty') return group;

  if (preset === 'forest') {
    // Voxel night forest clearing
    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.8, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e4d3b, roughness: 0.9 })
    );
    ground.position.y = -0.4;
    group.add(ground);

    const path = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.85, 11.6),
      new THREE.MeshStandardMaterial({ color: 0x4a4e69, roughness: 0.95 })
    );
    path.position.set(0, -0.38, 0);
    group.add(path);

    // Ancient stone shrine
    const altarBase = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.5, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x6c7592, roughness: 0.85 })
    );
    altarBase.position.set(0, 0.25, -3.5);
    group.add(altarBase);

    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.6, 0),
      new THREE.MeshStandardMaterial({
        color: 0x00f5d4,
        emissive: 0x00a896,
        emissiveIntensity: 0.85,
        flatShading: true,
      })
    );
    crystal.position.set(0, 1.5, -3.5);
    crystal.name = 'floating_crystal';
    group.add(crystal);

    // Voxel pine trees
    const treePositions = [
      [-4.2, -3.6],
      [-3.8, 1.5],
      [-4.6, 3.8],
      [4.1, -3.4],
      [4.5, 0.8],
      [3.6, 3.9],
      [-2.2, -4.4],
      [2.5, -4.2],
    ];
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6c3d1e, roughness: 0.9 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x2a9d8f, roughness: 0.8 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x1b6b63, roughness: 0.8 });

    treePositions.forEach(([tx, tz], idx) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.5), trunkMat);
      trunk.position.y = 0.7;
      tree.add(trunk);

      const c1 = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 1.0, 1.9),
        idx % 2 === 0 ? leafMat1 : leafMat2
      );
      c1.position.y = 1.6;
      tree.add(c1);

      const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 1.3), leafMat1);
      c2.position.y = 2.4;
      tree.add(c2);

      const c3 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), leafMat2);
      c3.position.y = 3.1;
      tree.add(c3);

      tree.position.set(tx, 0, tz);
      group.add(tree);
    });

    // Glowing lantern posts
    [-1.6, 1.6].forEach((lx) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.6, 0.22), trunkMat);
      post.position.set(lx, 0.8, 1.2);
      group.add(post);
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.4, 0.4),
        new THREE.MeshStandardMaterial({
          color: 0xffd166,
          emissive: 0xff9f1c,
          emissiveIntensity: 1.1,
        })
      );
      lamp.position.set(lx, 1.7, 1.2);
      group.add(lamp);
    });
  } else if (preset === 'dungeon') {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(11, 0.6, 11),
      new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.9 })
    );
    floor.position.y = -0.3;
    group.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x3d405b, roughness: 0.95 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(11, 4.2, 0.7), wallMat);
    backWall.position.set(0, 2.1, -5.15);
    group.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.2, 11), wallMat);
    leftWall.position.set(-5.15, 2.1, 0);
    group.add(leftWall);

    // Pillars
    [
      [-3, -2.5],
      [3, -2.5],
      [-3, 2.5],
      [3, 2.5],
    ].forEach(([px, pz]) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.8, 0.9), wallMat);
      pillar.position.set(px, 1.9, pz);
      group.add(pillar);
      const flame = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 0.45, 0.35),
        new THREE.MeshStandardMaterial({
          color: 0xff9f1c,
          emissive: 0xff5400,
          emissiveIntensity: 1.4,
        })
      );
      flame.position.set(px, 2.3, pz + 0.55);
      group.add(flame);
    });

    // Treasure Chest
    const chest = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.0, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.7 })
    );
    chest.position.set(0, 0.5, -2.8);
    group.add(chest);
    const goldTrim = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.2, 1.06),
      new THREE.MeshStandardMaterial({
        color: 0xffd166,
        emissive: 0x6b4d00,
        metalness: 0.5,
        roughness: 0.3,
      })
    );
    goldTrim.position.set(0, 0.65, -2.8);
    group.add(goldTrim);
  } else if (preset === 'ruins') {
    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(4.5, 2.2, 2.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x3a3f6b, flatShading: true })
    );
    island.position.y = -1.1;
    group.add(island);

    const grassCap = new THREE.Mesh(
      new THREE.CylinderGeometry(4.6, 4.5, 0.35, 6),
      new THREE.MeshStandardMaterial({ color: 0x38b000, flatShading: true })
    );
    grassCap.position.y = 0.1;
    group.add(grassCap);

    const portalRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.8, 0.28, 6, 12),
      new THREE.MeshStandardMaterial({
        color: 0xb388ff,
        emissive: 0x7b2cbf,
        emissiveIntensity: 0.8,
        flatShading: true,
      })
    );
    portalRing.position.set(0, 2.2, -1.6);
    portalRing.name = 'floating_crystal';
    group.add(portalRing);
  }

  return group;
}

export const StageLab3DView: React.FC<StageLab3DViewProps> = ({
  roomCode,
  syncMode,
  cards,
  assets,
  requests,
  profile,
  prefillIdea,
  prefillAsset,
  onChangeRequests,
  onAddAsset,
  onSendAssetTo2D,
  onNotify,
}) => {
  const [subMode, setSubMode] = useState<'viewer3d' | 'ai-gen'>('viewer3d');

  // 3D Viewer State
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const dioramaGroupRef = useRef<THREE.Group | null>(null);
  const customModelGroupRef = useRef<THREE.Group | null>(null);
  const billboardGroupRef = useRef<THREE.Group | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const lightRef = useRef<THREE.DirectionalLight | null>(null);
  const ambientRef = useRef<THREE.AmbientLight | null>(null);

  const [diorama, setDiorama] = useState<DioramaPreset>('forest');
  const [pixelRes, setPixelRes] = useState<PixelResPreset>('360p');
  const [lightingMode, setLightingMode] = useState<'night' | 'sunset' | 'day'>('night');
  const [billboards, setBillboards] = useState<{ id: string; assetId: string; x: number; z: number }[]>([]);
  const [loadedModelName, setLoadedModelName] = useState<string>('');
  const glbInputRef = useRef<HTMLInputElement>(null);

  // AI Modeling State
  const [reqTitle, setReqTitle] = useState('');
  const [reqMode, setReqMode] = useState<ModelingMode>('2d-concept');
  const [reqStyle, setReqStyle] = useState(STYLE_PRESETS[0]);
  const [reqPrompt, setReqPrompt] = useState('');
  const [selectedIdeaId, setSelectedIdeaId] = useState('');
  const [selectedRefAssetId, setSelectedRefAssetId] = useState('');
  const [generating, setGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // React to prefill props from Whiteboard or Gallery
  useEffect(() => {
    if (prefillIdea) {
      setSubMode('ai-gen');
      setSelectedIdeaId(prefillIdea.id);
      setReqTitle(`Escenario: ${prefillIdea.title}`);
      setReqPrompt(
        `${prefillIdea.title}. ${prefillIdea.body} — videojuego estilo retro pixel art, vista de escenario jugable.`
      );
    }
  }, [prefillIdea]);

  useEffect(() => {
    if (prefillAsset) {
      if (prefillAsset.kind === 'model3d') {
        setSubMode('viewer3d');
        loadGlbUrl(prefillAsset.url, prefillAsset.name);
      } else {
        setSelectedRefAssetId(prefillAsset.id);
      }
    }
  }, [prefillAsset]);

  // Initialize Three.js WebGL stage
  useEffect(() => {
    if (subMode !== 'viewer3d' || !mountRef.current) return;
    const container = mountRef.current;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0c0e21);
    scene.fog = new THREE.Fog(0x0c0e21, 14, 32);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      45,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    camera.position.set(8.5, 6.2, 9.5);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
      preserveDrawingBuffer: true,
    });
    renderer.domElement.className = 'pixel-img';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 1, 0);

    const ambient = new THREE.AmbientLight(0x8899dd, 0.85);
    scene.add(ambient);
    ambientRef.current = ambient;

    const dirLight = new THREE.DirectionalLight(0xfff1c1, 1.35);
    dirLight.position.set(8, 14, 6);
    scene.add(dirLight);
    lightRef.current = dirLight;

    const grid = new THREE.GridHelper(16, 16, 0x00f5d4, 0x262a4d);
    grid.position.y = -0.01;
    scene.add(grid);

    const dioGroup = buildDioramaGroup(diorama);
    scene.add(dioGroup);
    dioramaGroupRef.current = dioGroup;

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);
    customModelGroupRef.current = modelGroup;

    const bbGroup = new THREE.Group();
    scene.add(bbGroup);
    billboardGroupRef.current = bbGroup;

    const applyResolution = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (pixelRes === 'hd') {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(w, h, false);
      } else {
        const targetH = pixelRes === '360p' ? 270 : pixelRes === '240p' ? 180 : 120;
        const targetW = Math.max(1, Math.round((w / h) * targetH));
        renderer.setPixelRatio(1);
        renderer.setSize(targetW, targetH, false);
      }
    };
    applyResolution();

    const ro = new ResizeObserver(applyResolution);
    ro.observe(container);

    let raf = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      if (dioramaGroupRef.current) {
        const floating = dioramaGroupRef.current.getObjectByName('floating_crystal');
        if (floating) {
          floating.rotation.y = t * 0.9;
          floating.position.y = (diorama === 'ruins' ? 2.2 : 1.5) + Math.sin(t * 2.2) * 0.16;
        }
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
    };
  }, [subMode]);

  // Update diorama preset live
  useEffect(() => {
    if (!sceneRef.current) return;
    if (dioramaGroupRef.current) {
      sceneRef.current.remove(dioramaGroupRef.current);
    }
    const nextGroup = buildDioramaGroup(diorama);
    sceneRef.current.add(nextGroup);
    dioramaGroupRef.current = nextGroup;
  }, [diorama]);

  // Update pixel resolution shader live
  useEffect(() => {
    if (!rendererRef.current || !mountRef.current || !cameraRef.current) return;
    const w = Math.max(1, mountRef.current.clientWidth);
    const h = Math.max(1, mountRef.current.clientHeight);
    if (pixelRes === 'hd') {
      rendererRef.current.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      rendererRef.current.setSize(w, h, false);
    } else {
      const targetH = pixelRes === '360p' ? 270 : pixelRes === '240p' ? 180 : 120;
      const targetW = Math.max(1, Math.round((w / h) * targetH));
      rendererRef.current.setPixelRatio(1);
      rendererRef.current.setSize(targetW, targetH, false);
    }
  }, [pixelRes]);

  // Update lighting mode live
  useEffect(() => {
    if (!sceneRef.current || !lightRef.current || !ambientRef.current) return;
    if (lightingMode === 'night') {
      sceneRef.current.background = new THREE.Color(0x0c0e21);
      ambientRef.current.color.setHex(0x6d7fd4);
      ambientRef.current.intensity = 0.85;
      lightRef.current.color.setHex(0x9be7ff);
      lightRef.current.intensity = 1.25;
    } else if (lightingMode === 'sunset') {
      sceneRef.current.background = new THREE.Color(0x281326);
      ambientRef.current.color.setHex(0xff9f68);
      ambientRef.current.intensity = 0.9;
      lightRef.current.color.setHex(0xffd166);
      lightRef.current.intensity = 1.6;
    } else {
      sceneRef.current.background = new THREE.Color(0x5288c1);
      ambientRef.current.color.setHex(0xffffff);
      ambientRef.current.intensity = 1.1;
      lightRef.current.color.setHex(0xfffbe6);
      lightRef.current.intensity = 1.4;
    }
  }, [lightingMode]);

  // Rebuild HD-2D sprite billboards inside 3D scene
  useEffect(() => {
    if (!billboardGroupRef.current) return;
    const grp = billboardGroupRef.current;
    while (grp.children.length) grp.remove(grp.children[0]);

    const loader = new THREE.TextureLoader();
    billboards.forEach((bb) => {
      const asset = assets.find((a) => a.id === bb.assetId);
      if (!asset) return;
      loader.load(asset.url, (tex) => {
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
        tex.colorSpace = THREE.SRGBColorSpace;
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
        const sprite = new THREE.Sprite(mat);
        sprite.position.set(bb.x, 1.05, bb.z);
        sprite.scale.set(2.1, 2.1, 1);
        grp.add(sprite);
      });
    });
  }, [billboards, assets]);

  const loadGlbUrl = (url: string, name: string) => {
    if (!customModelGroupRef.current) return;
    const grp = customModelGroupRef.current;
    while (grp.children.length) grp.remove(grp.children[0]);

    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scale = 3.5 / maxDim;
        model.scale.setScalar(scale);
        const center = box.getCenter(new THREE.Vector3()).multiplyScalar(scale);
        model.position.set(-center.x, -box.min.y * scale, -center.z);
        grp.add(model);
        setLoadedModelName(name);
        retroSfx.add();
        onNotify(`Modelo 3D "${name}" cargado en el visor`);
      },
      undefined,
      () => {
        onNotify('No se pudo leer el archivo 3D (.glb/.gltf). Verifica el formato.');
      }
    );
  };

  const handleUploadGlb = async (file: File | undefined) => {
    if (!file) return;
    try {
      const url = await uploadAssetFile(roomCode, file, syncMode);
      const created: AssetItem = {
        id: `asset-3d-${Date.now()}`,
        name: file.name.replace(/\.[^.]+$/, ''),
        kind: 'model3d',
        category: 'Modelos 3D',
        url,
        notes: 'Modelo 3D cargado desde el Laboratorio de Escenarios.',
        tags: ['3d', 'glb'],
        authorName: profile.name,
        createdAt: new Date().toISOString(),
        comments: [],
      };
      onAddAsset(created);
      loadGlbUrl(url, created.name);
    } catch {
      onNotify('Error al cargar modelo 3D.');
    }
  };

  const handleCapture3D = (saveToGallery: boolean) => {
    if (!rendererRef.current) return;
    const dataUrl = rendererRef.current.domElement.toDataURL('image/png');
    if (saveToGallery) {
      onAddAsset({
        id: `asset-cap3d-${Date.now()}`,
        name: `Escenario 3D (${pixelRes.toUpperCase()})`,
        kind: 'image',
        category: 'Escenarios',
        url: dataUrl,
        notes: `Captura generada desde el Visor 3D Retro (${diorama}, resolución ${pixelRes}).`,
        tags: ['3d', 'captura', pixelRes],
        authorName: profile.name,
        createdAt: new Date().toISOString(),
        comments: [],
      });
      retroSfx.exportOk();
      onNotify('Captura 3D guardada en la Galería compartida');
    } else {
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `escenario-3d-${pixelRes}-${Date.now()}.png`;
      a.click();
      retroSfx.exportOk();
    }
  };

  const handleCreateModelingRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqPrompt.trim()) return;

    const fullPrompt = `${reqPrompt.trim()}. Style: ${reqStyle}, game environment concept art, crisp composition`;
    const newReq: ModelingRequest = {
      id: `mod-${Date.now()}`,
      title: reqTitle.trim() || `Escenario ${requests.length + 1}`,
      mode: reqMode,
      prompt: fullPrompt,
      stylePreset: reqStyle,
      sourceIdeaId: selectedIdeaId || undefined,
      referenceAssetId: selectedRefAssetId || undefined,
      status: reqMode === '2d-concept' ? 'generando' : 'pendiente',
      authorName: profile.name,
      createdAt: new Date().toISOString(),
    };

    if (reqMode === '2d-concept') {
      setGenerating(true);
      const seed = Math.floor(Math.random() * 99999);
      // Instant zero-key AI concept preview via Pollinations image endpoint
      const generatedUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(
        fullPrompt
      )}?width=640&height=360&seed=${seed}&nologo=true`;
      const readyReq: ModelingRequest = {
        ...newReq,
        status: 'listo',
        resultUrl: generatedUrl,
      };
      onChangeRequests([readyReq, ...requests]);
      setGenerating(false);
      retroSfx.exportOk();
      onNotify('Escenario 2D enviado a generación con IA');
    } else {
      onChangeRequests([newReq, ...requests]);
      retroSfx.add();
      onNotify('Solicitud de modelado 3D guardada en la cola compartida');
    }

    setReqTitle('');
  };

  const handleSaveGeneratedToGallery = (req: ModelingRequest) => {
    if (!req.resultUrl) return;
    const asset: AssetItem = {
      id: `asset-ai-${Date.now()}`,
      name: req.title,
      kind: 'image',
      category: 'Escenarios',
      url: req.resultUrl,
      notes: `Generado con IA (${req.stylePreset}). Prompt: ${req.prompt}`,
      tags: ['ia', 'escenario'],
      authorName: profile.name,
      createdAt: new Date().toISOString(),
      comments: [],
    };
    onAddAsset(asset);
    retroSfx.exportOk();
    onNotify(`"${req.title}" guardado en la Galería`);
  };

  const models3D = assets.filter((a) => a.kind === 'model3d');
  const spriteAssets = assets.filter((a) => a.kind === 'image');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
      {/* Sub-navigation bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 14px',
          background: '#161930',
          borderBottom: '2px solid #2c3158',
          flexWrap: 'wrap',
        }}
      >
        <button
          className={`pixel-btn ${subMode === 'viewer3d' ? 'pixel-btn-purple' : ''}`}
          onClick={() => setSubMode('viewer3d')}
        >
          <Box size={14} /> VISOR 3D RETRO & HD-2D
        </button>
        <button
          className={`pixel-btn ${subMode === 'ai-gen' ? 'pixel-btn-gold' : ''}`}
          onClick={() => setSubMode('ai-gen')}
        >
          <Wand2 size={14} /> MANDAR A MODELAR / GENERAR IA ({requests.length})
        </button>

        {subMode === 'viewer3d' && (
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <input
              ref={glbInputRef}
              type="file"
              accept=".glb,.gltf"
              style={{ display: 'none' }}
              onChange={(e) => handleUploadGlb(e.target.files?.[0])}
            />
            <button
              className="pixel-btn pixel-btn-sm pixel-btn-cyan"
              onClick={() => glbInputRef.current?.click()}
            >
              <Upload size={12} /> SUBIR .GLB / .GLTF
            </button>
            <button
              className="pixel-btn pixel-btn-sm pixel-btn-green"
              onClick={() => handleCapture3D(true)}
            >
              <ImageIcon size={12} /> GUARDAR CAPTURA EN GALERÍA
            </button>
            <button
              className="pixel-btn pixel-btn-sm pixel-btn-pink"
              onClick={() => handleCapture3D(false)}
            >
              <Camera size={12} /> PNG
            </button>
          </div>
        )}
      </div>

      {subMode === 'viewer3d' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '270px 1fr', flex: 1, minHeight: 0 }}>
          {/* Left 3D Controls */}
          <aside
            style={{
              borderRight: '2px solid #2c3158',
              background: '#121426',
              padding: 12,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div>
              <div className="pixel-label" style={{ marginBottom: 6 }}>
                DIORAMA BASE 3D (VOXEL / LOW-POLY)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {(
                  [
                    ['forest', 'Bosque'],
                    ['dungeon', 'Mazmorra'],
                    ['ruins', 'Ruinas'],
                    ['empty', 'Vacío'],
                  ] as [DioramaPreset, string][]
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    className={`pixel-btn pixel-btn-sm ${diorama === k ? 'pixel-btn-cyan' : ''}`}
                    onClick={() => setDiorama(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="pixel-label" style={{ marginBottom: 6 }}>
                FILTRO RESOLUCIÓN PIXEL-ART
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {(
                  [
                    ['160p', '160p (Retro)'],
                    ['240p', '240p (PS1)'],
                    ['360p', '360p (HD-2D)'],
                    ['hd', 'HD Nítido'],
                  ] as [PixelResPreset, string][]
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    className={`pixel-btn pixel-btn-sm ${pixelRes === k ? 'pixel-btn-gold' : ''}`}
                    onClick={() => setPixelRes(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="pixel-label" style={{ marginBottom: 6 }}>
                <Sun size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                ILUMINACIÓN DEL ESCENARIO
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {(
                  [
                    ['night', 'Noche'],
                    ['sunset', 'Ocaso'],
                    ['day', 'Día'],
                  ] as const
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    className={`pixel-btn pixel-btn-sm ${lightingMode === k ? 'pixel-btn-purple' : ''}`}
                    style={{ flex: 1 }}
                    onClick={() => setLightingMode(k)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="pixel-label" style={{ marginBottom: 6 }}>
                MODELOS .GLB DE LA GALERÍA ({models3D.length})
              </div>
              {models3D.length === 0 ? (
                <div className="pixel-panel-dark" style={{ padding: 8, fontSize: 11, color: '#9da4d4' }}>
                  Sube un archivo <strong>.glb</strong> (por ej. de Blender o Tripo3D) para inspeccionarlo aquí con filtro pixel-art.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {models3D.map((m) => (
                    <button
                      key={m.id}
                      className="pixel-btn pixel-btn-sm pixel-btn-purple"
                      onClick={() => loadGlbUrl(m.url, m.name)}
                    >
                      <Box size={12} /> {m.name}
                    </button>
                  ))}
                </div>
              )}
              {loadedModelName && (
                <div style={{ fontSize: 11, color: '#4ade80', marginTop: 6 }}>
                  Cargado: {loadedModelName}
                </div>
              )}
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span className="pixel-label">SPRITES HD-2D EN EL 3D</span>
                {billboards.length > 0 && (
                  <button
                    className="pixel-btn pixel-btn-sm pixel-btn-danger"
                    style={{ padding: '2px 5px' }}
                    onClick={() => setBillboards([])}
                  >
                    LIMPIAR
                  </button>
                )}
              </div>
              <div style={{ fontSize: 10, color: '#9da4d4', marginBottom: 6 }}>
                Prueba cómo se ven tus personajes 2D dentro de un escenario 3D:
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {spriteAssets.slice(0, 8).map((sp) => (
                  <button
                    key={sp.id}
                    className="pixel-panel-dark"
                    style={{
                      padding: 5,
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 3,
                      color: '#dbe2ff',
                    }}
                    onClick={() => {
                      const angle = billboards.length * 1.4;
                      setBillboards((prev) => [
                        ...prev,
                        {
                          id: `bb-${Date.now()}`,
                          assetId: sp.id,
                          x: +(Math.cos(angle) * 2.1).toFixed(1),
                          z: +(Math.sin(angle) * 2.1).toFixed(1),
                        },
                      ]);
                      retroSfx.add();
                    }}
                  >
                    <img
                      src={sp.url}
                      alt={sp.name}
                      className="pixel-img"
                      style={{ height: 34, objectFit: 'contain' }}
                    />
                    <span style={{ fontSize: 9, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', width: '100%' }}>
                      + {sp.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Right Three.js Viewport */}
          <div style={{ position: 'relative', background: '#070811', overflow: 'hidden' }}>
            <div ref={mountRef} style={{ width: '100%', height: '100%' }} />
            <div
              style={{
                position: 'absolute',
                left: 12,
                bottom: 12,
                padding: '6px 10px',
                background: 'rgba(11,12,24,0.84)',
                border: '1px solid #3a3f6b',
                fontSize: 11,
                color: '#9da4d4',
                pointerEvents: 'none',
              }}
            >
              Clic izq: rotar cámara • Rueda: zoom • Clic der: desplazar • Filtro activo:{' '}
              <strong style={{ color: '#ffd166' }}>{pixelRes.toUpperCase()}</strong>
            </div>
          </div>
        </div>
      ) : (
        /* AI Modeling & Scenario Concept Generator Sub-view */
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '380px 1fr',
            flex: 1,
            minHeight: 0,
            overflow: 'hidden',
          }}
        >
          {/* Left Prompt Builder */}
          <form
            onSubmit={handleCreateModelingRequest}
            style={{
              borderRight: '2px solid #2c3158',
              background: '#121426',
              padding: 16,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div className="pixel-title" style={{ fontSize: 12, color: '#ffd166' }}>
              NUEVO ESCENARIO CON IA
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <button
                type="button"
                className={`pixel-btn pixel-btn-sm ${reqMode === '2d-concept' ? 'pixel-btn-cyan' : ''}`}
                onClick={() => setReqMode('2d-concept')}
              >
                <ImageIcon size={13} /> CONCEPTO 2D (IA)
              </button>
              <button
                type="button"
                className={`pixel-btn pixel-btn-sm ${reqMode === '3d-model' ? 'pixel-btn-purple' : ''}`}
                onClick={() => setReqMode('3d-model')}
              >
                <Box size={13} /> SOLICITUD 3D (.GLB)
              </button>
            </div>

            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
                IMPORTAR IDEA DEL PIZARRÓN (OPCIONAL)
              </label>
              <select
                className="pixel-select"
                value={selectedIdeaId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedIdeaId(id);
                  const found = cards.find((c) => c.id === id);
                  if (found) {
                    setReqTitle(`Escenario: ${found.title}`);
                    setReqPrompt(`${found.title}. ${found.body}`);
                  }
                }}
              >
                <option value="">-- Elegir tarjeta del pizarrón --</option>
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
                TÍTULO DEL ESCENARIO
              </label>
              <input
                className="pixel-input"
                value={reqTitle}
                onChange={(e) => setReqTitle(e.target.value)}
                placeholder="Ej: Templo Sumergido — Jefe Final"
                required
              />
            </div>

            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
                ESTILO VISUAL DEL JUEGO
              </label>
              <select
                className="pixel-select"
                value={reqStyle}
                onChange={(e) => setReqStyle(e.target.value)}
              >
                {STYLE_PRESETS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
                IMAGEN DE REFERENCIA (OPCIONAL)
              </label>
              <select
                className="pixel-select"
                value={selectedRefAssetId}
                onChange={(e) => setSelectedRefAssetId(e.target.value)}
              >
                <option value="">Ninguna referencia</option>
                {spriteAssets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="pixel-label" style={{ display: 'block', marginBottom: 4 }}>
                DESCRIPCIÓN / PROMPT DEL ESCENARIO
              </label>
              <textarea
                className="pixel-textarea"
                rows={5}
                value={reqPrompt}
                onChange={(e) => setReqPrompt(e.target.value)}
                placeholder="Describe el escenario: bioma, iluminación, cámara (side-scroller, top-down, isométrico), props principales..."
                required
              />
            </div>

            <button
              type="submit"
              disabled={generating}
              className={`pixel-btn ${reqMode === '2d-concept' ? 'pixel-btn-gold' : 'pixel-btn-purple'}`}
            >
              <Sparkles size={14} />
              {generating
                ? 'GENERANDO CONCEPTO...'
                : reqMode === '2d-concept'
                  ? 'GENERAR PREVIEW 2D CON IA'
                  : 'CREAR BRIEF DE MODELADO 3D'}
            </button>

            <div style={{ fontSize: 11, color: '#9da4d4', lineHeight: 1.5 }}>
              Los conceptos 2D se generan al instante para ver cómo se sentiría el nivel y puedes guardarlos directo en la Galería o pasarlos al Armador 2D. Las solicitudes 3D quedan guardadas en la cola compartida con prompt optimizado para Tripo3D / Meshy / Blender.
            </div>
          </form>

          {/* Right Queue & Generated Previews */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <span className="pixel-title" style={{ fontSize: 12, color: '#00f5d4' }}>
                ESCENARIOS GENERADOS Y COLA DE MODELADO ({requests.length})
              </span>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
                gap: 14,
              }}
            >
              {requests.map((req) => (
                <div
                  key={req.id}
                  className="pixel-panel"
                  style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
                >
                  <div
                    style={{
                      padding: '8px 10px',
                      background: '#1e2242',
                      borderBottom: '2px solid #2c3158',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <div style={{ fontFamily: 'var(--font-retro)', fontSize: 12, color: '#fff' }}>
                      {req.title}
                    </div>
                    <span
                      className="tag-chip"
                      style={{ color: req.mode === '3d-model' ? '#b388ff' : '#00f5d4' }}
                    >
                      {req.mode === '3d-model' ? '3D' : '2D IA'}
                    </span>
                  </div>

                  {req.resultUrl && (
                    <div
                      style={{
                        background: '#080914',
                        minHeight: 165,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderBottom: '2px solid #2c3158',
                      }}
                    >
                      <img
                        src={req.resultUrl}
                        alt={req.title}
                        style={{ width: '100%', maxHeight: 200, objectFit: 'cover', display: 'block' }}
                      />
                    </div>
                  )}

                  <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                    <div style={{ fontSize: 10, color: '#ffd166', fontFamily: 'var(--font-retro)' }}>
                      ESTILO: {req.stylePreset} • POR {req.authorName}
                    </div>
                    <div
                      className="pixel-panel-dark"
                      style={{ padding: 8, fontSize: 11, color: '#dbe2ff', lineHeight: 1.45, flex: 1 }}
                    >
                      {req.prompt}
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        className="pixel-btn pixel-btn-sm pixel-btn-cyan"
                        onClick={async () => {
                          await navigator.clipboard.writeText(req.prompt);
                          setCopiedId(req.id);
                          retroSfx.click();
                          setTimeout(() => setCopiedId(null), 1500);
                        }}
                      >
                        {copiedId === req.id ? <Check size={12} /> : <Copy size={12} />}
                        {copiedId === req.id ? 'COPIADO' : 'PROMPT'}
                      </button>

                      {req.resultUrl && (
                        <>
                          <button
                            className="pixel-btn pixel-btn-sm pixel-btn-green"
                            onClick={() => handleSaveGeneratedToGallery(req)}
                          >
                            <Plus size={12} /> GALERÍA
                          </button>
                          <button
                            className="pixel-btn pixel-btn-sm pixel-btn-gold"
                            onClick={() => {
                              const tempAsset: AssetItem = {
                                id: `asset-ai-${Date.now()}`,
                                name: req.title,
                                kind: 'image',
                                category: 'Escenarios',
                                url: req.resultUrl!,
                                notes: req.prompt,
                                tags: ['ia'],
                                authorName: profile.name,
                                createdAt: new Date().toISOString(),
                                comments: [],
                              };
                              onAddAsset(tempAsset);
                              onSendAssetTo2D(tempAsset);
                            }}
                          >
                            <Layers size={12} /> A ESCENA 2D
                          </button>
                        </>
                      )}

                      <button
                        className="pixel-btn pixel-btn-sm pixel-btn-danger"
                        style={{ marginLeft: 'auto' }}
                        onClick={() => {
                          onChangeRequests(requests.filter((r) => r.id !== req.id));
                          retroSfx.delete();
                        }}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
