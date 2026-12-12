(function (global) {
  'use strict';

  function renderDashboard(state) {
    const container = document.getElementById('dashboardHeroCard');
    if (!container) return;

    const { location, effectiveAqi, current, weather, bestWindow, isSimulated, lastUpdated } = state;
    const cat = AirAwareUtils.getAqiCategory(effectiveAqi);
    const dominant = AirAwareUtils.getDominantPollutant(current);
    const dispersion = AirAwareUtils.getDispersionRating(weather.wind_speed_10m);

    const latStr = AirAwareUtils.formatCoord(location.latitude, 'N', 'S');
    const lonStr = AirAwareUtils.formatCoord(location.longitude, 'E', 'W');
    const locSubtitle = [location.admin1, location.country].filter(Boolean).join(', ');

    // Update ambient glows dynamically
    const glow1 = document.getElementById('ambientGlow1');
    const glow2 = document.getElementById('ambientGlow2');
    if (glow1) {
      glow1.className = `absolute -top-32 -left-32 w-96 h-96 rounded-full blur-[120px] transition-colors duration-700 ${cat.glowClass}`;
    }
    if (glow2) {
      glow2.className = `absolute top-1/3 -right-32 w-[28rem] h-[28rem] rounded-full blur-[140px] transition-colors duration-700 ${cat.glowClass}`;
    }

    container.innerHTML = `
      <div>
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1.5">
            <span class="w-2 h-2 rounded-full ${isSimulated ? 'bg-amber-400 animate-ping' : 'bg-emerald-400 animate-pulse'}"></span>
            ${isSimulated ? 'Simulated AQI Preview' : 'Live Air Quality Index'}
          </span>
          <span class="text-[11px] text-slate-400">${lastUpdated}</span>
        </div>

        <div class="mt-2">
          <h2 class="text-2xl font-bold text-white tracking-tight">${location.name}${locSubtitle ? `, <span class="text-slate-300 font-medium text-lg">${locSubtitle}</span>` : ''}</h2>
          <p class="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
            <i data-lucide="map-pin" class="w-3.5 h-3.5 text-slate-500"></i>
            <span>${latStr}, ${lonStr}</span>
          </p>
        </div>
      </div>

      <!-- AQI Big Score + Status Badge -->
      <div class="my-6 flex items-center gap-5">
        <div class="relative flex items-center justify-center w-28 h-28 rounded-2xl ${cat.bgClass} border ${cat.borderClass} shrink-0">
          <div class="absolute inset-0 rounded-2xl border ${cat.borderClass} aqi-pulse-ring"></div>
          <div class="text-center">
            <div class="text-5xl font-extrabold tracking-tight ${cat.textClass}">${effectiveAqi}</div>
            <div class="text-[10px] uppercase tracking-widest text-slate-400 font-semibold mt-0.5">US AQI</div>
          </div>
        </div>

        <div class="space-y-2 min-w-0">
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${cat.badgeClass}">
            ${cat.label}
          </span>
          <div class="text-xs text-slate-300">
            Dominant Pollutant: <strong class="text-white">${dominant.meta.short}</strong>
            <span class="text-slate-400">(${Number(dominant.value).toFixed(1)} ${dominant.meta.unit})</span>
          </div>
          <div class="text-xs ${dispersion.color} font-medium flex items-center gap-1.5">
            <i data-lucide="wind" class="w-3.5 h-3.5"></i>
            <span>${dispersion.label}</span>
          </div>
        </div>
      </div>

      <!-- Live Weather Context Pills -->
      <div class="grid grid-cols-3 gap-2.5 mb-4">
        <div class="p-2.5 rounded-xl bg-slate-900/75 border border-slate-800/90">
          <div class="text-[11px] text-slate-400 flex items-center gap-1">
            <i data-lucide="thermometer" class="w-3.5 h-3.5 text-rose-400"></i> Temp
          </div>
          <div class="text-sm font-bold text-white mt-0.5">${Number(weather.temperature_2m || 0).toFixed(1)}°C</div>
        </div>
        <div class="p-2.5 rounded-xl bg-slate-900/75 border border-slate-800/90">
          <div class="text-[11px] text-slate-400 flex items-center gap-1">
            <i data-lucide="droplets" class="w-3.5 h-3.5 text-sky-400"></i> Humidity
          </div>
          <div class="text-sm font-bold text-white mt-0.5">${Math.round(weather.relative_humidity_2m || 0)}%</div>
        </div>
        <div class="p-2.5 rounded-xl bg-slate-900/75 border border-slate-800/90">
          <div class="text-[11px] text-slate-400 flex items-center gap-1">
            <i data-lucide="navigation" class="w-3.5 h-3.5 text-emerald-400"></i> Wind
          </div>
          <div class="text-sm font-bold text-white mt-0.5">${Number(weather.wind_speed_10m || 0).toFixed(1)} km/h</div>
        </div>
      </div>

      <!-- Best Outdoor Window -->
      <div class="pt-3.5 border-t border-slate-800/80 flex items-center justify-between gap-2 text-xs">
        <span class="text-slate-400 flex items-center gap-1.5">
          <i data-lucide="sparkles" class="w-3.5 h-3.5 text-emerald-400"></i>
          Best Outdoor Window Today:
        </span>
        <span class="font-semibold text-emerald-400 text-right">
          ${bestWindow.windowText}${bestWindow.avgAqi != null ? ` (~${bestWindow.avgAqi} AQI)` : ''}
        </span>
      </div>
    `;
  }

  global.AirAwareDashboard = { render: renderDashboard };
})(window);
