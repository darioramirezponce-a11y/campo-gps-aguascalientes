/* GeoJSON (EPSG:32613 UTM 13N & EPSG:4326 WGS84) and CSV (UTF-8 BOM) export helpers */

const CampoExport = (() => {
  function timestampSlug() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
  }

  function resolveUtm(p) {
    if (p.utm_easting_m != null && p.utm_northing_m != null) {
      return {
        easting: Number(p.utm_easting_m),
        northing: Number(p.utm_northing_m),
        crs: CampoUTM.EPSG_CODE,
        crsName: CampoUTM.CRS_NAME,
      };
    }
    return CampoUTM.latLonToUtm13N(p.lat, p.lon);
  }

  /**
   * Standard GeoJSON (RFC 7946 / EPSG:4326) with UTM 13N attributes included.
   * Compatible with QGIS, ArcGIS Pro, geojson.io, and Google Earth.
   */
  function buildGeoJSON(points) {
    return {
      type: 'FeatureCollection',
      name: 'levantamiento_aguascalientes_utm13n',
      crs: {
        type: 'name',
        properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' },
      },
      features: points.map((p) => {
        const utm = resolveUtm(p);
        const coords =
          p.altitude_m != null && Number.isFinite(Number(p.altitude_m))
            ? [Number(p.lon.toFixed(7)), Number(p.lat.toFixed(7)), Number(Number(p.altitude_m).toFixed(2))]
            : [Number(p.lon.toFixed(7)), Number(p.lat.toFixed(7))];
        return {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: coords,
          },
          properties: {
            id: p.id,
            utm_x_este_m: Number(utm.easting.toFixed(3)),
            utm_y_norte_m: Number(utm.northing.toFixed(3)),
            utm_crs: utm.crs,
            utm_crs_name: utm.crsName,
            lat_wgs84: Number(Number(p.lat).toFixed(7)),
            lon_wgs84: Number(Number(p.lon).toFixed(7)),
            category: p.category,
            status: p.status,
            note: p.note,
            accuracy_m: p.accuracy_m,
            altitude_m: p.altitude_m,
            source: p.source,
            timestamp: p.timestamp,
          },
        };
      }),
    };
  }

  /**
   * Projected GeoJSON with coordinates directly in WGS_1984_UTM_ZONE_13N (EPSG:32613).
   */
  function buildGeoJSONUTM13N(points) {
    return {
      type: 'FeatureCollection',
      name: 'levantamiento_aguascalientes_epsg32613',
      crs: {
        type: 'name',
        properties: { name: 'urn:ogc:def:crs:EPSG::32613' },
      },
      features: points.map((p) => {
        const utm = resolveUtm(p);
        const coords =
          p.altitude_m != null && Number.isFinite(Number(p.altitude_m))
            ? [Number(utm.easting.toFixed(3)), Number(utm.northing.toFixed(3)), Number(Number(p.altitude_m).toFixed(2))]
            : [Number(utm.easting.toFixed(3)), Number(utm.northing.toFixed(3))];
        return {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: coords,
          },
          properties: {
            id: p.id,
            utm_x_este_m: Number(utm.easting.toFixed(3)),
            utm_y_norte_m: Number(utm.northing.toFixed(3)),
            utm_crs: utm.crs,
            utm_crs_name: utm.crsName,
            lat_wgs84: Number(Number(p.lat).toFixed(7)),
            lon_wgs84: Number(Number(p.lon).toFixed(7)),
            category: p.category,
            status: p.status,
            note: p.note,
            accuracy_m: p.accuracy_m,
            altitude_m: p.altitude_m,
            source: p.source,
            timestamp: p.timestamp,
          },
        };
      }),
    };
  }

  function escapeCsvField(value) {
    if (value == null) return '';
    const str = String(value);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function buildCSV(points) {
    const header = [
      'id',
      'utm_x_este_m',
      'utm_y_norte_m',
      'utm_crs',
      'utm_crs_name',
      'lat_wgs84',
      'lon_wgs84',
      'accuracy_m',
      'altitude_m',
      'category',
      'status',
      'note',
      'source',
      'timestamp',
    ].join(',');

    const rows = points.map((p) => {
      const utm = resolveUtm(p);
      return [
        p.id,
        Number(utm.easting).toFixed(3),
        Number(utm.northing).toFixed(3),
        utm.crs,
        utm.crsName,
        Number(p.lat).toFixed(7),
        Number(p.lon).toFixed(7),
        p.accuracy_m != null ? Number(p.accuracy_m).toFixed(2) : '',
        p.altitude_m != null ? Number(p.altitude_m).toFixed(2) : '',
        escapeCsvField(p.category),
        escapeCsvField(p.status),
        escapeCsvField(p.note),
        escapeCsvField(p.source),
        escapeCsvField(p.timestamp),
      ].join(',');
    });

    // UTF-8 BOM ensures Microsoft Excel renders Spanish accents correctly
    return '\uFEFF' + [header, ...rows].join('\r\n');
  }

  function downloadBlob(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return blob;
  }

  function downloadGeoJSON(points) {
    const json = JSON.stringify(buildGeoJSON(points), null, 2);
    const filename = `aguascalientes-epsg4326-utm13n-${timestampSlug()}.geojson`;
    downloadBlob(json, filename, 'application/geo+json;charset=utf-8');
    return { filename, json };
  }

  function downloadGeoJSONUTM13N(points) {
    const json = JSON.stringify(buildGeoJSONUTM13N(points), null, 2);
    const filename = `aguascalientes-utm13n-epsg32613-${timestampSlug()}.geojson`;
    downloadBlob(json, filename, 'application/geo+json;charset=utf-8');
    return { filename, json };
  }

  function downloadCSV(points) {
    const csv = buildCSV(points);
    const filename = `aguascalientes-utm13n-${timestampSlug()}.csv`;
    downloadBlob(csv, filename, 'text/csv;charset=utf-8');
    return { filename, csv };
  }

  async function shareGeoJSON(points) {
    const json = JSON.stringify(buildGeoJSONUTM13N(points), null, 2);
    const filename = `aguascalientes-utm13n-epsg32613-${timestampSlug()}.geojson`;
    const file = new File([json], filename, { type: 'application/geo+json' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: 'Levantamiento CampoGPS Aguascalientes',
        text: `${points.length} puntos en WGS_1984_UTM_ZONE_13N (EPSG:32613)`,
        files: [file],
      });
      return true;
    }
    return false;
  }

  return {
    buildGeoJSON,
    buildGeoJSONUTM13N,
    buildCSV,
    downloadGeoJSON,
    downloadGeoJSONUTM13N,
    downloadCSV,
    shareGeoJSON,
  };
})();
