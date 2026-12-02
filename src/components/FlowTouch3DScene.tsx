import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, Coffee, Eye, Layers, RotateCcw, Waves } from 'lucide-react';

export type CraftType = 'surf' | 'bodyboard' | 'hydrofoil';
export type CameraPreset = 'hero' | 'deck' | 'fins' | 'kombucha';

interface FlowTouch3DSceneProps {
  initialCraft?: CraftType;
}

const FINISH_SWATCHES = [
  { name: 'Tauranganui Teal', hex: '#0ea5e9' },
  { name: 'Pounamu Jade', hex: '#10b981' },
  { name: 'Tasman Obsidian', hex: '#1e293b' },
  { name: 'West Coast Amber', hex: '#d97706' },
  { name: 'Salt Foam Pearl', hex: '#e2e8f0' },
];

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createCarbonTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    for (let x = 0; x < 256; x += 16) {
      ctx.fillStyle = ((x + y) / 16) % 2 === 0 ? '#1e293b' : '#0b1120';
      ctx.fillRect(x, y, 14, 14);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 12);
  tex.anisotropy = maxAniso;
  return tex;
}

function createWoodGrainTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7c4a2d';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 64; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(42, 22, 10, 0.35)' : 'rgba(180, 120, 75, 0.22)';
    ctx.lineWidth = 2 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, i * 4);
    ctx.bezierCurveTo(85, i * 4 + 3, 170, i * 4 - 3, 256, i * 4);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

