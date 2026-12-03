import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, ExternalLink, Eye, Info, Plus, ShieldCheck, ShoppingBag, Trash2, X } from 'lucide-react';
import { sha256Hex } from '../utils/temporalEngine';

const HARMONIC_PRICING_TIERS = [3, 9, 18, 27, 54, 270, 540, 810, 1800, 2700, 5400] as const;
const PAYPAL_BUSINESS_EMAIL = 'fluidmotion.tv@gmail.com';
const D9_PER_NZD = 9; // $54 NZD = 486 D9 tokens

interface Publication {
  id: string;
  title: string;
  author: string;
  defaultPrice: (typeof HARMONIC_PRICING_TIERS)[number];
  availableTiers: (typeof HARMONIC_PRICING_TIERS)[number][];
  summary: string;
  format: string;
  chapterTitle: string;
  excerpt: string;
}

interface CartItem {
  uid: string;
  title: string;
  author: string;
  priceNzd: number;
  d9Minted: number;
}

interface LedgerBlock {
  blockIndex: number;
  timestamp: string;
  reference: string;
  amountNzd: number;
  d9Minted: number;
  prevHash: string;
  blockHash: string;
}

const PUBLICATIONS: Publication[] = [
  {
    id: 'distinguished-thoughts',
    title: 'Distinguished Thoughts',
    author: 'Dr. Agonine',
    defaultPrice: 54,
    availableTiers: [9, 18, 27, 54, 270],
    summary: 'Collected philosophical essays on sovereign cognition, coastal observation, and harmonic wave mechanics.',
    format: 'Digital Monograph · PDF & EPUB',
    chapterTitle: 'Chapter IV: Cognitive Sovereignty on the Wild Coast',
    excerpt:
      'True sovereignty is not an assertion of authority over others, but the absolute preservation of one’s own computational and mental clarity against the cacophony of corporate telemetry. When the Tasman tide recedes at Tauranganui, the harmonic interval between wave sets mirrors the 432 Hz resting curve of biological neural structures...',
  },
  {
    id: 'fluid-motion-future',
    title: 'The Fluid Motion of the Future',
    author: 'Dr. Agonine',
    defaultPrice: 54,
    availableTiers: [18, 27, 54, 270, 540],
    summary: 'Architectural treatise on coastal digital sanctuaries, spatial UI principles, and zero-tracking publishing.',
    format: 'Illustrated Digital Edition · PDF',
    chapterTitle: 'Section 2: Spatial UI Principles & Hydro-Kinetic Flow',
    excerpt:
      'Spatial user interfaces must mirror the fluidity of hydrodynamic lift. A control surface should not behave like a rigid desktop window; rather, it should deform gracefully under kinetic attention like a hydrofoil slicing coastal swell. By eliminating pill-badge clutter and ungrounded elevation shadows, the digital canvas becomes an unpolluted window into real-world craft...',
  },
  {
    id: 'dragon9-temporal-guide',
    title: 'Dragon 9 Temporal Guide',
    author: 'Dragon 9 Research',
    defaultPrice: 270,
    availableTiers: [54, 270, 540, 810, 1800, 2700, 5400],
    summary: 'Comprehensive reference covering the 36-Clock Harmonic Array, 26×54m solar hours, and dual 18m Apex windows.',
    format: 'Archival Compendium · PDF',
    chapterTitle: 'The 1,440-Minute Solar Day: Cathie Constants & Apex Anchors',
    excerpt:
      'The solar day comprises exactly 1,440 minutes. Rather than conforming to arbitrary civil subdivisions, the Dragon 9 harmonic engine allocates 26 operational hours of 54 minutes (1,404 minutes) beginning 00:09 after midnight, flanked by two 18-minute Apex reset intervals (11:51–12:09 and 23:51–00:09). Each 10-degree sector on the 36-clock dial corresponds to 40 minutes of solar arc...',
  },
  {
    id: 'hydroponic-33',
    title: 'Hydroponic 33',
    author: 'Fluid Motion TV Press',
    defaultPrice: 27,
    availableTiers: [3, 9, 18, 27, 54],
    summary: 'Complete West Coast botanical guide to closed-loop mineral cultivation and harmonic photoperiod timing.',
    format: 'Field Handbook · PDF & EPUB',
    chapterTitle: 'Protocol 33: Closed-Loop Mineral Ratios in Coastal Microclimates',
    excerpt:
      'In high-salinity coastal air, botanical transpiration behaves atypically. Protocol 33 utilizes localized rainwater collection buffered by sea-kelp mineral extracts and timed photoperiod harmonics aligned with solar morning hours 01 through 06. The result is nutrient-dense, closed-loop growth independent of external industrial supply chains...',
  },
];

