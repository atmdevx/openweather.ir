/**
 * @license MIT
 * @fileoverview Main dashboard controller: Bento Weather Workspace + Interactive World Map + EN/FA i18n
 */

"use strict";

import { fetchData, fetchAsync, url } from "./api.js";
import * as module from "./module.js";
import {
  WORLD_CONTINENT_PATHS,
  projectLatLon,
  getHeroWeatherSVG,
  getTomorrowIllustrationSVG,
} from "./illustrations.js";
import {
  getSavedLang,
  toLocaleDigits,
  formatCountryName,
  translateHubName,
  translateWeatherMain,
  t,
} from "./i18n.js";

/* -------------------------------------------------------------------------- */
/*  State                                                                     */
/* -------------------------------------------------------------------------- */

let currentUnit = "metric";
try {
  const savedUnit = localStorage.getItem("ow-unit");
  if (savedUnit === "metric" || savedUnit === "imperial") {
    currentUnit = savedUnit;
  }
} catch {
  // ignore storage errors
}

let currentLang = getSavedLang();
let activeHourlyTab = "temp"; // "temp" | "wind" | "precip"
let mapLayer = "temp"; // "temp" | "wind" | "humidity"
let mapZoom = 1; // 1 | 1.6 | 2.3
let mapCenter = { x: 400, y: 175 };
let cachedPayload = null;
let lastCoords = { lat: "lat=51.5073219", lon: "lon=-0.1276474" };

const WORLD_HUBS = [
  { name: "New York", lat: 40.7128, lon: -74.006 },
  { name: "London", lat: 51.5074, lon: -0.1278 },
  { name: "Tehran", lat: 35.6892, lon: 51.389 },
  { name: "Dubai", lat: 25.2048, lon: 55.2708 },
  { name: "Tokyo", lat: 35.6762, lon: 139.6503 },
  { name: "Sydney", lat: -33.8688, lon: 151.2093 },
];

let worldHubsWeather = null;
let worldHubsPromise = null;

export const getCurrentLang = () => currentLang;

const n = (val) => toLocaleDigits(val, currentLang);

const escapeHTML = (str) =>
  String(str ?? "").replace(/[&<>"']/g, (ch) =>
    ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch])
  );

/* -------------------------------------------------------------------------- */
/*  DOM References                                                            */
/* -------------------------------------------------------------------------- */

const searchView = document.querySelector("[data-search-view]");
const searchTogglers = document.querySelectorAll("[data-search-toggler]");
const searchField = document.querySelector("[data-search-field]");
const searchResult = document.querySelector("[data-search-result]");
const searchOpenBtn = document.querySelector(".search-open-btn");
const searchCloseBtn = document.querySelector(".search-close-btn");
const loading = document.querySelector("[data-loading]");
const loadingText = document.querySelector("[data-loading-text]");
const toastEl = document.querySelector("[data-toast]");
const currentLocationBtn = document.querySelector("[data-current-location-btn]");
const errorContent = document.querySelector("[data-error-content]");
const errorTitle = document.querySelector("[data-error-title]");
const errorDesc = document.querySelector("[data-error-desc]");
const errorHomeLabel = document.querySelector("[data-error-home-label]");
const unitButtons = document.querySelectorAll("[data-unit-btn]");
const langButtons = document.querySelectorAll("[data-lang-btn]");
const themeToggleBtn = document.querySelector("[data-theme-toggle]");
const themeIcon = document.querySelector("[data-theme-icon]");
const headerContext = document.querySelector("[data-header-context]");
const footerCopy = document.querySelector("[data-footer-copy]");
const footerLink = document.querySelector("[data-footer-link]");

const currentWeatherSection = document.querySelector("[data-current-weather]");
const worldMapSection = document.querySelector("[data-world-map]");
const quickStackSection = document.querySelector("[data-quick-stack]");
const hourlySection = document.querySelector("[data-hourly-forecast]");
const tomorrowSection = document.querySelector("[data-tomorrow-card]");
const forecastSection = document.querySelector("[data-5-day-forecast]");
const highlightSection = document.querySelector("[data-highlights]");

const railButtons = document.querySelectorAll("[data-rail-target]");
const railRefreshBtn = document.querySelector("[data-rail-refresh]");

let toastTimer = null;

export const setLoadingState = (isActive, message) => {
  const strings = t(currentLang);
  if (loadingText) {
    loadingText.textContent = message || strings.fetchingData;
  }
  if (loading) {
    loading.classList.toggle("active", Boolean(isActive));
  }
};

export const setLocatingButton = (isLocating) => {
  if (!currentLocationBtn) return;
  const strings = t(currentLang);
  const label = currentLocationBtn.querySelector(".btn-label");
  currentLocationBtn.classList.toggle("is-locating", Boolean(isLocating));
  if (isLocating) {
    currentLocationBtn.setAttribute("disabled", "");
    if (label) label.textContent = strings.locating;
  } else {
    currentLocationBtn.removeAttribute("disabled");
    if (label) label.textContent = strings.currentLocation;
  }
};

export const showToast = (message, duration = 4500) => {
  if (!toastEl || !message) return;
  toastEl.textContent = message;
  toastEl.classList.add("active");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove("active");
  }, duration);
};

/* -------------------------------------------------------------------------- */
/*  Localization Helpers                                                      */
/* -------------------------------------------------------------------------- */

const syncDocumentLang = () => {
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === "fa" ? "rtl" : "ltr";
  document.title = t(currentLang).docTitle;
};

const syncLangButtons = () => {
  for (const btn of langButtons) {
    const isActive = btn.dataset.langBtn === currentLang;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  }
};

const syncStaticTexts = () => {
  const strings = t(currentLang);

  const railMap = {
    top: strings.railOverview,
    map: strings.railMap,
    hourly: strings.railHourly,
    forecast: strings.railForecast,
    air: strings.railAir,
  };
  for (const btn of railButtons) {
    const label = railMap[btn.dataset.railTarget];
    if (label) {
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
    }
  }
  if (railRefreshBtn) {
    railRefreshBtn.setAttribute("aria-label", strings.railRefresh);
    railRefreshBtn.setAttribute("title", strings.railRefresh);
  }

  if (searchField) {
    searchField.setAttribute("placeholder", strings.searchPlaceholder);
  }
  if (searchOpenBtn) searchOpenBtn.setAttribute("aria-label", strings.openSearch);
  if (searchCloseBtn) searchCloseBtn.setAttribute("aria-label", strings.closeSearch);

  if (headerContext && !cachedPayload) {
    headerContext.textContent = strings.headerContextDefault;
  }

  if (currentLocationBtn) {
    currentLocationBtn.setAttribute("aria-label", strings.currentLocation);
    const labelEl = currentLocationBtn.querySelector(".btn-label");
    if (labelEl && !currentLocationBtn.classList.contains("is-locating")) {
      labelEl.textContent = strings.currentLocation;
    }
  }

  if (footerCopy) footerCopy.textContent = strings.footerCopy;
  if (footerLink) footerLink.textContent = strings.footerLink;
  if (errorHomeLabel) errorHomeLabel.textContent = strings.backHome;
  if (loadingText && !loading?.classList.contains("active")) {
    loadingText.textContent = strings.fetchingData;
  }
};

