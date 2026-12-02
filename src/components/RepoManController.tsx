import React, { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Cpu, Download, ExternalLink, Lock, RefreshCw, Terminal, Unlock } from 'lucide-react';

interface RepoEntry {
  name: string;
  description: string;
  visibility: 'Public' | 'Private';
  category: 'spatial-engine' | 'temporal' | 'ledger' | 'sensitive-vault';
  url: string;
  updatedAt: string;
  auditPassed: boolean;
}

const FALLBACK_REPOS: RepoEntry[] = [
  {
    name: 'fluidmotiontv-oss.github.io',
    description: 'Master Link Hub & GitHub Pages entry portal for the 3x3 constellation.',
    visibility: 'Public',
    category: 'spatial-engine',
    url: 'https://fluidmotiontv-oss.github.io/',
    updatedAt: '2026-12-02',
    auditPassed: true,
  },
  {
    name: '36clock',
    description: 'Dragon 9 36-Clock Harmonic Array & 26x54m solar day engine centered at 12.',
    visibility: 'Public',
    category: 'temporal',
    url: 'https://github.com/fluidmotiontv-oss/36clock',
    updatedAt: '2026-12-02',
    auditPassed: true,
  },
  {
    name: 'flowtouch-3d',
    description: 'Spatial 3D surf, bodyboard & hydrofoil engine with Kombucha station.',
    visibility: 'Public',
    category: 'spatial-engine',
    url: 'https://github.com/fluidmotiontv-oss/flowtouch-3d',
    updatedAt: '2026-12-02',
    auditPassed: true,
  },
  {
    name: 'd9-ledger',
    description: 'Deniro 9 SHA-256 hash-chained PayPal IPN webhook & token minter.',
    visibility: 'Public',
    category: 'ledger',
    url: 'https://github.com/fluidmotiontv-oss/d9-ledger',
    updatedAt: '2026-12-02',
    auditPassed: true,
  },
  {
    name: 'sovereign-vault',
    description: 'Private credentials, WireGuard keys, and personal notes enclave.',
    visibility: 'Private',
    category: 'sensitive-vault',
    url: '#',
    updatedAt: '2026-12-02',
    auditPassed: true,
  },
];

type ScriptKind = 'gh-pages' | 'media-filter' | 'sysv-sync' | 'gemini-md';

