import { map } from './config.js';

const BUS_LANES_GEOJSON_URL = 'https://data.cityofnewyork.us/resource/rx8t-6euq.geojson?$limit=50000';
const BUS_LANE_SIGNS_URL = 'https://data.cityofnewyork.us/resource/qt6m-xctn.json';
const SIGN_FIELDS = [
  'order_number', 'record_type', 'order_type', 'borough', 'on_street', 'on_street_suffix',
  'from_street', 'from_street_suffix', 'to_street', 'to_street_suffix', 'side_of_street',
  'order_completed_on_date', 'sign_code', 'sign_description', 'sign_size',
  'sign_design_voided_on_date', 'sign_location', 'distance_from_intersection',
  'arrow_direction', 'facing_direction', 'sheeting_type', 'support', 'sign_notes',
  'sign_x_coord', 'sign_y_coord'
];
const STATE_PLANE_CRS = 'EPSG:2263';
const STATE_PLANE_DEFINITION = '+proj=lcc +lat_1=40.66666666666666 +lat_2=41.03333333333333 +lat_0=40.16666666666666 +lon_0=-74 +x_0=300000.0000000001 +y_0=0 +datum=NAD83 +units=us-ft +no_defs';

const group = L.layerGroup();
const panel = document.createElement('details');
panel.className = 'sidebar-group sidebar-group-bus-lanes';
panel.open = true;
const summary = document.createElement('summary');
summary.textContent = 'Bus Lanes';
const content = document.createElement('div');
content.className = 'sidebar-group-content';
const toggleLabel = document.createElement('label');
toggleLabel.className = 'layer-row';
const copy = document.createElement('span');
copy.className = 'layer-copy';
const title = document.createElement('strong');
title.textContent = 'Bus Lanes';
const subtitle = document.createElement('small');
subtitle.textContent = 'Street lanes and current bus-lane signs';
copy.append(title, subtitle);
const toggle = document.createElement('input');
toggle.type = 'checkbox';
toggle.checked = true;
toggle.setAttribute('aria-label', 'Show bus lanes and bus-lane signs');
toggleLabel.append(copy, toggle);
const status = document.createElement('p');
status.setAttribute('aria-live', 'polite');
status.style.cssText = 'margin:6px 2px 0;color:#929ba6;font-size:10px;line-height:1.5;';
status.textContent = 'Loading bus lanes and signs…';
content.append(toggleLabel, status);
panel.append(summary, content);
document.querySelector('#map-controls-drawer')?.append(panel);

const style = document.createElement('style');
style.textContent = `
  .sidebar-group-bus-lanes .layer-row { display:flex; align-items:center; gap:10px; padding:7px 2px; color:#e6e9ed; cursor:pointer; }
  .sidebar-group-bus-lanes .layer-copy { display:grid; gap:3px; flex:1; }
  .sidebar-group-bus-lanes .layer-copy strong { font-size:11px; }
  .sidebar-group-bus-lanes .layer-copy small { color:#929ba6; font-size:10px; }
  .sidebar-group-bus-lanes input { width:16px; height:16px; accent-color:#38bdf8; }
`;
document.head.append(style);
toggle.addEventListener('change', () => {
  if (toggle.checked) group.addTo(map);
  else map.removeLayer(group);
});

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}

function statePlaneToLatLng(xValue, yValue) {
  const x = Number(xValue);
  const y = Number(yValue);
  if (!Number.isFinite(x) || !Number.isFinite(y) || !window.proj4) return null;
  if (!window.proj4.defs(STATE_PLANE_CRS)) window.proj4.defs(STATE_PLANE_CRS, STATE_PLANE_DEFINITION);
  const [longitude, latitude] = window.proj4(STATE_PLANE_CRS, 'EPSG:4326', [x, y]);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  return [latitude, longitude];
}

