(function (global) {
  'use strict';

  let alertThreshold = 100;
  let browserPushEnabled = false;
  let alertLog = [];
  let lastNotifiedKey = '';

  function showToast(title, message, level = 'warning') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const palette =
      level === 'danger'
        ? 'bg-rose-950/95 border-rose-500/60 text-rose-100'
        : level === 'success'
        ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-100'
        : 'bg-amber-950/95 border-amber-500/60 text-amber-100';

    const toast = document.createElement('div');
    toast.className = `pointer-events-auto p-3.5 rounded-xl border shadow-2xl backdrop-blur-md transition-all duration-300 ${palette}`;
    toast.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="text-xs font-bold uppercase tracking-wider">${title}</div>
          <div class="text-xs opacity-90 mt-1">${message}</div>
        </div>
        <button onclick="this.parentElement.parentElement.remove()" class="text-xs opacity-70 hover:opacity-100 px-1">✕</button>
      </div>
    `;
    container.prepend(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(6px)';
      setTimeout(() => toast.remove(), 300);
    }, 6500);
  }

  function triggerAlertIfNeeded(state, forceTest = false) {
    const aqi = state.effectiveAqi;
    if (!forceTest && aqi < alertThreshold) return;

    const dedupeKey = `${state.location.name}-${aqi}-${alertThreshold}-${state.isSimulated}`;
    if (!forceTest && lastNotifiedKey === dedupeKey) return;
    lastNotifiedKey = dedupeKey;

    const cat = AirAwareUtils.getAqiCategory(aqi);
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const msg = `${state.location.name} AQI is ${aqi} (${cat.shortLabel}) — exceeds your ${alertThreshold} AQI threshold.`;

    alertLog.unshift({ time: timeStr, message: msg, level: aqi >= 151 ? 'danger' : 'warning' });
    alertLog = alertLog.slice(0, 4);

    showToast(
      state.isSimulated ? 'What-If Spike Alert Triggered' : 'AirAware Threshold Alert',
      msg,
      aqi >= 151 ? 'danger' : 'warning'
    );

    if (browserPushEnabled && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('AirAware AQI Alert', { body: msg });
      } catch (_) {
        // Ignore browser notification errors in restricted contexts
      }
    }
  }

  function setThreshold(val) {
    alertThreshold = Math.max(25, Math.min(350, Number(val) || 100));
    if (global.AirAwareApp && global.AirAwareApp.getState()) {
      const state = global.AirAwareApp.getState();
      triggerAlertIfNeeded(state, false);
      renderAlertSimulator(state);
      if (global.lucide) global.lucide.createIcons();
    }
  }

  async function toggleBrowserPush() {
    if (!('Notification' in window)) {
      showToast('Browser Notifications', 'Notification API is not supported in this browser; using in-app alerts.', 'warning');
      return;
    }

    if (!browserPushEnabled) {
      let perm = Notification.permission;
      if (perm === 'default') {
        perm = await Notification.requestPermission();
      }
      if (perm === 'granted') {
        browserPushEnabled = true;
        showToast('Push Alerts Enabled', 'You will receive browser notifications when AQI exceeds your threshold.', 'success');
      } else {
        browserPushEnabled = false;
        showToast('Permission Declined', 'Browser notifications blocked; in-app smart alerts remain active.', 'warning');
      }
    } else {
      browserPushEnabled = false;
    }

    if (global.AirAwareApp && global.AirAwareApp.getState()) {
      renderAlertSimulator(global.AirAwareApp.getState());
      if (global.lucide) global.lucide.createIcons();
    }
  }

  function testAlertNow() {
    if (global.AirAwareApp && global.AirAwareApp.getState()) {
      const state = global.AirAwareApp.getState();
      triggerAlertIfNeeded(state, true);
      renderAlertSimulator(state);
      if (global.lucide) global.lucide.createIcons();
    }
  }

  function runSimulation(simulatedAqi, label) {
    if (global.AirAwareApp) {
      global.AirAwareApp.applySimulation(simulatedAqi, label);
    }
  }

  function resetSimulation() {
    if (global.AirAwareApp) {
      global.AirAwareApp.clearSimulation();
    }
  }

  function renderAlertSimulator(state) {
    const container = document.getElementById('alertSimulatorCard');
    if (!container) return;

    const aqi = state.effectiveAqi;
    const isExceeded = aqi >= alertThreshold;
    const cat = AirAwareUtils.getAqiCategory(aqi);

    container.innerHTML = `
      <div>
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-lg font-bold text-white flex items-center gap-2">
            <i data-lucide="bell-ring" class="w-5 h-5 ${isExceeded ? 'text-rose-400 animate-bounce' : 'text-amber-400'}"></i>
            Smart Alerts & Simulator
          </h2>
          <span class="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
            isExceeded
              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
              : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
          }">
            ${isExceeded ? 'Threshold Exceeded' : 'Within Limit'}
          </span>
        </div>
        <p class="text-xs text-slate-400 mt-1">
          Set custom AQI triggers and test how AirAware responds to sudden pollution spikes.
        </p>

        <!-- Custom Threshold Control -->
        <div class="mt-4 p-3.5 rounded-xl bg-slate-900/75 border border-slate-800/90">
          <div class="flex items-center justify-between text-xs mb-2">
            <span class="text-slate-300 font-medium">Alert Threshold</span>
            <span class="font-bold text-amber-300">${alertThreshold} US AQI</span>
          </div>
          <input
            type="range"
            min="30"
            max="300"
            step="5"
            value="${alertThreshold}"
            oninput="AirAwareAlerts.setThreshold(this.value)"
            class="w-full accent-emerald-400 cursor-pointer"
          />
          <div class="flex justify-between text-[10px] text-slate-500 mt-1">
            <span>30 (Strict)</span>
            <span>100 (Moderate)</span>
            <span>200+ (Severe)</span>
          </div>

          <div class="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
            <button
              onclick="AirAwareAlerts.toggleBrowserPush()"
              class="px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                browserPushEnabled
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }"
            >
              <i data-lucide="bell" class="w-3.5 h-3.5"></i>
              ${browserPushEnabled ? 'Push Alerts: ON' : 'Enable Push Alerts'}
            </button>

            <button
              onclick="AirAwareAlerts.testAlertNow()"
              class="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 transition"
            >
              Test Alert
            </button>
          </div>
        </div>

        <!-- What-If Simulator -->
        <div class="mt-4 p-3.5 rounded-xl bg-slate-900/75 border border-slate-800/90">
          <div class="flex items-center justify-between mb-2">
            <span class="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
              <i data-lucide="sliders" class="w-3.5 h-3.5"></i>
              What-If Pollution Spike Simulator
            </span>
            ${state.isSimulated ? `
              <button onclick="AirAwareAlerts.resetSimulation()" class="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 underline">
                Reset Live
              </button>
            ` : ''}
          </div>

          <div class="grid grid-cols-3 gap-2 mb-3">
            <button onclick="AirAwareAlerts.runSimulation(34, 'Clean Rain Breeze')" class="px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition">
              Rain (34)
            </button>
            <button onclick="AirAwareAlerts.runSimulation(145, 'Rush-Hour Smog')" class="px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-orange-500/15 hover:bg-orange-500/25 text-orange-300 border border-orange-500/30 transition">
              Traffic (145)
            </button>
            <button onclick="AirAwareAlerts.runSimulation(215, 'Dust / Smoke Plume')" class="px-2 py-1.5 rounded-lg text-[11px] font-semibold bg-purple-500/15 hover:bg-purple-500/25 text-purple-300 border border-purple-500/30 transition">
              Spike (215)
            </button>
          </div>

          <div class="flex items-center justify-between text-[11px] text-slate-400 mb-1">
            <span>Custom What-If AQI:</span>
            <span class="font-bold ${cat.textClass}">${aqi} (${cat.shortLabel})</span>
          </div>
          <input
            type="range"
            min="15"
            max="320"
            step="5"
            value="${aqi}"
            onchange="AirAwareAlerts.runSimulation(this.value, 'Custom Scenario')"
            class="w-full accent-sky-400 cursor-pointer"
          />
        </div>
      </div>

      <!-- Recent Alert Activity Log -->
      <div class="mt-4 pt-3 border-t border-slate-800/80">
        <div class="text-[11px] uppercase tracking-wider text-slate-500 font-semibold mb-1.5">Recent Alert Log</div>
        ${alertLog.length === 0 ? `
          <div class="text-xs text-slate-500 italic">No threshold alerts triggered yet.</div>
        ` : `
          <div class="space-y-1.5 max-h-24 overflow-y-auto">
            ${alertLog.map((item) => `
              <div class="text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 flex items-start gap-2">
                <span class="text-slate-500 shrink-0">${item.time}</span>
                <span class="${item.level === 'danger' ? 'text-rose-300' : 'text-amber-300'}">${item.message}</span>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;
  }

  global.AirAwareAlerts = {
    render: renderAlertSimulator,
    setThreshold,
    toggleBrowserPush,
    testAlertNow,
    runSimulation,
    resetSimulation,
    checkAndTrigger: triggerAlertIfNeeded
  };
})(window);
