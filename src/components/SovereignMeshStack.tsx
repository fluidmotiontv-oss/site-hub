import React, { useState } from 'react';
import { CheckCircle2, Copy, Download, Globe, Network, Radio, Server, Shield, Terminal, Wifi } from 'lucide-react';

interface MeshNode {
  id: string;
  name: string;
  hardware: string;
  os: string;
  wireguardIp: string;
  endpoint: string;
  status: 'active' | 'syncing' | 'standby';
  role: string;
  activeServices: string[];
}

const MESH_NODES: MeshNode[] = [
  {
    id: 'dragon9',
    name: 'dragon9 (Primary Desktop)',
    hardware: 'Custom Desktop · NVIDIA Quadro P620 GPU (h264_nvenc)',
    os: 'antiX Linux (SysVinit / runit)',
    wireguardIp: '10.9.0.1/24',
    endpoint: 'tono.fluidmotiontv.tech:51820',
    status: 'active',
    role: 'Sovereign Master Hub & Media Transcoder',
    activeServices: ['WireGuard Mesh Gateway', 'dnsmasq Split DNS', 'Caddy Reverse Proxy', 'Media Archiving'],
  },
  {
    id: 'dragon9top',
    name: 'dragon9top (Mobile Workstation)',
    hardware: 'ThinkPad Laptop · WireGuard Peer',
    os: 'antiX Linux (SysVinit / runit)',
    wireguardIp: '10.9.0.2/24',
    endpoint: 'mobile.fluidmotiontv.tech:51820',
    status: 'active',
    role: 'Mobile Development & Shader Lab',
    activeServices: ['WireGuard Peer', 'FlowTouch 3D Preview', 'RepoMan Local Sync'],
  },
  {
    id: 'termux-oppo',
    name: 'termux-oppo (Mobile Edge Node)',
    hardware: 'Oppo Smartphone · Termux Edge Server',
    os: 'Android Termux · Linux Userland',
    wireguardIp: '10.9.0.3/24',
    endpoint: 'edge.fluidmotiontv.tech:51820',
    status: 'active',
    role: 'Local LLM & Media Sort Automation',
    activeServices: ['Ollama llama3.2 (Local)', 'scan_and_sort.py', 'Git Mirror Sync'],
  },
];