syncDocumentLang();
syncLangButtons();
syncStaticTexts();

/* -------------------------------------------------------------------------- */
/*  Rail Navigation & Controls                                                */
/* -------------------------------------------------------------------------- */

let railLockUntil = 0;
let railRafId = 0;

const setActiveRail = (targetId) => {
  for (const btn of railButtons) {
    btn.classList.toggle("active", btn.dataset.railTarget === targetId);
  }
};

const updateActiveRailFromScroll = () => {
  if (Date.now() < railLockUntil) return;

  const scrollY = window.scrollY || window.pageYOffset || 0;
  const maxScroll = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight
  );

  if (scrollY <= 36) {
    setActiveRail("top");
    return;
  }

  if (maxScroll > 120 && scrollY >= maxScroll - 40) {
    setActiveRail("air");
    return;
  }

  const focusY = Math.min(260, window.innerHeight * 0.32);
  const heroRect = currentWeatherSection?.getBoundingClientRect();
  const mapRect = worldMapSection?.getBoundingClientRect();
  const hourlyRect = hourlySection?.getBoundingClientRect();
  const forecastRect = forecastSection?.getBoundingClientRect();
  const airRect = highlightSection?.getBoundingClientRect();

  if (airRect && forecastRect) {
    const isStacked = airRect.top - forecastRect.top > 80;
    if (isStacked) {
      if (airRect.top <= focusY) {
        setActiveRail("air");
        return;
      }
      if (forecastRect.top <= focusY) {
        setActiveRail("forecast");
        return;
      }
    } else if (forecastRect.top <= focusY) {
      const midpoint = forecastRect.top + forecastRect.height * 0.45;
      setActiveRail(midpoint < focusY ? "air" : "forecast");
      return;
    }
  } else if (forecastRect && forecastRect.top <= focusY) {
    setActiveRail("forecast");
    return;
  }

  if (hourlyRect && hourlyRect.top <= focusY) {
    setActiveRail("hourly");
    return;
  }

  if (
    mapRect &&
    heroRect &&
    mapRect.top - heroRect.top > 80 &&
    mapRect.top <= focusY
  ) {
    setActiveRail("map");
    return;
  }

  setActiveRail("top");
};

const scheduleRailSync = () => {
  if (railRafId) return;
  railRafId = window.requestAnimationFrame(() => {
    railRafId = 0;
    updateActiveRailFromScroll();
  });
};

window.addEventListener("scroll", scheduleRailSync, { passive: true });
window.addEventListener("resize", scheduleRailSync, { passive: true });

for (const btn of railButtons) {
  btn.addEventListener("click", () => {
    const targetId = btn.dataset.railTarget;
    railLockUntil = Date.now() + 750;
    setActiveRail(targetId);

    if (targetId === "top") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const targetEl = document.getElementById(targetId);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
}

if (railRefreshBtn) {
  railRefreshBtn.addEventListener("click", () => {
    if (lastCoords?.lat && lastCoords?.lon) {
      worldHubsWeather = null;
      worldHubsPromise = null;
      updateWeather(lastCoords.lat, lastCoords.lon);
    }
  });
}

/* -------------------------------------------------------------------------- */
/*  Theme, Unit & Language Controls                                           */
/* -------------------------------------------------------------------------- */

const syncThemeIcon = () => {
  const isDark = document.documentElement.classList.contains("dark");
  const strings = t(currentLang);
  if (themeIcon) {
    themeIcon.classList.toggle("fi-rr-sun", isDark);
    themeIcon.classList.toggle("fi-rr-moon", !isDark);
  }
  if (themeToggleBtn) {
    themeToggleBtn.setAttribute(
      "aria-label",
      isDark ? strings.switchToLight : strings.switchToDark
    );
  }
};

syncThemeIcon();

if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    const isDark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("ow-theme", isDark ? "dark" : "light");
    } catch {
      // ignore
    }
    syncThemeIcon();
  });
}

const syncUnitButtons = () => {
  for (const btn of unitButtons) {
    const isActive = btn.dataset.unitBtn === currentUnit;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  }
};

syncUnitButtons();

for (const btn of unitButtons) {
  btn.addEventListener("click", () => {
    const nextUnit = btn.dataset.unitBtn;
    if (nextUnit && nextUnit !== currentUnit) {
      currentUnit = nextUnit;
      try {
        localStorage.setItem("ow-unit", currentUnit);
      } catch {
        // ignore
      }
      syncUnitButtons();
      if (cachedPayload) {
        renderAllWeather(cachedPayload);
      }
    }
  });
}

for (const btn of langButtons) {
  btn.addEventListener("click", async () => {
    const nextLang = btn.dataset.langBtn === "fa" ? "fa" : "en";
    if (nextLang === currentLang) return;

    currentLang = nextLang;
    try {
      localStorage.setItem("ow-lang", currentLang);
    } catch {
      // ignore
    }

    syncDocumentLang();
    syncLangButtons();
    syncStaticTexts();
    syncThemeIcon();

    worldHubsWeather = null;
    worldHubsPromise = null;

    if (cachedPayload) {
      renderAllWeather(cachedPayload);
    }

    // Silently refresh OpenWeather descriptions & hub conditions in the newly selected language
    if (lastCoords?.lat && lastCoords?.lon) {
      try {
        const [cw, fc] = await Promise.all([
          fetchAsync(url.currentWeather(lastCoords.lat, lastCoords.lon, currentLang)),
          fetchAsync(url.forecast(lastCoords.lat, lastCoords.lon, currentLang)),
        ]);
        if (cachedPayload) {
          cachedPayload = {
            ...cachedPayload,
            currentWeather: cw,
            forecast: fc,
          };
          renderAllWeather(cachedPayload);
        }
        ensureWorldHubsLoaded().then(() => {
          if (cachedPayload) {
            renderWorldMap(cachedPayload);
            renderQuickStack(cachedPayload);
          }
        });
      } catch {
        // keep already rendered localized UI if network refresh fails
      }
    }
  });
}

/* -------------------------------------------------------------------------- */
/*  Search Autocomplete                                                       */
/* -------------------------------------------------------------------------- */

const toggleSearch = () => {
  searchView.classList.toggle("active");
  if (searchView.classList.contains("active")) {
    setTimeout(() => searchField.focus(), 60);
  }
};

for (const el of searchTogglers) {
  el.addEventListener("click", toggleSearch);
}

let searchTimeout = null;
const searchTimeoutDuration = 400;

const closeSearchDropdown = () => {
  searchResult.classList.remove("active");
};

document.addEventListener("click", (e) => {
  if (!searchView.contains(e.target)) {
    closeSearchDropdown();
  }
});

searchField.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeSearchDropdown();
    searchField.blur();
    searchView.classList.remove("active");
  }
});

searchField.addEventListener("focus", () => {
  if (searchField.value.trim() && searchResult.innerHTML.trim()) {
    searchResult.classList.add("active");
  }
});

