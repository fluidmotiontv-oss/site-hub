import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ClipboardCheck, Clock, Compass, Music, ShoppingBag, Terminal, Waves } from 'lucide-react';
import FlowTouch3DScene from './components/FlowTouch3DScene';
import Clock36Observatory from './components/Clock36Observatory';
import AudioDeck from './components/AudioDeck';
import StorefrontLedger from './components/StorefrontLedger';
import RepoManController from './components/RepoManController';
import SecretaryBotAudit from './components/SecretaryBotAudit';
import { getActiveSolarState } from './utils/temporalEngine';

type SectionTab = 'hub' | 'flowtouch' | 'temporal' | 'store' | 'audio' | 'repoman' | 'secretary';

const NAV_ITEMS: { id: SectionTab; label: string }[] = [
  { id: 'hub', label: 'Master Hub' },
  { id: 'flowtouch', label: 'FlowTouch 3D' },
  { id: 'temporal', label: '36-Clock' },
  { id: 'store', label: 'Publications' },
  { id: 'audio', label: 'Audio Deck' },
  { id: 'repoman', label: 'RepoMan' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<SectionTab>('hub');
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const solarState = useMemo(() => getActiveSolarState(now), [now]);

  return (
    <div className="min-h-screen bg-[#070b12] text-slate-100 flex flex-col">
      {/* Three-Zone Single-Row Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-[#070b12]/95">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            onClick={() => setActiveTab('hub')}
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2.5"
          >
            <Compass className="w-5 h-5 text-cyan-400" />
            <span>Fluid Motion TV</span>
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 overflow-x-auto">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                    isActive
                      ? 'text-cyan-300 border-cyan-400'
                      : 'text-slate-400 border-transparent hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              onClick={() => setActiveTab('secretary')}
              className={`px-4 py-2 rounded-lg font-semibold text-xs whitespace-nowrap shrink-0 transition-colors ${
                activeTab === 'secretary'
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
              }`}
            >
              SecretaryBot Check
            </button>
          </div>
        </div>

        {/* Mobile Navigation Strip */}
        <div className="md:hidden border-t border-slate-800/80 px-4 py-2 flex items-center gap-3 overflow-x-auto">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`text-xs font-medium whitespace-nowrap shrink-0 px-2.5 py-1 rounded ${
                activeTab === item.id ? 'bg-slate-800 text-cyan-300' : 'text-slate-400'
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
                  West Coast, New Zealand · Tauranganui (Tono Beach) · Dragon 9 & D9Enigma
                </p>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white max-w-2xl">
                  Sovereign Master Hub & Coastal 3D Constellation
                </h1>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                  Unified operations center coordinating the 3×3 web constellation, real-time 36-clock solar synchronization from{' '}
                  <code className="font-mono text-cyan-300">fluidmotiontv-oss/36clock</code>, FlowTouch 3D surf showcase, and local-first SHA-256 publishing.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    onClick={() => setActiveTab('flowtouch')}
                    className="px-5 py-2.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-sm flex items-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <Waves className="w-4 h-4" /> Open FlowTouch 3D
                  </button>
                  <button
                    onClick={() => setActiveTab('temporal')}
                    className="px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 font-medium text-sm flex items-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <Clock className="w-4 h-4 text-cyan-400" /> Inspect 36-Clock Array
                  </button>
                </div>
              </div>

              {/* Live Solar & Hub Summary */}
              <div className="lg:col-span-4 rounded-xl border border-slate-800 bg-[#070b12] p-5 space-y-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Current Harmonic Slot</span>
                  <span className="font-mono text-emerald-400">36clock Synced</span>
                </div>
                <div>
                  <div className="text-xl font-bold text-white">{solarState.activeBlock.label}</div>
                  <div className="font-mono text-xs text-cyan-300 mt-1 tabular-nums">
                    {solarState.activeBlock.startLabel}–{solarState.activeBlock.endLabel} · {solarState.degree}°{' '}
                    {solarState.minuteDegree}′ · {solarState.activeStation}
                  </div>
                </div>
                <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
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
            </section>

            {/* 3x3 Web Constellation Portals */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold text-white">The 3×3 Web Constellation</h2>
                <span className="text-xs text-slate-400">Zero-tracking local-first portals</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Storefront & Coastal 3D</span>
                      <a
                        href="https://fluidmotiontv.site"
                        target="_blank"
                        rel="noreferrer"
                        className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
                      >
                        Visit <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <h3 className="text-lg font-semibold text-white">fluidmotiontv.site</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      Coastal WebGL surf & bodyboard showroom with the Kombucha station, 432 Hz deck, and Dr. Agonine digital publications.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('flowtouch')}
                    className="text-left text-xs font-medium text-cyan-400 hover:text-cyan-300 pt-3 border-t border-slate-800"
                  >
                    Launch FlowTouch 3D Showroom →
                  </button>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Tech Sanctuary & Wireframe Lab</span>
                      <a
                        href="https://fluidmotiontv.tech"
                        target="_blank"
                        rel="noreferrer"
                        className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
                      >
                        Visit <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <h3 className="text-lg font-semibold text-white">fluidmotiontv.tech</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      Twilight coastal glass observatory for shader wireframe inspection, antiX Linux SysVinit orchestration, and mesh topology.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('repoman')}
                    className="text-left text-xs font-medium text-cyan-400 hover:text-cyan-300 pt-3 border-t border-slate-800"
                  >
                    Open RepoMan & Nodes →
                  </button>
                </div>

                <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Observatory & Sovereign Ledger</span>
                      <a
                        href="https://dragon9.online"
                        target="_blank"
                        rel="noreferrer"
                        className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1"
                      >
                        Visit <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                    <h3 className="text-lg font-semibold text-white">dragon9.online</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">
                      Toroidal Earth observatory with the 36-Clock Harmonic Array centered at 12 and Deniro 9 SHA-256 ledger minting.
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveTab('store')}
                    className="text-left text-xs font-medium text-cyan-400 hover:text-cyan-300 pt-3 border-t border-slate-800"
                  >
                    Open Storefront & Ledger →
                  </button>
                </div>
              </div>
            </section>

            {/* Quick-Launch Subsystems */}
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <button
                onClick={() => setActiveTab('temporal')}
                className="p-5 rounded-xl border border-slate-800 bg-[#0b111c] hover:border-cyan-500/40 text-left space-y-2 transition-colors"
              >
                <Clock className="w-5 h-5 text-cyan-400" />
                <div className="font-semibold text-white text-sm">36-Clock Array</div>
                <p className="text-xs text-slate-400">26×54m solar hours & 36clock repo sync</p>
              </button>

              <button
                onClick={() => setActiveTab('store')}
                className="p-5 rounded-xl border border-slate-800 bg-[#0b111c] hover:border-cyan-500/40 text-left space-y-2 transition-colors"
              >
                <ShoppingBag className="w-5 h-5 text-emerald-400" />
                <div className="font-semibold text-white text-sm">Harmonic Storefront</div>
                <p className="text-xs text-slate-400">Publications & D9 SHA-256 ledger</p>
              </button>

              <button
                onClick={() => setActiveTab('audio')}
                className="p-5 rounded-xl border border-slate-800 bg-[#0b111c] hover:border-cyan-500/40 text-left space-y-2 transition-colors"
              >
                <Music className="w-5 h-5 text-cyan-400" />
                <div className="font-semibold text-white text-sm">432 Hz Audio Deck</div>
                <p className="text-xs text-slate-400">Local MP3s & Pythagorean synthesis</p>
              </button>

              <button
                onClick={() => setActiveTab('repoman')}
                className="p-5 rounded-xl border border-slate-800 bg-[#0b111c] hover:border-cyan-500/40 text-left space-y-2 transition-colors"
              >
                <Terminal className="w-5 h-5 text-amber-300" />
                <div className="font-semibold text-white text-sm">RepoMan Controller</div>
                <p className="text-xs text-slate-400">GitHub audit, SysVinit & GEMINI.md</p>
              </button>

              <button
                onClick={() => setActiveTab('secretary')}
                className="p-5 rounded-xl border border-slate-800 bg-[#0b111c] hover:border-cyan-500/40 text-left space-y-2 transition-colors"
              >
                <ClipboardCheck className="w-5 h-5 text-emerald-400" />
                <div className="font-semibold text-white text-sm">SecretaryBot Audit</div>
                <p className="text-xs text-slate-400">27 agents, 22 modules & concept check</p>
              </button>
            </section>
          </div>
        )}

        {activeTab === 'flowtouch' && <FlowTouch3DScene />}
        {activeTab === 'temporal' && <Clock36Observatory />}
        {activeTab === 'store' && <StorefrontLedger />}
        {activeTab === 'audio' && <AudioDeck />}
        {activeTab === 'repoman' && <RepoManController />}
        {activeTab === 'secretary' && <SecretaryBotAudit onNavigate={(tab) => setActiveTab(tab)} />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/80 bg-[#070b12] py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Fluid Motion TV & Dragon 9 · West Coast, New Zealand / Tauranganui (Tono Beach)</span>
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
          </div>
        </div>
      </footer>
    </div>
  );
}
