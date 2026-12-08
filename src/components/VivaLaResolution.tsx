import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Monitor,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Terminal,
} from 'lucide-react';
import {
  DEFAULT_DISPLAY_SETTINGS,
  DisplayOutputSettings,
  HardwareProfile,
  RESOLUTION_PROFILES,
  ResolutionMode,
  SOVEREIGN_THEME_PRESETS,
  getResolutionMeta,
  getThemeMeta,
} from '../utils/displaySettings';

interface VivaLaResolutionProps {
  settings: DisplayOutputSettings;
  onUpdate: (next: DisplayOutputSettings) => void;
}

interface ViewportTelemetry {
  innerWidth: number;
  innerHeight: number;
  screenWidth: number;
  screenHeight: number;
  devicePixelRatio: number;
  colorDepth: number;
  gpuRenderer: string;
}

function probeViewportTelemetry(): ViewportTelemetry {
  if (typeof window === 'undefined') {
    return {
      innerWidth: 1920,
      innerHeight: 1080,
      screenWidth: 1920,
      screenHeight: 1080,
      devicePixelRatio: 1,
      colorDepth: 24,
      gpuRenderer: 'Unknown',
    };
  }

  let gpuRenderer = 'WebGL Standard Adapter';
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (gl) {
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const raw = gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL);
        if (typeof raw === 'string' && raw.trim()) {
          gpuRenderer = raw.trim();
        }
      }
    }
  } catch {
    // Keep fallback adapter string
  }

  return {
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    screenWidth: window.screen?.width ?? window.innerWidth,
    screenHeight: window.screen?.height ?? window.innerHeight,
    devicePixelRatio: Number((window.devicePixelRatio || 1).toFixed(2)),
    colorDepth: window.screen?.colorDepth ?? 24,
    gpuRenderer,
  };
}

