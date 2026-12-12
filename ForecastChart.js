(function (global) {
  'use strict';

  let chartInstance = null;
  let currentRange = 24;
  let currentMetric = 'aqi';
  let latestState = null;

  function updateTabButtons() {
    const ranges = [24, 48, 72];
    ranges.forEach((r) => {
      const btn = document.getElementById(`range${r}Btn`);
      if (btn) btn.classList.toggle('active', r === currentRange);
    });

    const metricMap = { aqi: 'metricAqiBtn', pm: 'metricPmBtn', gas: 'metricGasBtn' };
    Object.keys(metricMap).forEach((m) => {
      const btn = document.getElementById(metricMap[m]);
      if (btn) btn.classList.toggle('active', m === currentMetric);
    });
  }

  function setRange(hours) {
    currentRange = hours;
    updateTabButtons();
    if (latestState) renderForecast(latestState);
  }

  function setMetric(metric) {
    currentMetric = metric;
    updateTabButtons();
    if (latestState) renderForecast(latestState);
  }

  function renderForecast(state) {
    latestState = state;
    updateTabButtons();

    const points = AirAwareUtils.buildStatisticalForecast(state.hourlyAq, state.hourlyWeather, currentRange);
    const bestWindow = AirAwareUtils.findBestOutdoorWindow(points);

    const windowsBar = document.getElementById('outdoorWindowsBar');
    if (windowsBar) {
      const cat = AirAwareUtils.getAqiCategory(bestWindow.avgAqi || state.effectiveAqi);
      windowsBar.innerHTML = `
        <div class="flex items-center gap-2 text-emerald-200">
          <i data-lucide="sun" class="w-4 h-4 text-emerald-400 shrink-0"></i>
          <span>
            <strong>Best Time for Outdoor Activity:</strong>
            <span class="text-white font-semibold">${bestWindow.windowText}</span>
            ${bestWindow.avgAqi != null ? `<span class="text-emerald-300">(Predicted ~${bestWindow.avgAqi} AQI • ${cat.shortLabel})</span>` : ''}
          </span>
        </div>
        <div class="text-[11px] text-slate-300 shrink-0">
          Avoid peak traffic haze (08:00–10:00 & 17:00–20:00)
        </div>
      `;
    }

    const factorsNote = document.getElementById('modelFactorsNote');
    if (factorsNote && points.length > 0) {
      const avgWind = (points.reduce((s, p) => s + p.wind, 0) / points.length).toFixed(1);
      const peakPoint = points.reduce((max, p) => (p.predictedAqi > max.predictedAqi ? p : max), points[0]);
      const lowPoint = points.reduce((min, p) => (p.predictedAqi < min.predictedAqi ? p : min), points[0]);

      factorsNote.innerHTML = `
        <div class="flex items-center gap-1.5">
          <i data-lucide="wind" class="w-3.5 h-3.5 text-sky-400 shrink-0"></i>
          <span>Avg Wind Dispersion: <strong class="text-slate-200">${avgWind} km/h</strong></span>
        </div>
        <div class="flex items-center gap-1.5">
          <i data-lucide="trending-up" class="w-3.5 h-3.5 text-rose-400 shrink-0"></i>
          <span>Predicted Peak: <strong class="text-slate-200">${peakPoint.predictedAqi} AQI</strong> (${peakPoint.shortTime})</span>
        </div>
        <div class="flex items-center gap-1.5">
          <i data-lucide="trending-down" class="w-3.5 h-3.5 text-emerald-400 shrink-0"></i>
          <span>Cleanest Dip: <strong class="text-slate-200">${lowPoint.predictedAqi} AQI</strong> (${lowPoint.shortTime})</span>
        </div>
      `;
    }

    const canvas = document.getElementById('forecastChart');
    if (!canvas || typeof Chart === 'undefined') return;

    const labels = points.map((p) => (currentRange <= 24 ? p.shortTime : p.label));
    let datasets = [];

    if (currentMetric === 'aqi') {
      datasets = [
        {
          label: 'AI/Statistical Predicted AQI',
          data: points.map((p) => p.predictedAqi),
          borderColor: '#10b981',
          backgroundColor: 'rgba(16, 185, 129, 0.14)',
          borderWidth: 2.5,
          fill: true,
          tension: 0.35,
          pointRadius: currentRange <= 24 ? 3 : 1.5,
          pointHoverRadius: 5
        },
        {
          label: 'Open-Meteo Baseline AQI',
          data: points.map((p) => p.baseAqi),
          borderColor: '#38bdf8',
          borderDash: [5, 5],
          borderWidth: 2,
          fill: false,
          tension: 0.35,
          pointRadius: 0,
          pointHoverRadius: 4
        }
      ];
    } else if (currentMetric === 'pm') {
      datasets = [
        {
          label: 'PM2.5 (μg/m³)',
          data: points.map((p) => p.pm25),
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245, 158, 11, 0.14)',
          borderWidth: 2.5,
          fill: true,
          tension: 0.35,
          pointRadius: currentRange <= 24 ? 2.5 : 1
        },
        {
          label: 'PM10 (μg/m³)',
          data: points.map((p) => p.pm10),
          borderColor: '#a855f7',
          backgroundColor: 'rgba(168, 85, 247, 0.08)',
          borderWidth: 2,
          fill: true,
          tension: 0.35,
          pointRadius: currentRange <= 24 ? 2.5 : 1
        }
      ];
    } else {
      datasets = [
        {
          label: 'NO₂ (μg/m³)',
          data: points.map((p) => p.no2),
          borderColor: '#fb7185',
          backgroundColor: 'rgba(251, 113, 133, 0.12)',
          borderWidth: 2.5,
          fill: true,
          tension: 0.35,
          pointRadius: currentRange <= 24 ? 2.5 : 1
        },
        {
          label: 'O₃ Ozone (μg/m³)',
          data: points.map((p) => p.o3),
          borderColor: '#38bdf8',
          backgroundColor: 'rgba(56, 189, 248, 0.1)',
          borderWidth: 2,
          fill: true,
          tension: 0.35,
          pointRadius: currentRange <= 24 ? 2.5 : 1
        }
      ];
    }

    if (chartInstance) {
      chartInstance.destroy();
    }

    chartInstance = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            labels: {
              color: '#cbd5e1',
              boxWidth: 12,
              font: { size: 11 }
            }
          },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
            titleColor: '#f8fafc',
            bodyColor: '#cbd5e1',
            borderColor: 'rgba(148, 163, 184, 0.25)',
            borderWidth: 1,
            padding: 10,
            callbacks: {
              afterBody: (items) => {
                if (!items || !items.length) return '';
                const idx = items[0].dataIndex;
                const pt = points[idx];
                return pt ? `\nWind: ${pt.wind} km/h | Humidity: ${pt.humidity}% | Temp: ${pt.temp}°C` : '';
              }
            }
          }
        },
        scales: {
          x: {
            ticks: {
              color: '#64748b',
              maxTicksLimit: currentRange <= 24 ? 8 : 10,
              font: { size: 10 }
            },
            grid: { color: 'rgba(148, 163, 184, 0.06)' }
          },
          y: {
            beginAtZero: true,
            ticks: { color: '#94a3b8', font: { size: 11 } },
            grid: { color: 'rgba(148, 163, 184, 0.08)' }
          }
        }
      }
    });
  }

  global.AirAwareForecast = {
    render: renderForecast,
    setRange,
    setMetric
  };
})(window);
