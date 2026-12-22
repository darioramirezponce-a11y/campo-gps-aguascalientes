/* Main application controller for CampoGPS PWA */

(() => {
  const state = {
    points: [],
    manualMode: false,
    deferredInstallPrompt: null,
    toastTimer: null,
  };

  const els = {
    networkBadge: document.getElementById('network-badge'),
    pointCounter: document.getElementById('point-counter'),
    btnLayerToggle: document.getElementById('btn-layer-toggle'),
    btnInstall: document.getElementById('btn-install'),
    accuracyPill: document.getElementById('accuracy-pill'),
    accuracyText: document.getElementById('accuracy-text'),
    gpsSourceTag: document.getElementById('gps-source-tag'),
    coordsReadout: document.getElementById('coords-readout'),
    toast: document.getElementById('toast'),
    btnCenter: document.getElementById('btn-center'),
    btnManualMode: document.getElementById('btn-manual-mode'),
    btnGpsToggle: document.getElementById('btn-gps-toggle'),
    gpsBtnLabel: document.getElementById('gps-btn-label'),
    btnPin: document.getElementById('btn-pin'),
    btnPointsList: document.getElementById('btn-points-list'),
    // Point modal
    pointModal: document.getElementById('point-modal'),
    pointModalTitle: document.getElementById('point-modal-title'),
    btnClosePointModal: document.getElementById('btn-close-point-modal'),
    btnCancelPoint: document.getElementById('btn-cancel-point'),
    pointForm: document.getElementById('point-form'),
    fieldId: document.getElementById('field-id'),
    fieldLat: document.getElementById('field-lat'),
    fieldLon: document.getElementById('field-lon'),
    fieldAccuracy: document.getElementById('field-accuracy'),
    fieldAltitude: document.getElementById('field-altitude'),
    fieldSource: document.getElementById('field-source'),
    fieldCategory: document.getElementById('field-category'),
    fieldStatus: document.getElementById('field-status'),
    fieldNote: document.getElementById('field-note'),
    modalCoords: document.getElementById('modal-coords'),
    modalAccuracyBadge: document.getElementById('modal-accuracy-badge'),
    // List modal
    listModal: document.getElementById('list-modal'),
    btnCloseListModal: document.getElementById('btn-close-list-modal'),
    listSubtitle: document.getElementById('list-subtitle'),
    pointsList: document.getElementById('points-list'),
    btnExportGeojson: document.getElementById('btn-export-geojson'),
    btnExportGeojsonUtm: document.getElementById('btn-export-geojson-utm'),
    btnExportCsv: document.getElementById('btn-export-csv'),
    btnShareGeojson: document.getElementById('btn-share-geojson'),
    btnClearAll: document.getElementById('btn-clear-all'),
    // iOS modal
    iosModal: document.getElementById('ios-install-modal'),
    btnCloseIosModal: document.getElementById('btn-close-ios-modal'),
    btnOkIosModal: document.getElementById('btn-ok-ios-modal'),
  };

  function showToast(message, duration = 2600) {
    els.toast.textContent = message;
    els.toast.classList.remove('hidden');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.toast.classList.add('hidden');
    }, duration);
  }

  function updateNetworkUI() {
    const online = navigator.onLine;
    els.networkBadge.className = online ? 'badge badge-online' : 'badge badge-offline';
    els.networkBadge.innerHTML = `<span class="dot"></span> ${online ? 'En línea' : 'Offline'}`;
  }

  function updateAccuracyUI(fix) {
    if (!fix) {
      els.accuracyPill.className = 'accuracy-pill accuracy-idle';
      els.accuracyText.textContent = CampoGeo.isWatching() ? 'Buscando señal GPS...' : 'GPS inactivo';
      els.gpsSourceTag.classList.add('hidden');
      return;
    }

    const acc = fix.accuracy_m;
    let level = 'accuracy-poor';
    if (acc <= 5) level = 'accuracy-good';
    else if (acc <= 15) level = 'accuracy-medium';

    const utm = CampoUTM.latLonToUtm13N(fix.lat, fix.lon);
    els.accuracyPill.className = `accuracy-pill ${level}`;
    els.accuracyText.textContent = `Precisión: ±${acc.toFixed(1)} m`;
    els.gpsSourceTag.classList.remove('hidden');
    els.coordsReadout.textContent = `UTM 13N: E ${utm.easting.toFixed(2)} m · N ${utm.northing.toFixed(2)} m`;
  }

  function refreshPointsUI() {
    const count = state.points.length;
    els.pointCounter.textContent = `${count} ${count === 1 ? 'punto' : 'pts'}`;
    els.listSubtitle.textContent = `${count} ${count === 1 ? 'punto almacenado' : 'puntos almacenados'} localmente (IndexedDB)`;
    CampoGeo.renderSavedPoints(state.points);
    renderPointsList();
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderPointsList() {
    if (state.points.length === 0) {
      els.pointsList.innerHTML = `
        <div class="empty-state">
          Aún no tienes puntos guardados.<br/>
          Activa el <strong>GPS</strong> o toca el mapa y pulsa <strong>"Puntear punto"</strong>.
        </div>`;
      return;
    }

    const ordered = state.points.slice().reverse();
    els.pointsList.innerHTML = ordered
      .map((p) => {
        const acc = p.accuracy_m != null ? `±${Number(p.accuracy_m).toFixed(1)} m` : 'Manual';
        const dateStr = new Date(p.timestamp).toLocaleString('es-MX', {
          dateStyle: 'short',
          timeStyle: 'short',
        });
        const utm =
          p.utm_easting_m != null && p.utm_northing_m != null
            ? { easting: Number(p.utm_easting_m), northing: Number(p.utm_northing_m) }
            : CampoUTM.latLonToUtm13N(p.lat, p.lon);
        return `
          <article class="point-card">
            <div class="point-card-top">
              <div>
                <div class="point-title">#${p.id} · ${escapeHtml(p.category)}</div>
                <div class="point-meta">E ${utm.easting.toFixed(2)} m · N ${utm.northing.toFixed(2)} m (13N)</div>
                <div class="point-meta">WGS84: ${Number(p.lat).toFixed(6)}, ${Number(p.lon).toFixed(6)}</div>
              </div>
              <span class="badge badge-neutral">${acc}</span>
            </div>
            <div class="point-meta">Estado: ${escapeHtml(p.status)} · ${dateStr}</div>
            ${p.note ? `<div class="point-note">${escapeHtml(p.note)}</div>` : ''}
            <div class="point-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-action="locate" data-id="${p.id}">Ver en mapa</button>
              <button type="button" class="btn btn-ghost btn-sm" data-action="edit" data-id="${p.id}">Editar</button>
              <button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete" data-id="${p.id}">Eliminar</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  async function loadPoints() {
    try {
      state.points = await CampoDB.getAllPoints();
      refreshPointsUI();
    } catch (err) {
      showToast(err.message || 'Error leyendo IndexedDB');
    }
  }

  function openPointModal({ lat, lon, accuracy_m = null, altitude_m = null, source = 'gps', existing = null }) {
    if (existing) {
      els.pointModalTitle.textContent = `Editar punto #${existing.id}`;
      els.fieldId.value = existing.id;
      els.fieldLat.value = existing.lat;
      els.fieldLon.value = existing.lon;
      els.fieldAccuracy.value = existing.accuracy_m != null ? existing.accuracy_m : '';
      els.fieldAltitude.value = existing.altitude_m != null ? existing.altitude_m : '';
      els.fieldSource.value = existing.source;
      els.fieldCategory.value = existing.category;
      els.fieldStatus.value = existing.status;
      els.fieldNote.value = existing.note || '';
      const utm =
        existing.utm_easting_m != null && existing.utm_northing_m != null
          ? { easting: Number(existing.utm_easting_m), northing: Number(existing.utm_northing_m) }
          : CampoUTM.latLonToUtm13N(existing.lat, existing.lon);
      els.modalCoords.textContent = `E ${utm.easting.toFixed(2)} · N ${utm.northing.toFixed(2)} m`;
      els.modalAccuracyBadge.textContent =
        existing.accuracy_m != null ? `±${Number(existing.accuracy_m).toFixed(1)} m` : 'Manual';
    } else {
      els.pointModalTitle.textContent = source === 'manual' ? 'Punteo manual' : 'Registrar punto GPS';
      els.fieldId.value = '';
      els.fieldLat.value = lat;
      els.fieldLon.value = lon;
      els.fieldAccuracy.value = accuracy_m != null ? accuracy_m : '';
      els.fieldAltitude.value = altitude_m != null ? altitude_m : '';
      els.fieldSource.value = source;
      els.fieldNote.value = '';
      const utm = CampoUTM.latLonToUtm13N(lat, lon);
      els.modalCoords.textContent = `E ${utm.easting.toFixed(2)} · N ${utm.northing.toFixed(2)} m`;
      els.modalAccuracyBadge.textContent = accuracy_m != null ? `±${Number(accuracy_m).toFixed(1)} m` : 'Manual';
    }
    els.pointModal.classList.remove('hidden');
  }

  function closePointModal() {
    els.pointModal.classList.add('hidden');
  }

  function toggleGps() {
    if (CampoGeo.isWatching()) {
      CampoGeo.stopWatch();
      els.btnGpsToggle.classList.remove('active');
      els.btnGpsToggle.setAttribute('aria-pressed', 'false');
      els.gpsBtnLabel.textContent = 'GPS';
      updateAccuracyUI(null);
      showToast('Rastreo GPS en pausa');
    } else {
      const ok = CampoGeo.startWatch();
      if (ok) {
        els.btnGpsToggle.classList.add('active');
        els.btnGpsToggle.setAttribute('aria-pressed', 'true');
        els.gpsBtnLabel.textContent = 'Activo';
        updateAccuracyUI(null);
        showToast('Buscando señal GPS de alta precisión...');
      }
    }
  }

  function handlePinAction() {
    const fix = CampoGeo.getLastFix();
    if (fix) {
      openPointModal({
        lat: fix.lat,
        lon: fix.lon,
        accuracy_m: fix.accuracy_m,
        altitude_m: fix.altitude_m,
        source: 'gps',
      });
    } else {
      const center = CampoGeo.getMapCenter();
      openPointModal({
        lat: center.lat,
        lon: center.lon,
        accuracy_m: null,
        altitude_m: null,
        source: 'manual',
      });
      showToast('Sin lectura GPS aún: usando centro del mapa (manual)');
    }
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    const id = els.fieldId.value ? Number(els.fieldId.value) : null;
    const payload = {
      lat: Number(els.fieldLat.value),
      lon: Number(els.fieldLon.value),
      accuracy_m: els.fieldAccuracy.value !== '' ? Number(els.fieldAccuracy.value) : null,
      altitude_m: els.fieldAltitude.value !== '' ? Number(els.fieldAltitude.value) : null,
      category: els.fieldCategory.value,
      status: els.fieldStatus.value,
      note: els.fieldNote.value.trim(),
      source: els.fieldSource.value || 'gps',
    };

    try {
      if (id) {
        const existing = state.points.find((p) => p.id === id);
        await CampoDB.updatePoint({ ...payload, id, timestamp: existing ? existing.timestamp : undefined });
        showToast(`Punto #${id} actualizado`);
      } else {
        const saved = await CampoDB.addPoint(payload);
        showToast(`Punto #${saved.id} guardado offline`);
      }
      closePointModal();
      await loadPoints();
    } catch (err) {
      showToast(err.message || 'No se pudo guardar el punto');
    }
  }

  function setupInstallPrompt() {
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      state.deferredInstallPrompt = e;
      els.btnInstall.classList.remove('hidden');
    });

    if (isIos && !isStandalone) {
      els.btnInstall.classList.remove('hidden');
    }

    els.btnInstall.addEventListener('click', async () => {
      if (state.deferredInstallPrompt) {
        state.deferredInstallPrompt.prompt();
        const choice = await state.deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          showToast('CampoGPS instalada correctamente');
        }
        state.deferredInstallPrompt = null;
        els.btnInstall.classList.add('hidden');
      } else {
        els.iosModal.classList.remove('hidden');
      }
    });

    window.addEventListener('appinstalled', () => {
      els.btnInstall.classList.add('hidden');
      state.deferredInstallPrompt = null;
    });
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('./sw.js')
          .catch((err) => console.warn('Service Worker registration failed:', err));
      });
    }
  }

  function bindEvents() {
    window.addEventListener('online', () => {
      updateNetworkUI();
      showToast('Conexión restablecida');
    });
    window.addEventListener('offline', () => {
      updateNetworkUI();
      showToast('Modo offline activo: tus puntos se guardan localmente');
    });

    els.btnLayerToggle.addEventListener('click', () => {
      const sat = CampoGeo.toggleBaseLayer();
      showToast(sat ? 'Capa: Satélite (Esri)' : 'Capa: Mapa (OpenStreetMap)');
    });

    els.btnCenter.addEventListener('click', () => {
      if (!CampoGeo.centerOnGps()) {
        showToast('Activa el GPS para centrar en tu ubicación');
      }
    });

    els.btnManualMode.addEventListener('click', () => {
      state.manualMode = !state.manualMode;
      els.btnManualMode.classList.toggle('active', state.manualMode);
      showToast(
        state.manualMode
          ? 'Modo manual activo: toca cualquier lugar del mapa para puntear'
          : 'Modo manual desactivado'
      );
    });

    els.btnGpsToggle.addEventListener('click', toggleGps);
    els.btnPin.addEventListener('click', handlePinAction);

    els.btnPointsList.addEventListener('click', () => {
      els.listModal.classList.remove('hidden');
    });
    els.btnCloseListModal.addEventListener('click', () => {
      els.listModal.classList.add('hidden');
    });
    els.listModal.addEventListener('click', (e) => {
      if (e.target === els.listModal) els.listModal.classList.add('hidden');
    });

    els.btnClosePointModal.addEventListener('click', closePointModal);
    els.btnCancelPoint.addEventListener('click', closePointModal);
    els.pointModal.addEventListener('click', (e) => {
      if (e.target === els.pointModal) closePointModal();
    });
    els.pointForm.addEventListener('submit', handleFormSubmit);

    els.btnCloseIosModal.addEventListener('click', () => els.iosModal.classList.add('hidden'));
    els.btnOkIosModal.addEventListener('click', () => els.iosModal.classList.add('hidden'));
    els.iosModal.addEventListener('click', (e) => {
      if (e.target === els.iosModal) els.iosModal.classList.add('hidden');
    });

    // Delegated actions inside points list
    els.pointsList.addEventListener('click', async (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const id = Number(btn.dataset.id);
      const action = btn.dataset.action;
      const point = state.points.find((p) => p.id === id);
      if (!point) return;

      if (action === 'locate') {
        els.listModal.classList.add('hidden');
        CampoGeo.focusPoint(point.lat, point.lon);
      } else if (action === 'edit') {
        els.listModal.classList.add('hidden');
        openPointModal({ existing: point });
      } else if (action === 'delete') {
        if (window.confirm(`¿Eliminar el punto #${id} (${point.category})?`)) {
          await CampoDB.deletePoint(id);
          showToast(`Punto #${id} eliminado`);
          await loadPoints();
        }
      }
    });

    // Export actions
    els.btnExportGeojson.addEventListener('click', () => {
      if (state.points.length === 0) {
        showToast('No hay puntos para exportar');
        return;
      }
      const res = CampoExport.downloadGeoJSON(state.points);
      showToast(`Exportado: ${res.filename}`);
    });

    if (els.btnExportGeojsonUtm) {
      els.btnExportGeojsonUtm.addEventListener('click', () => {
        if (state.points.length === 0) {
          showToast('No hay puntos para exportar');
          return;
        }
        const res = CampoExport.downloadGeoJSONUTM13N(state.points);
        showToast(`Exportado UTM 13N: ${res.filename}`);
      });
    }

    els.btnExportCsv.addEventListener('click', () => {
      if (state.points.length === 0) {
        showToast('No hay puntos para exportar');
        return;
      }
      const res = CampoExport.downloadCSV(state.points);
      showToast(`Exportado: ${res.filename}`);
    });

    if (navigator.share) {
      els.btnShareGeojson.classList.remove('hidden');
      els.btnShareGeojson.addEventListener('click', async () => {
        if (state.points.length === 0) {
          showToast('No hay puntos para compartir');
          return;
        }
        try {
          const shared = await CampoExport.shareGeoJSON(state.points);
          if (!shared) CampoExport.downloadGeoJSON(state.points);
        } catch (err) {
          if (err && err.name !== 'AbortError') {
            showToast('No se pudo compartir; descarga el archivo directamente');
          }
        }
      });
    }

    els.btnClearAll.addEventListener('click', async () => {
      if (state.points.length === 0) return;
      if (window.confirm(`¿Eliminar todos los ${state.points.length} puntos guardados en este dispositivo?`)) {
        await CampoDB.clearAll();
        showToast('Registro vaciado');
        await loadPoints();
      }
    });
  }

  async function init() {
    updateNetworkUI();
    setupInstallPrompt();
    bindEvents();
    registerServiceWorker();

    try {
      CampoGeo.initMap('map', {
        onPosition: (fix) => updateAccuracyUI(fix),
        onError: (msg) => showToast(msg, 3800),
        onMapClick: (lat, lon) => {
          if (state.manualMode) {
            openPointModal({ lat, lon, accuracy_m: null, altitude_m: null, source: 'manual' });
          }
        },
        onPointSelect: (point) => openPointModal({ existing: point }),
      });
    } catch (err) {
      showToast(err.message, 5000);
    }

    await loadPoints();
  }

  init();
})();
