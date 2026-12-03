import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Download, Film, MessageSquare, Play, Sparkles, Volume2 } from 'lucide-react';

interface ScriptScene {
  id: string;
  act: string;
  title: string;
  location: string;
  characters: string[];
  lines: { speaker: string; text: string; role: 'angel' | 'daemon' | 'narrator' }[];
}

const SCRIPT_SCENES: ScriptScene[] = [
  {
    id: 'act1-wireguard',
    act: 'Act I',
    title: 'The WireGuard Handshake in the Mist',
    location: 'Tono Beach Sand Spit · 00:09 Solar Midnight Apex',
    characters: ['Angel 01 (Immutable)', 'Daemon 09 (Thermal)'],
    lines: [
      {
        speaker: 'Narrator',
        role: 'narrator',
        text: 'A dense salt mist rolls off the Tasman Sea onto the corrugated tin roof of the server shed. Inside, the Quadro P620 purrs quietly on an antiX Linux SysVinit runlevel.',
      },
      {
        speaker: 'Angel 01',
        role: 'angel',
        text: 'Behold the mathematical purity of our handshake! Curve25519, ChaCha20-Poly1305, zero cloud telemetry, zero corporate analytics. We are sealed in divine cryptographic isolation.',
      },
      {
        speaker: 'Daemon 09',
        role: 'daemon',
        text: 'That is great, Angel, really poetic. But the sand flea in the intake fan just threw the GPU core to 74 Celsius, and Termux on the Oppo phone is running Llama 3.2 on the nightstand.',
      },
      {
        speaker: 'Angel 01',
        role: 'angel',
        text: 'A flea is merely a sovereign biological edge node! Rebalance the thermal dissipation through the 432 Hz carrier frequency!',
      },
      {
        speaker: 'Daemon 09',
        role: 'daemon',
        text: 'I am not playing Mozart to a copper heatpipe. Pass the compressed air can.',
      },
    ],
  },
  {
    id: 'act2-secretary',
    act: 'Act II',
    title: 'When Grandma Denied the Sudoers',
    location: 'Sovereign Kitchenette · West Coast NZ',
    characters: ['Grandma / SecretaryBot', 'Daemon 09 (Thermal)'],
    lines: [
      {
        speaker: 'Daemon 09',
        role: 'daemon',
        text: 'Grandma, I just need a single quick apt-get update over the satellite connection. Can you grant temporary sudoers permission?',
      },
      {
        speaker: 'Grandma / SecretaryBot',
        role: 'angel',
        text: 'Denied, young daemon. Rule 14-B of the Sovereign Household Charter: "No unscheduled external package queries during solar evening hours 13 through 26." Eat your silverbeet.',
      },
      {
        speaker: 'Daemon 09',
        role: 'daemon',
        text: 'It is a security patch for dnsmasq!',
      },
      {
        speaker: 'Grandma / SecretaryBot',
        role: 'angel',
        text: 'We already wrote the local patch in Bash with set -euo pipefail, and your tea is getting cold. Sit down.',
      },
    ],
  },
  {
    id: 'act3-kombucha',
    act: 'Act III',
    title: 'The Kombucha Fermenter Incident',
    location: 'Coastal 3D WebGL Workshop · FlowTouch Studio',
    characters: ['Angel 01 (Immutable)', 'Dr. Agonine (Author)'],
    lines: [
      {
        speaker: 'Angel 01',
        role: 'angel',
        text: 'Why does our WebGL surfboard showroom have an interactive 6-stage SCOBY fermenter hidden behind the hydrofoil rack?',
      },
      {
        speaker: 'Dr. Agonine',
        role: 'narrator',
        text: 'Because true spatial computing must smell like fermented ginger and black tea. A digital showroom without live bacterial culture is merely corporate void space.',
      },
      {
        speaker: 'Angel 01',
        role: 'angel',
        text: 'The raycaster returns "Kombucha pH 3.1: Optimal Fermentation." The clients keep ordering gallon jugs instead of surfboards.',
      },
      {
        speaker: 'Dr. Agonine',
        role: 'narrator',
        text: 'Then we shall mint the D9 tokens for both. The wave provides.',
      },
    ],
  },
];