searchField.addEventListener("input", function () {
  if (searchTimeout) {
    clearTimeout(searchTimeout);
  }

  const query = searchField.value.trim();

  if (!query) {
    searchResult.classList.remove("active");
    searchResult.innerHTML = "";
    searchField.classList.remove("searching");
    return;
  }

  searchField.classList.add("searching");

  searchTimeout = setTimeout(() => {
    fetchData(url.geo(query), function (locations, err) {
      const strings = t(currentLang);
      searchField.classList.remove("searching");
      searchResult.classList.add("active");

      if (err || !Array.isArray(locations) || locations.length === 0) {
        searchResult.innerHTML = `
          <div class="search-empty">
            <i class="fi fi-rr-search-location" aria-hidden="true"></i>
            <p>${err ? strings.searchError : escapeHTML(strings.searchEmpty(query))}</p>
          </div>
        `;
        return;
      }

      searchResult.innerHTML = `<ul class="view-list" data-search-list></ul>`;
      const list = searchResult.querySelector("[data-search-list]");

      for (const loc of locations) {
        const { name, lat, lon, country, state, local_names } = loc;
        const searchItem = document.createElement("li");
        searchItem.classList.add("view-item");

        const displayCity =
          currentLang === "fa" && local_names?.fa ? local_names.fa : name;
        const displayCountry = formatCountryName(country, currentLang);
        const sep = currentLang === "fa" ? "، " : ", ";
        const subtitle = [state, displayCountry].filter(Boolean).join(sep);
        const safeName = escapeHTML(displayCity);
        const safeSub = escapeHTML(subtitle);
        searchItem.innerHTML = `
          <i class="fi fi-rr-marker" aria-hidden="true"></i>
          <div class="view-item-text">
            <p class="item-title">${safeName}</p>
            <p class="item-subtitle">${safeSub}</p>
          </div>
          <i class="fi fi-rr-arrow-up-right item-arrow" aria-hidden="true"></i>
          <a href="#/weather?lat=${lat}&lon=${lon}" class="item-link" aria-label="${safeName}, ${safeSub}"></a>
        `;

        searchItem.querySelector(".item-link").addEventListener("click", () => {
          searchView.classList.remove("active");
          closeSearchDropdown();
          searchField.value = "";
        });

        list.appendChild(searchItem);
      }
    });
  }, searchTimeoutDuration);
});

/* -------------------------------------------------------------------------- */
/*  Helpers & Data Aggregation                                                */
/* -------------------------------------------------------------------------- */

const resolveCityDisplay = (locationInfo, fallbackName) => {
  if (currentLang === "fa") {
    if (locationInfo?.local_names?.fa) return locationInfo.local_names.fa;
    const translatedHub = translateHubName(locationInfo?.name || fallbackName, "fa");
    if (translatedHub && translatedHub !== (locationInfo?.name || fallbackName)) {
      return translatedHub;
    }
  }
  return locationInfo?.name || fallbackName || (currentLang === "fa" ? "نامشخص" : "Unknown");
};

const getDayPhaseKey = (unixDt, timezone) => {
  const hour = new Date((unixDt + timezone) * 1000).getUTCHours();
  if (hour >= 5 && hour < 12) return "Morning";
  if (hour >= 12 && hour < 17) return "Afternoon";
  if (hour >= 17 && hour < 21) return "Evening";
  return "Night";
};

/**
 * Build smooth cubic Bezier SVG path guaranteed to pass through every point
 */
const buildSmoothPath = (points, minY, maxY) => {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  const clampY = (y) => Math.max(minY, Math.min(maxY, y));
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const segMin = Math.min(p1.y, p2.y);
    const segMax = Math.max(p1.y, p2.y);

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = clampY(Math.max(segMin - 6, Math.min(segMax + 6, p1.y + (p2.y - p0.y) / 6)));
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = clampY(Math.max(segMin - 6, Math.min(segMax + 6, p2.y - (p3.y - p1.y) / 6)));

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
};

/**
 * Aggregate 3-hourly forecast into true daily min/max + midday icon
 */
const aggregateDailyForecast = (forecastList, timezone) => {
  const strings = t(currentLang);
  const dayMap = new Map();

  for (const item of forecastList) {
    const localDate = new Date((item.dt + timezone) * 1000);
    const dateKey = `${localDate.getUTCFullYear()}-${String(
      localDate.getUTCMonth() + 1
    ).padStart(2, "0")}-${String(localDate.getUTCDate()).padStart(2, "0")}`;

    if (!dayMap.has(dateKey)) {
      dayMap.set(dateKey, {
        dateKey,
        localDate,
        minTempC: item.main.temp_min,
        maxTempC: item.main.temp_max,
        maxPop: item.pop || 0,
        slots: [item],
      });
    } else {
      const entry = dayMap.get(dateKey);
      entry.minTempC = Math.min(entry.minTempC, item.main.temp_min);
      entry.maxTempC = Math.max(entry.maxTempC, item.main.temp_max);
      entry.maxPop = Math.max(entry.maxPop, item.pop || 0);
      entry.slots.push(item);
    }
  }

  const days = Array.from(dayMap.values()).slice(0, 5);

  return days.map((day, idx) => {
    let rep = day.slots[0];
    let bestDiff = Infinity;
    for (const slot of day.slots) {
      const h = new Date((slot.dt + timezone) * 1000).getUTCHours();
      const diff = Math.abs(h - 12);
      if (diff < bestDiff) {
        bestDiff = diff;
        rep = slot;
      }
    }

    const [{ icon, description, main: weatherMain }] = rep.weather;
    const dayLabel =
      idx === 0
        ? strings.today
        : module.getWeekDayName(day.localDate.getUTCDay(), currentLang);
    const dateLabel = module.getShortDateLabel(day.localDate, currentLang);

    return {
      dayLabel,
      dateLabel,
      minTempC: day.minTempC,
      maxTempC: day.maxTempC,
      repTempC: rep.main.temp,
      popPct: Math.round(day.maxPop * 100),
      icon,
      description,
      weatherMain,
    };
  });
};

const ensureWorldHubsLoaded = () => {
  if (worldHubsWeather) return Promise.resolve(worldHubsWeather);
  if (worldHubsPromise) return worldHubsPromise;

  worldHubsPromise = Promise.all(
    WORLD_HUBS.map((hub) =>
      fetchAsync(url.currentWeather(`lat=${hub.lat}`, `lon=${hub.lon}`, currentLang))
        .then((res) => ({
          ...hub,
          tempC: res.main.temp,
          tempMinC: res.main.temp_min,
          tempMaxC: res.main.temp_max,
          humidity: res.main.humidity,
          windSpeed: res.wind.speed,
          icon: res.weather?.[0]?.icon || "02d",
          condition: res.weather?.[0]?.main || "Clear",
          description: res.weather?.[0]?.description || res.weather?.[0]?.main || "Clear",
        }))
        .catch(() => null)
    )
  ).then((results) => {
    worldHubsWeather = results.filter(Boolean);
    return worldHubsWeather;
  });

  return worldHubsPromise;
};

/* -------------------------------------------------------------------------- */
/*  Renderers                                                                 */
/* -------------------------------------------------------------------------- */

