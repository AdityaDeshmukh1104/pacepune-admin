import { TRACKING_DETAIL_SOURCE, TRACKING_DETAIL_ZOOM } from '../data/trackingMapStyle.js';

const RADIUS = 315;
const MAX_BUILDINGS = 90;
const MAX_FACADES = 34;
const MAX_LAMPS = 32;
const MAX_SHELTERS = 6;
const METERS_PER_LAT = 110680;
const METERS_PER_LNG = 111320 * Math.cos(18.53 * Math.PI / 180);
const EMPTY = { type: 'FeatureCollection', features: [] };

// Wall, roof, trim, and glazing are design materials. Footprints and building elevations come from the tiles.
const STYLES = {
  bungalow:    { wall: '#eddbc0', roof: '#926147', trim: '#c6a785', glass: '#465753', floors: 1, panes: 2 },
  rowhouse:    { wall: '#d5a184', roof: '#985e4a', trim: '#f4d3ae', glass: '#4e645f', floors: 2, panes: 2 },
  apartment:   { wall: '#e3d3b3', roof: '#b3a18a', trim: '#f6e8cb', glass: '#526b6d', floors: 3, panes: 2 },
  tower:       { wall: '#a8b5ae', roof: '#758c84', trim: '#dfe3d3', glass: '#4a686d', floors: 5, panes: 3 },
  office:      { wall: '#6c9298', roof: '#476f74', trim: '#c0d5ce', glass: '#2c515c', floors: 5, panes: 3 },
  shophouse:   { wall: '#e7be94', roof: '#a8765c', trim: '#9e5347', glass: '#294c49', floors: 2, panes: 3, entrance: true },
  mall:        { wall: '#d3c5b3', roof: '#9a8881', trim: '#853f5b', glass: '#355c69', floors: 3, panes: 3, entrance: true },
  hospitality: { wall: '#d5aa89', roof: '#99615a', trim: '#fff0c8', glass: '#435f62', floors: 3, panes: 2, entrance: true },
  civic:       { wall: '#dfc8a8', roof: '#aa8066', trim: '#f0e0ba', glass: '#526266', floors: 3, panes: 2, entrance: true },
  industrial:  { wall: '#a7aaa1', roof: '#747b73', trim: '#c5c6b4', glass: '#54635c', floors: 1, panes: 3 }
};

const VENUES = {
  mall: ['mall', 'department_store', 'supermarket'],
  shophouse: ['shop', 'grocery', 'clothing_store', 'convenience', 'chemist', 'pharmacy', 'bakery', 'bank'],
  hospitality: ['restaurant', 'hotel', 'lodging', 'cafe', 'fast_food', 'guest_house'],
  civic: ['school', 'college', 'university', 'hospital', 'clinic', 'library', 'town_hall', 'government'],
  office: ['office', 'coworking']
};

const VENUE_PRIORITY = ['mall', 'civic', 'office', 'hospitality', 'shophouse'];

const LAMP_ROADS = {
  primary: { edge: 8.5, spacing: 35, height: 8.4, reach: 1.55 },
  secondary: { edge: 7, spacing: 33, height: 7.7, reach: 1.35 },
  tertiary: { edge: 6.1, spacing: 32, height: 6.6, reach: .95 },
  minor: { edge: 4.4, spacing: 38, height: 5.4, reach: .5 },
  service: { edge: 3.2, spacing: 48, height: 4.4, reach: .24 }
};

const distance = ([ax, ay], [bx, by]) => Math.hypot(ax - bx, ay - by);
const nearby = ([x, y], radius = RADIUS) => x * x + y * y <= radius * radius;

function boundsOf(ring) {
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity;
  for (const [x, y] of ring) {
    west = Math.min(x, west); south = Math.min(y, south);
    east = Math.max(x, east); north = Math.max(y, north);
  }
  return { west, south, east, north };
}

function areaOf(ring) {
  let area = 0;
  for (let i = 1; i < ring.length; i++) {
    area += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1];
  }
  return area / 2;
}

function centerOf(ring, area) {
  let x = 0, y = 0;
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1], [bx, by] = ring[i];
    const cross = ax * by - bx * ay;
    x += (ax + bx) * cross;
    y += (ay + by) * cross;
  }
  return [x / (6 * area), y / (6 * area)];
}

function pointInRing([x, y], ring) {
  let inside = false;
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1], [bx, by] = ring[i];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

function contains({ bounds, rings }, point) {
  const [x, y] = point;
  return x >= bounds.west && x <= bounds.east && y >= bounds.south && y <= bounds.north &&
    pointInRing(point, rings[0]) && !rings.slice(1).some((hole) => pointInRing(point, hole));
}

