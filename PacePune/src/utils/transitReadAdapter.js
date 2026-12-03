import { IS_HOSTED_DEMO, hostedDemoFetch } from '../data/hostedDemo.js';
import { AQUA_LINE, PURPLE_LINE } from '../data/puneTransitData.js';
import { loadCatalogue } from '../features/rider/model.js';
import { fetchPmpmlJson } from './pmpmlClient.js';
import { classifyPmpmlBusType } from './osmRouting.js';

export const MAX_FEED_AGE_SECONDS = 180;
export const RECENT_FIX_SECONDS = 300;
const PMPML_SOURCE = 'reclaim-city';

let routeMetaRequest;

export function fetchPmpmlTimingsMap() {
  routeMetaRequest ??= fetchPmpmlJson('data/timings.json')
    .then((timings) => {
      const routeInfo = new Map();
      for (const [code, route] of Object.entries(timings || {})) {
        if (typeof route?.sn === 'string' && route.sn) {
          routeInfo.set(code, { sn: route.sn, meta: route });
        }
      }
      if (!routeInfo.size) throw new Error('Route numbers are unavailable');
      return { routeInfo, rawTimings: timings };
    })
    .catch(() => {
      routeMetaRequest = undefined;
      return { routeInfo: new Map(), rawTimings: null };
    });
  return routeMetaRequest;
}

export function normalizePmpmlRows(rows, routeInfo, format, nowSec = Math.floor(Date.now() / 1000)) {
  const vehicles = [];
  for (const row of rows) {
    if (!Array.isArray(row)) continue;
    const [registration, routeCode, lat, lon, bearing, timestamp] = row;
    if (
      typeof registration !== 'string' ||
      !registration ||
      !Number.isFinite(lat) ||
      Math.abs(lat) > 90 ||
      !Number.isFinite(lon) ||
      Math.abs(lon) > 180 ||
      !Number.isFinite(timestamp) ||
      timestamp <= 0
    ) {
      continue;
    }

    const code = String(routeCode ?? '');
    const info = routeInfo.get(code);
    const routeNumber = info?.sn || code.replace(/^c:/, '') || 'Unknown';
    const busType = classifyPmpmlBusType(registration, routeNumber, info?.meta, row);
    const arrivals = Array.isArray(row[7]) ? row[7] : [];
    const stopEtas = [];

    if (format === 2) {
      for (let i = 0; i + 1 < arrivals.length; i += 2) {
        if (Number.isInteger(arrivals[i]) && Number.isFinite(arrivals[i + 1])) {
          stopEtas.push([arrivals[i], timestamp + arrivals[i + 1]]);
        }
      }
    } else {
      for (const arrival of arrivals) {
        if (Array.isArray(arrival) && Number.isInteger(arrival[0]) && Number.isFinite(arrival[1])) {
          stopEtas.push(arrival);
        }
      }
    }

    vehicles.push({
      id: registration,
      vehicleLabel: registration,
      routeNumber,
      workingCode: code,
      stopEtas,
      busType,
      coords: [lon, lat],
      bearing: Number.isFinite(bearing) ? ((bearing % 360) + 360) % 360 : 0,
      speedKmh: null,
      timestamp,
      fixAgeSeconds: Math.max(0, Math.round(nowSec - timestamp)),
      source: PMPML_SOURCE
    });
  }
  return vehicles;
}

/**
 * Shared fleet read model for the Admin Dashboard.
 * Explicitly distinguishes healthy, empty, stale, and unavailable states.
 */
