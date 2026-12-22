# CampoGPS — PWA de Levantamiento de Coordenadas en Campo

Aplicación web progresiva (PWA) instalable en **Android e iOS** para registrar coordenadas GPS en tiempo real, trabajar **sin conexión (offline)** y exportar los datos listos para **QGIS, ArcGIS o Excel**.

## Características principales

- **Sistema de coordenadas:** configurado para el **Municipio de Aguascalientes** usando **`WGS_1984_UTM_ZONE_13N` (`EPSG:32613`)** con conversión matemática exacta offline (`js/utm.js`).
- **Mapa interactivo:** Leaflet + OpenStreetMap (centrado en Aguascalientes), con botón para alternar a capa satelital (*Esri World Imagery*).
- **GPS en tiempo real:** `navigator.geolocation.watchPosition` con `enableHighAccuracy: true`, círculo de incertidumbre y semáforo de precisión:
  - Verde: `≤ 5 m`
  - Ámbar: `5–15 m`
  - Rojo: `> 15 m`
- **Punteo GPS y manual:** captura la ubicación viva del sensor o activa el modo manual (ícono de pin) para tocar cualquier punto en el mapa.
- **Formulario de campo:** categoría, condición/estado y notas de campo.
- **Persistencia offline:** almacenamiento local en **IndexedDB** (`campo_gps_db`) con edición, eliminación y consulta en cualquier momento.
- **Exportación SIG:**
  - **GeoJSON (EPSG:4326 / RFC 7946)** con coordenadas `[lon, lat]` (y altitud si el sensor la reporta).
  - **CSV (UTF-8 con BOM)** compatible con Excel en español.
  - Botón para compartir en móvil (`navigator.share` cuando está disponible).
- **Instalable y offline:** `manifest.json`, íconos `192×192` / `512×512` y Service Worker (`sw.js`) con caché de la app y de hasta 300 teselas de mapa visitadas.

## Estructura del proyecto

- `index.html`: interfaz mobile-first y metadatos PWA/iOS.
- `manifest.json`: configuración de instalación en Android/iOS.
- `sw.js`: Service Worker para funcionamiento offline.
- `css/styles.css`: estilos responsivos con zonas táctiles amplias.
- `js/db.js`: almacenamiento CRUD en IndexedDB.
- `js/export.js`: generación de GeoJSON y CSV.
- `js/geo.js`: mapa Leaflet y Geolocation API.
- `js/app.js`: controlador principal y flujo de instalación.
- `DEPLOY.md`: guía paso a paso para publicar con HTTPS en Netlify o Vercel.

## Pruebas locales

El GPS y los Service Workers requieren `localhost` o `https://`. Para probar en tu equipo, sirve esta carpeta con cualquier servidor HTTP local (por ejemplo, `npx serve .` o Live Server en VS Code) y ábrela en `http://localhost:8000` o `http://localhost:3000`.

Consulta [DEPLOY.md](./DEPLOY.md) para publicarla en internet con HTTPS y usarla desde celulares en campo.