const renderCurrentWeather = ({ currentWeather, locationInfo }) => {
  const strings = t(currentLang);
  const {
    weather,
    dt: dateUnix,
    sys: { country: sysCountry },
    main: { temp, feels_like, humidity },
    visibility,
    name: weatherName,
  } = currentWeather;

  const [{ description, icon }] = weather;
  const displayName = resolveCityDisplay(locationInfo, weatherName);
  const rawCountry = locationInfo?.country || sysCountry || "";
  const displayCountry = formatCountryName(rawCountry, currentLang);
  const sep = currentLang === "fa" ? "، " : ", ";
  const locationLabel = displayCountry ? `${displayName}${sep}${displayCountry}` : displayName;
  const unitLabel = strings.tempUnits[currentUnit];

  if (headerContext) {
    headerContext.textContent = `${locationLabel} · ${module.getDate(
      dateUnix,
      currentWeather.timezone,
      currentLang
    )}`;
  }

  currentWeatherSection.innerHTML = `
    <div class="hero-weather-card">
      <div class="hero-sky-clouds" aria-hidden="true">
        <svg viewBox="0 0 420 120" preserveAspectRatio="none">
          <path d="M24 84c-10 0-18-7-18-16 0-8 7-15 15-16 3-14 16-24 31-24 17 0 30 12 33 27 9 1 16 8 16 16 0 8-7 13-16 13H24z" fill="currentColor" opacity="0.22"/>
          <path d="M265 60c-9 0-16-6-16-14 0-7 6-13 13-14 3-12 14-21 27-21 15 0 26 10 29 23 8 1 14 7 14 14 0 7-6 12-14 12h-53z" fill="currentColor" opacity="0.25"/>
        </svg>
      </div>

      <div class="hero-left">
        <button type="button" class="hero-location-pill" data-open-search-from-hero title="${escapeHTML(
          strings.changeLocation
        )}">
          <i class="fi fi-rr-marker" aria-hidden="true"></i>
          <span>${escapeHTML(locationLabel)}</span>
        </button>

        <div class="hero-title-block">
          <h1 class="hero-heading">${strings.weather}</h1>
          <p class="hero-sub">${strings.now} · ${escapeHTML(description)}</p>
        </div>

        <div class="hero-temp-block">
          <p class="hero-temp tabular-nums">${n(
            module.formatTemp(temp, currentUnit)
          )}<span class="hero-deg">${unitLabel}</span></p>
          <p class="hero-feels tabular-nums">${strings.feelsLike} ${n(
    module.formatTemp(feels_like, currentUnit)
  )}${unitLabel}</p>
        </div>
      </div>

      <div class="hero-right">
        <div class="hero-illustration">
          ${getHeroWeatherSVG(icon, 144)}
        </div>

        <div class="hero-stat-tiles">
          <div class="hero-tile hero-tile-lime">
            <span class="hero-tile-label">${strings.visibility}</span>
            <strong class="hero-tile-val tabular-nums">${module.formatVisibility(
              visibility,
              currentUnit,
              currentLang
            )}</strong>
          </div>
          <div class="hero-tile hero-tile-light">
            <span class="hero-tile-label">${strings.humidity}</span>
            <strong class="hero-tile-val tabular-nums">${n(humidity)}${
    currentLang === "fa" ? "٪" : "%"
  }</strong>
          </div>
        </div>
      </div>
    </div>
  `;

  currentWeatherSection
    .querySelector("[data-open-search-from-hero]")
    ?.addEventListener("click", () => {
      if (window.innerWidth < 960) {
        searchView.classList.add("active");
      }
      searchField?.focus();
    });
};

const renderWorldMap = ({ currentWeather, locationInfo }) => {
  const strings = t(currentLang);
  const {
    coord: { lat, lon },
    dt,
    timezone,
    main: { temp },
    weather: [{ main: weatherMain, description }],
    name: weatherName,
  } = currentWeather;

  const activeName = resolveCityDisplay(locationInfo, weatherName);
  const unitLabel = strings.tempUnits[currentUnit];
  const speedUnit = strings.speedUnits[currentUnit];
  const pctSign = currentLang === "fa" ? "٪" : "%";
  const dayName = module.getWeekDayName(
    new Date((dt + timezone) * 1000).getUTCDay(),
    currentLang
  );
  const condText =
    currentLang === "fa"
      ? description || translateWeatherMain(weatherMain, "fa")
      : weatherMain || description;

  const activePt = projectLatLon(lat, lon);
  const vw = 800 / mapZoom;
  const vh = 400 / mapZoom;
  const vx = Math.max(0, Math.min(800 - vw, mapCenter.x - vw / 2));
  const vy = Math.max(0, Math.min(400 - vh, mapCenter.y - vh / 2));

  const tipXPct = Math.max(18, Math.min(82, ((activePt.x - vx) / vw) * 100));
  const tipYPct = Math.max(24, Math.min(84, ((activePt.y - vy) / vh) * 100));

  const hubs = worldHubsWeather || [];
  const layerLabel = strings.mapLayers[mapLayer];

  worldMapSection.innerHTML = `
    <div class="world-map-card">
      <svg class="world-map-svg" viewBox="${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(
    1
  )} ${vh.toFixed(1)}" preserveAspectRatio="xMidYMid slice" aria-label="${escapeHTML(
    strings.mapAria
  )}">
        <defs>
          <linearGradient id="oceanGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="var(--map-ocean-1)" />
            <stop offset="100%" stop-color="var(--map-ocean-2)" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="800" height="400" fill="url(#oceanGrad)" />
        <g class="map-continents">
          ${WORLD_CONTINENT_PATHS.map((d) => `<path d="${d}" />`).join("")}
        </g>
      </svg>

      <div class="map-markers-layer">
        ${hubs
          .map((hub) => {
            if (Math.abs(hub.lat - lat) < 1.5 && Math.abs(hub.lon - lon) < 1.5) return "";
            const pt = projectLatLon(hub.lat, hub.lon);
            const leftPct = ((pt.x - vx) / vw) * 100;
            const topPct = ((pt.y - vy) / vh) * 100;
            if (leftPct < 6 || leftPct > 92 || topPct < 10 || topPct > 90) return "";

            const hubDisplayName = translateHubName(hub.name, currentLang);
            const metricText =
              mapLayer === "wind"
                ? `${n(module.formatWindSpeed(hub.windSpeed, currentUnit))} ${speedUnit}`
                : mapLayer === "humidity"
                ? `${n(hub.humidity)}${pctSign}`
                : `${n(module.formatTemp(hub.tempC, currentUnit))}${unitLabel}`;

            return `
              <a href="#/weather?lat=${hub.lat}&lon=${hub.lon}"
                 class="map-hub-marker"
                 style="left: ${leftPct.toFixed(1)}%; top: ${topPct.toFixed(1)}%"
                 title="${escapeHTML(hubDisplayName)}: ${escapeHTML(metricText)}">
                <img src="./assets/images/weather_icons/${hub.icon}.png" width="22" height="22" alt="" aria-hidden="true">
                <span class="tabular-nums">${metricText}</span>
              </a>
            `;
          })
          .join("")}

        <div class="map-active-pin" style="left: ${tipXPct.toFixed(1)}%; top: ${tipYPct.toFixed(1)}%">
          <span class="map-pin-dot" aria-hidden="true">
            <i class="fi fi-sr-marker"></i>
          </span>
          <div class="map-tooltip">
            <strong class="map-tooltip-temp tabular-nums">${n(
              module.formatTemp(temp, currentUnit)
            )}${unitLabel}</strong>
            <div class="map-tooltip-meta">
              <span class="map-tooltip-day">${escapeHTML(dayName)} · ${escapeHTML(activeName)}</span>
              <span class="map-tooltip-cond">${escapeHTML(condText)}</span>
            </div>
          </div>
        </div>
      </div>

      <button type="button" class="map-expand-btn" data-map-reset aria-label="${escapeHTML(
        strings.resetMap
      )}" title="${escapeHTML(strings.resetMap)}">
        <i class="fi fi-rr-expand-arrows-alt" aria-hidden="true"></i>
      </button>

      <div class="map-controls-col">
        <div class="map-zoom-pill">
          <button type="button" class="map-zoom-btn" data-map-zoom="in" aria-label="${escapeHTML(
            strings.zoomIn
          )}" title="${escapeHTML(strings.zoomIn)}">+</button>
          <button type="button" class="map-zoom-btn" data-map-zoom="out" aria-label="${escapeHTML(
            strings.zoomOut
          )}" title="${escapeHTML(strings.zoomOut)}">−</button>
        </div>

        <button type="button" class="map-circle-btn" data-map-center aria-label="${escapeHTML(
          strings.centerCity(activeName)
        )}" title="${escapeHTML(strings.centerCity(activeName))}">
          <i class="fi fi-rr-location-crosshairs" aria-hidden="true"></i>
        </button>

        <button type="button" class="map-circle-btn" data-map-layer aria-label="${escapeHTML(
          strings.switchLayer(layerLabel)
        )}" title="${escapeHTML(strings.switchLayer(layerLabel))}">
          <i class="fi fi-rr-layers" aria-hidden="true"></i>
        </button>
      </div>
    </div>
  `;

  worldMapSection.querySelector("[data-map-reset]")?.addEventListener("click", () => {
    mapZoom = 1;
    mapCenter = { x: 400, y: 175 };
    renderWorldMap({ currentWeather, locationInfo });
  });

  worldMapSection.querySelector('[data-map-zoom="in"]')?.addEventListener("click", () => {
    mapZoom = Math.min(2.4, Number((mapZoom + 0.6).toFixed(1)));
    mapCenter = projectLatLon(lat, lon);
    renderWorldMap({ currentWeather, locationInfo });
  });

  worldMapSection.querySelector('[data-map-zoom="out"]')?.addEventListener("click", () => {
    mapZoom = Math.max(1, Number((mapZoom - 0.6).toFixed(1)));
    if (mapZoom === 1) mapCenter = { x: 400, y: 175 };
    renderWorldMap({ currentWeather, locationInfo });
  });

  worldMapSection.querySelector("[data-map-center]")?.addEventListener("click", () => {
    mapZoom = Math.max(mapZoom, 1.6);
    mapCenter = projectLatLon(lat, lon);
    renderWorldMap({ currentWeather, locationInfo });
  });

  worldMapSection.querySelector("[data-map-layer]")?.addEventListener("click", () => {
    const order = ["temp", "wind", "humidity"];
    mapLayer = order[(order.indexOf(mapLayer) + 1) % order.length];
    renderWorldMap({ currentWeather, locationInfo });
    showToast(strings.mapOverlayToast(strings.mapLayers[mapLayer]), 2200);
  });
};