function drawBusLanes(geojson) {
  const features = geojson?.type === 'FeatureCollection'
    ? geojson.features
    : Array.isArray(geojson) ? geojson.map((row) => ({ type: 'Feature', properties: row, geometry: null })) : [];
  const withGeometry = features.filter((feature) => feature.geometry);
  if (withGeometry.length) {
    L.geoJSON({ type: 'FeatureCollection', features: withGeometry }, {
      style: { color: '#18b7a0', weight: 4, opacity: 0.85 },
      onEachFeature: (feature, layer) => {
        const properties = feature.properties || {};
        const street = properties.Street || properties.street || properties.Facility || 'Bus lane';
        const laneType = properties.Lane_Type || properties.Lane_Type1 || '';
        const hours = properties.Hours || '';
        layer.bindTooltip(`<strong>${escapeHtml(street)}</strong>${laneType ? `<br>${escapeHtml(laneType)}` : ''}${hours ? `<br>${escapeHtml(hours)}` : ''}`, { sticky: true });
      }
    }).addTo(group);
    return withGeometry.length;
  }

  // Some Socrata JSON responses expose the_geom as WKT instead of GeoJSON.
  for (const feature of features) {
    const row = feature.properties || feature;
    const wkt = String(row.the_geom || row.theGeom || '');
    const paths = [...wkt.matchAll(/\(([^()]+)\)/g)].map((match) => [...match[1].matchAll(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g)].map((point) => [Number(point[2]), Number(point[1])]));
    for (const latlngs of paths) {
      if (latlngs.length > 1) L.polyline(latlngs, { color: '#18b7a0', weight: 4, opacity: 0.85 }).addTo(group);
    }
  }
  return 0;
}

async function loadBusLaneSigns() {
  const url = new URL(BUS_LANE_SIGNS_URL);
  const query = `SELECT ${SIGN_FIELDS.map((field) => `\`${field}\``).join(', ')} WHERE (caseless_contains(\`sign_description\`, "BUS LANE") OR caseless_contains(\`sign_description\`, "BUSES ONLY")) AND caseless_one_of(\`record_type\`, "Current") LIMIT 50000`;
  url.searchParams.set('$query', query);
  const rows = await fetchJson(url);
  let plotted = 0;
  for (const sign of rows) {
    const latlng = statePlaneToLatLng(sign.sign_x_coord, sign.sign_y_coord);
    if (!latlng) continue;
    const description = sign.sign_description || 'Bus lane sign';
    const detail = [sign.sign_code, sign.on_street, sign.side_of_street, sign.sign_notes].filter(Boolean).join(' · ');
    L.circleMarker(latlng, {
      radius: 5, color: '#753f00', weight: 1.5, fillColor: '#f0a52b', fillOpacity: 0.95
    }).bindTooltip(`<strong>${escapeHtml(description)}</strong>${detail ? `<br>${escapeHtml(detail)}` : ''}`, { direction: 'top', sticky: true })
      .bindPopup(`<strong>${escapeHtml(description)}</strong>${detail ? `<br>${escapeHtml(detail)}` : ''}`)
      .addTo(group);
    plotted += 1;
  }
  return plotted;
}

async function loadBusLaneData() {
  const [lanesResult, signsResult] = await Promise.allSettled([
    fetchJson(BUS_LANES_GEOJSON_URL).then(drawBusLanes),
    loadBusLaneSigns()
  ]);
  if (toggle.checked) group.addTo(map);
  const messages = [];
  if (lanesResult.status === 'fulfilled') messages.push(`${lanesResult.value.toLocaleString()} lane segments`);
  else messages.push('lane data unavailable');
  if (signsResult.status === 'fulfilled') messages.push(`${signsResult.value.toLocaleString()} signs`);
  else messages.push('sign data unavailable');
  status.textContent = messages.join(' · ');
  if (lanesResult.status === 'rejected' || signsResult.status === 'rejected') {
    status.title = [lanesResult, signsResult].filter((result) => result.status === 'rejected').map((result) => result.reason.message).join('; ');
  }
}

loadBusLaneData();