export async function fetchFleetSnapshot() {
  const fetchedAt = Date.now();
  const nowSec = Math.floor(fetchedAt / 1000);
  try {
    const [snapshot, timingsResult] = await Promise.all([
      fetchPmpmlJson('live/vehicles.json'),
      fetchPmpmlTimingsMap()
    ]);

    if (!Array.isArray(snapshot?.v) || !Number.isFinite(snapshot.t)) {
      throw new Error('Unexpected vehicle snapshot format');
    }

    const feedTime = snapshot.t;
    const feedAgeSeconds = Math.max(0, Math.round(nowSec - feedTime));
    const vehicles = normalizePmpmlRows(snapshot.v, timingsResult.routeInfo, snapshot.fmt, nowSec);

    if (snapshot.v.length && !vehicles.length) {
      throw new Error('No valid GPS records in the snapshot');
    }

    const recentVehicles = vehicles.filter(
      ({ timestamp }) => timestamp > feedTime - RECENT_FIX_SECONDS && timestamp < feedTime + 600
    );

    const feedStale = feedAgeSeconds > MAX_FEED_AGE_SECONDS;
    const noRecentFixes = vehicles.length > 0 && recentVehicles.length === 0;

    if (feedStale || noRecentFixes) {
      return {
        ok: false,
        status: 'stale',
        source: PMPML_SOURCE,
        vehicles,
        totalCount: vehicles.length,
        recentCount: recentVehicles.length,
        feedTime,
        feedAgeSeconds,
        fetchedAt,
        error: feedStale
          ? `Snapshot is ${feedAgeSeconds}s old (exceeds ${MAX_FEED_AGE_SECONDS}s limit).`
          : 'Snapshot arrived, but no vehicles have recent GPS fixes.'
      };
    }

    if (vehicles.length === 0) {
      return {
        ok: true,
        status: 'empty',
        source: PMPML_SOURCE,
        vehicles: [],
        totalCount: 0,
        recentCount: 0,
        feedTime,
        feedAgeSeconds,
        fetchedAt,
        error: 'Feed responded cleanly, with 0 reporting vehicles.'
      };
    }

    return {
      ok: true,
      status: 'healthy',
      source: PMPML_SOURCE,
      vehicles,
      totalCount: vehicles.length,
      recentCount: recentVehicles.length,
      feedTime,
      feedAgeSeconds,
      fetchedAt,
      error: ''
    };
  } catch (error) {
    const reason = error.name === 'TimeoutError' ? 'request timed out' : error.message;
    return {
      ok: false,
      status: 'unavailable',
      source: 'offline',
      vehicles: [],
      totalCount: 0,
      recentCount: 0,
      feedTime: 0,
      feedAgeSeconds: null,
      fetchedAt,
      error: `Live PMPML feed unavailable (${reason}).`
    };
  }
}

/**
 * Shared catalogue read model for the Admin Dashboard.
 * Preserves routeCode, directionIndex, stop sequence, and source provenance independently of the live vehicle feed.
 */
export async function fetchCatalogueSnapshot() {
  const fetchedAt = Date.now();
  const result = await loadCatalogue();
  const source =
    result.source === 'live'
      ? 'upstream'
      : result.source === 'downloaded'
        ? 'cached'
        : 'bundled';

  const services = result.services.map((svc) => ({
    ...svc,
    operator: svc.mode === 'bus' ? 'PMPML' : 'Pune Metro',
    routeCode: svc.code || svc.key,
    directionIndex: svc.directionIndex ?? (svc.key.endsWith('-reverse') ? 1 : 0),
    from: svc.from || svc.stops[0]?.name || '',
    to: svc.to || svc.stops.at(-1)?.name || ''
  }));

  const uniqueBusNumbers = new Set(services.filter((s) => s.mode === 'bus').map((s) => s.number));
  const uniqueStopIds = new Set(services.flatMap((s) => s.stops.map((st) => st.id)));

  return {
    source,
    fetchedAt,
    services,
    busRouteCount: uniqueBusNumbers.size,
    metroLineCount: 2,
    directionCount: services.length,
    stopCount: uniqueStopIds.size,
    hasTimings: Boolean(result.files?.[1]),
    metroLines: [AQUA_LINE, PURPLE_LINE]
  };
}

export async function fetchPublicNotices(params = {}) {
  const query = new URLSearchParams();
  if (params.route) query.set('route', params.route);
  if (params.stop) query.set('stop', params.stop);
  const qs = query.toString();
  try {
    const request = IS_HOSTED_DEMO ? hostedDemoFetch : fetch;
    const res = await request('/api/notices' + (qs ? `?${qs}` : ''), {
      cache: 'no-store',
      signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } catch (error) {
    return { ok: false, notices: [], error: error.message || 'Unavailable' };
  }
}
