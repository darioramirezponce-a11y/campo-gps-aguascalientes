/* Exact WGS84 (EPSG:4326) to WGS_1984_UTM_ZONE_13N (EPSG:32613) converter.
 * Pure JS, zero external dependencies, 100% offline-ready.
 * Formulas based on USGS/Snyder Transverse Mercator projection for WGS84 ellipsoid.
 */

const CampoUTM = (() => {
  const CRS_NAME = 'WGS_1984_UTM_ZONE_13N';
  const EPSG_CODE = 'EPSG:32613';
  const ZONE = 13;
  const HEMISPHERE = 'N';

  // WGS84 ellipsoid constants
  const A = 6378137.0; // Semi-major axis (m)
  const INV_F = 298.257223563;
  const F = 1.0 / INV_F;
  const E2 = F * (2.0 - F); // First eccentricity squared
  const E_PRIME2 = E2 / (1.0 - E2); // Second eccentricity squared

  // UTM Zone 13N constants
  const K0 = 0.9996;
  const CENTRAL_MERIDIAN_DEG = -105.0; // (13 - 1) * 6 - 180 + 3 = -105°
  const FALSE_EASTING = 500000.0;
  const FALSE_NORTHING = 0.0;

  function toRadians(deg) {
    return (deg * Math.PI) / 180.0;
  }

  /**
   * Convert geographic coordinates (lat, lon in degrees, WGS84)
   * to projected coordinates in WGS_1984_UTM_ZONE_13N (EPSG:32613).
   */
  function latLonToUtm13N(latDeg, lonDeg) {
    const phi = toRadians(Number(latDeg));
    const lam = toRadians(Number(lonDeg));
    const lam0 = toRadians(CENTRAL_MERIDIAN_DEG);

    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const tanPhi = Math.tan(phi);

    const N = A / Math.sqrt(1.0 - E2 * sinPhi * sinPhi);
    const T = tanPhi * tanPhi;
    const C = E_PRIME2 * cosPhi * cosPhi;
    const A_term = cosPhi * (lam - lam0);

    // Meridional arc length M
    const e4 = E2 * E2;
    const e6 = e4 * E2;
    const M =
      A *
      ((1.0 - E2 / 4.0 - (3.0 * e4) / 64.0 - (5.0 * e6) / 256.0) * phi -
        ((3.0 * E2) / 8.0 + (3.0 * e4) / 32.0 + (45.0 * e6) / 1024.0) * Math.sin(2.0 * phi) +
        ((15.0 * e4) / 256.0 + (45.0 * e6) / 1024.0) * Math.sin(4.0 * phi) -
        ((35.0 * e6) / 3072.0) * Math.sin(6.0 * phi));

    const A2 = A_term * A_term;
    const A3 = A2 * A_term;
    const A4 = A3 * A_term;
    const A5 = A4 * A_term;
    const A6 = A5 * A_term;

    const easting =
      FALSE_EASTING +
      K0 *
        N *
        (A_term +
          ((1.0 - T + C) * A3) / 6.0 +
          ((5.0 - 18.0 * T + T * T + 72.0 * C - 58.0 * E_PRIME2) * A5) / 120.0);

    const northing =
      FALSE_NORTHING +
      K0 *
        (M +
          N *
            tanPhi *
            (A2 / 2.0 +
              ((5.0 - T + 9.0 * C + 4.0 * C * C) * A4) / 24.0 +
              ((61.0 - 58.0 * T + T * T + 600.0 * C - 330.0 * E_PRIME2) * A6) / 720.0));

    return {
      easting: Number(easting.toFixed(3)),
      northing: Number(northing.toFixed(3)),
      zone: ZONE,
      hemisphere: HEMISPHERE,
      crs: EPSG_CODE,
      crsName: CRS_NAME,
    };
  }

  function formatUtm(easting, northing, decimals = 2) {
    const e = Number(easting).toFixed(decimals);
    const n = Number(northing).toFixed(decimals);
    return `E ${e} m · N ${n} m`;
  }

  return {
    CRS_NAME,
    EPSG_CODE,
    ZONE,
    HEMISPHERE,
    latLonToUtm13N,
    formatUtm,
  };
})();
