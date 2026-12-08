import {
  AGENCY_COLORS, els, escapeHtml, layers, map, ROUTE_PREFIX_PATTERN, VEHICLE_ROUTE_COLORS
} from './config.js';
import { projectLngLatToStatePlane } from './data.js';

export { AGENCY_COLORS, els, escapeHtml, layers, map, ROUTE_PREFIX_PATTERN, VEHICLE_ROUTE_COLORS } from './config.js';

export function createMapView(state, onRouteSelectionChange) {
  function routeName(record) { return String(record.route_short_name || record.route_id || 'Bus').trim(); }
  function routeKey(value) { return String(value ?? '').trim().toLowerCase(); }
  function vehicleRouteName(value) {
    const normalized = String(value ?? '').replace(/^MTA\s+/i, '').replace(/_/g, ' ').trim();
    const match = normalized.match(ROUTE_PREFIX_PATTERN);
    if (!match) return normalized.split(/\s+/)[0] || normalized;
    const rest = normalized.slice(match[0].length).match(/^\s*\d+[A-Za-z]?/);
    return `${match[0]}${rest?.[0] || ''}`.replace(/\s+/g, '').toUpperCase();
  }
  function normalizeVehicleName(raw) {
    const value = String(raw ?? '').trim().replace(/^MTA\s+/i, '');
    if (!value) return { number: '—', agency: 'Unknown' };
    return {
      number: value.match(/\d{3,5}/)?.[0] || '—',
      agency: value.match(/(?:^|[\s_-])(?:MTA\s+)?(NYCT|MTABC)(?=[\s_-]|$)/i)?.[1]?.toUpperCase() || value.match(ROUTE_PREFIX_PATTERN)?.[1]?.toUpperCase() || 'Unknown'
    };
  }
  function sortedRouteNames() {
    return [...new Set(state.routes.map(routeName))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }
  function ensureRouteStyle(name) {
    const key = routeKey(name);
    if (!state.routeStyles.has(key)) {
      const record = state.routes.find((item) => routeKey(routeName(item)) === key);
      const color = String(record?.route_color || '').replace(/^#/, '');
      state.routeStyles.set(key, { color: /^[0-9a-f]{6}$/i.test(color) ? `#${color}` : '#2768d8', opacity: 0.3 });
    }
    return state.routeStyles.get(key);
  }
