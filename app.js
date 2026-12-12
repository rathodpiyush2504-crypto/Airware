(function (global) {
  'use strict';

  let appState = null;
  let searchDebounce = null;

  function showStatusBanner(html, type = 'info') {
    const banner = document.getElementById('statusBanner');
    if (!banner) return;
    if (!html) {
      banner.classList.add('hidden');
      banner.innerHTML = '';
      return;
    }

    const styles =
      type === 'error'
        ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
        : type === 'warning'
        ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
        : 'bg-sky-500/15 border-sky-500/40 text-sky-200';

    banner.className = `p-3.5 rounded-xl border text-sm flex items-center justify-between gap-3 ${styles}`;
    banner.innerHTML = html;
    banner.classList.remove('hidden');
  }

  function updateSourceBadge(state) {
    const badge = document.getElementById('dataSourceBadge');
    if (!badge) return;
    if (state.isSimulated) {
      badge.textContent = 'What-If Mode';
      badge.className = 'text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40';
    } else if (state.isFallback) {
      badge.textContent = 'Offline Model';
      badge.className = 'text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40';
    } else {
      badge.textContent = 'Live Open-Meteo';
      badge.className = 'text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
    }
  }

  function renderAll() {
    if (!appState) return;
    updateSourceBadge(appState);

    AirAwareDashboard.render(appState);
    AirAwareHealth.render(appState);
    AirAwarePollutants.render(appState);
    AirAwareForecast.render(appState);
    AirAwareMap.render(appState);
    AirAwareAlerts.render(appState);

    if (global.lucide) {
      global.lucide.createIcons();
    }
  }

  async function loadLocation(location) {
    const refreshIcon = document.getElementById('refreshIcon');
    if (refreshIcon) refreshIcon.classList.add('animate-spin');

    showStatusBanner(null);

    try {
      const bundle = await AirAwareApi.fetchAirAwareBundle(
        location.latitude,
        location.longitude,
        location.name
      );

      const forecast24 = AirAwareUtils.buildStatisticalForecast(
        bundle.hourlyAq,
        bundle.hourlyWeather,
        24
      );
      const bestWindow = AirAwareUtils.findBestOutdoorWindow(forecast24);

      const liveAqi = Math.max(1, Math.round(bundle.current.us_aqi || 45));

      appState = {
        location,
        isFallback: bundle.isFallback,
        isSimulated: false,
        simulationLabel: null,
        liveCurrent: { ...bundle.current },
        current: { ...bundle.current },
        effectiveAqi: liveAqi,
        weather: bundle.weather,
        hourlyAq: bundle.hourlyAq,
        hourlyWeather: bundle.hourlyWeather,
        zones: bundle.zones,
        bestWindow,
        lastUpdated: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      if (bundle.isFallback) {
        showStatusBanner(
          `<span>Live Open-Meteo endpoint could not be reached. Showing resilient local forecast model for <strong>${location.name}</strong>.</span>`,
          'warning'
        );
      }

      renderAll();
      AirAwareAlerts.checkAndTrigger(appState, false);
    } catch (err) {
      showStatusBanner(`<span>Failed to load air quality data: ${err.message}</span>`, 'error');
    } finally {
      if (refreshIcon) refreshIcon.classList.remove('animate-spin');
    }
  }

  function applySimulation(simulatedAqi, label) {
    if (!appState) return;
    const targetAqi = Math.max(10, Math.round(Number(simulatedAqi) || 100));
    const baseAqi = Math.max(1, Math.round(appState.liveCurrent.us_aqi || 50));
    const scale = targetAqi / baseAqi;

    const scaledCurrent = {};
    Object.keys(appState.liveCurrent).forEach((k) => {
      if (k === 'us_aqi') {
        scaledCurrent[k] = targetAqi;
      } else {
        scaledCurrent[k] = Number((Number(appState.liveCurrent[k] || 0) * scale).toFixed(1));
      }
    });

    appState = {
      ...appState,
      isSimulated: true,
      simulationLabel: label || 'Custom Scenario',
      current: scaledCurrent,
      effectiveAqi: targetAqi
    };

    showStatusBanner(
      `<span><strong>What-If Simulation Active (${appState.simulationLabel}):</strong> Previewing <strong>${targetAqi} US AQI</strong> across dashboard & health advisor.</span>
       <button onclick="AirAwareAlerts.resetSimulation()" class="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-semibold shrink-0">Reset to Live</button>`,
      'warning'
    );

    renderAll();
    AirAwareAlerts.checkAndTrigger(appState, false);
  }

  function clearSimulation() {
    if (!appState) return;
    appState = {
      ...appState,
      isSimulated: false,
      simulationLabel: null,
      current: { ...appState.liveCurrent },
      effectiveAqi: Math.max(1, Math.round(appState.liveCurrent.us_aqi || 45))
    };
    showStatusBanner(null);
    renderAll();
  }

  async function searchCity(overrideQuery) {
    const input = document.getElementById('cityInput');
    const dropdown = document.getElementById('searchDropdown');
    const query = (overrideQuery != null ? overrideQuery : input ? input.value : '').trim();
    if (!query) return;

    if (dropdown) dropdown.classList.add('hidden');

    const results = await AirAwareApi.searchLocations(query);
    if (!results || results.length === 0) {
      showStatusBanner(
        `<span>No matching city or postal code found for "<strong>${query}</strong>". Try a nearby city name (e.g., Pune, Delhi, London).</span>`,
        'error'
      );
      return;
    }

    const chosen = results[0];
    if (input) input.value = chosen.name;
    await loadLocation(chosen);
  }

  function selectPreset(name, latitude, longitude, country) {
    const input = document.getElementById('cityInput');
    const dropdown = document.getElementById('searchDropdown');
    if (input) input.value = name;
    if (dropdown) dropdown.classList.add('hidden');
    loadLocation({ name, latitude, longitude, country, admin1: '' });
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      showStatusBanner('<span>Geolocation is not supported by your browser. Use the city search bar instead.</span>', 'error');
      return;
    }

    showStatusBanner('<span>Detecting your live GPS coordinates...</span>', 'info');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const loc = await AirAwareApi.reverseGeocode(lat, lon);
        const input = document.getElementById('cityInput');
        if (input) input.value = loc.name;
        await loadLocation(loc);
      },
      (err) => {
        showStatusBanner(
          `<span>Location access declined or unavailable (${err.message}). Showing selected city data.</span>`,
          'warning'
        );
      },
      { enableHighAccuracy: false, timeout: 7000, maximumAge: 300000 }
    );
  }

  function refreshCurrent() {
    if (appState && appState.location) {
      loadLocation(appState.location);
    }
  }

  function bindSearchAutocomplete() {
    const input = document.getElementById('cityInput');
    const dropdown = document.getElementById('searchDropdown');
    if (!input || !dropdown) return;

    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        searchCity();
      }
    });

    input.addEventListener('input', () => {
      const q = input.value.trim();
      clearTimeout(searchDebounce);
      if (q.length < 2) {
        dropdown.classList.add('hidden');
        return;
      }

      searchDebounce = setTimeout(async () => {
        const matches = await AirAwareApi.searchLocations(q);
        if (!matches || matches.length === 0) {
          dropdown.classList.add('hidden');
          return;
        }

        dropdown.innerHTML = matches
          .slice(0, 5)
          .map(
            (m, i) => `
            <button
              type="button"
              data-idx="${i}"
              class="w-full text-left px-3.5 py-2.5 text-xs hover:bg-slate-800/90 border-b last:border-b-0 border-slate-800/80 flex items-center justify-between gap-2 transition"
            >
              <div>
                <span class="font-semibold text-white">${m.name}</span>
                <span class="text-slate-400">${[m.admin1, m.country].filter(Boolean).join(', ')}</span>
              </div>
              <span class="text-[10px] text-slate-500">${m.latitude.toFixed(2)}, ${m.longitude.toFixed(2)}</span>
            </button>
          `
          )
          .join('');

        dropdown.querySelectorAll('button').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-idx'));
            const chosen = matches[idx];
            input.value = chosen.name;
            dropdown.classList.add('hidden');
            loadLocation(chosen);
          });
        });

        dropdown.classList.remove('hidden');
      }, 320);
    });

    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target) && e.target !== input) {
        dropdown.classList.add('hidden');
      }
    });
  }

  function init() {
    bindSearchAutocomplete();
    if (global.lucide) global.lucide.createIcons();

    // Load Pune immediately out of the box, and also try silent geolocation if permission already granted
    loadLocation({
      name: 'Pune',
      admin1: 'Maharashtra',
      country: 'India',
      latitude: 18.5204,
      longitude: 73.8567
    });

    if (navigator.permissions && navigator.permissions.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((perm) => {
          if (perm.state === 'granted') {
            useMyLocation();
          }
        })
        .catch(() => {});
    }
  }

  global.AirAwareApp = {
    getState: () => appState,
    searchCity,
    selectPreset,
    useMyLocation,
    refreshCurrent,
    applySimulation,
    clearSimulation
  };

  document.addEventListener('DOMContentLoaded', init);
})(window);
