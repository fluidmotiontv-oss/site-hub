import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Clock,
  Compass,
  Globe,
  Leaf,
  Monitor,
  Network,
  Radio,
  ShoppingBag,
  Sliders,
  Sparkles,
  UserCheck,
  Waves,
} from 'lucide-react';
import FlowTouch3DScene from './components/FlowTouch3DScene';
import Clock36Observatory from './components/Clock36Observatory';
import AudioDeck from './components/AudioDeck';
import StorefrontLedger from './components/StorefrontLedger';
import RepoManController from './components/RepoManController';
import SecretaryBotAudit from './components/SecretaryBotAudit';
import AnglesAndDaemonsPWA from './components/AnglesAndDaemonsPWA';
import PeaceToTheWorldRemix from './components/PeaceToTheWorldRemix';
import SovereignMeshStack from './components/SovereignMeshStack';
import SanctuaryPortals, { SanctuaryId } from './components/SanctuaryPortals';
import VivaLaResolution from './components/VivaLaResolution';
import WelcomeSpokesman from './components/WelcomeSpokesman';
import { getActiveSolarState } from './utils/temporalEngine';
import {
  DisplayOutputSettings,
  applyDisplaySettingsToDom,
  cycleResolutionMode,
  getResolutionMeta,
  getThemeMeta,
  loadDisplaySettings,
  saveDisplaySettings,
} from './utils/displaySettings';

type SectionTab =
  | 'hub'
  | 'welcome'
  | 'sanctuaries'
  | 'resolution'
  | 'flowtouch'
  | 'temporal'
  | 'store'
  | 'audio'
  | 'peaceremix'
  | 'angles'
  | 'mesh'
  | 'repoman'
  | 'secretary';

