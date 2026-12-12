(function (global) {
  'use strict';

  let mapInstance = null;
  let layerGroup = null;
  let markersByIndex = [];
  let selectedZoneIdx = 0;

  function initMap(lat, lon) {
    const mapEl = document.getElementById('pollutionMap');
    if (!mapEl || typeof L === 'undefined') return null;

    if (!mapInstance) {
      mapInstance = L.map('pollutionMap', {
        center: [lat, lon],
        zoom: 11,
        zoomControl: true,
        attributionControl: true
      });

      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap &copy; CARTO',
        subdomains: 'abcd',
        maxZoom: 19
      }).addTo(mapInstance);

      layerGroup = L.layerGroup().addTo(mapInstance);
    } else {
      mapInstance.setView([lat, lon], 11, { animate: true });
    }

    return mapInstance;
  }

  function focusZone(idx) {
    selectedZoneIdx = idx;
    if (markersByIndex[idx] && mapInstance) {
      const m = markersByIndex[idx];
      mapInstance.setView(m.getLatLng(), 12, { animate: true });
      m.openPopup();
    }
    if (global.AirAwareApp && global.AirAwareApp.getState()) {
      renderZoneList(global.AirAwareApp.getState());
    }
  }

  function renderZoneList(state) {
    const listEl = document.getElementById('zoneComparisonList');
    const countEl = document.getElementById('zoneCountLabel');
    if (!listEl) return;

    const zones = state.zones || [];
    if (countEl) countEl.textContent = `${zones.length} Monitoring Zones`;

    const primaryAqi = zones[0] ? zones[0].aqi : state.effectiveAqi;

    listEl.innerHTML = zones
      .map((z, idx) => {
        const cat = AirAwareUtils.getAqiCategory(z.aqi);
        const diff = z.aqi - primaryAqi;
        const diffText =
          idx === 0
            ? 'Baseline'
            : diff === 0
            ? 'Same as center'
            : diff > 0
            ? `+${diff} higher`
            : `${diff} cleaner`;
        const diffColor =
          idx === 0 ? 'text-sky-400' : diff > 0 ? 'text-rose-400' : 'text-emerald-400';

        const isSelected = selectedZoneIdx === idx;

        return `
          <div
            onclick="AirAwareMap.focusZone(${idx})"
            role="button"
            tabindex="0"
            class="p-3 rounded-xl border cursor-pointer transition flex items-center justify-between gap-3 ${
              isSelected
                ? 'bg-slate-800/90 border-emerald-400/50 shadow-md shadow-emerald-500/10'
                : 'bg-slate-900/70 border-slate-800/90 hover:border-slate-700'
            }"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${cat.hex}"></span>
                <span class="text-sm font-semibold text-white truncate">${z.name}</span>
              </div>
              <div class="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                <span>${z.tag}</span>
                <span>•</span>
                <span>PM2.5: ${z.pm25} μg/m³</span>
              </div>
            </div>

            <div class="text-right shrink-0">
              <div class="text-lg font-extrabold ${cat.textClass} leading-none">${z.aqi}</div>
              <div class="text-[10px] font-medium ${diffColor} mt-1">${diffText}</div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderPollutionMap(state) {
    const { location, zones } = state;
    selectedZoneIdx = 0;

    renderZoneList(state);

    const map = initMap(location.latitude, location.longitude);
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    markersByIndex = [];

    (zones || []).forEach((z, idx) => {
      const cat = AirAwareUtils.getAqiCategory(z.aqi);

      // Soft heat radius circle
      L.circle([z.latitude, z.longitude], {
        radius: z.isPrimary ? 4200 : 3200,
        color: cat.hex,
        weight: z.isPrimary ? 2 : 1,
        opacity: 0.7,
        fillColor: cat.hex,
        fillOpacity: 0.22
      }).addTo(layerGroup);

      // Interactive AQI badge marker
      const icon = L.divIcon({
        className: 'airaware-map-pin',
        html: `<div style="background:${cat.hex};color:#050a14;font-weight:800;font-size:11px;padding:3px 8px;border-radius:9999px;border:2px solid #0f172a;box-shadow:0 4px 12px rgba(0,0,0,0.5);white-space:nowrap;">${z.aqi}</div>`,
        iconSize: [38, 24],
        iconAnchor: [19, 12]
      });

      const marker = L.marker([z.latitude, z.longitude], { icon }).addTo(layerGroup);
      marker.bindPopup(`
        <div style="min-width:170px;">
          <div style="font-weight:700;font-size:13px;margin-bottom:2px;">${z.name}</div>
          <div style="font-size:11px;color:#94a3b8;margin-bottom:6px;">${z.tag}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span style="font-size:11px;color:#cbd5e1;">Live AQI:</span>
            <strong style="font-size:15px;color:${cat.hex};">${z.aqi} (${cat.shortLabel})</strong>
          </div>
          <div style="font-size:11px;color:#cbd5e1;">PM2.5: <strong>${z.pm25}</strong> μg/m³ &bull; PM10: <strong>${z.pm10}</strong> μg/m³</div>
        </div>
      `);

      marker.on('click', () => {
        selectedZoneIdx = idx;
        renderZoneList(state);
      });

      markersByIndex.push(marker);
    });

    setTimeout(() => {
      if (mapInstance) mapInstance.invalidateSize();
    }, 150);
  }

  global.AirAwareMap = {
    render: renderPollutionMap,
    focusZone
  };
})(window);
