import React, { useEffect, useRef, useState } from 'react';
import { Download, Music, Pause, Play, RotateCcw, Sliders, Volume2, VolumeX } from 'lucide-react';
import { sha256Hex } from '../utils/temporalEngine';

interface StemTrack {
  id: string;
  name: string;
  role: string;
  baseFreq: number;
  harmonicFreq: number;
  waveform: 'sine' | 'triangle' | 'sawtooth';
  volume: number; // 0..1
  pan: number; // -1..1
  muted: boolean;
  solo: boolean;
}

const DEFAULT_STEMS: StemTrack[] = [
  {
    id: 'vocal-lead',
    name: 'Lead Vocal (Cameron Barclay)',
    role: 'Acoustic Soul & Melodic Core',
    baseFreq: 432,
    harmonicFreq: 648,
    waveform: 'triangle',
    volume: 0.85,
    pan: 0,
    muted: false,
    solo: false,
  },
  {
    id: 'vocal-choir',
    name: 'Harmonic Choir (Sovereign Chorus)',
    role: 'Pythagorean Thirds & Fifths',
    baseFreq: 540,
    harmonicFreq: 810,
    waveform: 'sine',
    volume: 0.65,
    pan: -0.35,
    muted: false,
    solo: false,
  },
  {
    id: 'cello-acoustic',
    name: 'Coastal Cello & Warm Strings',
    role: 'Deep 216 Hz Pythagorean Acoustic Substrate',
    baseFreq: 216,
    harmonicFreq: 324,
    waveform: 'triangle',
    volume: 0.7,
    pan: 0.35,
    muted: false,
    solo: false,
  },
  {
    id: 'ocean-surf',
    name: 'Tono Beach Surf Ambient',
    role: 'West Coast Tasman Sea Shoreline Resonance',
    baseFreq: 144,
    harmonicFreq: 288,
    waveform: 'sine',
    volume: 0.5,
    pan: 0,
    muted: false,
    solo: false,
  },
  {
    id: 'carrier-bass',
    name: '528 Hz Transformation Bass',
    role: 'Solfeggio Harmonic Root Carrier',
    baseFreq: 132, // 528 / 4
    harmonicFreq: 264,
    waveform: 'sine',
    volume: 0.6,
    pan: 0,
    muted: false,
    solo: false,
  },
];

const PRESETS: { name: string; desc: string; stemVolumes: Record<string, number> }[] = [
  {
    name: 'Tono Beach Acoustic',
    desc: 'Intimate vocal, acoustic strings, and gentle coastal ambient.',
    stemVolumes: { 'vocal-lead': 0.9, 'vocal-choir': 0.3, 'cello-acoustic': 0.8, 'ocean-surf': 0.65, 'carrier-bass': 0.35 },
  },
  {
    name: 'Celestial Choir Anthem',
    desc: 'Elevated multi-part choir with Pythagorean carrier harmonics.',
    stemVolumes: { 'vocal-lead': 0.7, 'vocal-choir': 0.95, 'cello-acoustic': 0.6, 'ocean-surf': 0.3, 'carrier-bass': 0.7 },
  },
  {
    name: 'West Coast Surf Isolation',
    desc: 'Tasman Sea ocean waves and deep acoustic cello foundations.',
    stemVolumes: { 'vocal-lead': 0.4, 'vocal-choir': 0.2, 'cello-acoustic': 0.85, 'ocean-surf': 0.95, 'carrier-bass': 0.5 },
  },
  {
    name: 'Full Harmonic Master',
    desc: 'Balanced 5-track sovereign arrangement at 432 Hz.',
    stemVolumes: { 'vocal-lead': 0.85, 'vocal-choir': 0.65, 'cello-acoustic': 0.7, 'ocean-surf': 0.5, 'carrier-bass': 0.6 },
  },
];

