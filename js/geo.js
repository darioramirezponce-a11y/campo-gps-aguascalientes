/* Leaflet map integration and real-time Geolocation API controller */

const CampoGeo = (() => {
  // Municipality of Aguascalientes center (approx. UTM 13N: E 779957 m, N 2422740 m)
  const DEFAULT_CENTER = [21.8853, -102.2916];
  const DEFAULT_ZOOM = 13;

  let map = null;
  let osmLayer = null;
  let satLayer = null;
  let isSatellite = false;
  let pointsLayer = null;
  let liveMarker = null;
  let accuracyCircle = null;
  let watchId = null;
  let lastFix = null;
  let hasCenteredOnGps = false;

  const callbacks = {
    onPosition: () => {},
    onError: () => {},
    onMapClick: () => {},
    onPointSelect: () => {},
  };

  function initMap(containerId, opts = {}) {
    Object.assign(callbacks, opts);

    if (typeof L === 'undefined') {
      throw new Error('No se pudo cargar Leaflet. Verifica tu conexión en la primera carga.');
    }

    map = L.map(containerId, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      zoomControl: true,
    });

    osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 20,
      attribution: '&copy; OpenStreetMap',
      crossOrigin: true,
    });

    satLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        attribution: '&copy; Esri World Imagery',
        crossOrigin: true,
      }
    );

    osmLayer.addTo(map);
    pointsLayer = L.layerGroup().addTo(map);

    map.on('click', (e) => {
      callbacks.onMapClick(e.latlng.lat, e.latlng.lng);
    });

    return map;
  }

  function toggleBaseLayer() {
    if (!map) return false;
    if (isSatellite) {
      map.removeLayer(satLayer);
      osmLayer.addTo(map);
      isSatellite = false;
    } else {
      map.removeLayer(osmLayer);
      satLayer.addTo(map);
      isSatellite = true;
    }
    return isSatellite;
  }

  function renderSavedPoints(points) {
    if (!pointsLayer) return;
    pointsLayer.clearLayers();

    points.forEach((p) => {
      const icon = L.divIcon({
        className: '',
        html: `<div class="custom-point-pin ${p.source === 'manual' ? 'pin-manual' : ''}">${p.id}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const marker = L.marker([p.lat, p.lon], { icon });
      const accLabel = p.accuracy_m != null ? `±${Number(p.accuracy_m).toFixed(1)} m` : 'Manual';
      const safeNote = escapeHtml(p.note || 'Sin notas');
      const safeCat = escapeHtml(p.category);
      const safeStatus = escapeHtml(p.status);

      const utm =
        p.utm_easting_m != null && p.utm_northing_m != null
          ? { easting: Number(p.utm_easting_m), northing: Number(p.utm_northing_m) }
          : CampoUTM.latLonToUtm13N(p.lat, p.lon);

      marker.bindPopup(`
        <div style="min-width:190px;">
          <div style="font-weight:700;margin-bottom:4px;">#${p.id} · ${safeCat}</div>
          <div style="font-size:12px;color:#7dd3fc;font-family:monospace;font-weight:700;">UTM 13N (EPSG:32613)</div>
          <div style="font-size:12px;color:#f8fafc;font-family:monospace;">E ${utm.easting.toFixed(2)} m · N ${utm.northing.toFixed(2)} m</div>
          <div style="font-size:11px;color:#94a3b8;font-family:monospace;">WGS84: ${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}</div>
          <div style="font-size:12px;margin-top:4px;"><strong>Estado:</strong> ${safeStatus} · <strong>Prec:</strong> ${accLabel}</div>
          <div style="font-size:12px;margin-top:4px;">${safeNote}</div>
          <button type="button" data-edit-id="${p.id}" style="margin-top:8px;width:100%;padding:6px 10px;border:none;border-radius:8px;background:#0ea5e9;color:#fff;font-weight:700;cursor:pointer;">Editar punto</button>
        </div>
      `);

      marker.on('popupopen', (ev) => {
        const el = ev.popup.getElement();
        const btn = el ? el.querySelector(`[data-edit-id="${p.id}"]`) : null;
        if (btn) {
          btn.addEventListener('click', () => {
            map.closePopup();
            callbacks.onPointSelect(p);
          });
        }
      });

      marker.addTo(pointsLayer);
    });
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function updateLiveMarker(fix) {
    if (!map) return;
    const latlng = [fix.lat, fix.lon];

    if (!liveMarker) {
      const icon = L.divIcon({
        className: '',
        html: '<div class="custom-live-dot"></div>',
        iconSize: [18, 18],
        iconAnchor: [9, 9],
      });
      liveMarker = L.marker(latlng, { icon, zIndexOffset: 1000 }).addTo(map);
    } else {
      liveMarker.setLatLng(latlng);
    }

    const radius = Math.max(fix.accuracy_m || 5, 1);
    const color = radius <= 5 ? '#22c55e' : radius <= 15 ? '#f59e0b' : '#ef4444';

    if (!accuracyCircle) {
      accuracyCircle = L.circle(latlng, {
        radius,
        color,
        weight: 1.5,
        fillColor: color,
        fillOpacity: 0.16,
      }).addTo(map);
    } else {
      accuracyCircle.setLatLng(latlng);
      accuracyCircle.setRadius(radius);
      accuracyCircle.setStyle({ color, fillColor: color });
    }

    if (!hasCenteredOnGps) {
      map.setView(latlng, Math.max(map.getZoom(), 17));
      hasCenteredOnGps = true;
    }
  }

  function startWatch() {
    if (!('geolocation' in navigator)) {
      callbacks.onError('Este navegador no soporta Geolocalización GPS.');
      return false;
    }
    if (watchId !== null) return true;

    hasCenteredOnGps = false;
    watchId = navigator.geolocation.watchPosition(
      (position) => {
        lastFix = {
          lat: position.coords.latitude,
          lon: position.coords.longitude,
          accuracy_m: Number(position.coords.accuracy.toFixed(1)),
          altitude_m:
            position.coords.altitude != null ? Number(position.coords.altitude.toFixed(2)) : null,
          timestamp: new Date(position.timestamp).toISOString(),
        };
        updateLiveMarker(lastFix);
        callbacks.onPosition(lastFix);
      },
      (error) => {
        let msg = 'No se pudo obtener la ubicación GPS.';
        if (error.code === error.PERMISSION_DENIED) {
          msg = 'Permiso de ubicación denegado. Habilítalo en los ajustes del navegador.';
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          msg = 'Señal GPS no disponible. Sal a cielo abierto o revisa el sensor.';
        } else if (error.code === error.TIMEOUT) {
          msg = 'Tiempo de espera agotado buscando satélites GPS.';
        }
        callbacks.onError(msg, error);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );

    return true;
  }

  function stopWatch() {
    if (watchId !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
    }
  }

  function isWatching() {
    return watchId !== null;
  }

  function getLastFix() {
    return lastFix;
  }

  function centerOnGps() {
    if (!map) return false;
    if (lastFix) {
      map.flyTo([lastFix.lat, lastFix.lon], Math.max(map.getZoom(), 18), { duration: 0.6 });
      return true;
    }
    return false;
  }

  function focusPoint(lat, lon) {
    if (!map) return;
    map.flyTo([lat, lon], Math.max(map.getZoom(), 18), { duration: 0.5 });
  }

  function getMapCenter() {
    if (!map) return { lat: DEFAULT_CENTER[0], lon: DEFAULT_CENTER[1] };
    const c = map.getCenter();
    return { lat: c.lat, lon: c.lng };
  }

  return {
    initMap,
    toggleBaseLayer,
    renderSavedPoints,
    startWatch,
    stopWatch,
    isWatching,
    getLastFix,
    centerOnGps,
    focusPoint,
    getMapCenter,
  };
})();