export default function StorefrontLedger() {
  const [selectedTiers, setSelectedTiers] = useState<Record<string, number>>({
    'distinguished-thoughts': 54,
    'fluid-motion-future': 54,
    'dragon9-temporal-guide': 270,
    'hydroponic-33': 27,
  });
  const [cart, setCart] = useState<CartItem[]>([]);
  const [ledgerBlocks, setLedgerBlocks] = useState<LedgerBlock[]>([]);
  const [chainValid, setChainValid] = useState(true);
  const [previewPub, setPreviewPub] = useState<Publication | null>(null);

  useEffect(() => {
    const initGenesis = async () => {
      const prevHash = '0000000000000000000000000000000000000000000000000000000000000000';
      const ts = '2026-12-02T00:09:00.000Z';
      const reference = 'Genesis · Distinguished Thoughts (Dr. Agonine)';
      const amountNzd = 54;
      const d9Minted = 486;
      const blockHash = await sha256Hex(`${0}|${ts}|${reference}|${amountNzd}|${d9Minted}|${prevHash}`);
      setLedgerBlocks([
        {
          blockIndex: 0,
          timestamp: ts,
          reference,
          amountNzd,
          d9Minted,
          prevHash,
          blockHash,
        },
      ]);
    };
    initGenesis();
  }, []);

  const addToCart = (pub: Publication) => {
    const priceNzd = selectedTiers[pub.id] ?? pub.defaultPrice;
    const d9Minted = priceNzd * D9_PER_NZD;
    setCart((prev) => [
      ...prev,
      {
        uid: `${pub.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: pub.title,
        author: pub.author,
        priceNzd,
        d9Minted,
      },
    ]);
  };

  const removeFromCart = (uid: string) => {
    setCart((prev) => prev.filter((item) => item.uid !== uid));
  };

  const totalNzd = cart.reduce((sum, item) => sum + item.priceNzd, 0);
  const totalD9 = cart.reduce((sum, item) => sum + item.d9Minted, 0);

  const mintTestIpnBlock = async () => {
    if (cart.length === 0 || ledgerBlocks.length === 0) return;
    const last = ledgerBlocks[ledgerBlocks.length - 1];
    const nextIndex = last.blockIndex + 1;
    const ts = new Date().toISOString();
    const reference = cart.map((c) => c.title).join(', ');
    const blockHash = await sha256Hex(
      `${nextIndex}|${ts}|${reference}|${totalNzd}|${totalD9}|${last.blockHash}`
    );

    const nextChain = [
      ...ledgerBlocks,
      {
        blockIndex: nextIndex,
        timestamp: ts,
        reference,
        amountNzd: totalNzd,
        d9Minted: totalD9,
        prevHash: last.blockHash,
        blockHash,
      },
    ];
    setLedgerBlocks(nextChain);
    setChainValid(true);
  };

  const verifyLedgerChain = async () => {
    let valid = true;
    for (let i = 0; i < ledgerBlocks.length; i++) {
      const b = ledgerBlocks[i];
      const expectedPrev =
        i === 0
          ? '0000000000000000000000000000000000000000000000000000000000000000'
          : ledgerBlocks[i - 1].blockHash;
      const expectedHash = await sha256Hex(
        `${b.blockIndex}|${b.timestamp}|${b.reference}|${b.amountNzd}|${b.d9Minted}|${expectedPrev}`
      );
      if (b.prevHash !== expectedPrev || b.blockHash !== expectedHash) {
        valid = false;
        break;
      }
    }
    setChainValid(valid);
  };

  const paypalCheckoutUrl = `https://www.paypal.com/cgi-bin/webscr?cmd=_xclick&business=${encodeURIComponent(
    PAYPAL_BUSINESS_EMAIL
  )}&item_name=${encodeURIComponent(
    cart.map((c) => `${c.title} ($${c.priceNzd} NZD)`).join(' + ')
  )}&amount=${totalNzd}&currency_code=NZD`;

  return (
    <div className="space-y-8">
      {/* Strict Exclusion Notice & Policy */}
      <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-200">
        <Info className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-semibold text-amber-100">Harmonic Storefront Directives & Sovereign Scope:</span>
          <p className="text-amber-200/90 leading-relaxed">
            All prices strictly adhere to harmonic multiples of 3 and 9 (<strong className="font-mono">$3, $9, $18, $27, $54, $270, $540, $810, $1,800, $2,700, $5,400</strong>).
            Raw software source code and automation scripts are <strong className="text-amber-100 underline">strictly excluded</strong> from public sale; storefront transactions are dedicated exclusively to finished digital publications and monographs.
          </p>
        </div>
      </div>

      {/* Publications Catalog */}
      <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <h2 className="text-xl font-semibold text-white">Sovereign Publications Gallery (Pillars 1–4)</h2>
            <p className="text-xs text-slate-400 mt-1">
              Digital editions only · Multiples of 3 & 9 · $54 NZD = 486 D9 minted via local SHA-256 IPN ledger
            </p>
          </div>
          <div className="text-xs font-mono text-slate-300">
            PayPal Account: <span className="text-cyan-400">{PAYPAL_BUSINESS_EMAIL}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PUBLICATIONS.map((pub) => {
            const activePrice = selectedTiers[pub.id] ?? pub.defaultPrice;
            const d9Amount = activePrice * D9_PER_NZD;
            return (
              <div
                key={pub.id}
                className="rounded-xl border border-slate-800 bg-[#070b12] p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span>
                      {pub.author} · {pub.format}
                    </span>
                    <span className="font-mono text-emerald-400 font-semibold tabular-nums">
                      ${activePrice} NZD
                    </span>
                  </div>

                  <h3 className="text-lg font-semibold text-white flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-cyan-400 shrink-0" />
                      <span>{pub.title}</span>
                    </span>
                    <button
                      onClick={() => setPreviewPub(pub)}
                      className="text-xs font-mono text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-normal"
                    >
                      <Eye className="w-3.5 h-3.5" /> Read Preview
                    </button>
                  </h3>

                  <p className="text-sm text-slate-400 leading-relaxed">{pub.summary}</p>
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-800/80">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-slate-500 mr-1">Harmonic Tier:</span>
                    {pub.availableTiers.map((tier) => (
                      <button
                        key={tier}
                        onClick={() => setSelectedTiers((prev) => ({ ...prev, [pub.id]: tier }))}
                        className={`px-2.5 py-1 rounded font-mono text-xs border transition-colors ${
                          activePrice === tier
                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 font-semibold'
                            : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                        }`}
                      >
                        ${tier}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                      Mints <strong className="text-cyan-300">{d9Amount.toLocaleString()} D9</strong>
                    </span>
                    <button
                      onClick={() => addToCart(pub)}
                      className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Edition
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Active Order & PayPal Checkout */}
        {cart.length > 0 && (
          <div className="rounded-xl border border-cyan-500/35 bg-slate-900/70 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShoppingBag className="w-4 h-4 text-cyan-400" />
                <span>Order Summary ({cart.length})</span>
              </div>
              <button
                onClick={() => setCart([])}
                className="text-xs text-slate-400 hover:text-white"
              >
                Clear Order
              </button>
            </div>

            <div className="divide-y divide-slate-800">
              {cart.map((item) => (
                <div key={item.uid} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                  <div className="min-w-0">
                    <span className="text-white font-medium">{item.title}</span>
                    <span className="text-xs text-slate-400 ml-2">by {item.author}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-mono text-xs tabular-nums">
                    <span className="text-emerald-400">${item.priceNzd} NZD</span>
                    <span className="text-cyan-300">{item.d9Minted.toLocaleString()} D9</span>
                    <button
                      onClick={() => removeFromCart(item.uid)}
                      aria-label={`Remove ${item.title}`}
                      className="text-slate-500 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="font-mono text-sm tabular-nums">
                Total: <strong className="text-emerald-400">${totalNzd.toLocaleString()} NZD</strong> · Mint:{' '}
                <strong className="text-cyan-300">{totalD9.toLocaleString()} D9</strong>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={mintTestIpnBlock}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-medium whitespace-nowrap"
                >
                  Simulate IPN Ledger Mint
                </button>
                <a
                  href={paypalCheckoutUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap"
                >
                  Checkout via PayPal <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal / Chapter Excerpt Drawer */}
      {previewPub && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="rounded-xl border border-slate-800 bg-[#0b111c] max-w-2xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider">{previewPub.author}</span>
                <h3 className="text-lg font-bold text-white mt-0.5">{previewPub.title}</h3>
                <p className="text-xs text-slate-400 mt-1">{previewPub.chapterTitle}</p>
              </div>
              <button
                onClick={() => setPreviewPub(null)}
                className="p-1 rounded text-slate-400 hover:text-white"
                aria-label="Close Preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-lg bg-[#070b12] border border-slate-800/80 text-sm text-slate-300 leading-relaxed max-h-[300px] overflow-y-auto font-serif italic">
              "{previewPub.excerpt}"
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs text-slate-400">
              <span className="font-mono">Format: {previewPub.format}</span>
              <button
                onClick={() => {
                  addToCart(previewPub);
                  setPreviewPub(null);
                }}
                className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add to Order (${selectedTiers[previewPub.id]} NZD)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deniro 9 (Harmony Notes) SHA-256 Ledger Constellation */}
      <div className="rounded-xl border border-slate-800 bg-[#0b111c] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-white">Deniro 9 SHA-256 Hash-Chained Ledger</h3>
            <p className="text-xs text-slate-400">
              Endpoints: <code className="font-mono text-cyan-400">/paypal-ipn</code> &{' '}
              <code className="font-mono text-cyan-400">/api/v1/ledger</code> · Harmonic ratio 9 D9 per $1 NZD ($54 NZD = 486 D9)
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`text-xs font-medium flex items-center gap-1.5 ${
                chainValid ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {chainValid ? 'SHA-256 Chain Verified' : 'Chain Mismatch'}
            </span>
            <button
              onClick={verifyLedgerChain}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" /> Verify Chain
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 pr-4 font-medium">Block</th>
                <th className="py-2.5 pr-4 font-medium">Publication / Reference</th>
                <th className="py-2.5 pr-4 font-medium text-right">NZD</th>
                <th className="py-2.5 pr-4 font-medium text-right">D9 Minted</th>
                <th className="py-2.5 font-medium">Block Hash (SHA-256)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {ledgerBlocks.map((b) => (
                <tr key={b.blockIndex} className="text-slate-300">
                  <td className="py-2.5 pr-4 font-semibold text-cyan-300 tabular-nums">#{b.blockIndex}</td>
                  <td className="py-2.5 pr-4 font-sans text-slate-200">{b.reference}</td>
                  <td className="py-2.5 pr-4 text-right text-emerald-400 tabular-nums">${b.amountNzd}</td>
                  <td className="py-2.5 pr-4 text-right text-cyan-300 tabular-nums">{b.d9Minted} D9</td>
                  <td className="py-2.5 text-slate-400 truncate max-w-[220px]" title={b.blockHash}>
                    {b.blockHash.slice(0, 24)}…
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
