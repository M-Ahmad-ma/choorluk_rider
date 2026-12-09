/**
 * Leaflet document rendered inside the map WebView.
 *
 * Everything is inline (no local file access) so Android/iOS both load it the
 * same way. Tiles and Leaflet come from HTTPS CDNs; markers are injected from
 * React Native.
 */
export const MAP_HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body { height: 100%; margin: 0; background: #FFFFFF; }
  #map { position: absolute; inset: 0; background: #FFFFFF; }
  * { -webkit-tap-highlight-color: transparent; }
  .leaflet-container { background: #FFFFFF; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
  .leaflet-control-attribution {
    background: rgba(255, 255, 255, 0.88) !important;
    color: #6B7280 !important;
    font-size: 9px !important;
    line-height: 13px !important;
    padding: 2px 7px !important;
    border-radius: 8px 0 0 0;
    backdrop-filter: blur(6px);
  }
  .leaflet-control-attribution a { color: #111111 !important; }
  .leaflet-bottom.leaflet-right { margin-bottom: 0; margin-right: 0; }

  .choorluk-tip {
    background: #FFFFFF !important;
    border: 1px solid #E5E5E5 !important;
    color: #111111 !important;
    font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif !important;
    font-size: 9px !important;
    font-weight: 600 !important;
    letter-spacing: 0.6px !important;
    padding: 3px 6px !important;
    border-radius: 4px !important;
    box-shadow: 0 1px 2px rgba(17, 17, 17, 0.08) !important;
    text-transform: uppercase;
  }
  .choorluk-tip--brand {
    border-color: #F6C7CB !important;
    color: #A90A14 !important;
  }
  .choorluk-tip::before { display: none !important; }

  .pickup-pin {
    width: 30px; height: 30px; border-radius: 10px;
    background: #FFFFFF; border: 1.5px solid #A90A14;
    box-shadow: 0 2px 6px rgba(17, 17, 17, 0.18);
    display: flex; align-items: center; justify-content: center;
  }

  .drop-pin {
    width: 34px; height: 34px; background: #A90A14;
    border: 2px solid #FFFFFF;
    border-radius: 50% 50% 50% 0;
    transform: rotate(-45deg);
    box-shadow: 0 4px 12px rgba(17, 17, 17, 0.25);
    display: flex; align-items: center; justify-content: center;
  }
  .drop-dot {
    width: 10px; height: 10px; border-radius: 50%;
    background: #FFFFFF; transform: rotate(45deg);
  }

  .rider { position: relative; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center; }
  .rider .core {
    position: relative; width: 27px; height: 27px; border-radius: 50%;
    background: #A90A14; border: 2px solid #FFFFFF;
    box-shadow: 0 0 0 4px rgba(169, 10, 20, 0.16), 0 2px 8px rgba(17, 17, 17, 0.22);
    display: flex; align-items: center; justify-content: center;
  }
  .leaflet-marker-icon { background: transparent; border: none; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
  var LIGHT_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  var OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

  var map = L.map('map', {
    zoomControl: false,
    attributionControl: true,
    tap: false
  }).setView([34.0151, 71.5249], 12);

  map.attributionControl.setPrefix(false);

  var userMoved = false;
  var programmaticFit = false;

  map.on('dragstart', function () { userMoved = true; });
  map.on('zoomstart', function () {
    if (!programmaticFit) { userMoved = true; }
  });

  L.tileLayer(LIGHT_TILES, {
    attribution: OSM_ATTRIBUTION,
    maxZoom: 20
  }).addTo(map);

  var markers = { pickup: null, drop: null, rider: null };

  function post(type, payload) {
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: type, payload: payload || null }));
    }
  }

  function clearLayers() {
    Object.keys(markers).forEach(function (key) {
      if (markers[key]) { map.removeLayer(markers[key]); markers[key] = null; }
    });
  }

  function pickupIcon() {
    return L.divIcon({
      className: '',
      iconSize: [30, 30],
      iconAnchor: [15, 15],
      html: '<div class="pickup-pin"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#A90A14" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/></svg></div>'
    });
  }

  function dropIcon() {
    return L.divIcon({
      className: '',
      iconSize: [34, 44],
      iconAnchor: [17, 42],
      html: '<div class="drop-pin"><div class="drop-dot"></div></div>'
    });
  }

  function riderIcon() {
    return L.divIcon({
      className: '',
      iconSize: [34, 34],
      iconAnchor: [17, 17],
      html: '<div class="rider"><span class="core"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 11 19-9-9 19-2-8-8-2z"/></svg></span></div>'
    });
  }

  function fitAll(force) {
    // Do not snap the map back after the rider has panned/zoomed; a late
    // geocode result would otherwise move the markers under their finger.
    if (userMoved && !force) { return; }
    var points = [];
    Object.keys(markers).forEach(function (key) {
      if (markers[key]) { points.push(markers[key].getLatLng()); }
    });
    if (points.length === 0) { return; }
    programmaticFit = true;
    map.fitBounds(L.latLngBounds(points).pad(0.2), {
      paddingTopLeft: [30, 108],
      paddingBottomRight: [30, 340],
      maxZoom: 16,
      animate: true,
      duration: 0.6
    });
    setTimeout(function () { programmaticFit = false; }, 700);
  }

  function setRiderMarker(rider) {
    if (markers.rider) { map.removeLayer(markers.rider); markers.rider = null; }
    if (!rider) { return; }
    markers.rider = L.marker([rider.latitude, rider.longitude], {
      icon: riderIcon(), interactive: false, zIndexOffset: 800
    }).addTo(map);
  }

  window.__choorluk = {
    setData: function (data) {
      if (!data || !data.pickup) { return; }
      clearLayers();

      markers.pickup = L.marker([data.pickup.latitude, data.pickup.longitude], {
        icon: pickupIcon(), interactive: false, zIndexOffset: 400
      }).addTo(map);
      markers.pickup.bindTooltip('PICKUP', {
        permanent: true, direction: 'top', offset: [0, -14], className: 'choorluk-tip'
      });

      if (data.drop) {
        markers.drop = L.marker([data.drop.latitude, data.drop.longitude], {
          icon: dropIcon(), interactive: false, zIndexOffset: 600
        }).addTo(map);
        markers.drop.bindTooltip('DROP', {
          permanent: true, direction: 'top', offset: [0, -38], className: 'choorluk-tip choorluk-tip--brand'
        });
      }

      setRiderMarker(data.rider || null);
      fitAll(false);
      post('rendered', { points: 0 });
    },

    setRider: function (rider) { setRiderMarker(rider); },

    fit: function () { fitAll(true); }
  };

  map.on('tileerror', function () { post('tileerror'); });

  // Signal readiness only after Leaflet has parsed.
  if (document.readyState === 'complete') {
    post('ready');
  } else {
    window.addEventListener('load', function () { post('ready'); });
  }
</script>
</body>
</html>`;