function getBuildings(features, project) {
  const buildings = new Map();
  for (const { geometry, properties = {} } of features) {
    if ([true, 1, 'true'].includes(properties.hide_3d) || !geometry) continue;
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : [];
    const base = Math.max(0, Number(properties.render_min_height) || 0);
    const wallColor = typeof properties.colour === 'string' && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(properties.colour)
      ? properties.colour
      : null;
    const height = Number.isFinite(properties.render_height) ? properties.render_height : 10;
    if (height < base + 2) continue;
    for (const polygon of polygons) {
      const rings = polygon.map((ring) => ring.map(project));
      if (!rings[0] || rings[0].length < 4) continue;
      const bounds = boundsOf(rings[0]);
      if (bounds.west > RADIUS || bounds.east < -RADIUS || bounds.south > RADIUS || bounds.north < -RADIUS) continue;
      const signedArea = areaOf(rings[0]);
      const area = Math.abs(signedArea);
      if (area < 32) continue;
      const center = centerOf(rings[0], signedArea);
      if (!nearby(center, RADIUS + Math.min(Math.sqrt(area) / 2, 45))) continue;
      const key = [Math.round(center[0]), Math.round(center[1]), Math.round(area / 8), base, height].join('/');
      buildings.set(key, { rings, bounds, center, signedArea, area, base, height, wallColor, distance: Math.hypot(...center) });
    }
  }
  return [...buildings.values()].sort((a, b) => a.distance - b.distance);
}

function getStreetPoints(features, project) {
  const venues = [];
  const lamps = [];
  const stops = [];
  for (const { geometry, properties = {} } of features) {
    if (geometry?.type !== 'Point' || properties.indoor === 1 || properties.indoor === true) continue;
    const coords = project(geometry.coordinates);
    if (!nearby(coords)) continue;
    const tags = [properties.subclass, properties.class];
    if (tags.includes('street_lamp')) {
      lamps.push(coords);
      continue;
    }
    if (tags.includes('bus_stop')) {
      stops.push(coords);
      continue;
    }
    const match = Object.entries(VENUES).find(([, values]) => tags.some((tag) => values.includes(tag)));
    if (match) venues.push({ coords, style: match[0] });
  }
  venues.sort((a, b) => VENUE_PRIORITY.indexOf(a.style) - VENUE_PRIORITY.indexOf(b.style));
  return { venues, lamps, stops };
}

function buildingStyle(building, venues) {
  const { area, base, height, bounds } = building;
  const seen = venues.find(({ coords }) => contains(building, coords));
  if (seen) return seen.style === 'mall' && area < 380 ? 'shophouse' : seen.style;
  const shorterSide = Math.min(bounds.east - bounds.west, bounds.north - bounds.south);
  const rise = height - base;
  if (rise >= 30) return area >= 600 ? 'office' : 'tower';
  if (rise >= 9) return 'apartment';
  if (area >= 850) return 'industrial';
  if (area <= 105 && shorterSide > 6) return 'bungalow';
  return 'rowhouse';
}

function facadeEdges({ rings, signedArea }) {
  return rings[0].slice(0, -1).flatMap((start, index) => {
    const end = rings[0][index + 1];
    const length = distance(start, end);
    if (length < 5) return [];
    const axis = [(end[0] - start[0]) / length, (end[1] - start[1]) / length];
    const side = signedArea > 0 ? 1 : -1;
    return [{ start, axis, normal: [side * axis[1], -side * axis[0]], length }];
  }).sort((a, b) => b.length - a.length);
}

function closedRing(points) {
  return [...points, points[0]];
}

function strip(edge, start, end, near, far) {
  const point = (along, offset) => [
    edge.start[0] + along * edge.axis[0] + offset * edge.normal[0],
    edge.start[1] + along * edge.axis[1] + offset * edge.normal[1]
  ];
  return closedRing([point(start, near), point(end, near), point(end, far), point(start, far)]);
}