export default function VivaLaResolution({ settings, onUpdate }: VivaLaResolutionProps) {
  const [telemetry, setTelemetry] = useState<ViewportTelemetry>(() => probeViewportTelemetry());
  const [copiedScript, setCopiedScript] = useState(false);

  useEffect(() => {
    const handleResize = () => setTelemetry(probeViewportTelemetry());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const activeRes = useMemo(() => getResolutionMeta(settings.mode), [settings.mode]);
  const activeTheme = useMemo(() => getThemeMeta(settings.theme), [settings.theme]);

  const effectivePixelRatio = useMemo(() => {
    return Number(Math.min(telemetry.devicePixelRatio * activeRes.dprMultiplier, activeRes.webglPixelRatioCap).toFixed(2));
  }, [telemetry.devicePixelRatio, activeRes.dprMultiplier, activeRes.webglPixelRatioCap]);

  const outputScript = useMemo(() => {
    const scaleFactor =
      settings.mode === 'sovereign-4k'
        ? '1.0x1.0'
        : settings.mode === 'studio-2x'
          ? '0.85x0.85'
          : settings.mode === 'eco-termux'
            ? '1.25x1.25'
            : '1.0x1.0';
    const dpiValue = Math.round(96 * settings.uiScale * (settings.mode === 'sovereign-4k' ? 1.5 : 1));
    const isQuadro = settings.hardwareProfile === 'dragon9-quadro-p620';

    return `#!/usr/bin/env bash
set -euo pipefail
# Fluid Motion TV · Viva La Resolution Output Profile (${activeRes.label})
# Target Hardware: ${settings.hardwareProfile} · Zero systemd (antiX Linux SysVinit / runit / Termux)

RES_MODE="${settings.mode}"
SOVEREIGN_THEME="${settings.theme}"
TARGET_HZ="${settings.targetRefreshHz}"
DPI_VALUE="${dpiValue}"

echo "[viva-la-resolution] Applying profile: \${RES_MODE} (\${SOVEREIGN_THEME})"

if command -v xrandr >/dev/null 2>&1 && [ -n "\${DISPLAY:-}" ]; then
  PRIMARY_OUT="$(xrandr --query | awk '/ connected primary/{print $1; exit}')"
  if [ -z "\${PRIMARY_OUT}" ]; then
    PRIMARY_OUT="$(xrandr --query | awk '/ connected/{print $1; exit}')"
  fi
  if [ -n "\${PRIMARY_OUT}" ]; then
    xrandr --output "\${PRIMARY_OUT}" --rate "\${TARGET_HZ}" --scale "${scaleFactor}" --dpi "\${DPI_VALUE}" || true
    echo "[viva-la-resolution] Configured Xorg output \${PRIMARY_OUT} @ \${TARGET_HZ}Hz (\${DPI_VALUE} DPI)"
  fi
fi

cat <<EOF > "\${HOME}/.fmtv-display.env"
FMTV_RES_MODE=${settings.mode}
FMTV_THEME=${settings.theme}
FMTV_UI_SCALE=${settings.uiScale}
FMTV_WEBGL_DPR_CAP=${activeRes.webglPixelRatioCap}
FMTV_ENCODER=${isQuadro ? 'h264_nvenc' : 'libx264'}
EOF

${
  isQuadro
    ? `# Quadro P620 NVENC spatial stream profile (antiX dragon9 workstation)
# Example: ffmpeg -f x11grab -framerate ${settings.targetRefreshHz} -i :0.0 -c:v h264_nvenc -preset p6 -b:v 18M out.mp4`
    : `# Software / iGPU low-overhead profile (dragon9top / Termux)
# Example: ffmpeg -f x11grab -framerate 30 -i :0.0 -c:v libx264 -preset veryfast -crf 20 out.mp4`
}
echo "[viva-la-resolution] Profile persisted to \${HOME}/.fmtv-display.env"`;
  }, [settings, activeRes.label, activeRes.webglPixelRatioCap]);

  const updateField = <K extends keyof DisplayOutputSettings>(key: K, value: DisplayOutputSettings[K]) => {
    onUpdate({
      ...settings,
      [key]: value,
    });
  };

  const applyMode = (mode: ResolutionMode) => {
    const nextMotion = mode === 'eco-termux' ? true : settings.reducedMotion;
    onUpdate({
      ...settings,
      mode,
      reducedMotion: nextMotion,
    });
  };

  const copyScript = async () => {
    try {
      await navigator.clipboard.writeText(outputScript);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const downloadScript = () => {
    const blob = new Blob([outputScript], { type: 'text/x-shellscript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `viva-la-resolution-${settings.mode}.sh`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Top Studio Header & Live Viewport Readout */}
      <section className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-medium" style={{ color: activeTheme.accentHex }}>
              <Monitor className="w-4 h-4 shrink-0" />
              <span>Viva La Resolution · High-Resolution Visual Output Engine</span>
            </div>
            <h2 className="text-2xl font-bold text-white">3×3 Sovereign Display & Theme Calibration</h2>
            <p className="text-xs text-slate-400 max-w-2xl">
              Control high-DPI canvas scaling, crisp typography, refresh targets, and the 3×3 domain theme palette across all local Fluid Motion TV & Dragon 9 viewports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="px-3 py-2 rounded-lg bg-[#070b12] border border-slate-800 text-xs font-mono text-slate-300 tabular-nums">
              Active: <span style={{ color: activeTheme.accentHex }} className="font-semibold">{activeRes.shortLabel}</span> · {Math.round(settings.uiScale * 100)}%
            </div>
            <button
              type="button"
              onClick={() => onUpdate(DEFAULT_DISPLAY_SETTINGS)}
              className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
          </div>
        </div>

        {/* Real-time Browser & GPU Telemetry Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-slate-800 text-xs">
          <div>
            <div className="text-slate-400">Live Viewport</div>
            <div className="font-mono text-base font-semibold text-white mt-0.5 tabular-nums">
              {telemetry.innerWidth} × {telemetry.innerHeight}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Physical Screen & Depth</div>
            <div className="font-mono text-base font-semibold text-slate-200 mt-0.5 tabular-nums">
              {telemetry.screenWidth}×{telemetry.screenHeight} · {telemetry.colorDepth}-bit
            </div>
          </div>
          <div>
            <div className="text-slate-400">DPR / WebGL Cap</div>
            <div className="font-mono text-base font-semibold mt-0.5 tabular-nums" style={{ color: activeTheme.accentHex }}>
              {telemetry.devicePixelRatio}× → {effectivePixelRatio}×
            </div>
          </div>
          <div>
            <div className="text-slate-400">Detected WebGL Adapter</div>
            <div className="font-mono text-xs text-emerald-300 mt-1 truncate" title={telemetry.gpuRenderer}>
              {telemetry.gpuRenderer}
            </div>
          </div>
        </div>
      </section>

      {/* Output Resolution Presets & 3x3 Theme Palette */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Resolution Output Presets */}
        <section className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <h3 className="text-lg font-semibold text-white">Display Resolution Modes</h3>
            </div>
            <span className="text-xs font-mono text-slate-400">Synced with Header Toggle</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {RESOLUTION_PROFILES.map((profile) => {
              const selected = settings.mode === profile.id;
              return (
                <button
                  key={profile.id}
                  type="button"
                  onClick={() => applyMode(profile.id)}
                  className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                    selected
                      ? 'bg-[#0f1a2b] border-cyan-400/70'
                      : 'bg-[#070b12] border-slate-800 hover:border-slate-700'
                  }`}
                  style={selected ? { borderColor: activeTheme.accentHex } : undefined}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-white">{profile.label}</span>
                      <span
                        className="font-mono text-[11px] font-semibold tabular-nums"
                        style={{ color: selected ? activeTheme.accentHex : '#94a3b8' }}
                      >
                        {profile.targetPixels}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{profile.summary}</p>
                  </div>
                  <div className="pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>Cap {profile.webglPixelRatioCap}× DPR</span>
                    <span className="text-slate-300 truncate max-w-[160px]">{profile.encoderTarget}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Fine Calibration Controls */}
          <div className="pt-4 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-slate-300 font-medium">
                <span className="flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" /> UI Typography Scale
                </span>
                <span className="font-mono tabular-nums" style={{ color: activeTheme.accentHex }}>
                  {Math.round(settings.uiScale * 100)}%
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[0.9, 1, 1.08, 1.15].map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    onClick={() => updateField('uiScale', scale)}
                    className={`py-1.5 rounded-lg font-mono text-xs border transition-colors cursor-pointer ${
                      settings.uiScale === scale
                        ? 'bg-slate-800 text-white border-cyan-400'
                        : 'bg-[#070b12] text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {Math.round(scale * 100)}%
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-slate-300 font-medium">
                <span>Target Refresh Rate</span>
                <span className="font-mono tabular-nums text-emerald-400">{settings.targetRefreshHz} Hz</span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([60, 90, 120] as const).map((hz) => (
                  <button
                    key={hz}
                    type="button"
                    onClick={() => updateField('targetRefreshHz', hz)}
                    className={`py-1.5 rounded-lg font-mono text-xs border transition-colors cursor-pointer ${
                      settings.targetRefreshHz === hz
                        ? 'bg-slate-800 text-white border-emerald-400'
                        : 'bg-[#070b12] text-slate-400 border-slate-800 hover:text-white'
                    }`}
                  >
                    {hz} Hz
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#070b12] border border-slate-800 cursor-pointer">
              <div>
                <div className="font-medium text-slate-200">Crisp Subpixel Legibility</div>
                <div className="text-[11px] text-slate-400">Antialiased JetBrains Mono & Outfit metrics</div>
              </div>
              <input
                type="checkbox"
                checked={settings.crispTypography}
                onChange={(e) => updateField('crispTypography', e.target.checked)}
                className="accent-cyan-400 w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#070b12] border border-slate-800 cursor-pointer">
              <div>
                <div className="font-medium text-slate-200">Reduced Motion Mode</div>
                <div className="text-[11px] text-slate-400">Zero CSS transition lag on low-power nodes</div>
              </div>
              <input
                type="checkbox"
                checked={settings.reducedMotion}
                onChange={(e) => updateField('reducedMotion', e.target.checked)}
                className="accent-cyan-400 w-4 h-4"
              />
            </label>
          </div>
        </section>

        {/* 3x3 Sovereign Theme Matrix */}
        <section className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-amber-400" />
            <h3 className="text-lg font-semibold text-white">3×3 Sovereign Visual Themes</h3>
          </div>

          <div className="space-y-3">
            {SOVEREIGN_THEME_PRESETS.map((theme) => {
              const selected = settings.theme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => updateField('theme', theme.id)}
                  className={`w-full p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#0f1726] border-slate-500'
                      : 'bg-[#070b12] border-slate-800 hover:border-slate-700'
                  }`}
                  style={selected ? { borderColor: theme.accentHex } : undefined}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/20"
                        style={{ backgroundColor: theme.accentHex }}
                      />
                      <span className="text-sm font-semibold text-white">{theme.name}</span>
                    </div>
                    <span className="font-mono text-[11px] text-slate-400">{theme.domain}</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{theme.description}</p>
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-slate-800 space-y-2 text-xs">
            <div className="font-medium text-slate-300">Hardware Output Target</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'dragon9-quadro-p620', label: 'Quadro P620' },
                  { id: 'dragon9top-igpu', label: 'dragon9top' },
                  { id: 'termux-mobile', label: 'Termux Mobile' },
                ] as { id: HardwareProfile; label: string }[]
              ).map((hw) => (
                <button
                  key={hw.id}
                  type="button"
                  onClick={() => updateField('hardwareProfile', hw.id)}
                  className={`py-2 px-2 rounded-lg text-xs font-mono border transition-colors cursor-pointer ${
                    settings.hardwareProfile === hw.id
                      ? 'bg-slate-800 text-cyan-300 border-cyan-400'
                      : 'bg-[#070b12] text-slate-400 border-slate-800 hover:text-white'
                  }`}
                >
                  {hw.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* antiX SysVinit / Termux Display Script Exporter */}
      <section className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-emerald-400" />
            <div>
              <h3 className="text-base font-semibold text-white">antiX Linux / Quadro P620 Display Calibration Script</h3>
              <p className="text-xs text-slate-400">
                Single-block executable Bash utility (zero <code className="font-mono">systemd</code>) for persisting Xorg & NVENC output settings
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={copyScript}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedScript ? 'Copied' : 'Copy Bash'}</span>
            </button>
            <button
              type="button"
              onClick={downloadScript}
              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download .sh</span>
            </button>
          </div>
        </div>

        <pre className="p-4 rounded-lg bg-[#05080f] border border-slate-800 text-[11px] font-mono text-cyan-200 overflow-x-auto leading-relaxed">
          {outputScript}
        </pre>
      </section>
    </div>
  );
}
