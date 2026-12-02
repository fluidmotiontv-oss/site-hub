import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Clock, ExternalLink, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  build36ClockArray,
  buildSolarSchedule,
  DEFAULT_36CLOCK_CONFIG,
  fetchAndParse36ClockConfig,
  getActiveSolarState,
  Remote36ClockConfig,
  Repo36ClockSync,
} from '../utils/temporalEngine';

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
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

export default function Clock36Observatory() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());
  const [clockConfig, setClockConfig] = useState<Remote36ClockConfig>(DEFAULT_36CLOCK_CONFIG);
  const [repoSync, setRepoSync] = useState<Repo36ClockSync | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [scheduleFilter, setScheduleFilter] = useState<'all' | 'morning' | 'evening' | 'apex'>('all');

  const solarSchedule = useMemo(() => buildSolarSchedule(clockConfig), [clockConfig]);
  const clockNodes = useMemo(() => build36ClockArray(clockConfig), [clockConfig]);
  const solarState = useMemo(
    () => getActiveSolarState(now, clockConfig, solarSchedule),
    [now, clockConfig, solarSchedule]
  );
  const activeClockRef = useRef(solarState.activeClockIndex);

  useEffect(() => {
    activeClockRef.current = solarState.activeClockIndex;
  }, [solarState.activeClockIndex]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const handleSync = async () => {
    setSyncing(true);
    const { config, sync } = await fetchAndParse36ClockConfig();
    setClockConfig(config);
    setRepoSync(sync);
    setSyncing(false);
  };

  useEffect(() => {
    handleSync();
  }, []);

  // Three.js Toroidal Earth & 36-Clock Celestial Ring
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 540;
    const height = container.clientHeight || 380;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070b12');
    scene.fog = new THREE.FogExp2('#070b12', 0.035);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 5.2, 6.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight('#38bdf8', '#090d16', 0.9);
    scene.add(hemi);
    const dir = new THREE.DirectionalLight('#f8fafc', 1.5);
    dir.position.set(4, 6, 4);
    scene.add(dir);

    // Earth Core + Harmonic Wireframe Grid
    const earthGroup = new THREE.Group();
    const earthCore = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 32, 32),
      new THREE.MeshStandardMaterial({
        color: '#0c4a6e',
        roughness: 0.45,
        metalness: 0.35,
      })
    );
    const earthWire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.18, 2),
      new THREE.MeshBasicMaterial({
        color: '#22d3ee',
        wireframe: true,
        transparent: true,
        opacity: 0.32,
      })
    );
    earthGroup.add(earthCore, earthWire);
    scene.add(earthGroup);

    // Toroidal Field
    const torusGeo = new THREE.TorusGeometry(2.05, 0.52, 20, 72);
    torusGeo.rotateX(Math.PI / 2);
    const torusMat = new THREE.MeshBasicMaterial({
      color: '#10b981',
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    });
    const torusField = new THREE.Mesh(torusGeo, torusMat);
    scene.add(torusField);

    // 36-Clock Instanced Ring centered at 12 (angle = 0 at -Z top)
    const beaconGeo = new THREE.BoxGeometry(0.16, 0.28, 0.16);
    const beaconMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.3,
      metalness: 0.6,
    });
    const beacons = new THREE.InstancedMesh(beaconGeo, beaconMat, 36);
    const radius = 3.15;

    for (let i = 0; i < 36; i++) {
      const angle = (i / 36) * Math.PI * 2;
      // Centered at 12 (-Z axis) moving clockwise
      const x = Math.sin(angle) * radius;
      const z = -Math.cos(angle) * radius;
      _pos.set(x, 0, z);
      _quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -angle);
      const isApex = i === 0 || i === 18;
      _scale.set(1, isApex ? 1.65 : 1.0, 1);
      _mat4.compose(_pos, _quat, _scale);
      beacons.setMatrixAt(i, _mat4);
      beacons.setColorAt(i, _color.set(isApex ? '#f59e0b' : '#1e293b'));
    }
    beacons.instanceMatrix.needsUpdate = true;
    if (beacons.instanceColor) beacons.instanceColor.needsUpdate = true;
    beacons.computeBoundingSphere();
    scene.add(beacons);

    // Dial Perimeter Ring
    const dialRing = new THREE.Mesh(
      new THREE.RingGeometry(3.12, 3.18, 72),
      new THREE.MeshBasicMaterial({ color: '#06b6d4', side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    dialRing.rotation.x = -Math.PI / 2;
    dialRing.position.y = -0.14;
    scene.add(dialRing);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 12;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(280, entry.contentRect.width);
        const h = Math.max(280, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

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

    let lastHighlighted = -1;
    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      earthGroup.rotation.y += delta * 0.22;
      torusField.rotation.y -= delta * 0.12;

      const activeIdx = activeClockRef.current;
      if (activeIdx !== lastHighlighted) {
        for (let i = 0; i < 36; i++) {
          const isApex = i === 0 || i === 18;
          if (i === activeIdx) {
            _color.set('#22d3ee');
          } else if (isApex) {
            _color.set('#f59e0b');
          } else if (i % 3 === 0) {
            _color.set('#10b981');
          } else {
            _color.set('#334155');
          }
          beacons.setColorAt(i, _color);
        }
        if (beacons.instanceColor) beacons.instanceColor.needsUpdate = true;
        lastHighlighted = activeIdx;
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
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const filteredSchedule = useMemo(() => {
    const halfBoundary = clockConfig.cycleHours;
    if (scheduleFilter === 'morning') {
      return solarSchedule.filter((b) => b.type === 'operational' && b.index <= halfBoundary);
    }
    if (scheduleFilter === 'evening') {
      return solarSchedule.filter((b) => b.type === 'operational' && b.index > halfBoundary + 1);
    }
    if (scheduleFilter === 'apex') return solarSchedule.filter((b) => b.type === 'apex');
    return solarSchedule;
  }, [scheduleFilter, solarSchedule, clockConfig.cycleHours]);

  const remMin = Math.floor(solarState.remainingSeconds / 60);
  const remSec = solarState.remainingSeconds % 60;

  return (
    <div className="space-y-8">
      {/* Top 2-Column Observatory Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Toroidal Earth & 36-Clock 3D Ring */}
        <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0b111c] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Toroidal Observatory & 36-Clock Ring</h2>
              <p className="text-xs text-slate-400">
                Centered at 12 · Active node #{solarState.activeClockIndex + 1} · Drag to inspect celestial ring
              </p>
            </div>
            <span className="font-mono text-xs text-cyan-400 tabular-nums whitespace-nowrap">
              {now.toLocaleTimeString()}
            </span>
          </div>
          <div ref={mountRef} className="w-full h-[380px] cursor-grab active:cursor-grabbing" />
        </div>

        {/* Right: Active Solar State & 36clock Repo Sync */}
        <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0b111c] p-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-cyan-400">Active Harmonic Interval</span>
              <span className="font-mono text-xs text-slate-400">1,440m Solar Day</span>
            </div>

            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-2xl font-bold text-white">{solarState.activeBlock.label}</h3>
                <span className="font-mono text-lg font-semibold text-emerald-400 tabular-nums">
                  -{String(remMin).padStart(2, '0')}:{String(remSec).padStart(2, '0')}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                Window {solarState.activeBlock.startLabel}–{solarState.activeBlock.endLabel} ·{' '}
                {solarState.activeBlock.durationMinutes} min · {solarState.degree}° {solarState.minuteDegree}′ · {solarState.activeStation}
              </p>
            </div>

            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-cyan-400 transition-all duration-500"
                style={{ width: `${Math.round(solarState.progress * 100)}%` }}
              />
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-800 text-xs">
              <div>
                <div className="text-slate-400">Operational</div>
                <div className="font-mono font-semibold text-white mt-0.5 tabular-nums">
                  {clockConfig.dragonDayHours} × {clockConfig.dragonHourMinutes} min
                </div>
              </div>
              <div>
                <div className="text-slate-400">Apex Windows</div>
                <div className="font-mono font-semibold text-amber-300 mt-0.5 tabular-nums">
                  2 × {clockConfig.apexMinutes} min
                </div>
              </div>
              <div>
                <div className="text-slate-400">Arc (1°={clockConfig.degreeMinutes}m)</div>
                <div className="font-mono font-semibold text-cyan-300 mt-0.5 tabular-nums">
                  {solarState.degree}° {solarState.minuteDegree}′
                </div>
              </div>
            </div>
          </div>

          {/* 36clock Repository Sync Panel */}
          <div className="pt-5 border-t border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>36clock Repository Sync</span>
              </div>
              <button
                onClick={handleSync}
                disabled={syncing}
                className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                {syncing ? 'Syncing' : 'Sync 36clock'}
              </button>
            </div>

            {repoSync && (
              <div className="space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between text-slate-300">
                  <span className="truncate">{repoSync.repoFullName} ({repoSync.defaultBranch})</span>
                  <a
                    href={repoSync.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-cyan-400 hover:underline inline-flex items-center gap-1 shrink-0"
                  >
                    GitHub <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="text-slate-400">
                  Commit: <span className="text-slate-200">{repoSync.lastCommitSha}</span> ·{' '}
                  <span className={repoSync.mode === 'live-github' ? 'text-emerald-400' : 'text-amber-300'}>
                    {repoSync.mode === 'live-github' ? 'Live GitHub API' : 'Local Verified Anchor'}
                  </span>
                </div>
                <div className="text-slate-400">
                  {clockConfig.totalStandardMinutes.toLocaleString()}-Min Day Logic:{' '}
                  <span className={clockConfig.dayTotalValidated ? 'text-emerald-400' : 'text-amber-300'}>
                    {clockConfig.dayTotalValidated ? 'Validated' : 'Normalized'} (
                    {clockConfig.dragonDayHours * clockConfig.dragonHourMinutes} + {clockConfig.apexMinutes * 2} ={' '}
                    {clockConfig.totalStandardMinutes}m)
                  </span>
                </div>
                <div className="text-slate-400 truncate" title={repoSync.payloadHashSha256}>
                  SHA-256: <span className="text-cyan-300">{repoSync.payloadHashSha256.slice(0, 28)}…</span>
                </div>
                {repoSync.files.length > 0 && (
                  <div className="text-slate-500 truncate">
                    Files: {repoSync.files.map((f) => f.name).join(' · ')}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 36-Clock Harmonic Array Grid (Centered at 12) */}
      <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold text-white">36-Clock Harmonic Dial Sectors</h3>
            <p className="text-xs text-slate-400">
              36 ten-degree sectors centered at 12 Apex · Bruce Cathie harmonic constants aligned to solar time
            </p>
          </div>
          <span className="text-xs font-mono text-cyan-400">
            Active Sector: #{solarState.activeClockIndex + 1} / 36
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-9 gap-2.5">
          {clockNodes.map((node, idx) => {
            const isCurrent = idx === solarState.activeClockIndex;
            const isApex = node.phaseType === 'apex';
            return (
              <div
                key={node.id}
                className={`p-3 rounded-lg border text-center transition-colors ${
                  isCurrent
                    ? 'bg-cyan-500/15 border-cyan-400 text-white'
                    : isApex
                    ? 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                    : 'bg-slate-900/60 border-slate-800 text-slate-300'
                }`}
              >
                <div className="font-mono text-[11px] text-slate-400">
                  {node.angleDeg}° · {node.dialPositionLabel}
                </div>
                <div className="text-xs font-medium text-white truncate mt-0.5">{node.stationName}</div>
                <div className="font-mono text-xs font-semibold mt-0.5 tabular-nums">{node.timeWindow}</div>
                <div className="font-mono text-[11px] text-cyan-400/90 mt-0.5">
                  C={node.cathieConstant}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 26 Operational Hours + 2 Apex Periods Schedule Table */}
      <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-cyan-400" />
            <h3 className="text-lg font-semibold text-white">26 × 54m Solar Schedule & Dual 18m Apex</h3>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
            {(
              [
                { id: 'all', label: 'All (28)' },
                { id: 'morning', label: 'Morning (13)' },
                { id: 'evening', label: 'Evening (13)' },
                { id: 'apex', label: 'Apex (2)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setScheduleFilter(tab.id)}
                className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  scheduleFilter === tab.id
                    ? 'bg-slate-800 text-cyan-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Interval</th>
                <th className="py-2.5 pr-4 font-medium">Type</th>
                <th className="py-2.5 pr-4 font-medium">Window</th>
                <th className="py-2.5 pr-4 font-medium text-right">Duration</th>
                <th className="py-2.5 font-medium text-right">Harmonic</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredSchedule.map((block) => {
                const isActive = block.index === solarState.activeBlock.index;
                return (
                  <tr
                    key={block.index}
                    className={isActive ? 'bg-cyan-500/10 text-white' : 'text-slate-300'}
                  >
                    <td className="py-2 pr-4 font-semibold">
                      {block.label} {isActive ? '· Active' : ''}
                    </td>
                    <td className="py-2 pr-4">
                      <span className={block.type === 'apex' ? 'text-amber-300' : 'text-emerald-400'}>
                        {block.type === 'apex' ? 'Apex Reset' : 'Operational'}
                      </span>
                    </td>
                    <td className="py-2 pr-4 tabular-nums">
                      {block.startLabel} – {block.endLabel}
                    </td>
                    <td className="py-2 pr-4 text-right tabular-nums">{block.durationMinutes} min</td>
                    <td className="py-2 text-right tabular-nums text-cyan-300">{block.harmonicHz} Hz</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