function addBuilding(building, style, withFacade, extrusion) {
  const { rings, center, area, base, height } = building;
  const wallScale = 1 + Math.min(.028, .28 / Math.sqrt(area));
  const shell = rings.map((ring, index) => index ? ring : ring.map(([x, y]) => [
    center[0] + (x - center[0]) * wallScale, center[1] + (y - center[1]) * wallScale
  ]));
  extrusion(shell, base, height + .11, building.wallColor ?? style.wall, 'building');
  extrusion(shell, height + .11, height + .3, style.roof, 'roof');

  if (!withFacade) return;
  const rise = height - base;
  const edges = facadeEdges(building).slice(0, 3);
  const floorCount = Math.min(style.floors, Math.max(1, Math.round(rise / 3.35)));
  const floorSpacing = Math.max(2.4, (rise - 1) / floorCount);

  for (const [index, edge] of edges.entries()) {
    const { length } = edge;
    const margin = Math.min(1.2, length * .1);
    extrusion([strip(edge, margin, length - margin, .02, .34)],
      height - .55, height + .34, style.trim, 'roof-trim');
    const bayWidth = (length - 2 * margin) / style.panes;
    for (let floor = 0; floor < floorCount; floor++) {
      const groundFloor = base < 1 && floor === 0 && style.entrance;
      const windowBase = base + floor * floorSpacing + (groundFloor ? .29 : .92);
      const windowTop = Math.min(windowBase + (groundFloor ? 1.95 : 1.2), height - .65);
      if (windowTop <= windowBase + .2) continue;
      for (let bay = 0; bay < style.panes; bay++) {
        const from = margin + bay * bayWidth + bayWidth * .12;
        const to = from + bayWidth * (groundFloor ? .79 : .66);
        const window = strip(edge, from, to, .06, .42);
        extrusion([window], windowBase, windowTop, style.glass, 'glazing');
      }
      if (style === STYLES.apartment || style === STYLES.tower) {
        extrusion([strip(edge, margin, length - margin, .06, .68)],
          windowBase - .24, windowBase + .02, style.trim, 'balcony');
      }
      if (groundFloor && index < 2) {
        const bottom = Math.min(windowTop + .1, height - .52);
        extrusion([strip(edge, margin, length - margin, .04, 1.22)],
          bottom, bottom + .25, style.trim, 'canopy');
      }
    }
  }

  if (area > 130 && contains(building, center)) {
    const [x, y] = center;
    const size = Math.min(Math.sqrt(area) * .095, 2.4);
    const serviceBox = closedRing([[x - size, y - size], [x + size, y - size], [x + size, y + size], [x - size, y + size]]);
    if (serviceBox.every((point) => contains(building, point))) {
      extrusion([serviceBox], height + .29, height + (style === STYLES.mall ? 1.8 : 1.25), style.trim, 'roof-plant');
    }
  }
}

function roadsideDetails(features, project, buildings, mapped, stops) {
  const lamps = mapped.map((point) => ({ point, height: 6.4, reach: .85, direction: [1, 0] }));
  const candidates = [];
  const roads = [];
  for (const { geometry, properties = {} } of features) {
    const model = LAMP_ROADS[properties.class];
    if (!model || !geometry || properties.brunnel || Number(properties.layer) || properties.ramp === 1 || properties.access === false) continue;
    const lines = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.type === 'MultiLineString' ? geometry.coordinates : [];
    for (const line of lines) {
      const points = line.map(project);
      let carry = model.spacing * .54;
      let side = 1;
      for (let index = 1; index < points.length; index++) {
        const start = points[index - 1];
        const end = points[index];
        const length = distance(start, end);
        if (length <= 0) continue;
        const axis = [(end[0] - start[0]) / length, (end[1] - start[1]) / length];
        if (Math.min(start[0], end[0]) < RADIUS && Math.max(start[0], end[0]) > -RADIUS &&
            Math.min(start[1], end[1]) < RADIUS && Math.max(start[1], end[1]) > -RADIUS) {
          roads.push({ start, length, axis, edge: model.edge });
        }
        while (carry < length) {
          const outward = [axis[1] * side, -axis[0] * side];
          const point = [
            start[0] + axis[0] * carry + outward[0] * model.edge,
            start[1] + axis[1] * carry + outward[1] * model.edge
          ];
          if (nearby(point, RADIUS - 38)) {
            candidates.push({ point, height: model.height, reach: model.reach, direction: [-outward[0], -outward[1]] });
          }
          carry += model.spacing;
          side *= -1;
        }
        carry -= length;
      }
    }
  }
  candidates.sort((a, b) => Math.hypot(...a.point) - Math.hypot(...b.point));
  for (const candidate of candidates) {
    if (lamps.length >= MAX_LAMPS) break;
    if (!lamps.some(({ point }) => distance(point, candidate.point) < 15) &&
        !buildings.some((building) => contains(building, candidate.point))) lamps.push(candidate);
  }
  const shelters = [];
  for (const stop of stops.sort((a, b) => Math.hypot(...a) - Math.hypot(...b))) {
    if (shelters.length >= MAX_SHELTERS) break;
    let best;
    for (const { start, length, axis, edge } of roads) {
      const [vx, vy] = [stop[0] - start[0], stop[1] - start[1]];
      const measure = Math.max(0, Math.min(length, vx * axis[0] + vy * axis[1]));
      const foot = [start[0] + axis[0] * measure, start[1] + axis[1] * measure];
      const gap = distance(stop, foot);
      if (gap > 21 || gap >= (best?.gap ?? Infinity)) continue;
      const sign = (stop[0] - foot[0]) * axis[1] - (stop[1] - foot[1]) * axis[0] < 0 ? -1 : 1;
      const normal = [sign * axis[1], -sign * axis[0]];
      const curb = Math.max(edge + 1.35, gap);
      const center = [foot[0] + curb * normal[0], foot[1] + curb * normal[1]];
      best = { start: center, axis, normal, gap };
    }
    if (best && !shelters.some(({ start }) => distance(start, best.start) < 12) &&
        !buildings.some((building) => contains(building, best.start))) shelters.push(best);
  }

  return { lamps: lamps.slice(0, MAX_LAMPS), shelters };
}