export default function FlowTouch3DScene({ initialCraft = 'surf' }: FlowTouch3DSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [craft, setCraft] = useState<CraftType>(initialCraft);
  const [boardColor, setBoardColor] = useState('#0ea5e9');
  const [wireframeMode, setWireframeMode] = useState(false);
  const [explodeAmount, setExplodeAmount] = useState(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [kombuchaOpen, setKombuchaOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Refs synced to animation loop without tearing down WebGL
  const stateRef = useRef({
    craft: initialCraft,
    boardColor: '#0ea5e9',
    wireframeMode: false,
    explodeAmount: 0,
    presetTargetCam: new THREE.Vector3(3.4, 2.1, 4.2),
    presetTargetLook: new THREE.Vector3(0, 0.85, 0),
    transitioningCamera: false,
  });

  useEffect(() => {
    stateRef.current.craft = craft;
  }, [craft]);

  useEffect(() => {
    stateRef.current.boardColor = boardColor;
  }, [boardColor]);

  useEffect(() => {
    stateRef.current.wireframeMode = wireframeMode;
  }, [wireframeMode]);

  useEffect(() => {
    stateRef.current.explodeAmount = explodeAmount;
  }, [explodeAmount]);

  const applyCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    if (preset === 'hero') {
      stateRef.current.presetTargetCam.set(3.4, 2.1, 4.2);
      stateRef.current.presetTargetLook.set(0.15, 0.85, 0);
      setKombuchaOpen(false);
    } else if (preset === 'deck') {
      stateRef.current.presetTargetCam.set(0.05, 4.3, 0.9);
      stateRef.current.presetTargetLook.set(0, 0.8, 0);
      setKombuchaOpen(false);
    } else if (preset === 'fins') {
      stateRef.current.presetTargetCam.set(1.8, 0.65, -2.5);
      stateRef.current.presetTargetLook.set(0, 0.75, -0.8);
      setKombuchaOpen(false);
    } else if (preset === 'kombucha') {
      stateRef.current.presetTargetCam.set(3.1, 1.55, 2.25);
      stateRef.current.presetTargetLook.set(2.05, 0.72, 0.85);
      setKombuchaOpen(true);
    }
    stateRef.current.transitioningCamera = true;
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 960;
    const height = container.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070d16');
    scene.fog = new THREE.FogExp2('#070d16', 0.045);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.copy(stateRef.current.presetTargetCam);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Studio Environment Reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const carbonTex = createCarbonTexture(maxAniso);
    const woodTex = createWoodGrainTexture(maxAniso);

    // Three-Point Coastal Studio Lighting
    const hemiLight = new THREE.HemisphereLight('#7dd3fc', '#0f172a', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff3e0', 2.2);
    keyLight.position.set(5, 7, 4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 20;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#22d3ee', 1.35);
    rimLight.position.set(-4.5, 3.2, -4);
    scene.add(rimLight);

    // Coastal Water & Timber Showroom Deck
    const oceanGeo = new THREE.PlaneGeometry(48, 48, 48, 48);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: '#082f49',
      roughness: 0.22,
      metalness: 0.35,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.y = -0.22;
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);

    const deckGroup = new THREE.Group();
    const deckBase = new THREE.Mesh(
      new THREE.CylinderGeometry(3.3, 3.45, 0.14, 48),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72, metalness: 0.05 })
    );
    deckBase.position.y = -0.07;
    deckBase.receiveShadow = true;
    deckGroup.add(deckBase);

    const deckRing = new THREE.Mesh(
      new THREE.RingGeometry(2.65, 2.71, 64),
      new THREE.MeshBasicMaterial({
        color: '#06b6d4',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    deckRing.rotation.x = -Math.PI / 2;
    deckRing.position.y = 0.005;
    deckGroup.add(deckRing);
    scene.add(deckGroup);

    // Showroom Display Cradle (2 timber trestles)
    const cradleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.4 });
    const cradlePadMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.9, metalness: 0.0 });
    const cradleGroup = new THREE.Group();
    [-0.85, 0.85].forEach((zPos) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 0.09), cradleMat);
      leg.position.set(0, 0.26, zPos);
      leg.castShadow = true;
      leg.receiveShadow = true;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.05, 0.13), cradlePadMat);
      pad.position.set(0, 0.53, zPos);
      cradleGroup.add(leg, pad);
    });
    scene.add(cradleGroup);

    // Shared Interactive Craft Materials
    const primaryHullMat = new THREE.MeshPhysicalMaterial({
      color: stateRef.current.boardColor,
      roughness: 0.16,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      ior: 1.52,
    });
    const stringerMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55, metalness: 0.05 });
    const finMat = new THREE.MeshPhysicalMaterial({ color: '#0f172a', roughness: 0.25, metalness: 0.5, clearcoat: 0.6 });
    const padMat = new THREE.MeshStandardMaterial({ color: '#090d16', roughness: 0.92, metalness: 0.0 });
    const foilMetalMat = new THREE.MeshPhysicalMaterial({
      color: '#94a3b8',
      roughness: 0.22,
      metalness: 0.9,
      anisotropy: 0.8,
    });
    const carbonDeckMat = new THREE.MeshPhysicalMaterial({
      map: carbonTex,
      color: stateRef.current.boardColor,
      roughness: 0.28,
      metalness: 0.25,
      clearcoat: 0.9,
    });

    // 1. COMPOSITE SURFBOARD GROUP (6 parts)
    const surfGroup = new THREE.Group();
    const surfShape = new THREE.Shape();
    surfShape.moveTo(0, 1.65);
    surfShape.bezierCurveTo(0.32, 1.3, 0.42, 0.35, 0.34, -0.95);
    surfShape.bezierCurveTo(0.28, -1.4, 0.18, -1.58, 0.14, -1.65);
    surfShape.lineTo(-0.14, -1.65);
    surfShape.bezierCurveTo(-0.18, -1.58, -0.28, -1.4, -0.34, -0.95);
    surfShape.bezierCurveTo(-0.42, 0.35, -0.32, 1.3, 0, 1.65);

    const surfGeo = new THREE.ExtrudeGeometry(surfShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.032,
      bevelSegments: 5,
      curveSegments: 24,
    });
    surfGeo.rotateX(Math.PI / 2);
    const surfHull = new THREE.Mesh(surfGeo, primaryHullMat);
    surfHull.position.y = 0.88;
    surfHull.castShadow = true;
    surfHull.userData = { baseY: 0.88, explodeOffset: 0.0 };

    const surfStringer = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.09, 3.22), stringerMat);
    surfStringer.position.set(0, 0.85, 0);
    surfStringer.userData = { baseY: 0.85, explodeOffset: 0.26 };

    const tractionPad = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.48), padMat);
    tractionPad.position.set(0, 0.93, -1.25);
    tractionPad.userData = { baseY: 0.93, explodeOffset: 0.48 };

    const leashPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.03, 16), foilMetalMat);
    leashPlug.position.set(0, 0.92, -1.55);
    leashPlug.userData = { baseY: 0.92, explodeOffset: 0.48 };

    // Thruster Fins (3-part extruded fin setup)
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(-0.16, 0);
    finShape.bezierCurveTo(-0.14, -0.14, -0.05, -0.22, -0.01, -0.22);
    finShape.lineTo(0.04, 0);
    const finGeo = new THREE.ExtrudeGeometry(finShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    });
    finGeo.rotateY(Math.PI / 2);

    const centerFin = new THREE.Mesh(finGeo, finMat);
    centerFin.position.set(-0.006, 0.78, -1.42);
    centerFin.userData = { baseY: 0.78, explodeOffset: -0.35 };

    const leftFin = new THREE.Mesh(finGeo, finMat);
    leftFin.position.set(-0.2, 0.78, -1.22);
    leftFin.rotation.z = 0.14;
    leftFin.userData = { baseY: 0.78, explodeOffset: -0.35 };

    const rightFin = new THREE.Mesh(finGeo, finMat);
    rightFin.position.set(0.19, 0.78, -1.22);
    rightFin.rotation.z = -0.14;
    rightFin.userData = { baseY: 0.78, explodeOffset: -0.35 };

    surfGroup.add(surfHull, surfStringer, tractionPad, leashPlug, centerFin, leftFin, rightFin);
    scene.add(surfGroup);

    // 2. COMPOSITE BODYBOARD GROUP (5 parts)
    const bodyGroup = new THREE.Group();
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-0.24, 1.05);
    bodyShape.lineTo(0.24, 1.05);
    bodyShape.bezierCurveTo(0.48, 0.85, 0.5, 0.1, 0.42, -0.95);
    bodyShape.quadraticCurveTo(0, -0.78, -0.42, -0.95); // Crescent tail
    bodyShape.bezierCurveTo(-0.5, 0.1, -0.48, 0.85, -0.24, 1.05);

    const bodyCoreGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.095,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 4,
    });
    bodyCoreGeo.rotateX(Math.PI / 2);
    const bodyDeck = new THREE.Mesh(bodyCoreGeo, primaryHullMat);
    bodyDeck.position.y = 0.88;
    bodyDeck.castShadow = true;
    bodyDeck.userData = { baseY: 0.88, explodeOffset: 0.0 };

    const bodySlick = new THREE.Mesh(
      new THREE.ExtrudeGeometry(bodyShape, { depth: 0.018, bevelEnabled: false }),
      finMat
    );
    bodySlick.rotation.x = Math.PI / 2;
    bodySlick.position.y = 0.755;
    bodySlick.userData = { baseY: 0.755, explodeOffset: -0.32 };

    const bulbGeo = new THREE.CapsuleGeometry(0.045, 0.12, 4, 10);
    bulbGeo.rotateZ(Math.PI / 2);
    const bulbLeft = new THREE.Mesh(bulbGeo, padMat);
    bulbLeft.position.set(-0.21, 0.91, 0.86);
    bulbLeft.userData = { baseY: 0.91, explodeOffset: 0.35 };
    const bulbRight = new THREE.Mesh(bulbGeo, padMat);
    bulbRight.position.set(0.21, 0.91, 0.86);
    bulbRight.userData = { baseY: 0.91, explodeOffset: 0.35 };

    bodyGroup.add(bodyDeck, bodySlick, bulbLeft, bulbRight);
    bodyGroup.visible = false;
    scene.add(bodyGroup);

    // 3. COMPOSITE HYDROFOIL GROUP (6 parts)
    const foilGroup = new THREE.Group();
    const foilBoardShape = new THREE.Shape();
    foilBoardShape.moveTo(0, 1.12);
    foilBoardShape.bezierCurveTo(0.36, 1.05, 0.4, 0.2, 0.34, -0.95);
    foilBoardShape.lineTo(-0.34, -0.95);
    foilBoardShape.bezierCurveTo(-0.4, 0.2, -0.36, 1.05, 0, 1.12);

    const foilBoardGeo = new THREE.ExtrudeGeometry(foilBoardShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 4,
    });
    foilBoardGeo.rotateX(Math.PI / 2);
    const foilDeck = new THREE.Mesh(foilBoardGeo, carbonDeckMat);
    foilDeck.position.y = 1.08;
    foilDeck.castShadow = true;
    foilDeck.userData = { baseY: 1.08, explodeOffset: 0.3 };

    const foilMountPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.025, 0.28), foilMetalMat);
    foilMountPlate.position.set(0, 0.98, -0.18);
    foilMountPlate.userData = { baseY: 0.98, explodeOffset: 0.05 };

    const foilMast = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.68, 0.14), foilMetalMat);
    foilMast.position.set(0, 0.63, -0.18);
    foilMast.castShadow = true;
    foilMast.userData = { baseY: 0.63, explodeOffset: -0.15 };

    const foilFuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.72, 16), foilMetalMat);
    foilFuselage.rotation.x = Math.PI / 2;
    foilFuselage.position.set(0, 0.28, -0.18);
    foilFuselage.userData = { baseY: 0.28, explodeOffset: -0.35 };

    const frontWingShape = new THREE.Shape();
    frontWingShape.moveTo(-0.56, 0);
    frontWingShape.bezierCurveTo(-0.3, 0.14, 0.3, 0.14, 0.56, 0);
    frontWingShape.bezierCurveTo(0.25, -0.06, -0.25, -0.06, -0.56, 0);
    const frontWingGeo = new THREE.ExtrudeGeometry(frontWingShape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008 });
    frontWingGeo.rotateX(Math.PI / 2);
    const frontWing = new THREE.Mesh(frontWingGeo, carbonDeckMat);
    frontWing.position.set(0, 0.29, 0.12);
    frontWing.userData = { baseY: 0.29, explodeOffset: -0.35 };

    const rearStab = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.015, 0.09), carbonDeckMat);
    rearStab.position.set(0, 0.28, -0.5);
    rearStab.userData = { baseY: 0.28, explodeOffset: -0.35 };

    foilGroup.add(foilDeck, foilMountPlate, foilMast, foilFuselage, frontWing, rearStab);
    foilGroup.visible = false;
    scene.add(foilGroup);

    // 4. KOMBUCHA FERMENTER STATION (EASTER EGG, 6 parts)
    const kombuchaGroup = new THREE.Group();
    kombuchaGroup.position.set(2.05, 0, 0.85);

    const kPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.45, 24), stringerMat);
    kPedestal.position.y = 0.225;
    kPedestal.castShadow = true;
    kPedestal.receiveShadow = true;

    const kLiquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.185, 0.185, 0.34, 24),
      new THREE.MeshPhysicalMaterial({
        color: '#d97706',
        emissive: '#78350f',
        emissiveIntensity: 0.35,
        roughness: 0.15,
        metalness: 0.0,
        transparent: true,
        opacity: 0.86,
      })
    );
    kLiquid.position.y = 0.64;

    const kScoby = new THREE.Mesh(
      new THREE.CylinderGeometry(0.175, 0.175, 0.045, 24),
      new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.42, metalness: 0.0 })
    );
    kScoby.position.y = 0.81;

    const kGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.21, 0.48, 28),
      new THREE.MeshPhysicalMaterial({
        color: '#e0f2fe',
        roughness: 0.06,
        metalness: 0.0,
        transmission: isSoftwareGl ? 0 : 0.82,
        transparent: true,
        opacity: isSoftwareGl ? 0.36 : 1,
        ior: 1.5,
        thickness: 0.2,
        depthWrite: false,
      })
    );
    kGlass.position.y = 0.7;
    kGlass.renderOrder = 2;

    const kLid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.215, 0.215, 0.055, 24),
      new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.82 })
    );
    kLid.position.y = 0.96;

    const kSpigot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.1, 12),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.25, metalness: 0.85 })
    );
    kSpigot.rotation.z = Math.PI / 2;
    kSpigot.position.set(-0.24, 0.54, 0);

    // Raycast proxy hit cylinder on layer 1
    const kHitProxy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.68, 12),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    kHitProxy.position.y = 0.72;
    kHitProxy.layers.set(1);

    kombuchaGroup.add(kPedestal, kLiquid, kScoby, kGlass, kLid, kSpigot, kHitProxy);
    scene.add(kombuchaGroup);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 1.6;
    controls.maxDistance = 9.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.copy(stateRef.current.presetTargetLook);

    const onControlStart = () => {
      stateRef.current.transitioningCamera = false;
    };
    controls.addEventListener('start', onControlStart);

    // Raycaster for Kombucha Station in 3D
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(kHitProxy, false);
      if (hits.length > 0) {
        applyCameraPreset('kombucha');
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);

    // Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(320, entry.contentRect.width);
        const h = Math.max(320, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Animation Loop with Software-GL afterDraw pacing
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const s = stateRef.current;

      // Toggle active craft
      surfGroup.visible = s.craft === 'surf';
      bodyGroup.visible = s.craft === 'bodyboard';
      foilGroup.visible = s.craft === 'hydrofoil';

      // Sync finish & wireframe state
      primaryHullMat.color.set(s.boardColor);
      carbonDeckMat.color.set(s.boardColor);
      primaryHullMat.wireframe = s.wireframeMode;
      carbonDeckMat.wireframe = s.wireframeMode;
      finMat.wireframe = s.wireframeMode;
      foilMetalMat.wireframe = s.wireframeMode;

      // Exploded layers smooth damping
      const activeGroup = s.craft === 'surf' ? surfGroup : s.craft === 'bodyboard' ? bodyGroup : foilGroup;
      activeGroup.children.forEach((child) => {
        const { baseY, explodeOffset } = child.userData;
        if (typeof baseY === 'number' && typeof explodeOffset === 'number') {
          const targetY = baseY + explodeOffset * s.explodeAmount;
          child.position.y = THREE.MathUtils.damp(child.position.y, targetY, 8, delta);
        }
      });

      // Gentle coastal breath on active craft
      activeGroup.rotation.z = Math.sin(elapsed * 0.9) * 0.025;
      kScoby.position.y = 0.8 + Math.sin(elapsed * 1.4) * 0.008;

      // Ocean wave ripples (zero GC)
      const posAttr = oceanGeo.attributes.position;
      for (let i = 0; i < posAttr.count; i++) {
        const vx = posAttr.getX(i);
        const vz = posAttr.getZ(i);
        const wave = Math.sin(vx * 0.35 + elapsed * 1.1) * 0.06 + Math.cos(vz * 0.4 + elapsed * 0.85) * 0.05;
        posAttr.setY(i, wave);
      }
      posAttr.needsUpdate = true;

      // Smooth damped camera preset glide
      if (s.transitioningCamera) {
        camera.position.lerp(s.presetTargetCam, 1 - Math.exp(-5.5 * delta));
        controls.target.lerp(s.presetTargetLook, 1 - Math.exp(-5.5 * delta));
        if (
          _vec3A.copy(camera.position).distanceTo(s.presetTargetCam) < 0.02 &&
          _vec3B.copy(controls.target).distanceTo(s.presetTargetLook) < 0.02
        ) {
          s.transitioningCamera = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });

      carbonTex.dispose();
      woodTex.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section className="relative w-full h-[640px] rounded-xl border border-slate-800 bg-[#070d16] overflow-hidden">
      {/* Dedicated Isolated WebGL Canvas Mount */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top-Left Spec Overlay (Zero Backdrop Blur over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-col gap-1 bg-[#090e18]/90 border border-slate-800 rounded-lg px-4 py-2.5 max-w-sm">
        <span className="text-xs font-medium text-cyan-400">
          {wireframeMode ? 'fluidmotiontv.tech · Wireframe Lab' : 'fluidmotiontv.site · FlowTouch 3D'}
        </span>
        <h2 className="text-base font-semibold text-white">
          Coastal Surf & Hydrofoil Showroom
        </h2>
        <p className="text-xs text-slate-400">
          Drag to orbit · Scroll to zoom · Click the amber fermenter on the right deck
        </p>
      </div>

      {/* Kombucha Easter Egg Inspection Panel */}
      {kombuchaOpen && (
        <div className="absolute top-4 right-4 z-10 w-80 bg-[#090e18]/95 border border-amber-500/40 rounded-lg p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-300 font-semibold text-sm">
              <Coffee className="w-4 h-4" />
              <span>Kombucha Fermenter Station</span>
            </div>
            <button
              onClick={() => applyCameraPreset('hero')}
              className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-800"
            >
              Close
            </button>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Small-batch West Coast green tea ferment with live SCOBY culture, fueling the FlowTouch 3D engine sessions at Tauranganui (Tono Beach).
          </p>
          <div className="grid grid-cols-2 gap-2 pt-1 text-xs font-mono text-slate-400 border-t border-slate-800">
            <div>Batch Temp: <span className="text-amber-300">24.3 °C</span></div>
            <div>Acidity: <span className="text-emerald-400">3.1 pH</span></div>
          </div>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#070d16]/95 p-6 text-center">
          <div className="space-y-2">
            <Waves className="w-8 h-8 text-cyan-400 mx-auto" />
            <p className="text-sm font-medium text-white">WebGL context paused by browser</p>
            <p className="text-xs text-slate-400">Reload or switch tabs to restore the 3D showroom.</p>
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(920px,94%)] flex flex-col items-center">
        <button
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1.5 px-3 py-1 rounded-t-lg bg-[#090e18]/95 border border-b-0 border-slate-700 text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1.5 whitespace-nowrap"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {dockCollapsed ? 'Show Controls' : 'Hide Controls'}
        </button>

        {!dockCollapsed && (
          <div className="w-full bg-[#090e18]/95 border border-slate-700/80 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-4">
            {/* Craft Selector */}
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
              {(['surf', 'bodyboard', 'hydrofoil'] as CraftType[]).map((item) => (
                <button
                  key={item}
                  onClick={() => setCraft(item)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize whitespace-nowrap transition-colors ${
                    craft === item
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            {/* Finish Swatches */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400 whitespace-nowrap">Finish</span>
              <div className="flex items-center gap-1.5">
                {FINISH_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.hex}
                    title={swatch.name}
                    aria-label={swatch.name}
                    onClick={() => setBoardColor(swatch.hex)}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      boardColor === swatch.hex ? 'border-white scale-110' : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Exploded View Slider */}
            <label className="flex items-center gap-2 text-xs text-slate-300 whitespace-nowrap">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>Explode</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explodeAmount}
                onChange={(e) => setExplodeAmount(parseFloat(e.target.value))}
                className="w-20 accent-cyan-400 cursor-pointer"
              />
            </label>

            {/* Camera & Shader Controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setWireframeMode((w) => !w)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                  wireframeMode
                    ? 'bg-teal-500/20 text-teal-300 border-teal-500/50'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                Wireframe
              </button>

              <button
                onClick={() => applyCameraPreset(cameraPreset === 'kombucha' ? 'hero' : 'kombucha')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                  cameraPreset === 'kombucha'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                    : 'bg-slate-900 text-amber-300 border-slate-700 hover:border-amber-500/40'
                }`}
              >
                <Coffee className="w-3.5 h-3.5" />
                Kombucha
              </button>

              <button
                onClick={() => {
                  setExplodeAmount(0);
                  applyCameraPreset('hero');
                }}
                title="Reset View"
                className="p-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 hover:text-white"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
