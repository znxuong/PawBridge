import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [10.7769, 106.7009]; // Ho Chi Minh City (District 1)

const LOCATION_PRESETS = [
  { match: /qu[aâ]n\s*1\b|district\s*1\b|q1\b/i, coords: [10.7756, 106.7019] },
  { match: /qu[aâ]n\s*3\b|district\s*3\b|q3\b/i, coords: [10.7844, 106.6844] },
  { match: /qu[aâ]n\s*5\b|district\s*5\b|q5\b/i, coords: [10.7540, 106.6634] },
  { match: /qu[aâ]n\s*7\b|district\s*7\b|q7\b/i, coords: [10.7340, 106.7218] },
  { match: /b[iì]nh th[aạ]nh/i, coords: [10.8038, 106.7091] },
  { match: /th[uủ]\s*[dđ][uứ]c/i, coords: [10.8494, 106.7717] },
  { match: /t[aâ]n b[iì]nh/i, coords: [10.8015, 106.6526] },
  { match: /g[oò]\s*v[aấ]p/i, coords: [10.8387, 106.6653] },
  { match: /h[aà]\s*n[oộ]i|hanoi/i, coords: [21.0285, 105.8542] },
  { match: /[dđ][aà]\s*n[aẵ]ng|danang/i, coords: [16.0544, 108.2022] },
];

export function resolveReportCoords(report, index = 0) {
  const loc = report?.location || '';
  const coordMatch = loc.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
  if (coordMatch) {
    const lat = parseFloat(coordMatch[1]);
    const lng = parseFloat(coordMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      return [lat, lng];
    }
  }
  for (const preset of LOCATION_PRESETS) {
    if (preset.match.test(loc)) {
      const jitter = ((report.id || index) % 5 - 2) * 0.0025;
      return [preset.coords[0] + jitter, preset.coords[1] - jitter];
    }
  }
  const offsetLat = (((report?.id || index) * 7) % 11 - 5) * 0.004;
  const offsetLng = (((report?.id || index) * 13) % 11 - 5) * 0.004;
  return [DEFAULT_CENTER[0] + offsetLat, DEFAULT_CENTER[1] + offsetLng];
}

function makePinIcon(color, label = '') {
  return L.divIcon({
    className: 'paw-map-pin-wrapper',
    html: `<div class="paw-map-pin" style="background:${color}"><span>${label}</span></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -28],
  });
}

export function RescueMap({
  reports = [],
  selectedCoords = null,
  onPickLocation = null,
  height = '420px',
  focusReportId = null,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersLayerRef = useRef(null);
  const pickMarkerRef = useRef(null);
  const onPickRef = useRef(onPickLocation);
  onPickRef.current = onPickLocation;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: DEFAULT_CENTER,
      zoom: 13,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    // Shelter HQ marker
    L.marker(DEFAULT_CENTER, { icon: makePinIcon('#4a2011', 'HQ') })
      .addTo(map)
      .bindPopup('<strong>Trạm Cứu Hộ PawBridge</strong><br/>Trung tâm điều phối (Quận 1, TP.HCM)');

    markersLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', event => {
      if (!onPickRef.current) return;
      const { lat, lng } = event.latlng;
      const latStr = lat.toFixed(5);
      const lngStr = lng.toFixed(5);
      onPickRef.current({ lat, lng, formatted: `${latStr}, ${lngStr}` });
    });

    mapRef.current = map;

    // Ensure tiles render properly if inside a dialog or tab
    const timer = setTimeout(() => map.invalidateSize(), 200);
    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Render rescue report markers
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    reports.forEach((report, idx) => {
      const coords = resolveReportCoords(report, idx);
      const isRescued = report.status === 'RESCUED';
      const color = isRescued ? '#1f7a4c' : '#c05621';
      const marker = L.marker(coords, { icon: makePinIcon(color, `#${report.id}`) }).addTo(layer);
      marker.bindPopup(
        `<div style="min-width:190px;font-family:Inter,sans-serif">` +
        `<div style="font-weight:700;margin-bottom:4px">Báo cáo #${report.id} · ${isRescued ? 'Đã cứu hộ' : 'Chờ xử lý'}</div>` +
        `<div style="font-size:12.5px;color:#333;margin-bottom:4px">${report.description || ''}</div>` +
        `<div style="font-size:12px;color:#666"><strong>Vị trí:</strong> ${report.location || ''}</div>` +
        (report.initialCondition ? `<div style="font-size:12px;color:#666"><strong>Tình trạng:</strong> ${report.initialCondition}</div>` : '') +
        `</div>`
      );
      if (focusReportId && report.id === focusReportId) {
        map.setView(coords, 15, { animate: true });
        marker.openPopup();
      }
    });
  }, [reports, focusReportId]);

  // Render user-picked pin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pickMarkerRef.current) {
      pickMarkerRef.current.remove();
      pickMarkerRef.current = null;
    }
    if (selectedCoords && Number.isFinite(selectedCoords.lat) && Number.isFinite(selectedCoords.lng)) {
      pickMarkerRef.current = L.marker([selectedCoords.lat, selectedCoords.lng], {
        icon: makePinIcon('#1d4ed8', '★'),
      })
        .addTo(map)
        .bindPopup(`<strong>Vị trí đã ghim</strong><br/>${selectedCoords.lat.toFixed(5)}, ${selectedCoords.lng.toFixed(5)}`)
        .openPopup();
      map.panTo([selectedCoords.lat, selectedCoords.lng], { animate: true });
    }
  }, [selectedCoords]);

  return (
    <div
      ref={containerRef}
      className="rescue-map-canvas"
      style={{ height, width: '100%' }}
      aria-label="Bản đồ cứu hộ thú cưng PawBridge"
    />
  );
}