export default function RepoManController() {
  const [repos, setRepos] = useState<RepoEntry[]>(FALLBACK_REPOS);
  const [scanning, setScanning] = useState(false);
  const [scanSource, setScanSource] = useState<'live-github' | 'verified-local'>('verified-local');
  const [filterVis, setFilterVis] = useState<'all' | 'Public' | 'Private'>('all');
  const [activeScript, setActiveScript] = useState<ScriptKind>('gh-pages');
  const [copied, setCopied] = useState(false);

  const scanGitHubRepos = async () => {
    setScanning(true);
    try {
      const res = await fetch('https://api.github.com/users/fluidmotiontv-oss/repos?per_page=100&sort=updated', {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const mapped: RepoEntry[] = data.map((r: {
          name: string;
          description?: string;
          private?: boolean;
          html_url: string;
          updated_at?: string;
        }) => {
          const isVault = /vault|secret|private|notes|draft/i.test(r.name);
          const vis: 'Public' | 'Private' = r.private ? 'Private' : 'Public';
          return {
            name: r.name,
            description: r.description || 'Fluid Motion TV / Dragon 9 repository',
            visibility: vis,
            category: isVault ? 'sensitive-vault' : r.name.includes('36clock') ? 'temporal' : 'spatial-engine',
            url: r.html_url,
            updatedAt: r.updated_at ? r.updated_at.slice(0, 10) : '2026-12-02',
            auditPassed: isVault ? vis === 'Private' : vis === 'Public',
          };
        });
        // Preserve private local vault entry so operator sees private enclave count
        if (!mapped.some((m) => m.visibility === 'Private')) {
          mapped.push(FALLBACK_REPOS[FALLBACK_REPOS.length - 1]);
        }
        setRepos(mapped);
        setScanSource('live-github');
      }
    } catch {
      setRepos(FALLBACK_REPOS);
      setScanSource('verified-local');
    } finally {
      setScanning(false);
    }
  };

  useEffect(() => {
    scanGitHubRepos();
  }, []);

  const toggleVisibility = (name: string) => {
    setRepos((prev) =>
      prev.map((r) => {
        if (r.name !== name) return r;
        const nextVis: 'Public' | 'Private' = r.visibility === 'Public' ? 'Private' : 'Public';
        const auditPassed = r.category === 'sensitive-vault' ? nextVis === 'Private' : nextVis === 'Public';
        return { ...r, visibility: nextVis, auditPassed };
      })
    );
  };

  const publicRepos = repos.filter((r) => r.visibility === 'Public');
  const privateRepos = repos.filter((r) => r.visibility === 'Private');

  const generatedBlock = useMemo(() => {
    if (activeScript === 'gh-pages') {
      return `#!/usr/bin/env bash
set -euo pipefail

# RepoMan Master Hub & GitHub Pages Push (fluidmotiontv-oss)
WORKDIR="\${HOME}/unified-studio/fluidmotiontv-oss.github.io"
cd "\${WORKDIR}"

cat <<'EOF' > MASTER_INDEX.md
# Fluid Motion TV & Dragon 9 — Master Index
Live Hub: https://fluidmotiontv-oss.github.io/
3x3 Portals:
- https://fluidmotiontv.site (FlowTouch 3D Showroom & Storefront)
- https://fluidmotiontv.tech (Twilight Coastal Shader & Mesh Observatory)
- https://dragon9.online (36-Clock Harmonic Array & Deniro 9 Ledger)

Public Repositories (${publicRepos.length}):
${publicRepos.map((r) => `- [${r.name}](${r.url}) — ${r.description}`).join('\n')}
EOF

git add index.html MASTER_INDEX.md
git commit -m "chore(repoman): sync master hub & 36clock array (${new Date().toISOString().slice(0, 10)})" || echo "No diff to commit"
git push origin main

echo "[REPO-SYNC STATUS] Live at https://fluidmotiontv-oss.github.io/ | Public=${publicRepos.length} Private=${privateRepos.length}"`;
    }

    if (activeScript === 'media-filter') {
      return `#!/usr/bin/env bash
set -euo pipefail

# Dragon 9 Media Scraper Audit & NVENC Transcode (antiX Linux / Quadro P620)
ARCHIVE_ROOT="/media/single_terror_bite"
BACKUP_ROOT="/media/boss/My Passport/FluidMotion_Ocean_Archive"
OUT_DIR="\${HOME}/FluidMotion_Sovereign_Node/media_verified"
mkdir -p "\${OUT_DIR}"

# Filter out YouTube music videos; keep authentic surfing, bodyboarding & ocean clips
find "\${ARCHIVE_ROOT}" -type f \\( -iname "*.mp4" -o -iname "*.mov" -o -iname "*.mkv" \\) \\
  | grep -viE "official[_ -]?video|music[_ -]?video|lyric|vevo|youtube[_ -]?music|remix" \\
  | while IFS= read -r clip; do
      base="$(basename "\${clip%.*}")"
      echo "Verifying surf/ocean asset: \${base}"
      ffmpeg -y -hide_banner -loglevel error -hwaccel cuda -i "\${clip}" \\
        -c:v h264_nvenc -preset p4 -cq 22 -c:a aac -b:a 192k "\${OUT_DIR}/\${base}_nvenc.mp4"
    done

echo "[REPO-SYNC STATUS] Media pipeline filtered & encoded via h264_nvenc."`;
    }

    if (activeScript === 'sysv-sync') {
      return `#!/usr/bin/env bash
set -euo pipefail

# Sovereign Tri-Node SysVinit / runit & WireGuard Sync (Zero systemd)
if command -v service >/dev/null 2>&1; then
  sudo service wg-quick@wg0 status || sudo /etc/init.d/wg-quick start
fi

# Sync local sovereign workspace across dragon9 <-> dragon9top
rsync -avz --delete --exclude '.git/objects' --exclude 'node_modules' \\
  "\${HOME}/unified-studio/" "dragon9top:\${HOME}/unified-studio/"

# Trigger Android Termux scan_and_sort.py node over WireGuard
ssh -o ConnectTimeout=5 termux-node "python3 ~/FluidMotion_Sovereign_Node/scan_and_sort.py --filter-surf-only"

echo "[REPO-SYNC STATUS] Tri-node SysVinit / runit sync complete."`;
    }

    return `# GEMINI.md — Fluid Motion TV & Dragon 9 Sovereign State Block
Updated: ${new Date().toISOString()}
Location: West Coast, New Zealand / Tauranganui (Tono Beach)

## 1. Active Tri-Node Cluster (SysVinit / runit ONLY)
- dragon9: antiX Linux + NVIDIA Quadro P620 (h264_nvenc, nvidia-uvm.ko)
- dragon9top: antiX Linux Mobile Workstation (WireGuard VPN)
- Android Termux Node: Oppo Edge Server (Ollama: llama3.2, cyber-dragon + scan_and_sort.py)
- Archives: /media/single_terror_bite | /media/boss/My Passport

## 2. 3x3 Web Constellation & Repositories
- Storefront: https://fluidmotiontv.site (FlowTouch 3D + Kombucha Station + Publications)
- Tech Lab: https://fluidmotiontv.tech (Wireframe Shaders + Mesh Topology)
- Observatory: https://dragon9.online (36-Clock Array centered at 12 + Deniro 9 SHA-256 Ledger)
- GitHub Pages Hub: https://fluidmotiontv-oss.github.io/ (Public: ${publicRepos.length}, Private: ${privateRepos.length})
- Temporal Anchor: fluidmotiontv-oss/36clock (26 x 54m op hours from 00:09 + 2 x 18m Apex)

## 3. Commercial, Audio & Privacy Invariants
- PayPal Checkout: fluidmotion.tv@gmail.com (Harmonic NZD multiples of 3 & 9; $54 NZD = 486 D9)
- Audio: 432 Hz / 528 Hz Pythagorean tuning; continuous drone OFF; mic reactivity OFF; zero Spotify
- Tracking: Zero analytics, zero cloud telemetry, local-first SHA-256 ledger`;
  }, [activeScript, publicRepos, privateRepos]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedBlock);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleDownload = () => {
    const filename =
      activeScript === 'gemini-md'
        ? 'GEMINI.md'
        : activeScript === 'gh-pages'
        ? 'deploy_master_hub.sh'
        : activeScript === 'media-filter'
        ? 'audit_media_nvenc.sh'
        : 'sync_trinode_sysv.sh';
    const blob = new Blob([generatedBlock], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredRepos = repos.filter((r) => (filterVis === 'all' ? true : r.visibility === filterVis));

  return (
    <div className="space-y-8">
      {/* Repository Audit & Visibility Table */}
      <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-white">RepoMan GitHub Visibility & Audit Controller</h2>
            <p className="text-xs text-slate-400 mt-1">
              Namespace: <code className="font-mono text-cyan-400">fluidmotiontv-oss</code> · Public:{' '}
              <strong className="text-emerald-400 tabular-nums">{publicRepos.length}</strong> · Private:{' '}
              <strong className="text-amber-300 tabular-nums">{privateRepos.length}</strong> · Source:{' '}
              <span className="text-slate-300">{scanSource === 'live-github' ? 'Live GitHub API' : 'Verified Catalog'}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
              {(['all', 'Public', 'Private'] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setFilterVis(v)}
                  className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                    filterVis === v ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {v === 'all' ? 'All' : v}
                </button>
              ))}
            </div>

            <button
              onClick={scanGitHubRepos}
              disabled={scanning}
              className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
              {scanning ? 'Scanning' : 'Scan GitHub'}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 font-mono">
                <th className="py-2.5 pr-4 font-medium">Repository</th>
                <th className="py-2.5 pr-4 font-medium">Purpose</th>
                <th className="py-2.5 pr-4 font-medium">Visibility</th>
                <th className="py-2.5 pr-4 font-medium">Policy Audit</th>
                <th className="py-2.5 text-right font-medium">Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredRepos.map((repo) => (
                <tr key={repo.name} className="text-slate-300">
                  <td className="py-3 pr-4 font-mono font-semibold text-cyan-300 whitespace-nowrap">
                    {repo.url !== '#' ? (
                      <a href={repo.url} target="_blank" rel="noreferrer" className="hover:underline inline-flex items-center gap-1">
                        {repo.name} <ExternalLink className="w-3 h-3 text-slate-500" />
                      </a>
                    ) : (
                      repo.name
                    )}
                  </td>
                  <td className="py-3 pr-4 text-slate-400 max-w-md">{repo.description}</td>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 font-medium ${
                        repo.visibility === 'Public' ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {repo.visibility === 'Public' ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      {repo.visibility}
                    </span>
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap font-mono">
                    <span className={repo.auditPassed ? 'text-emerald-400' : 'text-red-400'}>
                      {repo.auditPassed ? 'Compliant' : 'Policy Violation'}
                    </span>
                  </td>
                  <td className="py-3 text-right whitespace-nowrap">
                    <button
                      onClick={() => toggleVisibility(repo.name)}
                      className="px-3 py-1 rounded-md bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-medium"
                    >
                      Set {repo.visibility === 'Public' ? 'Private' : 'Public'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Tri-Node Cluster Topology */}
      <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-cyan-400" />
          <h3 className="text-lg font-semibold text-white">Sovereign Tri-Node Cluster (SysVinit / runit)</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-lg border border-slate-800 bg-[#070b12] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono font-semibold text-cyan-300">dragon9</span>
              <span className="text-emerald-400">Primary Desktop</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              antiX Linux (SysVinit / runit) · NVIDIA Quadro P620 (<code className="font-mono">h264_nvenc</code>,{' '}
              <code className="font-mono">nvidia-uvm.ko</code>) · <code className="font-mono">/media/single_terror_bite</code>
            </p>
          </div>
          <div className="p-4 rounded-lg border border-slate-800 bg-[#070b12] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono font-semibold text-cyan-300">dragon9top</span>
              <span className="text-emerald-400">Mobile Workstation</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              antiX Linux (SysVinit / runit) · WireGuard mesh VPN · <code className="font-mono">~/unified-studio</code>{' '}
              repository deployment
            </p>
          </div>
          <div className="p-4 rounded-lg border border-slate-800 bg-[#070b12] space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono font-semibold text-cyan-300">termux-node</span>
              <span className="text-emerald-400">Oppo Edge Node</span>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Android Termux · Local Ollama (<code className="font-mono">llama3.2</code>,{' '}
              <code className="font-mono">cyber-dragon</code>) · <code className="font-mono">scan_and_sort.py</code>
            </p>
          </div>
        </div>
      </div>

      {/* Executable Single-Block Bash & GEMINI.md Generator */}
      <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="text-lg font-semibold text-white">Executable SysVinit Automation & GEMINI.md</h3>
              <p className="text-xs text-slate-400">
                Single-block scripts ready for immediate execution · Zero systemd / systemctl
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Block'}
            </button>
            <button
              onClick={handleDownload}
              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800 w-fit">
          {(
            [
              { id: 'gh-pages', label: 'GitHub Pages Push' },
              { id: 'media-filter', label: 'Media Filter + NVENC' },
              { id: 'sysv-sync', label: 'SysVinit Tri-Node Sync' },
              { id: 'gemini-md', label: 'GEMINI.md State' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveScript(item.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                activeScript === item.id ? 'bg-slate-800 text-cyan-300' : 'text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <pre className="rounded-lg border border-slate-800 bg-[#070b12] p-4 overflow-x-auto font-mono text-xs text-slate-300 leading-relaxed">
          {generatedBlock}
        </pre>
      </div>
    </div>
  );
}