const NAV_ITEMS: { id: SectionTab; label: string }[] = [
  { id: 'hub', label: 'Matrix' },
  { id: 'welcome', label: 'Welcome' },
  { id: 'sanctuaries', label: '3D Portals' },
  { id: 'resolution', label: 'Resolution' },
  { id: 'flowtouch', label: 'FlowTouch' },
  { id: 'temporal', label: '36-Clock' },
  { id: 'store', label: 'Publications' },
  { id: 'audio', label: 'D9 Radio' },
  { id: 'peaceremix', label: 'Remix' },
  { id: 'angles', label: 'Angles' },
  { id: 'mesh', label: 'Mesh' },
  { id: 'repoman', label: 'RepoMan' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<SectionTab>('hub');
  const [selectedPortal, setSelectedPortal] = useState<SanctuaryId>('site');
  const [now, setNow] = useState<Date>(() => new Date());
  const [displaySettings, setDisplaySettings] = useState<DisplayOutputSettings>(() => loadDisplaySettings());

  const openSanctuary = (portal: SanctuaryId) => {
    setSelectedPortal(portal);
    setActiveTab('sanctuaries');
  };

  useEffect(() => {
    applyDisplaySettingsToDom(displaySettings);
    saveDisplaySettings(displaySettings);
  }, [displaySettings]);

  const activeResMeta = useMemo(() => getResolutionMeta(displaySettings.mode), [displaySettings.mode]);
  const activeThemeMeta = useMemo(() => getThemeMeta(displaySettings.theme), [displaySettings.theme]);

  const handleCycleDisplayMode = () => {
    setDisplaySettings((prev) => ({
      ...prev,
      mode: cycleResolutionMode(prev.mode),
    }));
  };

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const solarState = useMemo(() => getActiveSolarState(now), [now]);

  return (
    <div
      className="min-h-screen text-slate-100 flex flex-col font-sans transition-colors"
      style={{ backgroundColor: activeThemeMeta.bgHex }}
    >
      {/* Three-Zone Single-Row Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-800/90" style={{ backgroundColor: activeThemeMeta.bgHex }}>
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            onClick={() => setActiveTab('hub')}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer"
          >
            <Compass className="w-5 h-5" style={{ color: activeThemeMeta.accentHex }} />
            <span>Fluid Motion TV</span>
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-3.5 overflow-x-auto">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-white font-semibold'
                      : 'text-slate-400 border-transparent hover:text-white'
                  }`}
                  style={
                    isActive
                      ? { borderBottomColor: activeThemeMeta.accentHex, color: activeThemeMeta.accentHex }
                      : undefined
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Quick Display Mode Toggle + SecretaryBot CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCycleDisplayMode}
              onDoubleClick={() => setActiveTab('resolution')}
              title={`Toggle Display Output Mode (${activeResMeta.label} · Click to cycle, or open Resolution tab)`}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-mono text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Monitor className="w-3.5 h-3.5" style={{ color: activeThemeMeta.accentHex }} />
              <span>{activeResMeta.shortLabel}</span>
            </button>

            <button
              onClick={() => setActiveTab('secretary')}
              className={`px-3.5 py-2 rounded-lg font-semibold text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'secretary'
                  ? 'bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
              }`}
              style={activeTab !== 'secretary' ? { backgroundColor: activeThemeMeta.accentHex } : undefined}
            >
              SecretaryBot Check
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Navigation Strip */}
        <div className="lg:hidden border-t border-slate-800/80 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`text-xs font-medium whitespace-nowrap shrink-0 px-2.5 py-1 rounded transition-colors ${
                activeTab === item.id ? 'bg-slate-800 text-cyan-300 font-semibold' : 'text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        {activeTab === 'hub' && (
          <div className="space-y-10">
            {/* Hero Workspace Overview */}
            <section className="rounded-xl border border-slate-800 bg-[#0b111c] p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-4">
                <p className="text-xs font-medium text-cyan-400">
                  West Coast, New Zealand · Tauranganui (Tono Beach / Pee Dub) · 27-Agent Autonomous Ecosystem
                </p>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white max-w-2xl">
                  3×3 Sovereign Storefront & Autonomous Suite
                </h1>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                  Coordinating the 9 sovereign pillars across <code className="font-mono text-cyan-300">fluidmotiontv.tech</code>,{' '}
                  <code className="font-mono text-cyan-300">fluidmotiontv.site</code>,{' '}
                  <code className="font-mono text-cyan-300">dragon9.online</code>, and{' '}
                  <code className="font-mono text-cyan-300">fluidmotiontv-oss.github.io</code>. Zero corporate cloud telemetry on antiX Linux & Termux.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    onClick={() => openSanctuary('site')}
                    className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
                    style={{ backgroundColor: activeThemeMeta.accentHex }}
                  >
                    <Compass className="w-4 h-4" /> Enter 3D Sanctuaries
                  </button>
                  <button
                    onClick={() => setActiveTab('welcome')}
                    className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-medium text-sm flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4 text-emerald-400" /> Welcome &amp; Spokesman
                  </button>
                  <button
                    onClick={() => setActiveTab('resolution')}
                    className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-medium text-sm flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <Monitor className="w-4 h-4 text-cyan-400" /> Viva La Resolution
                  </button>
                  <button
                    onClick={() => setActiveTab('store')}
                    className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-medium text-sm flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4 text-amber-400" /> Sovereign Publications
                  </button>
                </div>
              </div>

              {/* Live Solar & Constellation Node Readout */}
              <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#070b12] p-5 space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Current Solar Interval</span>
                  <span className="font-mono text-emerald-400">1,440m Validated</span>
                </div>
                <div>
                  <div className="text-xl font-bold text-white">{solarState.activeBlock.label}</div>
                  <div className="font-mono text-xs text-cyan-300 mt-1 tabular-nums">
                    {solarState.activeBlock.startLabel}–{solarState.activeBlock.endLabel} · {solarState.degree}°{' '}
                    {solarState.minuteDegree}′ · {solarState.activeStation}
                  </div>
                </div>
                <div className="pt-3 border-t border-slate-800 space-y-2 text-xs text-slate-400">
                  <div className="flex items-center justify-between">
                    <span>Hardware Cluster</span>
                    <span className="font-mono text-slate-200">dragon9 · dragon9top · termux</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>GitHub Pages Hub</span>
                    <a
                      href="https://fluidmotiontv-oss.github.io/"
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-cyan-400 hover:underline inline-flex items-center gap-1"
                    >
                      fluidmotiontv-oss.github.io <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </section>

            {/* The 3×3 Sovereign Matrix: 9 Core Pillars */}
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-2xl font-bold text-white">The 3×3 Sovereign Matrix (9 Pillars)</h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Unified architecture spanning eBooks, 3D spatial engines, acoustic remixers, narrative comedy, and mesh ISP
                  </p>
                </div>
                <span className="text-xs font-mono text-cyan-400">9 Sovereign Pillars Active</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Pillar 1: The Fluid Motion of the Future */}
                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition-colors">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono text-cyan-400 font-semibold">Pillar 01 · Spatial eBook</span>
                      <span className="text-slate-500 font-mono">fluidmotiontv.site</span>
                    </div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>The Fluid Motion of the Future</span>
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Authored by <strong className="text-slate-200">Dr. Agonine</strong>. Core architectural treatise on spatial UI principles, hydro-kinetic craft design, and zero-tracking digital sanctuaries.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('store')}
                    className="text-left text-xs font-medium text-cyan-400 hover:text-cyan-300 pt-3 border-t border-slate-800 flex items-center justify-between"
                  >
                    <span>Read Monograph & Harmonic Tiers</span>
                    <span>→</span>
                  </button>
                </div>

                {/* Pillar 2: Distinguished Thoughts */}
                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition-colors">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono text-cyan-400 font-semibold">Pillar 02 · Philosophical Reader</span>
                      <span className="text-slate-500 font-mono">fluidmotiontv.site</span>
                    </div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Distinguished Thoughts</span>
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Authored by <strong className="text-slate-200">Dr. Agonine</strong>. Independent essays, philosophical frameworks, cognitive sovereignty, and harmonic wave mechanics.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('store')}
                    className="text-left text-xs font-medium text-emerald-400 hover:text-emerald-300 pt-3 border-t border-slate-800 flex items-center justify-between"
                  >
                    <span>Read Essays & D9 Ledger</span>
                    <span>→</span>
                  </button>
                </div>

                {/* Pillar 3: Dragon 9 Temporal Clock Guide */}
                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition-colors">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono text-cyan-400 font-semibold">Pillar 03 · Celestial Clock</span>
                      <span className="text-slate-500 font-mono">dragon9.online</span>
                    </div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Dragon 9 Temporal Clock Guide</span>
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      36 clocks centered at 12, dividing the 1,440-minute day into 26 operational hours of 54 minutes (starting 00:09) + two 18-minute Apex windows (Cathie constants).
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('temporal')}
                    className="text-left text-xs font-medium text-amber-400 hover:text-amber-300 pt-3 border-t border-slate-800 flex items-center justify-between"
                  >
                    <span>Open 36-Clock Observatory</span>
                    <span>→</span>
                  </button>
                </div>

                {/* Pillar 4: Hydroponic 33 */}
                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition-colors">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono text-cyan-400 font-semibold">Pillar 04 · Botanical Science</span>
                      <span className="text-slate-500 font-mono">fluidmotiontv.site</span>
                    </div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Leaf className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Hydroponic 33</span>
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Botanical and localized agricultural guides covering closed-loop mineral cultivation, coastal rainwater buffering, and harmonic photoperiod timing.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('store')}
                    className="text-left text-xs font-medium text-emerald-400 hover:text-emerald-300 pt-3 border-t border-slate-800 flex items-center justify-between"
                  >
                    <span>Inspect Botanical Protocols</span>
                    <span>→</span>
                  </button>
                </div>

                {/* Pillar 5: FlowTouch 3D Interactive Foyer */}
                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition-colors">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono text-cyan-400 font-semibold">Pillar 05 · Spatial Foyer</span>
                      <span className="text-slate-500 font-mono">fluidmotiontv.site / .tech</span>
                    </div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Waves className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>FlowTouch 3D Interactive Foyer</span>
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Interactive WebGL spatial showroom featuring the surfboard, bodyboard, and hydrofoil models, exploded-layer physics, and the preserved Kombucha easter egg.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('flowtouch')}
                    className="text-left text-xs font-medium text-cyan-400 hover:text-cyan-300 pt-3 border-t border-slate-800 flex items-center justify-between"
                  >
                    <span>Launch 3D Coastal Showroom</span>
                    <span>→</span>
                  </button>
                </div>

                {/* Pillar 6: D9 Radio & Audio Decks */}
                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition-colors">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono text-cyan-400 font-semibold">Pillar 06 · Acoustic Decks</span>
                      <span className="text-slate-500 font-mono">dragon9.online</span>
                    </div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Radio className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>D9 Radio & Audio Decks</span>
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      432 Hz Pythagorean & 528 Hz carrier-tuned modular synthesizer, featuring Raw Power by Raw Proof, Dawn's tracks, and local repository MP3s (drone disabled).
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('audio')}
                    className="text-left text-xs font-medium text-cyan-400 hover:text-cyan-300 pt-3 border-t border-slate-800 flex items-center justify-between"
                  >
                    <span>Open D9 Synthesizer Deck</span>
                    <span>→</span>
                  </button>
                </div>

                {/* Pillar 7: Angles and Daemons */}
                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition-colors">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono text-cyan-400 font-semibold">Pillar 07 · Narrative Comedy PWA</span>
                      <span className="text-slate-500 font-mono">fluidmotiontv.tech</span>
                    </div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>Angles and Daemons</span>
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Interactive WebGL comedy and satirical narrative PWA: Angelic cryptographic purity meets West Coast antiX Linux realities, thermal throttling, and Kombucha incidents.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('angles')}
                    className="text-left text-xs font-medium text-amber-400 hover:text-amber-300 pt-3 border-t border-slate-800 flex items-center justify-between"
                  >
                    <span>Launch 3D Comedy PWA</span>
                    <span>→</span>
                  </button>
                </div>

                {/* Pillar 8: Peace to the World Remix Suite */}
                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition-colors">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono text-cyan-400 font-semibold">Pillar 08 · Modular Remixer</span>
                      <span className="text-slate-500 font-mono">fluidmotiontv.site</span>
                    </div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Sliders className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>Peace to the World Remix Suite</span>
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Modular song remix PWA seeded from Valemma Wright and Cameron Barclay's soulful performance. 5 multi-track stems, volume/pan sliders, and SHA-256 mix recipe exports.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('peaceremix')}
                    className="text-left text-xs font-medium text-cyan-400 hover:text-cyan-300 pt-3 border-t border-slate-800 flex items-center justify-between"
                  >
                    <span>Launch 5-Stem Remixer</span>
                    <span>→</span>
                  </button>
                </div>

                {/* Pillar 9: Sovereign ISP & Mesh Networking Stack */}
                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 flex flex-col justify-between gap-4 hover:border-cyan-500/40 transition-colors">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-mono text-cyan-400 font-semibold">Pillar 09 · Mesh ISP & DNS</span>
                      <span className="text-slate-500 font-mono">fluidmotiontv.tech</span>
                    </div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Network className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Sovereign ISP & Mesh Stack</span>
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      WireGuard, dnsmasq, Caddy, and Cloudflare Tunnel zero-inbound mesh routing across dragon9 (Quadro P620), dragon9top (laptop), and Termux mobile edge.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('mesh')}
                    className="text-left text-xs font-medium text-emerald-400 hover:text-emerald-300 pt-3 border-t border-slate-800 flex items-center justify-between"
                  >
                    <span>Inspect Mesh Topology</span>
                    <span>→</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Sovereign Domain Constellation Links */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-cyan-400" />
                  <span>The 3×3 Domain Constellation Portals</span>
                </h3>
                <span className="text-xs text-slate-400">Zero-tracking local-first portals</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-semibold text-slate-200">fluidmotiontv.site</span>
                      <a
                        href="https://fluidmotiontv.site"
                        target="_blank"
                        rel="noreferrer"
                        className="text-cyan-400 hover:underline inline-flex items-center gap-1"
                      >
                        Domain <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Beachfront Storefront & Showcase. Houses FlowTouch 3D showroom, Kombucha easter egg, 432 Hz audio deck, and Dr. Agonine publications.
                    </p>
                  </div>
                  <button
                    onClick={() => openSanctuary('site')}
                    className="text-left text-xs font-medium text-cyan-400 hover:text-cyan-300 pt-3 border-t border-slate-800 flex items-center justify-between cursor-pointer"
                  >
                    <span>Open Beachfront 3D Sanctuary</span>
                    <span>→</span>
                  </button>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-semibold text-slate-200">fluidmotiontv.tech</span>
                      <a
                        href="https://fluidmotiontv.tech"
                        target="_blank"
                        rel="noreferrer"
                        className="text-cyan-400 hover:underline inline-flex items-center gap-1"
                      >
                        Domain <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Tech Sanctuary & Wireframe Lab. Houses Angles and Daemons comedy PWA, Sovereign ISP mesh configuration, and antiX SysVinit orchestration.
                    </p>
                  </div>
                  <button
                    onClick={() => openSanctuary('tech')}
                    className="text-left text-xs font-medium text-emerald-400 hover:text-emerald-300 pt-3 border-t border-slate-800 flex items-center justify-between cursor-pointer"
                  >
                    <span>Open Tech Sanctuary 3D Lab</span>
                    <span>→</span>
                  </button>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span className="font-semibold text-slate-200">dragon9.online</span>
                      <a
                        href="https://dragon9.online"
                        target="_blank"
                        rel="noreferrer"
                        className="text-cyan-400 hover:underline inline-flex items-center gap-1"
                      >
                        Domain <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      Celestial Observatory & Sovereign Ledger Hub. Houses the 36-Clock Harmonic Array centered at 12 and Deniro 9 SHA-256 ledger minting.
                    </p>
                  </div>
                  <button
                    onClick={() => openSanctuary('dragon9')}
                    className="text-left text-xs font-medium text-amber-400 hover:text-amber-300 pt-3 border-t border-slate-800 flex items-center justify-between cursor-pointer"
                  >
                    <span>Open Dragon 9 3D Observatory</span>
                    <span>→</span>
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* View Switcher for the Specific Pillars & Subsystems */}
        {activeTab === 'welcome' && (
          <WelcomeSpokesman
            onNavigate={(tab) => setActiveTab(tab)}
            activeResolutionLabel={`${activeResMeta.label} (${activeThemeMeta.name})`}
          />
        )}
        {activeTab === 'sanctuaries' && <SanctuaryPortals key={selectedPortal} initialPortal={selectedPortal} />}
        {activeTab === 'resolution' && (
          <VivaLaResolution settings={displaySettings} onUpdate={setDisplaySettings} />
        )}
        {activeTab === 'flowtouch' && <FlowTouch3DScene />}
        {activeTab === 'temporal' && <Clock36Observatory />}
        {activeTab === 'store' && <StorefrontLedger />}
        {activeTab === 'audio' && <AudioDeck />}
        {activeTab === 'peaceremix' && <PeaceToTheWorldRemix />}
        {activeTab === 'angles' && <AnglesAndDaemonsPWA />}
        {activeTab === 'mesh' && <SovereignMeshStack />}
        {activeTab === 'repoman' && <RepoManController />}
        {activeTab === 'secretary' && <SecretaryBotAudit onNavigate={(tab) => setActiveTab(tab)} />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/80 bg-[#070b12] py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Fluid Motion TV & Dragon 9 · West Coast, New Zealand / Tauranganui (Tono Beach / Pee Dub)</span>
          <div className="flex items-center gap-4">
            <a href="https://fluidmotiontv.site" target="_blank" rel="noreferrer" className="hover:text-slate-300">
              fluidmotiontv.site
            </a>
            <a href="https://fluidmotiontv.tech" target="_blank" rel="noreferrer" className="hover:text-slate-300">
              fluidmotiontv.tech
            </a>
            <a href="https://dragon9.online" target="_blank" rel="noreferrer" className="hover:text-slate-300">
              dragon9.online
            </a>
            <a href="https://fluidmotiontv-oss.github.io/" target="_blank" rel="noreferrer" className="hover:text-slate-300">
              GitHub Pages Hub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