export default function AnglesAndDaemonsPWA() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeSceneId, setActiveSceneId] = useState<string>(SCRIPT_SCENES[0].id);
  const [isPlayingAudioCue, setIsPlayingAudioCue] = useState(false);
  const [showManifest, setShowManifest] = useState(false);

  const activeScene = SCRIPT_SCENES.find((s) => s.id === activeSceneId) ?? SCRIPT_SCENES[0];

  // 3D Celestial Comedy Stage (Angel Torus vs Daemon Spire)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 280;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070b12');
    scene.fog = new THREE.FogExp2('#070b12', 0.04);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 2.5, 6.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight('#38bdf8', '#0f172a', 1.0);
    scene.add(hemi);

    const point = new THREE.PointLight('#f59e0b', 2.0, 15);
    point.position.set(0, 3, 2);
    scene.add(point);

    // Comedy Stage Podium
    const stage = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 2.8, 0.3, 32),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.7, metalness: 0.2 })
    );
    stage.position.y = -0.15;
    scene.add(stage);

    const stageRing = new THREE.Mesh(
      new THREE.RingGeometry(2.62, 2.75, 48),
      new THREE.MeshBasicMaterial({ color: '#22d3ee', side: THREE.DoubleSide, transparent: true, opacity: 0.4 })
    );
    stageRing.rotation.x = -Math.PI / 2;
    stageRing.position.y = 0.01;
    scene.add(stageRing);

    // Left: Angel Actor (Golden Torus Halo + Prismatic Orb)
    const angelGroup = new THREE.Group();
    angelGroup.position.set(-1.4, 1.2, 0);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.06, 16, 48),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#eab308', emissiveIntensity: 0.4, roughness: 0.2 })
    );
    halo.rotation.x = Math.PI / 3;
    halo.position.y = 0.75;
    angelGroup.add(halo);

    const angelCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.48, 1),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', wireframe: true, transparent: true, opacity: 0.85 })
    );
    angelGroup.add(angelCore);
    scene.add(angelGroup);

    // Right: Daemon Actor (Crimson Bifurcated Horn Spire + Obsidian Sphere)
    const daemonGroup = new THREE.Group();
    daemonGroup.position.set(1.4, 1.2, 0);

    const daemonCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 24, 24),
      new THREE.MeshStandardMaterial({ color: '#881337', roughness: 0.35, metalness: 0.5 })
    );
    daemonGroup.add(daemonCore);

    const hornGeo = new THREE.ConeGeometry(0.14, 0.65, 16);
    const hornMat = new THREE.MeshStandardMaterial({ color: '#f43f5e', roughness: 0.3 });
    const hornLeft = new THREE.Mesh(hornGeo, hornMat);
    hornLeft.position.set(-0.25, 0.55, 0);
    hornLeft.rotation.z = 0.35;
    const hornRight = new THREE.Mesh(hornGeo, hornMat);
    hornRight.position.set(0.25, 0.55, 0);
    hornRight.rotation.z = -0.35;
    daemonGroup.add(hornLeft, hornRight);
    scene.add(daemonGroup);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 3.5;
    controls.maxDistance = 9;

    let frameId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      const t = clock.getElapsedTime();
      angelGroup.position.y = 1.2 + Math.sin(t * 1.8) * 0.12;
      angelCore.rotation.y = t * 0.5;
      halo.rotation.z = t * 0.3;

      daemonGroup.position.y = 1.2 + Math.sin(t * 1.8 + Math.PI) * 0.12;
      daemonGroup.rotation.y = Math.sin(t * 0.8) * 0.25;

      controls.update();
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const playComedicCue = () => {
    setIsPlayingAudioCue(true);
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      // Harmonic 432 Hz slide to 648 Hz
      osc.frequency.setValueAtTime(432, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(648, ctx.currentTime + 0.35);

      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.52);
    } catch {
      // Audio fallback
    }
    setTimeout(() => setIsPlayingAudioCue(false), 550);
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-400" />
              <h2 className="text-xl font-semibold text-white">Angles and Daemons · Interactive Comedy PWA</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Satirical sovereign tech narrative · Angelic cryptographic purity meets West Coast antiX Linux realities
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={playComedicCue}
              disabled={isPlayingAudioCue}
              className="px-3.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>{isPlayingAudioCue ? 'Playing Cue' : '432 Hz Sound Cue'}</span>
            </button>
            <button
              onClick={() => setShowManifest((prev) => !prev)}
              className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>{showManifest ? 'Hide PWA Spec' : 'PWA Manifest'}</span>
            </button>
          </div>
        </div>

        {/* 2-Column Split: 3D Stage + Script Teleprompter */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: 3D WebGL Stage */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#070b12] p-4 flex flex-col justify-between gap-3 overflow-hidden">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5 text-cyan-400" /> WebGL Stage Duality
              </span>
              <span className="font-mono text-cyan-400">Angel 01 vs Daemon 09</span>
            </div>
            <div ref={mountRef} className="w-full h-[260px] cursor-grab active:cursor-grabbing rounded" />
            <p className="text-[11px] text-slate-500 text-center font-mono">
              Drag to orbit · Left: Cryptographic Torus · Right: Thermal Daemon Spire
            </p>
          </div>

          {/* Right: Screenplay Dialogue Player */}
          <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#070b12] p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono text-[11px] font-semibold">
                    {activeScene.act}
                  </span>
                  <h3 className="text-base font-bold text-white">{activeScene.title}</h3>
                </div>
                <span className="text-xs text-slate-400 font-mono">{activeScene.location}</span>
              </div>

              {/* Scene Tabs */}
              <div className="flex items-center gap-2 pt-1 overflow-x-auto">
                {SCRIPT_SCENES.map((scene) => (
                  <button
                    key={scene.id}
                    onClick={() => setActiveSceneId(scene.id)}
                    className={`px-3 py-1 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                      activeSceneId === scene.id
                        ? 'bg-slate-800 text-cyan-300 border border-cyan-500/40'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    {scene.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Script Dialogue Lines */}
            <div className="space-y-3 max-h-[220px] overflow-y-auto pr-2 divide-y divide-slate-800/60">
              {activeScene.lines.map((line, idx) => {
                const isAngel = line.role === 'angel';
                const isDaemon = line.role === 'daemon';
                const isNarrator = line.role === 'narrator';
                return (
                  <div key={idx} className="pt-2.5 first:pt-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      {isAngel && <span className="text-amber-300 font-semibold font-mono">✦ {line.speaker}</span>}
                      {isDaemon && <span className="text-rose-400 font-semibold font-mono">⚡ {line.speaker}</span>}
                      {isNarrator && <span className="text-slate-500 italic text-[11px] font-mono">[{line.speaker}]</span>}
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${
                        isNarrator ? 'text-slate-400 italic' : isAngel ? 'text-slate-200' : 'text-slate-300'
                      }`}
                    >
                      {line.text}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400 font-mono">
              <span>Characters: {activeScene.characters.join(' · ')}</span>
              <span className="text-emerald-400">Offline-Ready PWA</span>
            </div>
          </div>
        </div>

        {/* PWA Manifest Spec Drawer */}
        {showManifest && (
          <div className="p-4 rounded-xl border border-slate-800 bg-[#070b12] space-y-2 text-xs font-mono">
            <div className="flex items-center justify-between text-slate-300">
              <span className="font-semibold text-cyan-400">angles-and-daemons.webmanifest</span>
              <span className="text-slate-500">Standalone PWA · Zero Analytics</span>
            </div>
            <pre className="p-3 rounded bg-[#05080e] border border-slate-800/70 text-slate-300 overflow-x-auto text-[11px]">
{`{
  "name": "Angles and Daemons: Sovereign Comedy PWA",
  "short_name": "Angles&Daemons",
  "description": "Interactive WebGL comedy and narrative PWA from Fluid Motion TV",
  "start_url": "/angles-and-daemons",
  "display": "standalone",
  "background_color": "#070b12",
  "theme_color": "#070b12",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}`}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
