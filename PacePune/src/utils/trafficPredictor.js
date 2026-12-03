import { IS_HOSTED_DEMO } from '../data/hostedDemo.js';
import { distanceKm } from './osmRouting.js';

/**
 * Pune major office hubs and transit corridors used for office-timings traffic & delay prediction.
 */
export const PUNE_OFFICE_CORRIDORS = [
  {
    id: 'nagar-eon',
    name: 'Nagar Road · Ramwadi → EON IT Park (Kharadi)',
    hub: 'EON IT Park / World Trade Center Kharadi',
    routes: ['165', '167', '149'],
    officeShift: '09:00–10:45 IST inbound · 17:45–20:15 IST outbound',
    peakDirectionAm: 'Eastbound (towards Kharadi)',
    peakDirectionPm: 'Westbound (towards Shivajinagar)',
    baseAmDelayMin: 12,
    basePmDelayMin: 15,
    coords: [
      [73.8907, 18.5469],
      [73.9136, 18.5529],
      [73.9318, 18.5542],
      [73.9412, 18.5535],
      [73.9516, 18.5515]
    ]
  },
  {
    id: 'baner-hinjewadi',
    name: 'University – Baner – Hinjewadi IT Corridor',
    hub: 'Hinjewadi Phase 1 & Balewadi High Street',
    routes: ['100'],
    officeShift: '08:45–10:30 IST inbound · 18:00–20:45 IST outbound',
    peakDirectionAm: 'North-westbound (towards Hinjewadi)',
    peakDirectionPm: 'South-eastbound (towards Shivajinagar / PMC)',
    baseAmDelayMin: 14,
    basePmDelayMin: 17,
    coords: [
      [73.8475, 18.5322],
      [73.8285, 18.5430],
      [73.8065, 18.5592],
      [73.7660, 18.5790],
      [73.7389, 18.5913]
    ]
  },
  {
    id: 'central-core',
    name: 'Swargate – Deccan – Shivajinagar Civic Core',
    hub: 'JM Road, FC Road & Shivajinagar Offices',
    routes: ['2', '158'],
    officeShift: '09:30–11:15 IST inbound · 17:30–19:45 IST outbound',
    peakDirectionAm: 'Northbound (towards Shivajinagar)',
    peakDirectionPm: 'Southbound (towards Swargate)',
    baseAmDelayMin: 8,
    basePmDelayMin: 11,
    coords: [
      [73.8588, 18.5015],
      [73.8560, 18.5125],
      [73.8418, 18.5159],
      [73.8414, 18.5196],
      [73.8484, 18.5314]
    ]
  },
  {
    id: 'station-magarpatta',
    name: 'Pune Station – Koregaon Park – Hadapsar / Magarpatta',
    hub: 'Magarpatta Cybercity & Camp Commercial Zone',
    routes: ['165', '149'],
    officeShift: '09:00–10:30 IST inbound · 18:00–20:30 IST outbound',
    peakDirectionAm: 'Eastbound (towards Magarpatta / Hadapsar)',
    peakDirectionPm: 'Westbound (towards Pune Station)',
    baseAmDelayMin: 10,
    basePmDelayMin: 13,
    coords: [
      [73.8732, 18.5276],
      [73.8935, 18.5362],
      [73.9140, 18.5250],
      [73.9270, 18.5130],
      [73.9380, 18.5040]
    ]
  }
];

export const OFFICE_TIME_WINDOWS = [
  { id: 'live', label: 'Current IST clock' },
  { id: 'am_peak', label: '09:30 IST · Office login rush', hour: 9.5, weekday: true },
  { id: 'midday', label: '13:30 IST · Midday / lunch', hour: 13.5, weekday: true },
  { id: 'pm_peak', label: '18:30 IST · Office logout rush', hour: 18.5, weekday: true },
  { id: 'offpeak', label: '22:00 IST · Off-peak', hour: 22.0, weekday: true }
];

function getIstTimeParts(nowMs = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).formatToParts(new Date(nowMs));
  const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  const hour = Number(map.hour || 0) + Number(map.minute || 0) / 60;
  const weekday = !['Sat', 'Sun'].includes(map.weekday);
  return { hour, weekday, label: `${map.hour}:${map.minute} IST (${map.weekday})` };
}

