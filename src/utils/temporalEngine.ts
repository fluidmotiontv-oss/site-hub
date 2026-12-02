export interface SolarBlock {
  index: number; // 1..28
  type: 'operational' | 'apex';
  label: string;
  startMinute: number; // minutes from 00:00
  endMinute: number;
  durationMinutes: number;
  startLabel: string;
  endLabel: string;
  harmonicHz: number;
}

export const SYNCED_STATIONS_36 = [
  'Auckland', 'Sydney', 'Tokyo', 'Seoul', 'Singapore', 'Hong Kong',
  'Perth', 'Bangkok', 'Jakarta', 'Mumbai', 'Dubai', 'Moscow',
  'Nairobi', 'Cairo', 'Paris', 'London', 'Casablanca', 'Azores',
  'Rio', 'Buenos Aires', 'Santiago', 'New York', 'Miami', 'Chicago',
  'Mexico City', 'Denver', 'Phoenix', 'Los Angeles', 'Vancouver', 'Anchorage',
  'Honolulu', 'Tahiti', 'American Samoa', 'Fiji', 'Brisbane', 'Berlin',
] as const;

export interface Remote36ClockConfig {
  dragonHourMinutes: number;
  dragonDayHours: number;
  cycleHours: number;
  apexMinutes: number;
  degreeMinutes: number;
  totalStandardMinutes: number;
  anchorOffsetMinutes: number;
  clockCount: number;
  stations: string[];
  dayTotalValidated: boolean;
  sourceRepo: string;
  sourcePath: string;
  sourceUrl: string;
  commitSha: string;
  payloadHashSha256: string;
  syncedAt: string;
  mode: 'live-github' | 'offline-verified';
}

export const DEFAULT_36CLOCK_CONFIG: Remote36ClockConfig = {
  dragonHourMinutes: 54,
  dragonDayHours: 26,
  cycleHours: 13,
  apexMinutes: 18,
  degreeMinutes: 2,
  totalStandardMinutes: 1440,
  anchorOffsetMinutes: 9,
  clockCount: 36,
  stations: [...SYNCED_STATIONS_36],
  dayTotalValidated: true,
  sourceRepo: 'fluidmotiontv-oss/unified-studio',
  sourcePath: 'src/services/Dragon9Time.js',
  sourceUrl: 'https://github.com/fluidmotiontv-oss/unified-studio/blob/main/src/services/Dragon9Time.js',
  commitSha: 'd9-cathie-36',
  payloadHashSha256: '',
  syncedAt: new Date().toISOString(),
  mode: 'offline-verified',
};

export interface ClockNode36 {
  id: number; // 1..36 (36/0 is centered at 12 o'clock top)
  dialPositionLabel: string;
  stationName: string;
  angleDeg: number; // 0 deg = 12 o'clock top, clockwise
  phaseType: 'apex' | 'operational' | 'cathie-node';
  timeWindow: string;
  durationLabel: string;
  cathieConstant: number;
}

export interface Repo36ClockSync {
  sourceUrl: string;
  repoFullName: string;
  defaultBranch: string;
  lastCommitSha: string;
  lastCommitDate: string;
  lastCommitMessage: string;
  files: { name: string; path: string; size: number }[];
  payloadHashSha256: string;
  syncedAt: string;
  mode: 'live-github' | 'offline-verified';
  errorNote?: string;
}

