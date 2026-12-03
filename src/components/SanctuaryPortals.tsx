import React, { useRef, useState } from 'react';
import { Compass, ExternalLink, Maximize2, Minimize2, RotateCw } from 'lucide-react';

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
  const frameWrapRef = useRef<HTMLDivElement | null>(null);

  const activePortal = SANCTUARY_PORTALS.find((p) => p.id === activeId) ?? SANCTUARY_PORTALS[0];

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
    </div>
  );
}