function officePressureAt(hour, weekday) {
  const dayFactor = weekday ? 1.0 : 0.45;
  // Gaussian peaks around 09:45 IST (morning office login) and 18:35 IST (evening office logout)
  const amWave = Math.exp(-(((hour - 9.75) / 1.15) ** 2));
  const pmWave = Math.exp(-(((hour - 18.6) / 1.35) ** 2));
  const lunchWave = 0.28 * Math.exp(-(((hour - 13.5) / 0.8) ** 2));
  const intensity = Math.min(1, (Math.max(amWave, pmWave, lunchWave) * 0.95 + 0.08) * dayFactor);
  const phase =
    amWave > 0.45 && weekday
      ? 'Morning office arrival peak'
      : pmWave > 0.45 && weekday
        ? 'Evening office exit peak'
        : lunchWave > 0.2
          ? 'Midday / lunch movement'
          : weekday
            ? 'Off-peak weekday'
            : 'Weekend traffic';

  return { intensity, phase, isAm: amWave >= pmWave };
}

function nearestTomTomIncidents(corridorCoords, incidents) {
  if (!incidents?.length || !corridorCoords?.length) return [];
  return incidents.filter((inc) => {
    if (!inc.center) return false;
    return corridorCoords.some((pt) => distanceKm(pt, inc.center) <= 2.2);
  });
}

/**
 * Predicts corridor traffic & transit delays by combining:
 * 1) Pune office-hour commute waves (IST weekday login/logout timings)
 * 2) Live TomTom Traffic Incidents v5 (delaySeconds & magnitudeOfDelay) when configured
 * 3) Live PMPML reporting fleet density (if available)
 */
export function buildTrafficDelayPredictions({
  tomtomIncidents = [],
  vehicles = [],
  windowId = 'live',
  nowMs = Date.now()
}) {
  const preset = OFFICE_TIME_WINDOWS.find((w) => w.id === windowId);
  const ist = getIstTimeParts(nowMs);
  const evalHour = preset && preset.id !== 'live' ? preset.hour : ist.hour;
  const evalWeekday = preset && preset.id !== 'live' ? preset.weekday : ist.weekday;
  const pressure = officePressureAt(evalHour, evalWeekday);

  const corridors = PUNE_OFFICE_CORRIDORS.map((corridor) => {
    const baseDelay = pressure.isAm ? corridor.baseAmDelayMin : corridor.basePmDelayMin;
    const officeDelayMin = Math.round(baseDelay * pressure.intensity);
    const matchedTomTom = nearestTomTomIncidents(corridor.coords, tomtomIncidents);
    const tomtomDelayMin = matchedTomTom.reduce((max, inc) => Math.max(max, inc.delayMinutes || 0), 0);

    const routeVehicles = vehicles.filter((v) => corridor.routes.includes(v.routeNumber));
    const totalDelayMin = officeDelayMin + tomtomDelayMin;

    const level =
      totalDelayMin >= 16 || matchedTomTom.some((i) => i.severity === 'high')
        ? 'high'
        : totalDelayMin >= 8 || matchedTomTom.length > 0
          ? 'moderate'
          : 'low';

    const color = level === 'high' ? '#a04034' : level === 'moderate' ? '#c97a2b' : '#227759';

    return {
      ...corridor,
      officeDelayMin,
      tomtomDelayMin,
      totalDelayMin,
      level,
      color,
      activeDirection: pressure.isAm ? corridor.peakDirectionAm : corridor.peakDirectionPm,
      matchedTomTom,
      reportingBuses: routeVehicles.length
    };
  });

  return {
    evaluatedClock: preset && preset.id !== 'live' ? preset.label : ist.label,
    phase: pressure.phase,
    intensityPct: Math.round(pressure.intensity * 100),
    corridors,
    tomtomCount: tomtomIncidents.length
  };
}

export async function fetchTomTomTrafficIncidents(refresh = false) {
  if (IS_HOSTED_DEMO) {
    return { ok: false, status: 'unconfigured', source: 'tomtom-v5', fetchedAt: Date.now(), incidents: [], error: 'Traffic provider disabled in the hosted demo.' };
  }
  try {
    const res = await fetch(`/api/traffic/incidents${refresh ? '?refresh=1' : ''}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(9000)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (error) {
    return {
      ok: false,
      status: 'unavailable',
      source: 'tomtom-v5',
      fetchedAt: Date.now(),
      incidents: [],
      error: error.message || 'Could not reach traffic incidents API'
    };
  }
}