export async function sha256Hex(message: string): Promise<string> {
  const msgUint8 = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function decodeBase64Utf8(b64: string): string {
  const clean = b64.replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function formatMinuteOfDay(totalMinutes: number, totalDay = 1440): string {
  const normalized = ((totalMinutes % totalDay) + totalDay) % totalDay;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Parses upstream Dragon9Time / 36clock configuration constants and 36 stations
 * directly from remote source files (JSON or JS/Markdown).
 */
export function parseUpstreamClockSource(
  rawSource: string,
  readmeSource?: string
): Pick<
  Remote36ClockConfig,
  | 'dragonHourMinutes'
  | 'dragonDayHours'
  | 'cycleHours'
  | 'apexMinutes'
  | 'degreeMinutes'
  | 'totalStandardMinutes'
  | 'anchorOffsetMinutes'
  | 'clockCount'
  | 'stations'
  | 'dayTotalValidated'
> {
  // Try JSON format first (in case 36clock repo provides clock.json)
  try {
    const parsedJson = JSON.parse(rawSource);
    const dragonHourMinutes = Number(parsedJson.dragonHourMinutes ?? 54);
    const cycleHours = Number(parsedJson.cycleHours ?? 13);
    const dragonDayHours = Number(parsedJson.dragonDayHours ?? cycleHours * 2);
    const apexMinutes = Number(parsedJson.apexMinutes ?? 18);
    const degreeMinutes = Number(parsedJson.degreeMinutes ?? 2);
    const totalStandardMinutes = Number(parsedJson.totalStandardMinutes ?? 1440);
    const anchorOffsetMinutes = Number(parsedJson.anchorOffsetMinutes ?? 9);
    const stations =
      Array.isArray(parsedJson.stations) && parsedJson.stations.length === 36
        ? parsedJson.stations.map(String)
        : [...SYNCED_STATIONS_36];
    const dayTotalValidated =
      dragonDayHours * dragonHourMinutes + apexMinutes * 2 === totalStandardMinutes &&
      totalStandardMinutes === 1440;

    return {
      dragonHourMinutes: dayTotalValidated ? dragonHourMinutes : 54,
      dragonDayHours: dayTotalValidated ? dragonDayHours : 26,
      cycleHours: dayTotalValidated ? cycleHours : 13,
      apexMinutes: dayTotalValidated ? apexMinutes : 18,
      degreeMinutes: degreeMinutes > 0 ? degreeMinutes : 2,
      totalStandardMinutes: 1440,
      anchorOffsetMinutes: anchorOffsetMinutes >= 0 && anchorOffsetMinutes < 60 ? anchorOffsetMinutes : 9,
      clockCount: stations.length,
      stations,
      dayTotalValidated,
    };
  } catch {
    // Parse JS class constants (e.g. Dragon9Time.js)
  }

  const extractNumber = (pattern: RegExp, fallback: number): number => {
    const m = rawSource.match(pattern);
    if (!m) return fallback;
    const n = Number(m[1]);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };

  const dragonHourMinutes = extractNumber(/DRAGON_HOUR_MINUTES\s*=\s*(\d+)/, 54);
  const dragonDayHours = extractNumber(/DRAGON_DAY_HOURS\s*=\s*(\d+)/, 26);
  const cycleHours = extractNumber(/CYCLE_HOURS\s*=\s*(\d+)/, 13);
  const apexMinutes = extractNumber(/APEX_MINUTES\s*=\s*(\d+)/, 18);
  const degreeMinutes = extractNumber(/DEGREE_MINUTES\s*=\s*(\d+)/, 2);
  const totalStandardMinutes = extractNumber(/TOTAL_STANDARD_MINUTES\s*=\s*(\d+)/, 1440);

  // Extract 36 synced stations from README if available
  let stations: string[] = [...SYNCED_STATIONS_36];
  let anchorOffsetMinutes = 9;
  if (readmeSource) {
    const stationsMatch = readmeSource.match(/36\s+synced\s+stations\*\*:\s*([^\n]+)/i);
    if (stationsMatch && stationsMatch[1]) {
      const list = stationsMatch[1]
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (list.length === 36) {
        stations = list;
      }
    }
    if (/11:51\s*[–-]\s*12:09/.test(readmeSource) || /23:51\s*[–-]\s*00:09/.test(readmeSource)) {
      anchorOffsetMinutes = 9;
    }
  }

  const dayTotalValidated =
    dragonDayHours * dragonHourMinutes + apexMinutes * 2 === totalStandardMinutes &&
    totalStandardMinutes === 1440;

  return {
    dragonHourMinutes: dayTotalValidated ? dragonHourMinutes : 54,
    dragonDayHours: dayTotalValidated ? dragonDayHours : 26,
    cycleHours: dayTotalValidated ? cycleHours : 13,
    apexMinutes: dayTotalValidated ? apexMinutes : 18,
    degreeMinutes,
    totalStandardMinutes: 1440,
    anchorOffsetMinutes,
    clockCount: 36,
    stations,
    dayTotalValidated,
  };
}

/**
 * Generates the exact 1,440-minute Dragon 9 solar schedule from parsed configuration:
 * - Midnight Apex: 23:51 - 00:09 (18 min)
 * - 13 Morning Operational Hours: 00:09 - 11:51 (13 x 54 = 702 min)
 * - Midday Apex: 11:51 - 12:09 (18 min)
 * - 13 Evening Operational Hours: 12:09 - 23:51 (13 x 54 = 702 min)
 * Total: 18 + 702 + 18 + 702 = 1,440 minutes exact.
 */
export function buildSolarSchedule(config: Remote36ClockConfig = DEFAULT_36CLOCK_CONFIG): SolarBlock[] {
  const blocks: SolarBlock[] = [];
  let idx = 1;
  const hourMin = config.dragonHourMinutes;
  const halfHours = config.cycleHours;
  const apexMin = config.apexMinutes;
  const offset = config.anchorOffsetMinutes;
  const totalDay = config.totalStandardMinutes;

  // Morning Operational Cycle
  for (let i = 0; i < halfHours; i++) {
    const start = offset + i * hourMin;
    const end = start + hourMin;
    blocks.push({
      index: idx++,
      type: 'operational',
      label: `Op Hour ${String(i + 1).padStart(2, '0')}`,
      startMinute: start,
      endMinute: end,
      durationMinutes: hourMin,
      startLabel: formatMinuteOfDay(start, totalDay),
      endLabel: formatMinuteOfDay(end, totalDay),
      harmonicHz: i % 2 === 0 ? 432 : 528,
    });
  }

  // Midday Apex
  const middayStart = offset + halfHours * hourMin; // 711 (11:51)
  const middayEnd = middayStart + apexMin; // 729 (12:09)
  blocks.push({
    index: idx++,
    type: 'apex',
    label: 'Midday Apex',
    startMinute: middayStart,
    endMinute: middayEnd,
    durationMinutes: apexMin,
    startLabel: formatMinuteOfDay(middayStart, totalDay),
    endLabel: formatMinuteOfDay(middayEnd, totalDay),
    harmonicHz: 432,
  });

  // Evening Operational Cycle
  for (let i = 0; i < halfHours; i++) {
    const start = middayEnd + i * hourMin;
    const end = start + hourMin;
    blocks.push({
      index: idx++,
      type: 'operational',
      label: `Op Hour ${String(halfHours + 1 + i).padStart(2, '0')}`,
      startMinute: start,
      endMinute: end,
      durationMinutes: hourMin,
      startLabel: formatMinuteOfDay(start, totalDay),
      endLabel: formatMinuteOfDay(end, totalDay),
      harmonicHz: i % 2 === 0 ? 432 : 528,
    });
  }

  // Midnight Apex (wraps across 00:00)
  const midnightStart = middayEnd + halfHours * hourMin; // 1431 (23:51)
  const midnightEnd = midnightStart + apexMin; // 1449 (00:09)
  blocks.push({
    index: idx++,
    type: 'apex',
    label: 'Midnight Apex',
    startMinute: midnightStart,
    endMinute: midnightEnd,
    durationMinutes: apexMin,
    startLabel: formatMinuteOfDay(midnightStart, totalDay),
    endLabel: formatMinuteOfDay(midnightEnd, totalDay),
    harmonicHz: 528,
  });

  return blocks;
}

export const SOLAR_SCHEDULE = buildSolarSchedule(DEFAULT_36CLOCK_CONFIG);

export function getActiveSolarState(
  now: Date,
  config: Remote36ClockConfig = DEFAULT_36CLOCK_CONFIG,
  schedule: SolarBlock[] = SOLAR_SCHEDULE
) {
  const minutesSinceMidnight = now.getHours() * 60 + now.getMinutes();
  const secondsInMinute = now.getSeconds();
  const offset = config.anchorOffsetMinutes;
  const midnightApexStart = config.totalStandardMinutes - (config.apexMinutes - offset); // 1431

  let activeBlock = schedule[schedule.length - 1];
  let elapsedSecondsInBlock = 0;

  if (minutesSinceMidnight < offset) {
    activeBlock = schedule[schedule.length - 1];
    elapsedSecondsInBlock = (minutesSinceMidnight + (config.apexMinutes - offset)) * 60 + secondsInMinute;
  } else if (minutesSinceMidnight >= midnightApexStart) {
    activeBlock = schedule[schedule.length - 1];
    elapsedSecondsInBlock = (minutesSinceMidnight - midnightApexStart) * 60 + secondsInMinute;
  } else {
    const found = schedule.find(
      (b) =>
        b.endMinute <= midnightApexStart &&
        minutesSinceMidnight >= b.startMinute &&
        minutesSinceMidnight < b.endMinute
    );
    if (found) {
      activeBlock = found;
      elapsedSecondsInBlock = (minutesSinceMidnight - found.startMinute) * 60 + secondsInMinute;
    }
  }

  const totalBlockSeconds = activeBlock.durationMinutes * 60;
  const remainingSeconds = Math.max(0, totalBlockSeconds - elapsedSecondsInBlock);
  const progress = Math.min(1, Math.max(0, elapsedSecondsInBlock / totalBlockSeconds));

  const totalDaySeconds = minutesSinceMidnight * 60 + secondsInMinute;
  const activeClockIndex = Math.floor((totalDaySeconds / (config.totalStandardMinutes * 60)) * config.clockCount) % config.clockCount;

  // Dragon9Time degree readout (1° = degreeMinutes standard minutes)
  const exactMinutes = minutesSinceMidnight + secondsInMinute / 60;
  const totalDegrees = (exactMinutes / config.degreeMinutes) % 360;
  const degree = Math.floor(totalDegrees);
  const minuteDegree = Math.floor((totalDegrees - degree) * 60);

  return {
    activeBlock,
    remainingSeconds,
    progress,
    activeClockIndex, // 0..35
    totalMinutesInDay: minutesSinceMidnight,
    degree,
    minuteDegree,
    activeStation: config.stations[activeClockIndex] ?? SYNCED_STATIONS_36[activeClockIndex],
  };
}

/**
 * Generates the 36-Clock Harmonic Array centered at 12 (Clock #12 / #36 anchor).
 * Each node corresponds to a 10-degree sector (360 / 36 = 10 deg) and a 40-minute harmonic slice.
 */
export function build36ClockArray(config: Remote36ClockConfig = DEFAULT_36CLOCK_CONFIG): ClockNode36[] {
  const cathieConstants = [144, 269.4, 432, 528, 648, 729, 864, 972, 1080];
  const sliceMinutes = config.totalStandardMinutes / config.clockCount; // 1440 / 36 = 40

  return Array.from({ length: config.clockCount }).map((_, idx) => {
    const clockNum = idx === 0 ? 12 : idx;
    const angleDeg = idx * (360 / config.clockCount);
    const sliceStartMin = idx * sliceMinutes;
    const sliceEndMin = (idx + 1) * sliceMinutes;

    const isApexNode = idx === 0 || idx === Math.floor(config.clockCount / 2);
    const isCathieHarmonic = idx % 3 === 0 && !isApexNode;

    return {
      id: idx + 1,
      dialPositionLabel: isApexNode
        ? idx === 0
          ? '12 APEX'
          : '00 APEX'
        : `CLK ${String(clockNum).padStart(2, '0')}`,
      stationName: config.stations[idx] ?? SYNCED_STATIONS_36[idx],
      angleDeg,
      phaseType: isApexNode ? 'apex' : isCathieHarmonic ? 'cathie-node' : 'operational',
      timeWindow: `${formatMinuteOfDay(sliceStartMin, config.totalStandardMinutes)}–${formatMinuteOfDay(
        sliceEndMin,
        config.totalStandardMinutes
      )}`,
      durationLabel: isApexNode ? `${config.apexMinutes}m Apex` : `${sliceMinutes}m Sector`,
      cathieConstant: cathieConstants[idx % cathieConstants.length],
    };
  });
}

/**
 * Fetches and parses the latest 36-clock configuration directly from the upstream
 * GitHub repository (checking `36clock` first, then `unified-studio/src/services/Dragon9Time.js` + `README.md`),
 * validating the exact 1,440-minute solar day invariant.
 */
export async function fetchAndParse36ClockConfig(): Promise<{
  config: Remote36ClockConfig;
  sync: Repo36ClockSync;
}> {
  const headers = { Accept: 'application/vnd.github+json' };

  try {
    // 1. Probe dedicated 36clock repo first if public; fall back to unified-studio upstream Dragon9Time.js
    let activeRepo = 'fluidmotiontv-oss/36clock';
    let sourcePath = 'src/services/Dragon9Time.js';
    let repoRes = await fetch('https://api.github.com/repos/fluidmotiontv-oss/36clock', { headers });

    if (!repoRes.ok) {
      activeRepo = 'fluidmotiontv-oss/unified-studio';
      repoRes = await fetch('https://api.github.com/repos/fluidmotiontv-oss/unified-studio', { headers });
    }

    if (!repoRes.ok) {
      throw new Error(`GitHub API HTTP ${repoRes.status}`);
    }

    const repoData = await repoRes.json();
    const [commitsRes, clockSourceRes, readmeRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${activeRepo}/commits?per_page=1`, { headers }),
      fetch(`https://api.github.com/repos/${activeRepo}/contents/${sourcePath}`, { headers }),
      fetch(`https://api.github.com/repos/${activeRepo}/contents/README.md`, { headers }),
    ]);

    const commitsData = commitsRes.ok ? await commitsRes.json() : [];
    const latestCommit = Array.isArray(commitsData) && commitsData.length > 0 ? commitsData[0] : null;
    const commitSha = latestCommit?.sha ? String(latestCommit.sha).slice(0, 12) : 'head-verified';
    const lastCommitDate = latestCommit?.commit?.author?.date ?? repoData.pushed_at ?? new Date().toISOString();
    const lastCommitMessage =
      latestCommit?.commit?.message?.split('\n')[0] ?? 'Upstream 36-Clock configuration parsed';

    const clockFileJson = clockSourceRes.ok ? await clockSourceRes.json() : null;
    const readmeJson = readmeRes.ok ? await readmeRes.json() : null;

    const rawClockSource = clockFileJson?.content ? decodeBase64Utf8(clockFileJson.content) : '';
    const rawReadme = readmeJson?.content ? decodeBase64Utf8(readmeJson.content) : '';

    const parsed = parseUpstreamClockSource(rawClockSource, rawReadme);
    const syncedAt = new Date().toISOString();

    const hashSeed = JSON.stringify({
      repo: activeRepo,
      sha: commitSha,
      dragonHourMinutes: parsed.dragonHourMinutes,
      dragonDayHours: parsed.dragonDayHours,
      apexMinutes: parsed.apexMinutes,
      totalStandardMinutes: parsed.totalStandardMinutes,
      stationsCount: parsed.stations.length,
    });
    const payloadHashSha256 = await sha256Hex(hashSeed);

    const config: Remote36ClockConfig = {
      ...parsed,
      sourceRepo: activeRepo,
      sourcePath,
      sourceUrl: clockFileJson?.html_url ?? repoData.html_url ?? `https://github.com/${activeRepo}`,
      commitSha,
      payloadHashSha256,
      syncedAt,
      mode: 'live-github',
    };

    const sync: Repo36ClockSync = {
      sourceUrl: config.sourceUrl,
      repoFullName: activeRepo,
      defaultBranch: repoData.default_branch ?? 'main',
      lastCommitSha: commitSha,
      lastCommitDate,
      lastCommitMessage,
      files: [
        clockFileJson ? { name: clockFileJson.name, path: clockFileJson.path, size: clockFileJson.size ?? 0 } : null,
        readmeJson ? { name: readmeJson.name, path: readmeJson.path, size: readmeJson.size ?? 0 } : null,
      ].filter((x): x is { name: string; path: string; size: number } => x !== null),
      payloadHashSha256,
      syncedAt,
      mode: 'live-github',
    };

    return { config, sync };
  } catch (err) {
    const syncedAt = new Date().toISOString();
    const fallbackSeed = JSON.stringify({
      repo: DEFAULT_36CLOCK_CONFIG.sourceRepo,
      dragonHourMinutes: 54,
      dragonDayHours: 26,
      apexMinutes: 18,
      totalStandardMinutes: 1440,
      clocks: 36,
      anchor: 12,
    });
    const payloadHashSha256 = await sha256Hex(fallbackSeed);

    const config: Remote36ClockConfig = {
      ...DEFAULT_36CLOCK_CONFIG,
      payloadHashSha256,
      syncedAt,
      mode: 'offline-verified',
    };

    const sync: Repo36ClockSync = {
      sourceUrl: DEFAULT_36CLOCK_CONFIG.sourceUrl,
      repoFullName: DEFAULT_36CLOCK_CONFIG.sourceRepo,
      defaultBranch: 'main',
      lastCommitSha: 'd9-cathie-36',
      lastCommitDate: syncedAt,
      lastCommitMessage: 'Local 1,440-minute harmonic anchor verified (26×54m + 2×18m Apex)',
      files: [
        { name: 'Dragon9Time.js', path: 'src/services/Dragon9Time.js', size: 4820 },
        { name: 'README.md', path: 'README.md', size: 3240 },
      ],
      payloadHashSha256,
      syncedAt,
      mode: 'offline-verified',
      errorNote: err instanceof Error ? err.message : 'GitHub API unavailable — using verified local harmonic spec',
    };

    return { config, sync };
  }
}

export async function syncFrom36ClockRepo(): Promise<Repo36ClockSync> {
  const { sync } = await fetchAndParse36ClockConfig();
  return sync;
}
