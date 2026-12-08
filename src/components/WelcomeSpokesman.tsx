import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Compass,
  MicOff,
  Play,
  Radio,
  Sparkles,
  Square,
  UserCheck,
  Volume2,
  Waves,
} from 'lucide-react';
import type { WorkspaceTarget } from './SecretaryBotAudit';

interface WelcomeSpokesmanProps {
  onNavigate: (tab: WorkspaceTarget) => void;
  activeResolutionLabel: string;
}

type PersonaId = 'tim' | 'agonine' | 'grandma' | 'dragon9';

interface SpokesmanPersona {
  id: PersonaId;
  name: string;
  title: string;
  domain: string;
  accentColor: string;
  ringHex: number;
  pitch: number;
  rate: number;
  defaultScript: string;
}

const SPOKESPERSON_PERSONAS: SpokesmanPersona[] = [
  {
    id: 'tim',
    name: 'Tim Doing',
    title: 'Sovereign Architect · West Coast, NZ',
    domain: 'Tauranganui (Tono Beach / Pee Dub)',
    accentColor: '#22d3ee',
    ringHex: 0x22d3ee,
    pitch: 0.96,
    rate: 0.98,
    defaultScript:
      'Kia ora and welcome to the 3 by 3 Sovereign Storefront from Tauranganui on the West Coast of New Zealand. Every portal across fluidmotiontv.site, fluidmotiontv.tech, and dragon9.online runs local-first with zero cloud telemetry, linking coastal craftsmanship, 432 Hz acoustics, and the 26-hour Dragon 9 temporal array.',
  },
  {
    id: 'agonine',
    name: 'Dr. Agonine',
    title: 'Author · The Fluid Motion of the Future',
    domain: 'fluidmotiontv.site',
    accentColor: '#34d399',
    ringHex: 0x34d399,
    pitch: 0.9,
    rate: 0.94,
    defaultScript:
      'Greetings, navigator. Spatial software should feel like clear Tasman water over sculpted timber—calm, legible, and self-contained. Explore our digital publications in harmonic multiples of 3 and 9, or inspect the hydrodynamic board layers inside FlowTouch 3D.',
  },
  {
    id: 'grandma',
    name: 'Grandma · Agent #2',
    title: 'SecretaryBot Operations Lead',
    domain: 'unified-studio (27-Agent Roster)',
    accentColor: '#fbbf24',
    ringHex: 0xfbbf24,
    pitch: 1.05,
    rate: 0.96,
    defaultScript:
      'All 27 ecosystem agents and 22 D9Enigma studio modules are accounted for. RepoMan secret safeguards are active across dragon9, dragon9top, and Termux nodes, and Viva La Resolution keeps every spatial sanctuary crisp without systemd overhead.',
  },
  {
    id: 'dragon9',
    name: 'Dragon 9 Chronicler',
    title: '36-Clock Celestial Timekeeper',
    domain: 'dragon9.online',
    accentColor: '#38bdf8',
    ringHex: 0x38bdf8,
    pitch: 0.92,
    rate: 0.95,
    defaultScript:
      'Our 1,440-minute solar day turns cleanly around center 12: twenty-six operational intervals of 54 minutes beginning at 00:09, anchored by the dual 18-minute Midday and Midnight Apex intervals.',
  },
];

const QUICK_SCRIPTS = [
  {
    id: 'welcome-3x3',
    label: '3×3 Sovereign Tour',
    text: 'Welcome aboard Fluid Motion TV. Start at the Beachfront Showcase on fluidmotiontv.site, switch into the Twilight Spatial Lab on fluidmotiontv.tech, or check the live 36-Clock ring inside dragon9.online.',
  },
  {
    id: 'harmonic-pricing',
    label: '3×9 Publishing Ledger',
    text: 'Our digital library features exclusively finished publications—never raw operational scripts—priced strictly in harmonic multiples of 3 and 9 from 3 to 5,400 New Zealand Dollars via fluidmotion.tv@gmail.com.',
  },
  {
    id: 'hardware-sovereignty',
    label: 'antiX & Termux Fleet',
    text: 'Running natively across our dragon9 Quadro P620 workstation, dragon9top laptop, and Termux mobile endpoints with SysVinit and WireGuard split-horizon DNS.',
  },
];