function addLamp({ point, direction, height, reach }, extrusion) {
  const arm = { start: point, axis: direction, normal: [-direction[1], direction[0]] };
  extrusion([strip(arm, -.29, .29, -.29, .29)], 0, .28, '#aaa295', 'lamp-foot');
  extrusion([strip(arm, -.11, .11, -.11, .11)], .24, height, '#4b554f', 'lamp-pole');
  extrusion([strip(arm, 0, reach, -.085, .085)], height - .18, height, '#4b554f', 'lamp-arm');
  extrusion([strip(arm, reach - .15, reach + .25, -.18, .18)], height - .25, height + .015, '#f3dfa4', 'lamp-head');
}

function addShelter(shelter, extrusion) {
  extrusion([strip(shelter, -2.8, 2.8, -.86, .86)], 0, .16, '#beb5a3', 'shelter-base');
  extrusion([strip(shelter, -2.62, 2.62, -.8, .82)], 2.43, 2.7, '#386458', 'shelter-roof');
  extrusion([strip(shelter, -2.41, 2.41, .52, .67)], .43, 2.43, '#828f86', 'shelter-back');
  extrusion([strip(shelter, -2.3, 2.3, .06, .49)], .39, .52, '#6a6154', 'shelter-seat');
  for (const x of [-2.42, 2.42]) {
    extrusion([strip(shelter, x - .075, x + .075, -.62, -.46)], .16, 2.45, '#4d5d55', 'shelter-post');
  }
}

export function buildTrackingStreetscape({ origin, buildings, pois, roads }) {
  const project = ([lng, lat]) => [(lng - origin[0]) * METERS_PER_LNG, (lat - origin[1]) * METERS_PER_LAT];
  const result = [];
  const extrusion = (rings, base, height, color, kind) => {
    result.push({
      type: 'Feature',
      properties: { base, height, color, kind },
      geometry: {
        type: 'Polygon',
        coordinates: rings.map((ring) => ring.map(([x, y]) => [origin[0] + x / METERS_PER_LNG, origin[1] + y / METERS_PER_LAT]))
      }
    });
  };

  const footprints = getBuildings(buildings, project);
  const { venues, lamps, stops } = getStreetPoints(pois, project);
  footprints.slice(0, MAX_BUILDINGS).forEach((building, index) => {
    const style = STYLES[buildingStyle(building, venues)];
    addBuilding(building, style, index < MAX_FACADES, extrusion);
  });
  const roadside = roadsideDetails(roads, project, footprints, lamps, stops);
  roadside.lamps.forEach((lamp) => addLamp(lamp, extrusion));
  roadside.shelters.forEach((shelter) => addShelter(shelter, extrusion));
  return { type: 'FeatureCollection', features: result };
}

export function mountTrackingStreetscape(map, getTrackedPosition) {
  let timer;
  let previousOrigin;
  let tilesChanged = true;

  const update = () => {
    const source = map.getSource(TRACKING_DETAIL_SOURCE);
    if (!source) return;
    const origin = getTrackedPosition();
    if (!origin || map.getZoom() < TRACKING_DETAIL_ZOOM) {
      if (previousOrigin) source.setData(EMPTY);
      previousOrigin = undefined;
      return;
    }
    const step = previousOrigin && Math.hypot(
      (origin[0] - previousOrigin[0]) * METERS_PER_LNG,
      (origin[1] - previousOrigin[1]) * METERS_PER_LAT
    );
    if (!tilesChanged && previousOrigin && step < 65) return;

    const query = (sourceLayer) => map.querySourceFeatures('openfreemap', { sourceLayer });
    source.setData(buildTrackingStreetscape({
      origin, buildings: query('building'), pois: query('poi'), roads: query('transportation')
    }));
    tilesChanged = false;
    previousOrigin = origin;
  };

  const schedule = () => {
    if (timer !== undefined) return;
    timer = setTimeout(() => {
      timer = undefined;
      update();
    }, 145);
  };
  const onTile = ({ sourceId, sourceDataType }) => {
    if (sourceId !== 'openfreemap' || sourceDataType !== 'content') return;
    tilesChanged = true;
    schedule();
  };
  map.on('sourcedata', onTile);
  map.on('moveend', schedule);
  schedule();
  return {
    schedule,
    dispose() {
      clearTimeout(timer);
      map.off('sourcedata', onTile);
      map.off('moveend', schedule);
    }
  };
}
