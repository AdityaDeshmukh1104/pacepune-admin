import { PACE_PUNE_MAP_STYLE } from './paceMapStyle.js';

export const TRACKING_DETAIL_SOURCE = 'tracking-street-details';
export const TRACKING_DETAIL_LAYER = 'tracking-street-architecture';
export const TRACKING_DETAIL_ZOOM = 16.5;

const ROAD_WIDTHS = {
  motorway: 33, trunk: 28, primary: 24, secondary: 20, tertiary: 16,
  busway: 14, minor: 12, service: 8, track: 5.5, path: 4.5
};

const ROAD_COLORS = {
  motorway: '#4d5357', trunk: '#545b5c', primary: '#5e6564', secondary: '#6b706b',
  tertiary: '#777971', busway: '#876963', minor: '#82827a', service: '#969387',
  track: '#aa9a80', path: '#b4aa96'
};

const CARRIAGEWAYS = {
  'pace-paths': ['path', 'track'],
  'pace-road-minor': ['minor', 'service', 'busway'],
  'pace-road-secondary': ['tertiary', 'secondary'],
  'pace-road-primary': ['primary', 'trunk', 'motorway']
};

const majorRoads = ['motorway', 'trunk', 'primary', 'secondary', 'tertiary'];
const surfaceFilter = [
  'all',
  ['==', ['geometry-type'], 'LineString'],
  ['!=', ['get', 'brunnel'], 'tunnel'],
  ['!=', ['get', 'indoor'], 1]
];

function roadProperty(values, fallback) {
  return ['match', ['get', 'class'], ...Object.entries(values).flat(), fallback];
}

function roadWidth(extra) {
  const width = ['+', roadProperty(ROAD_WIDTHS, 8), extra];
  return ['interpolate', ['exponential', 2], ['zoom'], 14, ['*', width, .075], 18, width, 21, ['*', width, 8]];
}

function roadLayer(layer, roadClasses, casing) {
  return {
    ...layer,
    filter: [...surfaceFilter, ['in', ['get', 'class'], ['literal', roadClasses]]],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': casing ? '#cec5b3' : roadProperty(ROAD_COLORS, '#86827a'),
      'line-width': roadWidth(casing ? 5 : 0)
    }
  };
}

function laneMarking(id, color, width, extraFilter, paint = {}) {
  return {
    id,
    type: 'line',
    source: 'openfreemap',
    'source-layer': 'transportation',
    minzoom: 16.4,
    filter: [...surfaceFilter, ['in', ['get', 'class'], ['literal', majorRoads]], ...extraFilter],
    layout: { 'line-cap': 'butt', 'line-join': 'round' },
    paint: {
      'line-color': color,
      'line-width': ['interpolate', ['exponential', 2], ['zoom'], 16, width * .45, 18, width, 21, width * 5.5],
      'line-opacity': .85,
      ...paint
    }
  };
}

const roadMarkings = [
  laneMarking('tracking-road-center', '#e6d9aa', 1.15, [
    ['!', ['in', ['get', 'oneway'], ['literal', [true, 1, -1, 'yes']]]]
  ], { 'line-dasharray': [3, 5] }),
  ...[-1, 1].map((side) => laneMarking(`tracking-road-edge-${side < 0 ? 'left' : 'right'}`, '#e7e4d7', .8, [
    ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary']]]
  ], {
    'line-offset': ['interpolate', ['exponential', 2], ['zoom'],
      16, ['*', roadProperty(ROAD_WIDTHS, 12), side * .095],
      18, ['*', roadProperty(ROAD_WIDTHS, 12), side * .39],
      21, ['*', roadProperty(ROAD_WIDTHS, 12), side * 3.12]]
  }))
];

export function createTrackingMapStyle() {
  const layers = PACE_PUNE_MAP_STYLE.layers.flatMap((layer) => {
    const casing = layer.id.endsWith('-casing');
    const roadClasses = CARRIAGEWAYS[layer.id.replace(/-casing$/, '')];
    if (roadClasses) {
      const styledRoad = roadLayer(layer, roadClasses, casing);
      return layer.id === 'pace-paths'
        ? [roadLayer({ ...layer, id: 'tracking-path-casing' }, roadClasses, true), styledRoad]
        : [styledRoad];
    }
    if (layer.id === 'pace-rail') return [...roadMarkings, layer];
    if (layer.id === 'pace-background') {
      return [{ ...layer, paint: { 'background-color': '#e9e2d4' } }];
    }
    if (layer.id === 'pace-road-labels') {
      return [{
        ...layer,
        layout: { ...layer.layout, 'text-size': ['interpolate', ['linear'], ['zoom'], 13, 9, 18, 10.5] },
        paint: { 'text-color': '#f3eee2', 'text-halo-color': '#525650', 'text-halo-width': 1.1 }
      }];
    }
    if (layer.id === 'osm-3d-buildings') {
      const minimum = ['max', 0, ['number', ['get', 'render_min_height'], 0]];
      const height = ['max', minimum, ['number', ['get', 'render_height'], 10]];
      return [{
        ...layer,
        filter: ['!', ['in', ['get', 'hide_3d'], ['literal', [true, 1, 'true']]]],
        paint: {
          'fill-extrusion-color': ['to-color', ['get', 'colour'], [
            'interpolate', ['linear'], height,
            0, ['to-color', '#d4c8ae'], 7, ['to-color', '#ddd1bd'], 15, ['to-color', '#c9b69a'],
            27, ['to-color', '#b0b8b1'], 45, ['to-color', '#91a7ac'], 75, ['to-color', '#729095']
          ]],
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, height],
          'fill-extrusion-base': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, minimum],
          'fill-extrusion-opacity': 1
        }
      }];
    }
    if (layer.id === 'pace-water-labels') {
      return [{
        id: TRACKING_DETAIL_LAYER,
        type: 'fill-extrusion',
        source: TRACKING_DETAIL_SOURCE,
        minzoom: TRACKING_DETAIL_ZOOM,
        paint: {
          'fill-extrusion-color': ['get', 'color'],
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'base'],
          'fill-extrusion-opacity': 1
        }
      }, layer];
    }
    return [layer];
  });
  return {
    ...PACE_PUNE_MAP_STYLE,
    name: 'Pace Pune · Street level',
    sources: {
      ...PACE_PUNE_MAP_STYLE.sources,
      [TRACKING_DETAIL_SOURCE]: { type: 'geojson', maxzoom: 19, tolerance: .15, data: { type: 'FeatureCollection', features: [] } }
    },
    layers
  };
}
