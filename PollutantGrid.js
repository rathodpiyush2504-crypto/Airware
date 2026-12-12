(function (global) {
  'use strict';

  let expandedKey = null;

  function toggleCause(key) {
    expandedKey = expandedKey === key ? null : key;
    if (global.AirAwareApp && global.AirAwareApp.getState()) {
      renderPollutantGrid(global.AirAwareApp.getState());
      if (global.lucide) global.lucide.createIcons();
    }
  }

  function renderPollutantGrid(state) {
    const grid = document.getElementById('pollutantGrid');
    if (!grid) return;

    const current = state.current || {};
    const dominant = AirAwareUtils.getDominantPollutant(current);

    grid.innerHTML = AirAwareUtils.POLLUTANT_META.map((p) => {
      const raw = Number(current[p.key] || 0);
      const valDisplay = p.key === 'carbon_monoxide' ? Math.round(raw) : raw.toFixed(1);
      const whoRatio = raw / p.whoLimit;
      const pct = Math.min(100, Math.round((raw / p.epaLimit) * 100));

      let statusLabel = 'Safe (WHO)';
      let statusClass = 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30';
      let barColor = 'bg-emerald-400';

      if (raw > p.epaLimit) {
        statusLabel = 'Exceeds EPA';
        statusClass = 'text-rose-300 bg-rose-500/15 border-rose-500/30';
        barColor = 'bg-rose-400';
      } else if (raw > p.whoLimit) {
        statusLabel = 'Above WHO';
        statusClass = 'text-amber-300 bg-amber-500/15 border-amber-500/30';
        barColor = 'bg-amber-400';
      }

      const isDominant = dominant.meta.key === p.key;
      const isExpanded = expandedKey === p.key;

      return `
        <div
          onclick="AirAwarePollutants.toggleCause('${p.key}')"
          role="button"
          tabindex="0"
          class="glass rounded-2xl p-4 cursor-pointer transition-all duration-200 hover:border-slate-500/50 hover:-translate-y-0.5 flex flex-col justify-between ${isDominant ? 'ring-1 ring-sky-400/50' : ''}"
        >
          <div>
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="flex items-center gap-1.5">
                  <span class="text-base font-bold text-white">${p.short}</span>
                  ${isDominant ? '<span class="text-[9px] uppercase font-bold px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30">Primary</span>' : ''}
                </div>
                <div class="text-[11px] text-slate-400 leading-tight mt-0.5">${p.name}</div>
              </div>
              <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${statusClass}">
                ${statusLabel}
              </span>
            </div>

            <div class="mt-3 flex items-baseline gap-1.5">
              <span class="text-2xl font-extrabold text-white tracking-tight">${valDisplay}</span>
              <span class="text-xs text-slate-400">${p.unit}</span>
            </div>

            <!-- Safe Threshold Bar -->
            <div class="mt-2.5">
              <div class="flex justify-between text-[10px] text-slate-400 mb-1">
                <span>WHO: ${p.whoLimit}</span>
                <span>EPA: ${p.epaLimit}</span>
              </div>
              <div class="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div class="h-full rounded-full ${barColor} transition-all duration-500" style="width: ${Math.max(5, pct)}%"></div>
              </div>
              <div class="text-[10px] text-slate-400 mt-1">
                ${whoRatio <= 1 ? `${Math.round(whoRatio * 100)}% of WHO limit` : `${whoRatio.toFixed(1)}× WHO safe limit`}
              </div>
            </div>
          </div>

          <div class="mt-3 pt-2.5 border-t border-slate-800/80">
            <div class="text-[11px] text-slate-300 leading-snug ${isExpanded ? '' : 'line-clamp-2'}">
              <span class="text-sky-400 font-semibold">Sources:</span> ${p.causes}
            </div>
            ${isExpanded ? `
              <div class="mt-2 text-[11px] text-slate-400 leading-snug bg-slate-900/70 p-2 rounded-lg border border-slate-800">
                <strong class="text-slate-200">Health Effect:</strong> ${p.impact}
              </div>
            ` : `
              <div class="mt-1 text-[10px] text-slate-500 flex items-center gap-1">
                <span>Click for health impact</span>
                <i data-lucide="chevron-down" class="w-3 h-3"></i>
              </div>
            `}
          </div>
        </div>
      `;
    }).join('');
  }

  global.AirAwarePollutants = {
    render: renderPollutantGrid,
    toggleCause
  };
})(window);
