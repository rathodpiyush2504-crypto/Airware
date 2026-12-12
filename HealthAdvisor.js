(function (global) {
  'use strict';

  const PROFILES = [
    { id: 'general', label: 'General Public', icon: 'users' },
    { id: 'sensitive', label: 'Children & Elderly', icon: 'heart-handshake' },
    { id: 'asthma', label: 'Asthma / Respiratory', icon: 'activity' },
    { id: 'athlete', label: 'Outdoor Athletes', icon: 'bike' }
  ];

  let activeProfile = 'general';

  function setProfile(profileId) {
    activeProfile = profileId;
    if (global.AirAwareApp && global.AirAwareApp.getState()) {
      renderHealthAdvisor(global.AirAwareApp.getState());
      if (global.lucide) global.lucide.createIcons();
    }
  }

  function buildAdvice(aqi, profileId, dominant, bestWindow) {
    const cat = AirAwareUtils.getAqiCategory(aqi);
    const windowStr = bestWindow && bestWindow.windowText ? bestWindow.windowText : 'early morning';

    const contributorText = `${dominant.meta.short} is currently elevated (${Number(dominant.value).toFixed(1)} ${dominant.meta.unit}). ${dominant.meta.causes}`;

    // Sensitivity adjustment: sensitive, asthma, and athletes feel impact at lower thresholds
    const effectiveShift =
      profileId === 'asthma' ? 35 :
      profileId === 'sensitive' ? 25 :
      profileId === 'athlete' ? 20 : 0;

    const adjAqi = aqi + effectiveShift;

    let mask = 'No mask needed for routine outdoor errands.';
    let outdoor = `Ideal conditions for outdoor exercise and walking. Best window: ${windowStr}.`;
    let indoor = 'Keep windows open for natural cross-ventilation.';
    let profileNote = cat.summary;

    if (adjAqi <= 50) {
      mask = 'No mask required.';
      outdoor = profileId === 'athlete'
        ? `Optimal oxygen & clean-air conditions for high-intensity training (${windowStr}).`
        : 'Great conditions for running, cycling, parks, and outdoor play.';
      indoor = 'Natural ventilation recommended; air purifier not required.';
    } else if (adjAqi <= 100) {
      mask = profileId === 'asthma'
        ? 'Keep a KN95/N95 mask handy near heavy traffic corridors.'
        : 'Optional for mild dust or pollen sensitivity.';
      outdoor = profileId === 'athlete'
        ? `Safe for training, but schedule peak cardio during ${windowStr}.`
        : `Safe for most outdoor activities; reduce intensity if irritation occurs.`;
      indoor = 'Ventilate during low-traffic afternoon hours; run purifier in bedrooms if allergic.';
      if (profileId === 'asthma') {
        profileNote = 'Moderate pollution can subtly irritate sensitive airways. Keep rescue inhaler accessible during commutes.';
      }
    } else if (adjAqi <= 150) {
      mask = profileId === 'general'
        ? 'Wear a KN95/N95 mask during long roadside commutes.'
        : 'Recommended: Wear a snug-fitting N95/KN95 mask outdoors.';
      outdoor = profileId === 'athlete'
        ? `Move high-VO2 intervals indoors; limit outdoor sessions to ${windowStr}.`
        : 'Shorten prolonged outdoor exertion; take frequent indoor breaks.';
      indoor = 'Keep street-facing windows shut during rush hours; run HEPA air purifier on Medium.';
      if (profileId !== 'general') {
        profileNote = `Elevated risk for ${PROFILES.find((p) => p.id === profileId).label}. Prolonged outdoor exposure may trigger coughing or fatigue.`;
      }
    } else if (adjAqi <= 200) {
      mask = 'Wear a certified N95 / FFP2 mask whenever stepping outside.';
      outdoor = 'Avoid outdoor workouts and heavy exertion; switch to indoor gym or home routines.';
      indoor = 'Seal windows, use wet mopping instead of sweeping, and run HEPA purifier continuously.';
      profileNote = 'Unhealthy conditions detected. Limit outdoor exposure to essential trips only.';
    } else {
      mask = 'Mandatory N95 / P100 respirator mask for any outdoor movement.';
      outdoor = 'Cancel all outdoor sports, school recess outdoors, and strenuous physical labor.';
      indoor = 'Stay indoors with windows sealed, recirculation AC mode, and HEPA filtration on High.';
      profileNote = 'Severe air quality hazard. Immediate precautions recommended to protect lung and heart health.';
    }

    return {
      cat,
      profileNote,
      mask,
      outdoor,
      indoor,
      contributorText
    };
  }

  function renderHealthAdvisor(state) {
    const container = document.getElementById('healthAdvisorCard');
    if (!container) return;

    const { effectiveAqi, current, bestWindow } = state;
    const dominant = AirAwareUtils.getDominantPollutant(current);
    const advice = buildAdvice(effectiveAqi, activeProfile, dominant, bestWindow);

    const profileTabsHtml = PROFILES.map((p) => {
      const isActive = p.id === activeProfile;
      return `
        <button
          onclick="AirAwareHealth.setProfile('${p.id}')"
          class="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
            isActive
              ? 'bg-sky-500/20 text-sky-200 border-sky-400/50 shadow-sm shadow-sky-500/15'
              : 'bg-slate-900/70 text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700'
          }"
        >
          <i data-lucide="${p.icon}" class="w-3.5 h-3.5"></i>
          <span>${p.label}</span>
        </button>
      `;
    }).join('');

    container.innerHTML = `
      <div>
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span class="text-[11px] uppercase tracking-wider text-sky-400 font-semibold flex items-center gap-1.5">
            <i data-lucide="shield-check" class="w-4 h-4"></i>
            Personalized Health Risk & Action Advisor
          </span>
          <span class="text-[11px] text-slate-400">Tailored to selected profile</span>
        </div>

        <!-- Profile Switcher -->
        <div class="flex flex-wrap gap-2 mt-3">
          ${profileTabsHtml}
        </div>

        <h3 class="text-xl font-bold text-white mt-4">${advice.cat.headline}</h3>
        <p class="text-sm text-slate-300 mt-1.5 leading-relaxed">${advice.profileNote}</p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-5">
        <div class="p-3.5 rounded-xl bg-slate-900/75 border border-slate-800/90">
          <div class="text-xs font-semibold text-emerald-400 mb-1 flex items-center gap-1.5">
            <i data-lucide="shield-alert" class="w-3.5 h-3.5"></i>
            Mask & Protection
          </div>
          <p class="text-xs text-slate-300 leading-relaxed">${advice.mask}</p>
        </div>

        <div class="p-3.5 rounded-xl bg-slate-900/75 border border-slate-800/90">
          <div class="text-xs font-semibold text-amber-400 mb-1 flex items-center gap-1.5">
            <i data-lucide="footprints" class="w-3.5 h-3.5"></i>
            Outdoor Activity
          </div>
          <p class="text-xs text-slate-300 leading-relaxed">${advice.outdoor}</p>
        </div>

        <div class="p-3.5 rounded-xl bg-slate-900/75 border border-slate-800/90">
          <div class="text-xs font-semibold text-indigo-400 mb-1 flex items-center gap-1.5">
            <i data-lucide="home" class="w-3.5 h-3.5"></i>
            Indoor & Purifier
          </div>
          <p class="text-xs text-slate-300 leading-relaxed">${advice.indoor}</p>
        </div>

        <div class="p-3.5 rounded-xl bg-slate-900/75 border border-slate-800/90">
          <div class="text-xs font-semibold text-sky-400 mb-1 flex items-center gap-1.5">
            <i data-lucide="factory" class="w-3.5 h-3.5"></i>
            Likely Contributors
          </div>
          <p class="text-xs text-slate-300 leading-relaxed">${advice.contributorText}</p>
        </div>
      </div>
    `;
  }

  global.AirAwareHealth = {
    render: renderHealthAdvisor,
    setProfile
  };
})(window);