export default function PeaceToTheWorldRemix() {
  const [stems, setStems] = useState<StemTrack[]>(DEFAULT_STEMS);
  const [isPlaying, setIsPlaying] = useState(false);
  const [masterVolume, setMasterVolume] = useState(0.75);
  const [tuningStandard, setTuningStandard] = useState<'432hz' | '528hz'>('432hz');
  const [remixHash, setRemixHash] = useState<string>('');
  const [exportedStatus, setExportedStatus] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const stemNodesRef = useRef<
    Map<string, { osc: OscillatorNode; osc2: OscillatorNode; gain: GainNode; pan: StereoPannerNode }>
  >(new Map());
  const rafRef = useRef<number>(0);

  // Compute live hash of the current remix mix
  useEffect(() => {
    const updateHash = async () => {
      const payload = JSON.stringify({
        tuning: tuningStandard,
        master: masterVolume,
        stems: stems.map((s) => ({ id: s.id, vol: s.volume, pan: s.pan, muted: s.muted, solo: s.solo })),
      });
      const hash = await sha256Hex(payload);
      setRemixHash(hash);
    };
    updateHash();
  }, [stems, masterVolume, tuningStandard]);

  const stopAudio = () => {
    stemNodesRef.current.forEach(({ osc, osc2, gain }) => {
      try {
        osc.stop();
        osc.disconnect();
        osc2.stop();
        osc2.disconnect();
        gain.disconnect();
      } catch {
        // already stopped
      }
    });
    stemNodesRef.current.clear();
    setIsPlaying(false);
  };

  const ensureAudioGraph = () => {
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(masterVolume * 0.35, ctx.currentTime);
      masterGain.connect(analyser);
      analyser.connect(ctx.destination);

      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      masterGainRef.current = masterGain;
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  };

  const startRemixPlayback = () => {
    stopAudio();
    ensureAudioGraph();

    const ctx = audioCtxRef.current!;
    const masterGain = masterGainRef.current!;
    const hasSolo = stems.some((s) => s.solo);
    const tuningRatio = tuningStandard === '528hz' ? 528 / 432 : 1.0;

    stems.forEach((stem) => {
      const isAudible = hasSolo ? stem.solo : !stem.muted;
      const effectiveVol = isAudible ? stem.volume : 0.0001;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      const panner = ctx.createStereoPanner();

      osc1.type = stem.waveform;
      osc1.frequency.setValueAtTime(stem.baseFreq * tuningRatio, ctx.currentTime);

      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(stem.harmonicFreq * tuningRatio, ctx.currentTime);

      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, effectiveVol * 0.18), ctx.currentTime + 0.1);

      panner.pan.setValueAtTime(stem.pan, ctx.currentTime);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(panner);
      panner.connect(masterGain);

      osc1.start();
      osc2.start();

      stemNodesRef.current.set(stem.id, { osc: osc1, osc2: osc2, gain, pan: panner });
    });

    setIsPlaying(true);
  };

  // Sync real-time stem changes to existing audio graph
  useEffect(() => {
    if (!isPlaying || !audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    const hasSolo = stems.some((s) => s.solo);

    stems.forEach((stem) => {
      const nodes = stemNodesRef.current.get(stem.id);
      if (nodes) {
        const isAudible = hasSolo ? stem.solo : !stem.muted;
        const targetVol = isAudible ? stem.volume * 0.18 : 0.0001;
        nodes.gain.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.05);
        nodes.pan.pan.setTargetAtTime(stem.pan, ctx.currentTime, 0.05);
      }
    });
  }, [stems, isPlaying]);

  // Master Volume sync
  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        masterVolume * 0.35,
        audioCtxRef.current.currentTime,
        0.05
      );
    }
  }, [masterVolume]);

  const updateStem = (id: string, updates: Partial<StemTrack>) => {
    setStems((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  };

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    setStems((prev) =>
      prev.map((s) => ({
        ...s,
        volume: preset.stemVolumes[s.id] ?? s.volume,
        muted: false,
        solo: false,
      }))
    );
  };

  const exportRemixRecipe = () => {
    const payload = {
      song: 'Peace to the World',
      composition: 'Valemma Wright',
      vocals: 'Cameron Barclay',
      tuning: tuningStandard,
      masterVolume,
      stems: stems.map((s) => ({
        id: s.id,
        name: s.name,
        volume: s.volume,
        pan: s.pan,
        muted: s.muted,
        solo: s.solo,
      })),
      sha256: remixHash,
      exportedAt: new Date().toISOString(),
      nodePlatform: 'antiX Linux / Fluid Motion TV Sovereign Audio',
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `peace-to-the-world-remix-${remixHash.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExportedStatus('Remix Recipe Exported with SHA-256 Stamp');
    setTimeout(() => setExportedStatus(null), 3000);
  };

  // Oscilloscope render
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx2d.fillStyle = '#070b12';
      ctx2d.fillRect(0, 0, w, h);

      ctx2d.strokeStyle = 'rgba(148, 163, 184, 0.12)';
      ctx2d.lineWidth = 1;
      ctx2d.beginPath();
      ctx2d.moveTo(0, h / 2);
      ctx2d.lineTo(w, h / 2);
      ctx2d.stroke();

      if (analyserRef.current && isPlaying) {
        const len = analyserRef.current.frequencyBinCount;
        const data = new Uint8Array(len);
        analyserRef.current.getByteTimeDomainData(data);

        ctx2d.strokeStyle = '#38bdf8';
        ctx2d.lineWidth = 2;
        ctx2d.beginPath();
        const sliceW = w / len;
        for (let i = 0; i < len; i++) {
          const v = data[i] / 128.0;
          const y = (v * h) / 2;
          if (i === 0) ctx2d.moveTo(0, y);
          else ctx2d.lineTo(i * sliceW, y);
        }
        ctx2d.stroke();
      } else {
        ctx2d.strokeStyle = 'rgba(56, 189, 248, 0.3)';
        ctx2d.lineWidth = 1.5;
        ctx2d.beginPath();
        for (let x = 0; x < w; x++) {
          const y = h / 2 + Math.sin((x / w) * Math.PI * 4) * 12;
          if (x === 0) ctx2d.moveTo(x, y);
          else ctx2d.lineTo(x, y);
        }
        ctx2d.stroke();
      }

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isPlaying]);

  useEffect(() => {
    return () => {
      stopAudio();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close();
      }
    };
  }, []);

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <Music className="w-5 h-5 text-cyan-400" />
              <h2 className="text-xl font-semibold text-white">Peace to the World · Modular Stem Remix Suite</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Written by <strong className="text-slate-200">Valemma Wright</strong> · Sung by{' '}
              <strong className="text-slate-200">Cameron Barclay</strong> · 432 Hz Pythagorean / 528 Hz Solfeggio Remixer
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => (isPlaying ? stopAudio() : startRemixPlayback())}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isPlaying ? 'Pause Mix' : 'Play Remix'}</span>
            </button>
            <button
              onClick={exportRemixRecipe}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>Export Recipe</span>
            </button>
          </div>
        </div>

        {/* Master Transport & Waveform Display */}
        <div className="rounded-lg border border-slate-800 bg-[#070b12] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <span className="text-slate-400">Tuning:</span>
              <button
                onClick={() => setTuningStandard('432hz')}
                className={`px-2.5 py-1 rounded font-mono text-xs border ${
                  tuningStandard === '432hz'
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                    : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                432 Hz Pythagorean
              </button>
              <button
                onClick={() => setTuningStandard('528hz')}
                className={`px-2.5 py-1 rounded font-mono text-xs border ${
                  tuningStandard === '528hz'
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                    : 'bg-slate-900 text-slate-400 border-slate-800'
                }`}
              >
                528 Hz Solfeggio
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-cyan-400" />
              <span className="text-slate-400">Master:</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={masterVolume}
                onChange={(e) => setMasterVolume(parseFloat(e.target.value))}
                className="w-24 accent-cyan-400 cursor-pointer"
              />
              <span className="font-mono text-cyan-300 w-8 text-right">{Math.round(masterVolume * 100)}%</span>
            </div>
          </div>

          <canvas ref={canvasRef} width={880} height={100} className="w-full h-24 rounded border border-slate-800/80" />

          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800/80">
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <Sliders className="w-3 h-3" /> Presets:
            </span>
            {PRESETS.map((p) => (
              <button
                key={p.name}
                onClick={() => applyPreset(p)}
                className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-xs transition-colors"
                title={p.desc}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        {/* 5-Stem Multi-Track Mixer Board */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold text-slate-300">Modular Stems ({stems.length})</span>
            <span className="font-mono text-slate-500">SHA-256 Mix Stamp: {remixHash.slice(0, 16)}…</span>
          </div>

          <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg overflow-hidden bg-[#070b12]">
            {stems.map((stem) => (
              <div key={stem.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="min-w-0 md:w-64">
                  <div className="text-sm font-semibold text-white truncate">{stem.name}</div>
                  <div className="text-xs text-slate-400 truncate">{stem.role}</div>
                  <div className="font-mono text-[11px] text-cyan-400/80 mt-0.5">
                    {stem.baseFreq} Hz Fundamental · {stem.waveform}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 flex-1 justify-end">
                  {/* Pan Control */}
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-500 font-mono text-[11px]">Pan</span>
                    <input
                      type="range"
                      min={-1}
                      max={1}
                      step={0.05}
                      value={stem.pan}
                      onChange={(e) => updateStem(stem.id, { pan: parseFloat(e.target.value) })}
                      className="w-20 accent-cyan-400 cursor-pointer"
                    />
                    <span className="font-mono text-[11px] text-slate-400 w-6 text-center">
                      {stem.pan === 0 ? 'C' : stem.pan < 0 ? `L${Math.round(Math.abs(stem.pan) * 100)}` : `R${Math.round(stem.pan * 100)}`}
                    </span>
                  </div>

                  {/* Volume Slider */}
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-500 font-mono text-[11px]">Level</span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={stem.volume}
                      onChange={(e) => updateStem(stem.id, { volume: parseFloat(e.target.value) })}
                      className="w-24 accent-cyan-400 cursor-pointer"
                    />
                    <span className="font-mono text-[11px] text-cyan-300 w-8 text-right">
                      {Math.round(stem.volume * 100)}%
                    </span>
                  </div>

                  {/* Mute & Solo Buttons */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => updateStem(stem.id, { muted: !stem.muted })}
                      className={`px-2.5 py-1 rounded text-xs font-semibold border transition-colors ${
                        stem.muted
                          ? 'bg-red-500/20 text-red-300 border-red-500/50'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      {stem.muted ? <VolumeX className="w-3.5 h-3.5 inline mr-1" /> : null}
                      Mute
                    </button>
                    <button
                      onClick={() => updateStem(stem.id, { solo: !stem.solo })}
                      className={`px-2.5 py-1 rounded text-xs font-semibold border transition-colors ${
                        stem.solo
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                      }`}
                    >
                      Solo
                    </button>
                    <button
                      onClick={() => updateStem(stem.id, { volume: 0.7, pan: 0, muted: false, solo: false })}
                      aria-label="Reset stem settings"
                      className="p-1 rounded text-slate-500 hover:text-slate-300"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {exportedStatus && (
          <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-mono text-center">
            ✓ {exportedStatus}
          </div>
        )}
      </div>
    </div>
  );
}
