import React, { useEffect, useRef, useState } from 'react';
import { Check, Code2, Compass, Copy, Download, ExternalLink, Maximize2, Minimize2, RotateCw, X } from 'lucide-react';
import { sha256Hex } from '../utils/temporalEngine';

export type SanctuaryId = 'site' | 'tech' | 'dragon9';

export interface SanctuarySpec {
  id: SanctuaryId;
  domain: string;
  title: string;
  subtitle: string;
  srcPath: string;
  waypoints: string[];
  easterEggNote: string;
  highlights: string;
}

export const SANCTUARY_PORTALS: SanctuarySpec[] = [
  {
    id: 'site',
    domain: 'fluidmotiontv.site',
    title: 'Beachfront Storefront & FlowTouch 3D Showroom',
    subtitle: 'West Coast, New Zealand · Tauranganui (Tono Beach) Coastal Boardwalk',
    srcPath: '/assets/aistudio/fluid_motion_tv_3d_storefront_ee1698ca.html',
    waypoints: ['1. Foyer', '2. Beachfront', '3. FlowTouch Surf', '4. Fluid Motion TV', '5. Publications'],
    easterEggNote: 'Hidden on the boardwalk timber bench nook (left of the promenade)',
    highlights: 'Sculpted 3D bodyboards, 432 Hz wave sculpture, 3D book pedestals & PayPal checkout (fluidmotion.tv@gmail.com)',
  },
  {
    id: 'tech',
    domain: 'fluidmotiontv.tech',
    title: 'Coastal Tech Sanctuary & Spatial Engine Lab',
    subtitle: 'Octagonal Dark-Slate Observatory overlooking the Twilight Tasman Sea',
    srcPath: '/assets/aistudio/fluid_motion_tv_tech_sanctuary_eef10f40.html',
    waypoints: ['1. Overview', '2. FlowTouch Lab', '3. Dragon 9 Core', '4. Mesh & Nodes', '5. Beachfront Portal'],
    easterEggNote: 'Amber Kombucha bottle resting on the left studio console table',
    highlights: 'Wireframe lattice toggle, 26-hour central knot, 9-node mesh constellation & Sovereign Editions drawer',
  },
  {
    id: 'dragon9',
    domain: 'dragon9.online',
    title: 'Dragon 9 Sovereign Temporal & Harmonic Sanctuary',
    subtitle: '36-Clock Harmonic Array · Toroidal Earth · Deniro 9 Constellation',
    srcPath: '/assets/aistudio/dragon_9_sovereign_temporal_harmonic_sanctuary_55eaa9fb.html',
    waypoints: ['1. 36-Clock Array', '2. Toroidal Earth', '3. Deniro 9 Nexus', '4. Tri-Portal Bridge'],
    easterEggNote: '432 Hz Celestial Brew pedestal near the northern observation railing',
    highlights: 'Live NZT Dragon 9 chronometer (26×54m + dual 18m Apex), Bruce Cathie 3×9 knot & SHA-256 ledger crystal',
  },
];

interface SanctuaryPortalsProps {
  initialPortal?: SanctuaryId;
}

