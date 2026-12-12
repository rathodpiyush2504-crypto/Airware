(function (global) {
  'use strict';

  const POLLUTANT_META = [
    {
      key: 'pm2_5',
      short: 'PM2.5',
      name: 'Fine Particulate Matter',
      unit: 'μg/m³',
      whoLimit: 15,
      epaLimit: 35,
      causes: 'Vehicular exhaust, diesel engines, biomass burning, power plants, and secondary urban smog.',
      impact: 'Microscopic particles (<2.5 μm) penetrate deep into lung alveoli and enter the bloodstream.'
    },
    {
      key: 'pm10',
      short: 'PM10',
      name: 'Coarse Particulate Matter',
      unit: 'μg/m³',
      whoLimit: 45,
      epaLimit: 150,
      causes: 'Construction dust, road dust resuspension, mining, pollen, and industrial grinding.',
      impact: 'Inhalable particles (<10 μm) irritate eyes, nose, throat, and upper respiratory tracts.'
    },
    {
      key: 'nitrogen_dioxide',
      short: 'NO₂',
      name: 'Nitrogen Dioxide',
      unit: 'μg/m³',
      whoLimit: 25,
      epaLimit: 100,
      causes: 'High-temperature combustion in cars, trucks, buses, and gas/coal power turbines.',
      impact: 'Inflames airways, reduces lung immunity, and worsens asthma symptoms near busy roads.'
    },
    {
      key: 'sulphur_dioxide',
      short: 'SO₂',
      name: 'Sulfur Dioxide',
      unit: 'μg/m³',
      whoLimit: 40,
      epaLimit: 75,
      causes: 'Burning sulfur-containing coal or heavy fuel oil in factories, refineries, and ships.',
      impact: 'Causes rapid bronchoconstriction, wheezing, and airway irritation within minutes of exposure.'
    },
    {
      key: 'carbon_monoxide',
      short: 'CO',
      name: 'Carbon Monoxide',
      unit: 'μg/m³',
      whoLimit: 4000,
      epaLimit: 10000,
      causes: 'Incomplete combustion from idling traffic, generators, congested intersections, and stoves.',
      impact: 'Reduces oxygen delivery to organs and tissues; elevated levels cause fatigue and headaches.'
    },
    {
      key: 'ozone',
      short: 'O₃',
      name: 'Ground-Level Ozone',
      unit: 'μg/m³',
      whoLimit: 100,
      epaLimit: 140,
      causes: 'Photochemical reaction when sunlight reacts with vehicle NOx and volatile organic compounds (VOCs).',
      impact: 'Triggers chest pain, coughing, and throat irritation, peaking on sunny afternoons.'
    }
  ];

  function getAqiCategory(aqi) {
    const val = Math.max(0, Math.round(Number(aqi) || 0));
    if (val <= 50) {
      return {
        level: 'good',
        label: 'Good',
        shortLabel: 'Good',
        range: '0–50',
        hex: '#10b981',
        textClass: 'text-emerald-400',
        bgClass: 'bg-emerald-500/15',
        borderClass: 'border-emerald-500/35',
        badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
        glowClass: 'bg-emerald-500/15',
        headline: 'Clean & Healthy Air',
        summary: 'Air quality is satisfactory with minimal health risk. Natural atmospheric dispersion is keeping pollutant accumulation low.'
      };
    }
    if (val <= 100) {
      return {
        level: 'moderate',
        label: 'Moderate',
        shortLabel: 'Moderate',
        range: '51–100',
        hex: '#eab308',
        textClass: 'text-yellow-400',
        bgClass: 'bg-yellow-500/15',
        borderClass: 'border-yellow-500/35',
        badgeClass: 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40',
        glowClass: 'bg-yellow-500/12',
        headline: 'Acceptable Air Quality',
        summary: 'Air quality is acceptable for most residents, though unusually sensitive individuals may experience mild respiratory discomfort.'
      };
    }
    if (val <= 150) {
      return {
        level: 'sensitive',
        label: 'Unhealthy for Sensitive Groups',
        shortLabel: 'Sensitive',
        range: '101–150',
        hex: '#f97316',
        textClass: 'text-orange-400',
        bgClass: 'bg-orange-500/15',
        borderClass: 'border-orange-500/35',
        badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
        glowClass: 'bg-orange-500/15',
        headline: 'Elevated Pollution Alert',
        summary: 'Children, older adults, and people with asthma or heart disease may experience breathing symptoms during prolonged outdoor activity.'
      };
    }
    if (val <= 200) {
      return {
        level: 'unhealthy',
        label: 'Unhealthy',
        shortLabel: 'Unhealthy',
        range: '151–200',
        hex: '#f43f5e',
        textClass: 'text-rose-400',
        bgClass: 'bg-rose-500/15',
        borderClass: 'border-rose-500/35',
        badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
        glowClass: 'bg-rose-500/15',
        headline: 'Unhealthy Air Conditions',
        summary: 'Everyone may begin to feel respiratory irritation or fatigue; sensitive groups face heightened health risk.'
      };
    }
    if (val <= 300) {
      return {
        level: 'very-unhealthy',
        label: 'Very Unhealthy',
        shortLabel: 'Very Unhealthy',
        range: '201–300',
        hex: '#a855f7',
        textClass: 'text-purple-400',
        bgClass: 'bg-purple-500/15',
        borderClass: 'border-purple-500/35',
        badgeClass: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
        glowClass: 'bg-purple-500/15',
        headline: 'Severe Air Pollution Warning',
        summary: 'Health alert: significant risk of respiratory and cardiovascular effects across the entire population.'
      };
    }
    return {
      level: 'hazardous',
      label: 'Hazardous',
      shortLabel: 'Hazardous',
      range: '301+',
      hex: '#dc2626',
      textClass: 'text-red-400',
      bgClass: 'bg-red-500/20',
      borderClass: 'border-red-500/45',
      badgeClass: 'bg-red-500/25 text-red-200 border-red-500/50',
      glowClass: 'bg-red-500/20',
      headline: 'Emergency Air Quality Conditions',
      summary: 'Emergency conditions. Everyone should remain indoors with filtered air and avoid all outdoor exertion.'
    };
  }

  function getDominantPollutant(currentData) {
    let best = POLLUTANT_META[0];
    let highestRatio = -1;
    POLLUTANT_META.forEach((p) => {
      const val = Number(currentData[p.key] || 0);
      const ratio = val / p.whoLimit;
      if (ratio > highestRatio) {
        highestRatio = ratio;
        best = p;
      }
    });
    return {
      meta: best,
      value: Number(currentData[best.key] || 0),
      ratio: highestRatio
    };
  }

  function getDispersionRating(windSpeedKmh) {
    const w = Number(windSpeedKmh || 0);
    if (w >= 18) return { label: 'Strong Dispersion', color: 'text-emerald-400', desc: 'Brisk winds actively clear trapped pollutants' };
    if (w >= 9) return { label: 'Moderate Dispersion', color: 'text-sky-400', desc: 'Steady breeze provides fair dilution' };
    return { label: 'Stagnant Air', color: 'text-amber-400', desc: 'Low wind speeds trap emissions near ground level' };
  }

  /**
   * Statistical Pollution Predictor:
   * Adjusts baseline hourly atmospheric AQI using meteorological dispersion
   * (wind speed, relative humidity hygroscopic growth, nocturnal inversion)
   * and urban diurnal traffic peaks (8-10 AM & 5-8 PM).
   */
  function buildStatisticalForecast(hourlyAq, hourlyWeather, hoursCount) {
    const times = hourlyAq.time || [];
    const baseAqis = hourlyAq.us_aqi || [];
    const pm25Arr = hourlyAq.pm2_5 || [];
    const pm10Arr = hourlyAq.pm10 || [];
    const no2Arr = hourlyAq.nitrogen_dioxide || [];
    const o3Arr = hourlyAq.ozone || [];

    const windArr = (hourlyWeather && hourlyWeather.wind_speed_10m) || [];
    const humArr = (hourlyWeather && hourlyWeather.relative_humidity_2m) || [];
    const tempArr = (hourlyWeather && hourlyWeather.temperature_2m) || [];

    // Find current hour index nearest to now
    const nowMs = Date.now();
    let startIdx = 0;
    let minDiff = Infinity;
    for (let i = 0; i < times.length; i++) {
      const tMs = new Date(times[i]).getTime();
      const diff = Math.abs(tMs - nowMs);
      if (diff < minDiff) {
        minDiff = diff;
        startIdx = i;
      }
    }

    const endIdx = Math.min(times.length, startIdx + hoursCount);
    const points = [];

    for (let i = startIdx; i < endIdx; i++) {
      const iso = times[i];
      const dt = new Date(iso);
      const hour = dt.getHours();
      const baseAqi = Number(baseAqis[i] != null ? baseAqis[i] : 55);
      const wind = Number(windArr[i] != null ? windArr[i] : 10);
      const hum = Number(humArr[i] != null ? humArr[i] : 58);
      const temp = Number(tempArr[i] != null ? tempArr[i] : 24);

      // Traffic peak multiplier (8-10 AM and 17-20 PM)
      let trafficFactor = 1.0;
      if ((hour >= 8 && hour <= 10) || (hour >= 17 && hour <= 20)) {
        trafficFactor = 1.11;
      } else if (hour >= 1 && hour <= 5) {
        trafficFactor = 0.92;
      }

      // Wind dispersion adjustment (calm winds trap, brisk winds disperse)
      const windFactor = wind < 6 ? 1.09 : wind > 18 ? 0.89 : 1.0 - (wind - 10) * 0.008;

      // Hygroscopic growth / inversion when humidity is high & cool
      const humFactor = hum > 78 && temp < 22 ? 1.07 : 1.0;

      const predictedAqi = Math.max(8, Math.round(baseAqi * trafficFactor * windFactor * humFactor));

      points.push({
        time: iso,
        hour,
        label: dt.toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' }),
        shortTime: dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        baseAqi: Math.round(baseAqi),
        predictedAqi,
        pm25: Number((pm25Arr[i] || 0).toFixed(1)),
        pm10: Number((pm10Arr[i] || 0).toFixed(1)),
        no2: Number((no2Arr[i] || 0).toFixed(1)),
        o3: Number((o3Arr[i] || 0).toFixed(1)),
        wind: Number(wind.toFixed(1)),
        humidity: Math.round(hum),
        temp: Number(temp.toFixed(1))
      });
    }

    return points;
  }

  /**
   * Finds the best contiguous 2-hour daytime outdoor window (06:00–21:00)
   * within the next 24 hours.
   */
  function findBestOutdoorWindow(forecastPoints) {
    const next24 = forecastPoints.slice(0, 24).filter((p) => p.hour >= 6 && p.hour <= 20);
    if (next24.length === 0) {
      return { windowText: 'Early Morning (06:00–08:00)', avgAqi: null };
    }
    if (next24.length === 1) {
      return { windowText: next24[0].shortTime, avgAqi: next24[0].predictedAqi };
    }

    let bestAvg = Infinity;
    let bestStart = next24[0];
    let bestEnd = next24[1];

    for (let i = 0; i < next24.length - 1; i++) {
      const avg = (next24[i].predictedAqi + next24[i + 1].predictedAqi) / 2;
      if (avg < bestAvg) {
        bestAvg = avg;
        bestStart = next24[i];
        bestEnd = next24[i + 1];
      }
    }

    return {
      windowText: `${bestStart.shortTime} – ${bestEnd.shortTime}`,
      avgAqi: Math.round(bestAvg)
    };
  }

  function formatCoord(val, posDir, negDir) {
    const abs = Math.abs(Number(val)).toFixed(2);
    return `${abs}°${val >= 0 ? posDir : negDir}`;
  }

  global.AirAwareUtils = {
    POLLUTANT_META,
    getAqiCategory,
    getDominantPollutant,
    getDispersionRating,
    buildStatisticalForecast,
    findBestOutdoorWindow,
    formatCoord
  };
})(window);
