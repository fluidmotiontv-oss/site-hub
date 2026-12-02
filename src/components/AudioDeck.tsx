import React, { useEffect, useRef, useState } from 'react';
import { FolderOpen, Music, Pause, Play, Square, Volume2 } from 'lucide-react';

interface TrackItem {
  id: string;
  title: string;
  credits: string;
  duration: string;
  baseHz: number;
  harmonyHz: number;
  objectUrl?: string;
}

const DEFAULT_TRACKS: TrackItem[] = [
  {
    id: 'raw-power',
    title: 'Raw Power',
    credits: 'Raw Proof · Local Repository Master',
    duration: '04:32',
    baseHz: 432,
    harmonyHz: 648,
  },
  {
    id: 'coastal-resonance',
    title: 'Coastal Resonance Mix',
    credits: 'Mixed by Dawn Rainstar Milazzo',
    duration: '07:12',
    baseHz: 528,
    harmonyHz: 396,
  },
  {
    id: 'peace-to-the-world',
    title: 'Peace to the World',
    credits: 'Written by Valemma Wright · Sung by Cameron Barclay',
    duration: '05:09',
    baseHz: 432,
    harmonyHz: 528,
  },
];

export default function AudioDeck() {
  const [tracks, setTracks] = useState<TrackItem[]>(DEFAULT_TRACKS);
  const [activeTrackId, setActiveTrackId] = useState<string>(DEFAULT_TRACKS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [carrierHz, setCarrierHz] = useState<number>(432);
  const [volume, setVolume] = useState<number>(0.55);
  const [droneEnabled] = useState<boolean>(false); // Continuous drone disabled by default

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const oscPrimaryRef = useRef<OscillatorNode | null>(null);
  const oscHarmonyRef = useRef<OscillatorNode | null>(null);
  const mediaSourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const rafRef = useRef<number>(0);

  const activeTrack = tracks.find((t) => t.id === activeTrackId) ?? tracks[0];

  const stopAllAudio = () => {
    if (audioElRef.current) {
      audioElRef.current.pause();
    }
    if (oscPrimaryRef.current) {
      try {
        oscPrimaryRef.current.stop();
        oscPrimaryRef.current.disconnect();
      } catch {
        // Ignore already stopped
      }
      oscPrimaryRef.current = null;
    }
    if (oscHarmonyRef.current) {
      try {
        oscHarmonyRef.current.stop();
        oscHarmonyRef.current.disconnect();
      } catch {
        // Ignore already stopped
      }
      oscHarmonyRef.current = null;
    }
    setIsPlaying(false);
  };

  const ensureAudioGraph = () => {
    if (!ctxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(volume * 0.4, ctx.currentTime);
      masterGain.connect(analyser);
      analyser.connect(ctx.destination);

      ctxRef.current = ctx;
      analyserRef.current = analyser;
      gainRef.current = masterGain;
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume();
    }
  };

  const playHarmonicPreview = (hz: number, harmonyHz: number) => {
    stopAllAudio();
    ensureAudioGraph();
    const ctx = ctxRef.current!;
    const masterGain = gainRef.current!;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, ctx.currentTime);

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(hz, ctx.currentTime);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(harmonyHz, ctx.currentTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, ctx.currentTime);
    env.gain.exponentialRampToValueAtTime(0.28, ctx.currentTime + 0.12);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(env);
    env.connect(masterGain);

    osc1.start();
    osc2.start();

    oscPrimaryRef.current = osc1;
    oscHarmonyRef.current = osc2;
    setCarrierHz(hz);
    setIsPlaying(true);
  };

  const playTrack = (track: TrackItem) => {
    setActiveTrackId(track.id);
    if (track.objectUrl && audioElRef.current) {
      stopAllAudio();
      ensureAudioGraph();
      const el = audioElRef.current;
      el.src = track.objectUrl;
      if (!mediaSourceRef.current && ctxRef.current && gainRef.current) {
        mediaSourceRef.current = ctxRef.current.createMediaElementSource(el);
        mediaSourceRef.current.connect(gainRef.current);
      }
      el.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      playHarmonicPreview(track.baseHz, track.harmonyHz);
    }
  };

  const handleLoadLocalMp3 = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const newTrack: TrackItem = {
      id: `local-${Date.now()}`,
      title: file.name.replace(/\.[^/.]+$/, ''),
      credits: 'Local Node Audio File',
      duration: 'Local MP3',
      baseHz: 432,
      harmonyHz: 528,
      objectUrl: url,
    };
    setTracks((prev) => [newTrack, ...prev]);
    playTrack(newTrack);
  };

  useEffect(() => {
    if (gainRef.current && ctxRef.current) {
      gainRef.current.gain.setTargetAtTime(volume * 0.4, ctxRef.current.currentTime, 0.05);
    }
  }, [volume]);

  // Real-Time Waveform & Spectrum Oscilloscope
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

      // Center baseline
      ctx2d.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx2d.lineWidth = 1;
      ctx2d.beginPath();
      ctx2d.moveTo(0, h / 2);
      ctx2d.lineTo(w, h / 2);
      ctx2d.stroke();

      if (analyserRef.current && isPlaying) {
        const len = analyserRef.current.frequencyBinCount;
        const data = new Uint8Array(len);
        analyserRef.current.getByteTimeDomainData(data);

        ctx2d.strokeStyle = '#22d3ee';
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
        // Resting 432Hz Pythagorean harmonic reference curve
        ctx2d.strokeStyle = 'rgba(34, 211, 238, 0.35)';
        ctx2d.lineWidth = 1.5;
        ctx2d.beginPath();
        for (let x = 0; x < w; x++) {
          const y = h / 2 + Math.sin((x / w) * Math.PI * 6) * 14;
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
      stopAllAudio();
      if (ctxRef.current && ctxRef.current.state !== 'closed') {
        ctxRef.current.close();
      }
    };
  }, []);

  return (
    <div className="space-y-6">
      <audio ref={audioElRef} onEnded={() => setIsPlaying(false)} className="hidden" />

      <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-white">432 Hz & 528 Hz Sovereign Audio Deck</h2>
            <p className="text-xs text-slate-400 mt-1">
              Pythagorean harmonic tuning · Continuous drone: {droneEnabled ? 'On' : 'Off by default'} · Mic reactivity: Disabled
            </p>
          </div>

          <label className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-medium cursor-pointer inline-flex items-center gap-2 whitespace-nowrap">
            <FolderOpen className="w-4 h-4" />
            <span>Load Local MP3</span>
            <input type="file" accept="audio/*" onChange={handleLoadLocalMp3} className="hidden" />
          </label>
        </div>

        {/* Live Oscilloscope */}
        <div className="rounded-lg border border-slate-800 bg-[#070b12] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <span className="text-slate-400">Active Deck:</span>{' '}
              <span className="font-semibold text-white">{activeTrack.title}</span>{' '}
              <span className="text-slate-500">({activeTrack.credits})</span>
            </div>
            <div className="font-mono text-cyan-400 tabular-nums">
              {isPlaying ? `Playing · ${carrierHz} Hz Reference` : 'Standby · Ready'}
            </div>
          </div>

          <canvas ref={canvasRef} width={880} height={130} className="w-full h-32 rounded border border-slate-800/80" />

          {/* Transport & Harmonic Tuning Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-2">
              <button
                onClick={() => (isPlaying ? stopAllAudio() : playTrack(activeTrack))}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                onClick={stopAllAudio}
                className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
              >
                <Square className="w-3.5 h-3.5" /> Stop
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {[
                { label: '216 Hz', hz: 216, h2: 432 },
                { label: '432 Hz', hz: 432, h2: 648 },
                { label: '528 Hz', hz: 528, h2: 396 },
              ].map((preset) => (
                <button
                  key={preset.hz}
                  onClick={() => playHarmonicPreview(preset.hz, preset.h2)}
                  className={`px-3 py-1.5 rounded-md font-mono text-xs border whitespace-nowrap transition-colors ${
                    carrierHz === preset.hz && isPlaying
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                      : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-400">
              <Volume2 className="w-4 h-4 text-cyan-400" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-24 accent-cyan-400 cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Repository Master Playlist */}
        <div className="divide-y divide-slate-800 border border-slate-800 rounded-lg overflow-hidden">
          {tracks.map((track) => {
            const isCurrent = track.id === activeTrackId;
            return (
              <div
                key={track.id}
                className={`px-4 py-3.5 flex items-center justify-between gap-4 ${
                  isCurrent ? 'bg-slate-900/90' : 'bg-[#090e18] hover:bg-slate-900/50'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center text-cyan-400 shrink-0">
                    <Music className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{track.title}</div>
                    <div className="text-xs text-slate-400 truncate">
                      {track.credits} · {track.duration} · {track.baseHz} Hz
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => playTrack(track)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-medium border border-slate-700 whitespace-nowrap shrink-0 flex items-center gap-1.5"
                >
                  <Play className="w-3 h-3 fill-current" />
                  {track.objectUrl ? 'Play MP3' : 'Harmonic Cue'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