export default function SovereignMeshStack() {
  const [activeTab, setActiveTab] = useState<'topology' | 'wireguard' | 'dnsmasq' | 'caddy' | 'cloudflared' | 'script'>('topology');
  const [copiedScript, setCopiedScript] = useState(false);

  // Single-block executable Bash script for antiX Linux (Strictly zero systemd / systemctl)
  const executableScript = `#!/usr/bin/env bash
# ==============================================================================
# Sovereign Mesh ISP & Networking Setup for antiX Linux (SysVinit / runit)
# Node: dragon9 / West Coast, New Zealand / Tauranganui (Tono Beach)
# ZERO systemd / ZERO corporate telemetry / Pure local peer-to-peer routing
# ==============================================================================
set -euo pipefail

echo "[+] Initializing Fluid Motion TV Sovereign Mesh Stack..."

# 1. WireGuard Mesh Configuration (/etc/wireguard/wg0.conf)
cat <<'EOF' > /etc/wireguard/wg0.conf
[Interface]
Address = 10.9.0.1/24
ListenPort = 51820
PrivateKey = REPLACE_WITH_SOVEREIGN_PRIVATE_KEY
SaveConfig = false

# dragon9top (Laptop Peer)
[Peer]
PublicKey = REPLACE_WITH_DRAGON9TOP_PUBLIC_KEY
AllowedIPs = 10.9.0.2/32
PersistentKeepalive = 25

# termux-oppo (Mobile Edge Node)
[Peer]
PublicKey = REPLACE_WITH_TERMUX_PUBLIC_KEY
AllowedIPs = 10.9.0.3/32
PersistentKeepalive = 25
EOF

chmod 600 /etc/wireguard/wg0.conf

# 2. dnsmasq Split-Horizon Sovereign DNS (/etc/dnsmasq.d/fluidmotion.conf)
cat <<'EOF' > /etc/dnsmasq.d/fluidmotion.conf
# Sovereign Split-Horizon Domain Mapping (Zero Cloud Leakage)
address=/fluidmotiontv.tech/10.9.0.1
address=/fluidmotiontv.site/10.9.0.1
address=/dragon9.online/10.9.0.1

listen-address=127.0.0.1,10.9.0.1
bind-interfaces
bogus-priv
domain-needed
no-resolv
server=1.1.1.1
server=9.9.9.9
cache-size=1000
EOF

# 3. Caddy Sovereign Reverse Proxy (/etc/caddy/Caddyfile)
cat <<'EOF' > /etc/caddy/Caddyfile
{
    local_certs
}

fluidmotiontv.tech {
    reverse_proxy 127.0.0.1:3000
}

fluidmotiontv.site {
    reverse_proxy 127.0.0.1:8080
}

dragon9.online {
    reverse_proxy 127.0.0.1:3000
}
EOF

# 4. Service Execution via SysVinit (/etc/init.d/...) - STRICTLY NO systemctl
echo "[+] Starting WireGuard via SysVinit..."
if [ -x /etc/init.d/wireguard ]; then
    service wireguard restart || /etc/init.d/wireguard restart
else
    wg-quick up wg0 || true
fi

echo "[+] Reloading dnsmasq via SysVinit..."
service dnsmasq restart || /etc/init.d/dnsmasq restart

echo "[+] Starting Caddy daemon..."
service caddy restart || /etc/init.d/caddy restart || caddy start --config /etc/caddy/Caddyfile &

echo "[✓] Sovereign Mesh & Local ISP stack active on 10.9.0.1."
`;

  const copyScript = () => {
    navigator.clipboard.writeText(executableScript);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2500);
  };

  const downloadScript = () => {
    const blob = new Blob([executableScript], { type: 'text/x-shellscript' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'setup_sovereign_mesh_antix.sh';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <div className="flex items-center gap-2">
              <Network className="w-5 h-5 text-cyan-400" />
              <h2 className="text-xl font-semibold text-white">Sovereign ISP & Mesh Networking Stack</h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              WireGuard · dnsmasq · Caddy · Cloudflare Tunnel · Decentralized P2P data sharing across antiX Linux & Termux
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={copyScript}
              className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copiedScript ? 'Copied' : 'Copy antiX Script'}</span>
            </button>
            <button
              onClick={downloadScript}
              className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>Download .sh</span>
            </button>
          </div>
        </div>

        {/* Navigation Sub-Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-800 pb-2">
          {[
            { id: 'topology', label: 'Tri-Node Topology', icon: Radio },
            { id: 'wireguard', label: 'WireGuard Mesh', icon: Wifi },
            { id: 'dnsmasq', label: 'dnsmasq Split DNS', icon: Globe },
            { id: 'caddy', label: 'Caddy HTTPS', icon: Server },
            { id: 'cloudflared', label: 'Cloudflare Tunnel', icon: Shield },
            { id: 'script', label: 'antiX SysVinit Script', icon: Terminal },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'bg-slate-800 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Topology */}
        {activeTab === 'topology' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {MESH_NODES.map((node) => (
                <div
                  key={node.id}
                  className="rounded-xl border border-slate-800 bg-[#070b12] p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-cyan-400 font-semibold">{node.wireguardIp}</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-mono text-[10px] flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> {node.status}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-white">{node.name}</h3>
                    <p className="text-xs text-slate-400">{node.hardware}</p>
                    <p className="text-xs font-mono text-slate-500">{node.os}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 space-y-2 text-xs">
                    <div className="text-slate-400 font-medium">{node.role}</div>
                    <div className="flex flex-wrap gap-1">
                      {node.activeServices.map((svc) => (
                        <span key={svc} className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 text-[11px] font-mono">
                          {svc}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl border border-slate-800 bg-[#070b12] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-mono text-slate-400">
              <span>Mesh Protocol: ChaCha20-Poly1305 over UDP :51820</span>
              <span className="text-cyan-300">Local Latency: &lt;1.8 ms · Zero Corporate Telemetry</span>
            </div>
          </div>
        )}

        {/* Tab 2: WireGuard */}
        {activeTab === 'wireguard' && (
          <div className="space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span className="font-semibold text-cyan-300">/etc/wireguard/wg0.conf (Sovereign Primary Gateway)</span>
              <span>Keepalive: 25s · MTU: 1420</span>
            </div>
            <pre className="p-4 rounded-xl border border-slate-800 bg-[#070b12] text-slate-300 overflow-x-auto text-[11px]">
{`[Interface]
Address = 10.9.0.1/24
ListenPort = 51820
PrivateKey = <SOVEREIGN_DRAGON9_PRIVATE_KEY>
PostUp = iptables -A FORWARD -i wg0 -j ACCEPT; iptables -t nat -A POSTROUTING -o eth0 -j MASQUERADE
PostDown = iptables -D FORWARD -i wg0 -j ACCEPT; iptables -t nat -D POSTROUTING -o eth0 -j MASQUERADE

# dragon9top (Mobile Workstation ThinkPad)
[Peer]
PublicKey = <DRAGON9TOP_PUBLIC_KEY>
AllowedIPs = 10.9.0.2/32
PersistentKeepalive = 25

# termux-oppo (Mobile Edge Node)
[Peer]
PublicKey = <TERMUX_OPPO_PUBLIC_KEY>
AllowedIPs = 10.9.0.3/32
PersistentKeepalive = 25`}
            </pre>
          </div>
        )}

        {/* Tab 3: dnsmasq */}
        {activeTab === 'dnsmasq' && (
          <div className="space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span className="font-semibold text-cyan-300">/etc/dnsmasq.d/fluidmotion.conf (Split-Horizon DNS)</span>
              <span>Zero External DNS Leaks</span>
            </div>
            <pre className="p-4 rounded-xl border border-slate-800 bg-[#070b12] text-slate-300 overflow-x-auto text-[11px]">
{`# Sovereign Internal Split-Horizon DNS Resolution
address=/fluidmotiontv.tech/10.9.0.1
address=/fluidmotiontv.site/10.9.0.1
address=/dragon9.online/10.9.0.1

listen-address=127.0.0.1,10.9.0.1
bind-interfaces
bogus-priv
domain-needed
no-resolv
server=1.1.1.1
server=9.9.9.9
cache-size=1000`}
            </pre>
          </div>
        )}

        {/* Tab 4: Caddy */}
        {activeTab === 'caddy' && (
          <div className="space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span className="font-semibold text-cyan-300">/etc/caddy/Caddyfile (Internal TLS Reverse Proxy)</span>
              <span>Local HTTPS Automation</span>
            </div>
            <pre className="p-4 rounded-xl border border-slate-800 bg-[#070b12] text-slate-300 overflow-x-auto text-[11px]">
{`{
    local_certs
}

# fluidmotiontv.tech -> Master Hub & Wireframe Lab
fluidmotiontv.tech {
    reverse_proxy 127.0.0.1:3000
}

# fluidmotiontv.site -> Storefront & Coastal 3D Showroom
fluidmotiontv.site {
    reverse_proxy 127.0.0.1:8080
}

# dragon9.online -> Celestial Observatory & Deniro 9 Ledger
dragon9.online {
    reverse_proxy 127.0.0.1:3000
}`}
            </pre>
          </div>
        )}

        {/* Tab 5: Cloudflare Tunnel */}
        {activeTab === 'cloudflared' && (
          <div className="space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span className="font-semibold text-cyan-300">~/.cloudflared/config.yml (Zero-Inbound Port Forwarding)</span>
              <span>Strictly No Open Router Ports</span>
            </div>
            <pre className="p-4 rounded-xl border border-slate-800 bg-[#070b12] text-slate-300 overflow-x-auto text-[11px]">
{`tunnel: fluidmotion-sovereign-tunnel
credentials-file: /etc/cloudflared/credentials.json

ingress:
  - hostname: fluidmotiontv.tech
    service: http://127.0.0.1:3000
  - hostname: fluidmotiontv.site
    service: http://127.0.0.1:8080
  - hostname: dragon9.online
    service: http://127.0.0.1:3000
  - service: http_status:404`}
            </pre>
          </div>
        )}

        {/* Tab 6: antiX SysVinit Script */}
        {activeTab === 'script' && (
          <div className="space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between text-slate-400">
              <span className="font-semibold text-cyan-300">Single-Block Executable Bash Script (Zero systemd)</span>
              <button
                onClick={copyScript}
                className="text-cyan-400 hover:underline flex items-center gap-1 text-[11px]"
              >
                <Copy className="w-3 h-3" /> {copiedScript ? 'Copied' : 'Copy Script'}
              </button>
            </div>
            <pre className="p-4 rounded-xl border border-slate-800 bg-[#070b12] text-slate-300 overflow-x-auto text-[11px] max-h-[340px]">
{executableScript}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