const renderQuickStack = ({ currentWeather, airPollution }) => {
  const strings = t(currentLang);
  const {
    coord: { lat, lon },
    main: { humidity },
  } = currentWeather;

  const hubs = (worldHubsWeather || [])
    .filter((h) => Math.abs(h.lat - lat) > 1.2 || Math.abs(h.lon - lon) > 1.2)
    .slice(0, 2);

  const aqi = airPollution?.list?.[0]?.main?.aqi || 1;
  const aqiInfo = module.getAqiInfo(aqi, currentLang);
  const unitLabel = strings.tempUnits[currentUnit];

  quickStackSection.innerHTML = `
    <div class="quick-cities-list">
      ${hubs
        .map((hub) => {
          const hubName = translateHubName(hub.name, currentLang);
          const hubCond =
            currentLang === "fa"
              ? translateWeatherMain(hub.condition, "fa")
              : hub.condition;
          return `
          <a href="#/weather?lat=${hub.lat}&lon=${hub.lon}" class="quick-city-card">
            <div class="quick-city-left">
              <img src="./assets/images/weather_icons/${hub.icon}.png" width="36" height="36" alt="${escapeHTML(
            hubCond
          )}">
              <div>
                <p class="quick-city-name">${escapeHTML(hubName)}</p>
                <p class="quick-city-cond">${escapeHTML(hubCond)}</p>
              </div>
            </div>
            <p class="quick-city-temps tabular-nums">
              ${n(module.formatTemp(hub.tempMaxC, currentUnit))}${unitLabel}<span> / ${n(
            module.formatTemp(hub.tempMinC, currentUnit)
          )}${unitLabel}</span>
            </p>
          </a>
        `;
        })
        .join("")}
    </div>

    <div class="dark-aqi-card">
      <div class="dark-aqi-left">
        <p class="dark-aqi-title">${strings.humidityAndAir}</p>
        <div class="dark-aqi-bottom">
          <p class="dark-aqi-status">${escapeHTML(strings.airQualityLabel(aqiInfo.level))}</p>
          <p class="dark-aqi-val tabular-nums">${escapeHTML(
            strings.humidityValueLabel(n(humidity))
          )}</p>
        </div>
      </div>
      <div class="dark-aqi-art">
        ${getHeroWeatherSVG("02d", 86)}
      </div>
    </div>
  `;
};