function playHarmonicCue(freqHz: 432 | 528) {
  if (typeof window === 'undefined') return;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqHz, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.75);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.8);
    osc.onended = () => {
      void ctx.close();
    };
  } catch {
    // Ignore autoplay restriction errors
  }
}

export default function WelcomeSpokesman({ onNavigate, activeResolutionLabel }: WelcomeSpokesmanProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [personaId, setPersonaId] = useState<PersonaId>('tim');
  const [scriptText, setScriptText] = useState<string>(SPOKESPERSON_PERSONAS[0].defaultScript);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechSupported] = useState(() => typeof window !== 'undefined' && 'speechSynthesis' in window);
  const [cueOnSpeak, setCueOnSpeak] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const isSpeakingRef = useRef(false);
  const activeColorRef = useRef<number>(SPOKESPERSON_PERSONAS[0].ringHex);

  const activePersona = useMemo(
    () => SPOKESPERSON_PERSONAS.find((p) => p.id === personaId) ?? SPOKESPERSON_PERSONAS[0],
    [personaId]
  );

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    activeColorRef.current = activePersona.ringHex;
  }, [activePersona.ringHex]);

  // Procedural Three.js Geometric Spokesman Beacon & Orbital Rings
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const glCtx = renderer.getContext();
    const dbgInfo = glCtx.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbgInfo ? String(glCtx.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(rendererStr);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x050911, 1);
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050911, 0.055);

    const camera = new THREE.PerspectiveCamera(42, container.clientWidth / container.clientHeight, 0.1, 80);
    camera.position.set(0, 1.45, 5.2);
    camera.lookAt(0, 0.35, 0);

    const ambient = new THREE.AmbientLight(0x94a3b8, 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0x22d3ee, 1.9);
    keyLight.position.set(4, 5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xfbbf24, 1.1);
    rimLight.position.set(-4, 2, -3);
    scene.add(rimLight);

    // Coastal horizon grid pedestal
    const grid = new THREE.GridHelper(14, 24, 0x1e293b, 0x0f172a);
    grid.position.y = -1.25;
    scene.add(grid);

    const avatarGroup = new THREE.Group();
    scene.add(avatarGroup);

    // Sculpted Geometric Bust / Visor Crest
    const torsoGeo = new THREE.CylinderGeometry(0.42, 0.68, 0.92, 8);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.65,
      roughness: 0.3,
    });
    const torso = new THREE.Mesh(torsoGeo, bodyMat);
    torso.position.y = -0.58;
    avatarGroup.add(torso);

    const headGeo = new THREE.OctahedronGeometry(0.54, 1);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0x162235,
      metalness: 0.55,
      roughness: 0.25,
      flatShading: true,
    });
    const head = new THREE.Mesh(headGeo, headMat);
    head.position.y = 0.42;
    avatarGroup.add(head);

    // Luminous Harmonic Visor Band
    const visorGeo = new THREE.TorusGeometry(0.46, 0.045, 10, 32);
    const visorMat = new THREE.MeshStandardMaterial({
      color: activeColorRef.current,
      emissive: activeColorRef.current,
      emissiveIntensity: 0.85,
      roughness: 0.15,
    });
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.y = 0.44;
    visor.rotation.x = Math.PI / 2.15;
    avatarGroup.add(visor);

    // 3 Sovereign Resonance Rings (representing 3x3 domains)
    const ringGeo1 = new THREE.TorusGeometry(1.18, 0.018, 8, 64);
    const ringGeo2 = new THREE.TorusGeometry(1.48, 0.015, 8, 64);
    const ringMat1 = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.55 });
    const ringMat2 = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.42 });

    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.position.y = 0.35;
    ring1.rotation.x = 0.45;
    avatarGroup.add(ring1);

    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.position.y = 0.35;
    ring2.rotation.y = 0.7;
    ring2.rotation.x = -0.35;
    avatarGroup.add(ring2);

    // 9 Harmonic Satellite Nodes
    const nodeGeo = new THREE.SphereGeometry(0.055, 12, 12);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const nodeGroup = new THREE.Group();
    nodeGroup.position.y = 0.35;
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2;
      const mesh = new THREE.Mesh(nodeGeo, nodeMat);
      mesh.position.set(Math.cos(angle) * 1.75, Math.sin(angle * 2) * 0.18, Math.sin(angle) * 1.75);
      nodeGroup.add(mesh);
    }
    avatarGroup.add(nodeGroup);

    const resizeObserver = new ResizeObserver(() => {
      if (!renderer || !container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const startMs = performance.now();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = (performance.now() - startMs) * 0.001;
      const speaking = isSpeakingRef.current;
      const pulse = speaking ? 1 + Math.sin(t * 9) * 0.1 : 1 + Math.sin(t * 2) * 0.02;

      visorMat.color.setHex(activeColorRef.current);
      visorMat.emissive.setHex(activeColorRef.current);
      visorMat.emissiveIntensity = speaking ? 1.1 + Math.sin(t * 10) * 0.4 : 0.75;
      ringMat1.color.setHex(activeColorRef.current);

      head.rotation.y = Math.sin(t * 0.6) * 0.25;
      head.position.y = 0.42 + Math.sin(t * 1.6) * 0.04;
      visor.scale.setScalar(pulse);
      ring1.rotation.z = t * (speaking ? 0.9 : 0.28);
      ring2.rotation.z = -t * (speaking ? 0.65 : 0.2);
      nodeGroup.rotation.y = t * (speaking ? 0.55 : 0.18);

      renderer?.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer?.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer?.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      torsoGeo.dispose();
      bodyMat.dispose();
      headGeo.dispose();
      headMat.dispose();
      visorGeo.dispose();
      visorMat.dispose();
      ringGeo1.dispose();
      ringGeo2.dispose();
      ringMat1.dispose();
      ringMat2.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      renderer?.dispose();
      if (renderer?.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Stop speech cleanly on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSelectPersona = (persona: SpokesmanPersona) => {
    stopSpeaking();
    setPersonaId(persona.id);
    setScriptText(persona.defaultScript);
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const handleSpeak = () => {
    const trimmed = scriptText.trim();
    if (!trimmed) return;

    if (cueOnSpeak) {
      playHarmonicCue(432);
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(trimmed);
        utter.pitch = activePersona.pitch;
        utter.rate = activePersona.rate;
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);
        setIsSpeaking(true);
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Fallback visual teleprompter pulse if blocked
      }
    }

    setIsSpeaking(true);
    setTimeout(() => setIsSpeaking(false), 3800);
  };

  return (
    <div className="space-y-6">
      {/* Sovereign Welcome Banner */}
      <section className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-medium" style={{ color: activePersona.accentColor }}>
            <UserCheck className="w-4 h-4 shrink-0" />
            <span>Sovereign Welcome & 3D Spokesman Utility · West Coast, New Zealand</span>
          </div>
          <h2 className="text-2xl font-bold text-white">Welcome to the 3×3 Fluid Motion TV Constellation</h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Guided spatial orientation across <code className="font-mono text-cyan-300">fluidmotiontv.site</code>,{' '}
            <code className="font-mono text-cyan-300">fluidmotiontv.tech</code>, and{' '}
            <code className="font-mono text-cyan-300">dragon9.online</code>. Output profile:{' '}
            <span className="font-mono text-emerald-400">{activeResolutionLabel}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('sanctuaries')}
            className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Launch 3D Sanctuaries</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('resolution')}
            className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>Viva La Resolution</span>
          </button>
        </div>
      </section>

      {/* Main Split: 3D Avatar Stage + Spokesman Script Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Procedural 3D Avatar Stage */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#050911] overflow-hidden flex flex-col">
          <div className="relative h-[380px] w-full">
            <div ref={mountRef} className="w-full h-full" />
            {contextLost && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#050911] text-xs text-slate-300 font-mono">
                WebGL context paused — restoring harmonic avatar...
              </div>
            )}
          </div>

          <div className="p-4 border-t border-slate-800 bg-[#0b111c] flex items-center justify-between gap-3 text-xs">
            <div className="min-w-0">
              <div className="font-semibold text-white truncate">{activePersona.name}</div>
              <div className="text-slate-400 truncate">{activePersona.title}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1 text-slate-400" title="Microphone Capture Permanently Disabled">
                <MicOff className="w-3.5 h-3.5" /> Mic Off
              </span>
              <span style={{ color: activePersona.accentColor }}>
                {isSpeaking ? 'Transmitting' : 'Standby'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Persona Selector & Teleprompter Console */}
        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-5">
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-400">Select Spokesman Persona</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SPOKESPERSON_PERSONAS.map((persona) => {
                const selected = persona.id === personaId;
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => handleSelectPersona(persona)}
                    className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-slate-800/90 border-cyan-400/70'
                        : 'bg-[#070b12] border-slate-800 hover:border-slate-700'
                    }`}
                    style={selected ? { borderColor: persona.accentColor } : undefined}
                  >
                    <div className="text-xs font-semibold text-white truncate">{persona.name}</div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">{persona.domain}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-300">Spokesman Teleprompter Script</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_SCRIPTS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setScriptText(preset.text);
                    }}
                    className="px-2 py-1 rounded bg-[#070b12] border border-slate-800 hover:border-slate-600 text-[11px] text-slate-300 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              value={scriptText}
              onChange={(e) => setScriptText(e.target.value)}
              rows={5}
              className="w-full p-3.5 rounded-lg bg-[#070b12] border border-slate-800 text-sm text-slate-100 leading-relaxed focus:outline-none focus:border-cyan-500 resize-y"
              placeholder="Enter welcome briefing or sanctuary announcement..."
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <div className="flex items-center gap-2">
              {!isSpeaking ? (
                <button
                  type="button"
                  onClick={handleSpeak}
                  className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>{speechSupported ? 'Speak Briefing' : 'Animate Teleprompter'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Stop Spokesman</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => playHarmonicCue(528)}
                className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>528 Hz Bell</span>
              </button>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={cueOnSpeak}
                onChange={(e) => setCueOnSpeak(e.target.checked)}
                className="accent-cyan-400 w-3.5 h-3.5"
              />
              <span>432 Hz intro cue (zero drone)</span>
            </label>
          </div>
        </div>
      </div>

      {/* Onboarding Quick Launch Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
        <button
          type="button"
          onClick={() => onNavigate('flowtouch')}
          className="p-5 rounded-xl border border-slate-800 bg-[#0b111c] hover:border-cyan-500/40 text-left space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-cyan-400 font-semibold">
            <Waves className="w-4 h-4" />
            <span>1. Tour FlowTouch 3D Foyer</span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            Inspect the custom hydrofoil, bodyboard, surfboard, and Kombucha fermentation easter egg.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('audio')}
          className="p-5 rounded-xl border border-slate-800 bg-[#0b111c] hover:border-emerald-500/40 text-left space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-emerald-400 font-semibold">
            <Radio className="w-4 h-4" />
            <span>2. Tune D9 Radio (432 / 528 Hz)</span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            Play Raw Power, Dawn&apos;s tracks, or local repository MP3s with zero background drone.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('store')}
          className="p-5 rounded-xl border border-slate-800 bg-[#0b111c] hover:border-amber-500/40 text-left space-y-2 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-amber-400 font-semibold">
            <Sparkles className="w-4 h-4" />
            <span>3. Explore Harmonic Library</span>
          </div>
          <p className="text-slate-400 leading-relaxed">
            Browse finished Dr. Agonine & Hydroponic 33 digital publications ($3–$5,400 NZD).
          </p>
        </button>
      </section>
    </div>
  );
}
