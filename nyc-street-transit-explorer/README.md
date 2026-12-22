# NYC Street & Transit Explorer

A responsive MapLibre application for exploring NYC DOT street infrastructure and MTA bus routes and stops.

The complete project bundle was prepared separately. It contains a React + TypeScript + Vite frontend, a FastAPI proxy with per-layer TTL caching, Socrata viewport-bounded GeoJSON queries, responsive map controls, layer toggles, borough and route filters, and deployment configuration.

## Data layers

- NYC DOT parking regulation signs (`nfid-uabd`)
- NYC DOT bus lanes (`ycrg-ses3`)
- NYC DOT street resurfacing (`ffaf-8mrv`)
- NYC bike routes (`mzxg-pwib`)
- MTA current bus routes (`h2wf-afav`)
- MTA current bus stops (`ai5j-txmn`)

See the project bundle's README for local setup, environment variables, and deployment instructions. The broad DOT street-sign work-order history is intentionally not queried by default because of its very large record volume.