const renderHourlyOverview = ({ forecast }) => {
  const strings = t(currentLang);
  const {
    list: forecastList,
    city: { timezone },
  } = forecast;

  const slices = [0, 2, 4, 6]
    .map((idx) => forecastList[idx])
    .filter(Boolean);

  const svgW = 600;
  const svgH = 120;
  const padX = 75;
  const padTop = 26;
  const padBottom = 18;
  const plotH = svgH - padTop - padBottom;
  const stepX = (svgW - padX * 2) / Math.max(slices.length - 1, 1);

  let values = [];
  let labels = [];
  let strokeColor = "var(--chart-temp)";
  let fillGradId = "gradTodayTemp";
  const pctSign = currentLang === "fa" ? "٪" : "%";

  if (activeHourlyTab === "temp") {
    values = slices.map((s) => module.formatTemp(s.main.temp, currentUnit));
    labels = values.map((v) => `${n(v)}°`);
    strokeColor = "var(--chart-temp)";
    fillGradId = "gradTodayTemp";
  } else if (activeHourlyTab === "wind") {
    values = slices.map((s) => module.formatWindSpeed(s.wind.speed, currentUnit));
    const unit = strings.speedUnits[currentUnit];
    labels = values.map((v) => `${n(v)} ${unit}`);
    strokeColor = "var(--chart-wind)";
    fillGradId = "gradTodayWind";
  } else {
    values = slices.map((s) => Math.round((s.pop || 0) * 100));
    labels = values.map((v) => `${n(v)}${pctSign}`);
    strokeColor = "var(--chart-precip)";
    fillGradId = "gradTodayPrecip";
  }

  let minVal = Math.min(...values);
  let maxVal = Math.max(...values);
  if (activeHourlyTab === "precip") {
    minVal = 0;
    maxVal = Math.max(100, maxVal);
  } else if (maxVal - minVal < 4) {
    minVal -= 2;
    maxVal += 2;
  }

  let highlightIdx = 0;
  let bestVal = -Infinity;
  values.forEach((v, i) => {
    if (v > bestVal) {
      bestVal = v;
      highlightIdx = i;
    }
  });

  const points = values.map((v, idx) => {
    const norm = (v - minVal) / Math.max(maxVal - minVal, 1);
    return {
      x: padX + idx * stepX,
      y: padTop + (1 - norm) * plotH,
    };
  });

  const linePath = buildSmoothPath(points, padTop, svgH - padBottom);
  const firstPt = points[0];
  const lastPt = points[points.length - 1];
  const areaPath = `${linePath} L ${lastPt.x.toFixed(1)} ${(svgH - padBottom).toFixed(
    1
  )} L ${firstPt.x.toFixed(1)} ${(svgH - padBottom).toFixed(1)} Z`;

  hourlySection.innerHTML = `
    <div class="panel-card today-curve-card">
      <div class="panel-header">
        <h2 class="section-title today-heading" id="hourly-label">${strings.todayHeadingHTML}</h2>

        <div class="icon-segmented" role="tablist" aria-label="${escapeHTML(strings.tabTemp)}">
          <button type="button" role="tab" class="icon-tab-btn ${
            activeHourlyTab === "temp" ? "active" : ""
          }" aria-selected="${activeHourlyTab === "temp"}" data-hourly-tab="temp" title="${escapeHTML(
    strings.tabTemp
  )}" aria-label="${escapeHTML(strings.tabTemp)}">
            <i class="fi fi-rr-thermometer-half" aria-hidden="true"></i>
          </button>
          <button type="button" role="tab" class="icon-tab-btn ${
            activeHourlyTab === "wind" ? "active" : ""
          }" aria-selected="${activeHourlyTab === "wind"}" data-hourly-tab="wind" title="${escapeHTML(
    strings.tabWind
  )}" aria-label="${escapeHTML(strings.tabWind)}">
            <i class="fi fi-rr-wind" aria-hidden="true"></i>
          </button>
          <button type="button" role="tab" class="icon-tab-btn ${
            activeHourlyTab === "precip" ? "active" : ""
          }" aria-selected="${activeHourlyTab === "precip"}" data-hourly-tab="precip" title="${escapeHTML(
    strings.tabPrecip
  )}" aria-label="${escapeHTML(strings.tabPrecip)}">
            <i class="fi fi-rr-umbrella" aria-hidden="true"></i>
          </button>
        </div>
      </div>

      <div class="today-chart-wrap">
        <svg class="hourly-svg today-svg" viewBox="0 0 ${svgW} ${svgH}" aria-hidden="true">
          <defs>
            <linearGradient id="gradTodayTemp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--chart-temp)" stop-opacity="0.20" />
              <stop offset="100%" stop-color="var(--chart-temp)" stop-opacity="0.01" />
            </linearGradient>
            <linearGradient id="gradTodayWind" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--chart-wind)" stop-opacity="0.22" />
              <stop offset="100%" stop-color="var(--chart-wind)" stop-opacity="0.01" />
            </linearGradient>
            <linearGradient id="gradTodayPrecip" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="var(--chart-precip)" stop-opacity="0.24" />
              <stop offset="100%" stop-color="var(--chart-precip)" stop-opacity="0.01" />
            </linearGradient>
          </defs>

          <path d="${areaPath}" fill="url(#${fillGradId})" />
          <path d="${linePath}" fill="none" stroke="${strokeColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />

          ${points
            .map(
              (pt, i) => `
            <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${
                i === highlightIdx ? "5.5" : "4"
              }" class="chart-dot ${i === highlightIdx ? "is-peak" : ""}" stroke="${strokeColor}" />
          `
            )
            .join("")}
        </svg>

        <div class="today-phases-grid">
          ${slices
            .map((s, idx) => {
              const [{ icon, description }] = s.weather;
              const phaseKey = getDayPhaseKey(s.dt, timezone);
              const phaseName = strings.phases[phaseKey];
              const timeStr = module.getHours(s.dt, timezone, currentLang);
              return `
                <div class="today-phase-col ${idx === highlightIdx ? "is-highlight" : ""}">
                  <div class="phase-icon-badge" title="${escapeHTML(description)}">
                    ${getHeroWeatherSVG(icon, 26)}
                  </div>
                  <p class="phase-value tabular-nums">${labels[idx]}</p>
                  <p class="phase-label">${phaseName}</p>
                  <p class="phase-hour tabular-nums">${timeStr}</p>
                </div>
              `;
            })
            .join("")}
        </div>
      </div>
    </div>
  `;

  hourlySection.querySelectorAll("[data-hourly-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      activeHourlyTab = tab.dataset.hourlyTab;
      renderHourlyOverview({ forecast });
    });
  });
};

const renderTomorrowCard = ({ currentWeather, locationInfo, forecast }) => {
  const strings = t(currentLang);
  const days = aggregateDailyForecast(forecast.list, forecast.city.timezone);
  const tomorrow = days[1] || days[0];
  const displayName = resolveCityDisplay(locationInfo, currentWeather.name);
  const rawCountry = locationInfo?.country || currentWeather.sys.country || "";
  const displayCountry = formatCountryName(rawCountry, currentLang);
  const sep = currentLang === "fa" ? "، " : ", ";
  const locationLabel = displayCountry ? `${displayName}${sep}${displayCountry}` : displayName;
  const unitLabel = strings.tempUnits[currentUnit];
  const condText =
    currentLang === "fa"
      ? tomorrow.description || translateWeatherMain(tomorrow.weatherMain, "fa")
      : tomorrow.weatherMain || tomorrow.description;

  tomorrowSection.innerHTML = `
    <div class="tomorrow-card">
      <div class="tomorrow-head">
        <p class="tomorrow-kicker">${strings.tomorrow}</p>
        <h2 class="tomorrow-city">${escapeHTML(locationLabel)}</h2>
      </div>

      <div class="tomorrow-illustration-wrap">
        ${getTomorrowIllustrationSVG(tomorrow.icon)}
      </div>

      <div class="tomorrow-foot">
        <p class="tomorrow-temp tabular-nums">${n(
          module.formatTemp(tomorrow.maxTempC, currentUnit)
        )}${unitLabel}</p>
        <p class="tomorrow-cond">${escapeHTML(condText)}</p>
      </div>
    </div>
  `;
};

