/* IndexedDB offline storage layer for CampoGPS */

const CampoDB = (() => {
  const DB_NAME = 'campo_gps_db';
  const DB_VERSION = 1;
  const STORE_NAME = 'points';
  let dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB no está disponible en este navegador.'));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, {
            keyPath: 'id',
            autoIncrement: true,
          });
          store.createIndex('timestamp', 'timestamp', { unique: false });
          store.createIndex('category', 'category', { unique: false });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Error abriendo IndexedDB.'));
    });

    return dbPromise;
  }

  async function addPoint(point) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const utm = CampoUTM.latLonToUtm13N(point.lat, point.lon);
      const record = {
        lat: Number(point.lat),
        lon: Number(point.lon),
        utm_easting_m: utm.easting,
        utm_northing_m: utm.northing,
        utm_crs: utm.crs,
        utm_crs_name: utm.crsName,
        accuracy_m: point.accuracy_m != null ? Number(point.accuracy_m) : null,
        altitude_m: point.altitude_m != null ? Number(point.altitude_m) : null,
        category: String(point.category || 'Otro'),
        status: String(point.status || 'N/A'),
        note: String(point.note || '').trim(),
        source: point.source === 'manual' ? 'manual' : 'gps',
        timestamp: point.timestamp || new Date().toISOString(),
      };
      const req = store.add(record);
      req.onsuccess = () => resolve({ ...record, id: req.result });
      req.onerror = () => reject(req.error || new Error('No se pudo guardar el punto.'));
    });
  }

  async function updatePoint(point) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const utm = CampoUTM.latLonToUtm13N(point.lat, point.lon);
      const req = store.put({
        id: Number(point.id),
        lat: Number(point.lat),
        lon: Number(point.lon),
        utm_easting_m: utm.easting,
        utm_northing_m: utm.northing,
        utm_crs: utm.crs,
        utm_crs_name: utm.crsName,
        accuracy_m: point.accuracy_m != null ? Number(point.accuracy_m) : null,
        altitude_m: point.altitude_m != null ? Number(point.altitude_m) : null,
        category: String(point.category || 'Otro'),
        status: String(point.status || 'N/A'),
        note: String(point.note || '').trim(),
        source: point.source === 'manual' ? 'manual' : 'gps',
        timestamp: point.timestamp || new Date().toISOString(),
      });
      req.onsuccess = () => resolve(point);
      req.onerror = () => reject(req.error || new Error('No se pudo actualizar el punto.'));
    });
  }

  async function getAllPoints() {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = req.result || [];
        items.sort((a, b) => a.id - b.id);
        resolve(items);
      };
      req.onerror = () => reject(req.error || new Error('No se pudieron leer los puntos.'));
    });
  }

  async function deletePoint(id) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(Number(id));
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error || new Error('No se pudo eliminar el punto.'));
    });
  }

  async function clearAll() {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error || new Error('No se pudieron eliminar los registros.'));
    });
  }

  return { open, addPoint, updatePoint, getAllPoints, deletePoint, clearAll };
})();