export default function SanctuaryPortals({ initialPortal = 'site' }: SanctuaryPortalsProps) {
  const [activeId, setActiveId] = useState<SanctuaryId>(initialPortal);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportPortalId, setExportPortalId] = useState<SanctuaryId>(initialPortal);
  const [exportSource, setExportSource] = useState('');
  const [exportChecksum, setExportChecksum] = useState('');
  const [exportLoading, setExportLoading] = useState(false);
  const [exportError, setExportError] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const frameWrapRef = useRef<HTMLDivElement | null>(null);

  const activePortal = SANCTUARY_PORTALS.find((p) => p.id === activeId) ?? SANCTUARY_PORTALS[0];
  const exportPortal = SANCTUARY_PORTALS.find((p) => p.id === exportPortalId) ?? activePortal;

  useEffect(() => {
    if (!exportOpen) return;
    let cancelled = false;
    const loadSource = async () => {
      setExportLoading(true);
      setExportError('');
      try {
        const res = await fetch(exportPortal.srcPath, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const html = await res.text();
        const digest = await sha256Hex(html);
        if (!cancelled) {
          setExportSource(html);
          setExportChecksum(digest);
        }
      } catch (err) {
        if (!cancelled) {
          setExportError(err instanceof Error ? err.message : 'Unable to load sanctuary HTML source');
          setExportSource('');
          setExportChecksum('');
        }
      } finally {
        if (!cancelled) setExportLoading(false);
      }
    };
    void loadSource();
    return () => {
      cancelled = true;
    };
  }, [exportOpen, exportPortal.srcPath]);

  const handleOpenExport = () => {
    setExportPortalId(activeId);
    setCopiedCode(false);
    setExportOpen(true);
  };

  const handleCopyExport = async () => {
    if (!exportSource) return;
    try {
      await navigator.clipboard.writeText(exportSource);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  const handleDownloadExport = () => {
    if (!exportSource) return;
    const blob = new Blob([exportSource], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exportPortal.domain}.index.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleToggleExpand = async () => {
    const el = frameWrapRef.current;
    if (!isExpanded) {
      setIsExpanded(true);
      if (el && el.requestFullscreen) {
        try {
          await el.requestFullscreen();
        } catch {
          // Fixed overlay expansion remains active if native fullscreen is restricted in iframe
        }
      }
    } else {
      setIsExpanded(false);
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // Ignore exit errors
        }
      }
    }
  };

  const exportLines = exportSource ? exportSource.split('\n').length : 0;
  const exportKb = exportSource ? (new TextEncoder().encode(exportSource).length / 1024).toFixed(1) : '0.0';

  return (
    <div className="space-y-5">
      {/* Portal Switcher & Controls Bar */}
      <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-xs text-cyan-400 font-medium">
            <Compass className="w-4 h-4 shrink-0" />
            <span>3×3 WebGL Sanctuary Portals</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-300">{activePortal.domain}</span>
          </div>
          <h2 className="text-xl font-semibold text-white truncate">{activePortal.title}</h2>
          <p className="text-xs text-slate-400 truncate">{activePortal.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
            {SANCTUARY_PORTALS.map((portal) => {
              const selected = portal.id === activeId;
              return (
                <button
                  key={portal.id}
                  type="button"
                  onClick={() => setActiveId(portal.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {portal.domain}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            title="Reload Sanctuary Scene"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Reload</span>
          </button>

          <button
            type="button"
            onClick={handleOpenExport}
            className="px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/40 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Export Code</span>
          </button>

          <button
            type="button"
            onClick={handleToggleExpand}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{isExpanded ? 'Exit Theater' : 'Theater View'}</span>
          </button>

          <a
            href={activePortal.srcPath}
            target="_blank"
            rel="noreferrer"
            className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>Open Standalone</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Live Embedded Standalone Sanctuary Viewport */}
      <div
        ref={frameWrapRef}
        className={
          isExpanded
            ? 'fixed inset-0 z-50 bg-[#030712] flex flex-col'
            : 'rounded-xl border border-slate-800 bg-[#030712] overflow-hidden relative'
        }
      >
        {isExpanded && (
          <div className="px-4 py-2.5 border-b border-slate-800 bg-[#070b12] flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-300 font-mono truncate">
              <span className="text-cyan-400 font-semibold">{activePortal.domain}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{activePortal.title}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {SANCTUARY_PORTALS.map((portal) => (
                <button
                  key={portal.id}
                  type="button"
                  onClick={() => setActiveId(portal.id)}
                  className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap cursor-pointer ${
                    portal.id === activeId
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {portal.domain}
                </button>
              ))}
              <button
                type="button"
                onClick={handleToggleExpand}
                className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                <span>Exit</span>
              </button>
            </div>
          </div>
        )}

        <iframe
          key={`${activePortal.id}-${reloadNonce}`}
          src={activePortal.srcPath}
          title={activePortal.title}
          className={isExpanded ? 'w-full flex-1 border-0 bg-[#030712]' : 'w-full h-[74vh] min-h-[560px] border-0 bg-[#030712] block'}
          allow="autoplay; fullscreen"
        />
      </div>

      {/* Quiet Guide Footer Below Canvas (Never Covers HUD) */}
      <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-5 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
        <div className="space-y-1">
          <div className="text-slate-400 font-medium">Scene Waypoints</div>
          <div className="text-slate-200 font-mono">{activePortal.waypoints.join(' · ')}</div>
        </div>
        <div className="space-y-1">
          <div className="text-slate-400 font-medium">Interactive Highlights</div>
          <div className="text-slate-200">{activePortal.highlights}</div>
        </div>
        <div className="space-y-1">
          <div className="text-slate-400 font-medium">Kombucha Easter Egg Location</div>
          <div className="text-amber-300">{activePortal.easterEggNote}</div>
        </div>
      </div>

      {/* Standalone 3D Sanctuary Code Exporter Modal */}
      {exportOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl rounded-xl border border-slate-700 bg-[#0b111c] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-5 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
                  <Code2 className="w-4 h-4 shrink-0" />
                  <span>Standalone 3D Sanctuary Source Export</span>
                </div>
                <h3 className="text-base font-semibold text-white truncate">{exportPortal.title}</h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
                  {SANCTUARY_PORTALS.map((portal) => (
                    <button
                      key={portal.id}
                      type="button"
                      onClick={() => {
                        setExportPortalId(portal.id);
                        setCopiedCode(false);
                      }}
                      className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap cursor-pointer ${
                        portal.id === exportPortalId
                          ? 'bg-emerald-500 text-slate-950 font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {portal.domain}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setExportOpen(false)}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
                  aria-label="Close code export dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Source Stats & Actions Bar */}
            <div className="px-5 py-3 border-b border-slate-800 bg-[#070b12] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-4 text-slate-400 font-mono tabular-nums">
                <span>File: <strong className="text-slate-200">{exportPortal.domain}.index.html</strong></span>
                <span>Size: <strong className="text-cyan-300">{exportKb} KB</strong></span>
                <span>Lines: <strong className="text-slate-200">{exportLines}</strong></span>
                {exportChecksum && (
                  <span title={exportChecksum}>
                    SHA-256: <strong className="text-emerald-400">{exportChecksum.slice(0, 12)}…</strong>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyExport}
                  disabled={!exportSource || exportLoading}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 border border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? 'Copied HTML' : 'Copy Code'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadExport}
                  disabled={!exportSource || exportLoading}
                  className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .html</span>
                </button>
              </div>
            </div>

            {/* Code Preview Pane */}
            <div className="flex-1 overflow-auto bg-[#04070e] p-4">
              {exportLoading && (
                <div className="py-12 text-center text-xs font-mono text-slate-400">
                  Loading standalone WebGL HTML bundle for {exportPortal.domain}...
                </div>
              )}
              {exportError && !exportLoading && (
                <div className="py-8 text-center text-xs font-mono text-amber-300">
                  Failed to fetch {exportPortal.srcPath}: {exportError}
                </div>
              )}
              {!exportLoading && !exportError && exportSource && (
                <pre className="text-[11px] font-mono text-slate-300 leading-relaxed whitespace-pre-wrap break-all">
                  {exportSource}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