const renderFiveDayForecast = ({ forecast, currentWeather }) => {
  const strings = t(currentLang);
  const days = aggregateDailyForecast(forecast.list, forecast.city.timezone);
  const currentTempC = currentWeather?.main?.temp;
  const globalMin = Math.min(...days.map((d) => d.minTempC));
  const globalMax = Math.max(...days.map((d) => d.maxTempC));
  const totalSpan = Math.max(globalMax - globalMin, 1);
  const pctSign = currentLang === "fa" ? "٪" : "%";

  forecastSection.innerHTML = `
    <div class="panel-card">
      <div class="panel-header-compact">
        <h2 class="section-title" id="forecast-label">${strings.forecastTitle}</h2>
      </div>

      <ul class="forecast-list">
        ${days
          .map((day, idx) => {
            const leftPct = ((day.minTempC - globalMin) / totalSpan) * 100;
            const widthPct = Math.max(
              ((day.maxTempC - day.minTempC) / totalSpan) * 100,
              12
            );
            const minDisp = n(module.formatTemp(day.minTempC, currentUnit));
            const maxDisp = n(module.formatTemp(day.maxTempC, currentUnit));

            let nowDotMarkup = "";
            if (idx === 0 && typeof currentTempC === "number") {
              const clampedC = Math.max(day.minTempC, Math.min(day.maxTempC, currentTempC));
              const dotPct = Math.max(2, Math.min(98, ((clampedC - globalMin) / totalSpan) * 100));
              nowDotMarkup = `<span class="temp-now-dot" style="left: ${dotPct.toFixed(
                1
              )}%" title="${escapeHTML(strings.currentTempTitle)}"></span>`;
            }

            return `
              <li class="forecast-row">
                <div class="forecast-day">
                  <span class="forecast-day-name">${day.dayLabel}</span>
                  <span class="forecast-date">${day.dateLabel}</span>
                </div>

                <div class="forecast-cond">
                  <img src="./assets/images/weather_icons/${day.icon}.png" width="32" height="32" alt="${escapeHTML(
              day.description
            )}" title="${escapeHTML(day.description)}" loading="lazy">
                  <span class="forecast-pop tabular-nums">${
                    day.popPct > 0
                      ? `<i class="fi fi-sr-raindrops pop-drop" aria-hidden="true"></i>${n(
                          day.popPct
                        )}${pctSign}`
                      : ""
                  }</span>
                </div>

                <div class="forecast-temps">
                  <span class="temp-low tabular-nums">${minDisp}&deg;</span>
                  <div class="temp-track" aria-hidden="true">
                    <div class="temp-fill" style="left: ${leftPct.toFixed(1)}%; width: ${Math.min(
              widthPct,
              100 - leftPct
            ).toFixed(1)}%"></div>
                    ${nowDotMarkup}
                  </div>
                  <span class="temp-high tabular-nums">${maxDisp}&deg;</span>
                </div>
              </li>
            `;
          })
          .join("")}
      </ul>
    </div>
  `;
};

const renderHighlights = ({ currentWeather, airPollution }) => {
  const strings = t(currentLang);
  const {
    dt: nowUnix,
    sys: { sunrise, sunset },
    main: { temp, pressure, feels_like },
    wind: { speed: windSpeed, deg: windDeg },
    visibility,
  } = currentWeather;

  const aqiData = airPollution?.list?.[0] || {
    main: { aqi: 1 },
    components: { pm2_5: 0, so2: 0, no2: 0, o3: 0 },
  };
  const {
    main: { aqi },
    components: { no2, o3, so2, pm2_5 },
  } = aqiData;

  const aqiInfo = module.getAqiInfo(aqi, currentLang);
  const solar = module.getSolarProgress(nowUnix, sunrise, sunset, currentLang);
  const nextSolarLabel = module.getNextSolarCountdown(nowUnix, sunrise, sunset, currentLang);

  const angleRad = Math.PI * (1 - solar.progress);
  const sunX = 110 + 80 * Math.cos(angleRad);
  const sunY = 92 - 80 * Math.sin(angleRad);

  const speedUnit = strings.speedUnits[currentUnit];
  const unitLabel = strings.tempUnits[currentUnit];
  const pressurePct = Math.max(4, Math.min(96, ((pressure - 980) / 60) * 100));
  const visBars = module.getVisibilityBars(visibility);
  const cardinalDir = module.getCardinalDirection(windDeg, currentLang);
  const compassDirs =
    currentLang === "fa" ? ["ش", "ق", "ج", "غ"] : ["N", "E", "S", "W"];

  highlightSection.innerHTML = `
    <div class="bento-grid">
      <article class="bento-card bento-span-2">
        <div class="bento-top">
          <div class="bento-title-group">
            <i class="fi fi-rr-wind bento-icon" aria-hidden="true"></i>
            <h3 class="bento-title">${strings.aqiTitle}</h3>
          </div>
          <span class="aqi-status aqi-${aqi}" title="${escapeHTML(aqiInfo.message)}">${
    aqiInfo.level
  }</span>
        </div>

        <p class="bento-caption">${aqiInfo.message}</p>

        <div class="aqi-bar" aria-label="AQI ${aqi}/5">
          ${[1, 2, 3, 4, 5]
            .map(
              (lvl) =>
                `<span class="aqi-seg aqi-seg-${lvl} ${
                  lvl === aqi ? "current" : ""
                }"></span>`
            )
            .join("")}
        </div>

        <div class="pollutant-grid">
          <div class="pollutant-item">
            <span class="pollutant-label">PM<sub>2.5</sub></span>
            <span class="pollutant-val tabular-nums">${n(Number(pm2_5).toFixed(1))} <small>${
    strings.microgram
  }</small></span>
          </div>
          <div class="pollutant-item">
            <span class="pollutant-label">SO<sub>2</sub></span>
            <span class="pollutant-val tabular-nums">${n(Number(so2).toFixed(1))} <small>${
    strings.microgram
  }</small></span>
          </div>
          <div class="pollutant-item">
            <span class="pollutant-label">NO<sub>2</sub></span>
            <span class="pollutant-val tabular-nums">${n(Number(no2).toFixed(1))} <small>${
    strings.microgram
  }</small></span>
          </div>
          <div class="pollutant-item">
            <span class="pollutant-label">O<sub>3</sub></span>
            <span class="pollutant-val tabular-nums">${n(Number(o3).toFixed(1))} <small>${
    strings.microgram
  }</small></span>
          </div>
        </div>
      </article>

      <article class="bento-card bento-span-2">
        <div class="bento-top">
          <div class="bento-title-group">
            <i class="fi fi-rr-sunrise-alt bento-icon solar-icon" aria-hidden="true"></i>
            <h3 class="bento-title">${strings.sunriseSunset}</h3>
          </div>
          <span class="bento-meta tabular-nums">${nextSolarLabel} · ${solar.durationText}</span>
        </div>

        <div class="solar-arc-wrap">
          <svg class="solar-svg" viewBox="0 0 220 106" aria-hidden="true">
            <line x1="16" y1="92" x2="204" y2="92" class="solar-horizon" />
            <path d="M 30 92 A 80 80 0 0 1 190 92" class="solar-track" />
            ${
              solar.isDaytime
                ? `<path d="M 30 92 A 80 80 0 0 1 ${sunX.toFixed(1)} ${sunY.toFixed(1)}" class="solar-progress" />
                   <circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="10" class="solar-halo" />
                   <circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="5" class="solar-dot" />`
                : `<circle cx="${solar.progress <= 0 ? 30 : 190}" cy="92" r="4.5" class="solar-dot-night" />`
            }
          </svg>
        </div>

        <div class="solar-times">
          <div>
            <span class="solar-label">${strings.sunrise}</span>
            <span class="solar-val tabular-nums">${module.getTime(
              sunrise,
              currentWeather.timezone,
              currentLang
            )}</span>
          </div>
          <div class="solar-right">
            <span class="solar-label">${strings.sunset}</span>
            <span class="solar-val tabular-nums">${module.getTime(
              sunset,
              currentWeather.timezone,
              currentLang
            )}</span>
          </div>
        </div>
      </article>

      <article class="bento-card">
        <div class="bento-top">
          <div class="bento-title-group">
            <i class="fi fi-rr-gauge-circle-bolt bento-icon" aria-hidden="true"></i>
            <h3 class="bento-title">${strings.pressure}</h3>
          </div>
        </div>
        <p class="bento-value tabular-nums">${n(pressure)}<span class="bento-unit"> ${
    strings.hpaUnit
  }</span></p>
        <div class="gauge-track" aria-hidden="true">
          <span class="gauge-marker" style="left: ${pressurePct.toFixed(1)}%"></span>
        </div>
        <p class="bento-note">${module.getPressureSummary(pressure, currentLang)}</p>
      </article>

      <article class="bento-card">
        <div class="bento-top">
          <div class="bento-title-group">
            <i class="fi fi-rr-eye bento-icon" aria-hidden="true"></i>
            <h3 class="bento-title">${strings.visibility}</h3>
          </div>
        </div>
        <p class="bento-value tabular-nums">${module.formatVisibility(
          visibility,
          currentUnit,
          currentLang
        )}</p>
        <div class="vis-bars" aria-hidden="true">
          ${[1, 2, 3, 4, 5]
            .map((b) => `<span class="vis-bar ${b <= visBars ? "active" : ""}"></span>`)
            .join("")}
        </div>
        <p class="bento-note">${module.getVisibilitySummary(visibility, currentLang)}</p>
      </article>

      <article class="bento-card bento-span-2">
        <div class="bento-top">
          <div class="bento-title-group">
            <i class="fi fi-rr-compass-alt bento-icon wind-icon" aria-hidden="true"></i>
            <h3 class="bento-title">${strings.windAndFeel}</h3>
          </div>
        </div>
        <div class="feels-row">
          <p class="bento-value tabular-nums">${n(
            module.formatWindSpeed(windSpeed, currentUnit)
          )}<span class="bento-unit"> ${speedUnit} ${cardinalDir}</span></p>
          <div class="wind-compass" aria-label="${n(
            module.formatWindSpeed(windSpeed, currentUnit)
          )} ${speedUnit} ${cardinalDir}">
            <svg viewBox="0 0 100 100" class="compass-svg" aria-hidden="true">
              <circle cx="50" cy="50" r="47" class="compass-bezel" />
              <circle cx="50" cy="50" r="43" class="compass-face" />
              <g class="compass-ticks">
                ${Array.from({ length: 24 }, (_, idx) => {
                  const angle = idx * 15;
                  const isCardinal = idx % 6 === 0;
                  const isInter = idx % 3 === 0;
                  const y1 = isCardinal ? 8 : isInter ? 8.5 : 9.5;
                  const cls = isCardinal
                    ? "compass-tick-cardinal"
                    : isInter
                    ? "compass-tick-major"
                    : "compass-tick-minor";
                  return `<line x1="50" y1="${y1}" x2="50" y2="11.5" class="${cls}" transform="rotate(${angle} 50 50)" />`;
                }).join("")}
              </g>
              <circle cx="50" cy="50" r="26.5" class="compass-inner-ring" />
              <text x="50" y="17.5" text-anchor="middle" dominant-baseline="central" class="compass-cardinal compass-n">${compassDirs[0]}</text>
              <text x="82.5" y="50" text-anchor="middle" dominant-baseline="central" class="compass-cardinal">${compassDirs[1]}</text>
              <text x="50" y="82.5" text-anchor="middle" dominant-baseline="central" class="compass-cardinal">${compassDirs[2]}</text>
              <text x="17.5" y="50" text-anchor="middle" dominant-baseline="central" class="compass-cardinal">${compassDirs[3]}</text>
              <g class="compass-needle-group" transform="rotate(${Number(windDeg) || 0} 50 50)">
                <polygon points="50,23 44.5,50 50,48" class="compass-needle-light" />
                <polygon points="50,23 55.5,50 50,48" class="compass-needle-dark" />
                <polygon points="50,69 46.5,50 50,52 53.5,50" class="compass-needle-tail" />
                <circle cx="50" cy="50" r="5" class="compass-hub-outer" />
                <circle cx="50" cy="50" r="2.2" class="compass-hub-core" />
              </g>
            </svg>
          </div>
        </div>
        <p class="bento-note tabular-nums">${module.getFeelsLikeSummary(
          temp,
          feels_like,
          currentLang
        )} · ${strings.feelsLike} ${n(
    module.formatTemp(feels_like, currentUnit)
  )}${unitLabel}</p>
      </article>
    </div>
  `;
};

const renderAllWeather = (payload) => {
  renderCurrentWeather(payload);
  renderWorldMap(payload);
  renderQuickStack(payload);
  renderHourlyOverview(payload);
  renderTomorrowCard(payload);
  renderFiveDayForecast(payload);
  renderHighlights(payload);
  updateActiveRailFromScroll();
};

/* -------------------------------------------------------------------------- */
/*  Main Route Orchestrator                                                   */
/* -------------------------------------------------------------------------- */

export const updateWeather = async function (lat, lon) {
  const strings = t(currentLang);
  lastCoords = { lat, lon };
  setLoadingState(true, strings.fetchingData);
  errorContent.classList.remove("active");

  try {
    const [currentWeather, geoList, airPollution, forecast] = await Promise.all([
      fetchAsync(url.currentWeather(lat, lon, currentLang)),
      fetchAsync(url.reverseGeo(lat, lon)).catch(() => []),
      fetchAsync(url.airPollution(lat, lon)).catch(() => null),
      fetchAsync(url.forecast(lat, lon, currentLang)),
    ]);

    const locationInfo = Array.isArray(geoList) && geoList.length > 0 ? geoList[0] : null;
    cachedPayload = {
      currentWeather,
      locationInfo,
      airPollution,
      forecast,
    };

    renderAllWeather(cachedPayload);

    ensureWorldHubsLoaded().then(() => {
      if (cachedPayload) {
        renderWorldMap(cachedPayload);
        renderQuickStack(cachedPayload);
      }
    });
  } catch (err) {
    console.error("Failed to load weather dashboard:", err);
    const errStrings = t(currentLang);
    if (errorTitle) errorTitle.textContent = errStrings.loadErrorTitle;
    if (errorDesc) errorDesc.textContent = errStrings.loadErrorDesc;
    errorContent.classList.add("active");
  } finally {
    setLoadingState(false);
  }
};

export const error404 = () => {
  const strings = t(currentLang);
  if (errorTitle) errorTitle.textContent = strings.notFoundTitle;
  if (errorDesc) errorDesc.textContent = strings.notFoundDesc;
  errorContent.classList.add("active");
};