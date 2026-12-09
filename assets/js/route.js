/**
 * @license MIT
 * @fileoverview Client-side hash router for weather locations
 */

"use strict";

import {
  updateWeather,
  error404,
  setLoadingState,
  setLocatingButton,
  showToast,
  getCurrentLang,
} from "./app.js";
import { t } from "./i18n.js";

const defaultLat = "51.5073219";
const defaultLon = "-0.1276474";
const defaultLocation = `#/weather?lat=${defaultLat}&lon=${defaultLon}`; // London

let isLocating = false;

const fetchJsonWithTimeout = async (url, timeoutMs = 3500) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

const getBrowserPosition = () =>
  new Promise((resolve, reject) => {
    if (!window.navigator?.geolocation) {
      reject(new Error("Geolocation not supported"));
      return;
    }

    window.navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 4500,
      maximumAge: 300000,
    });
  });

const resolveLocationByIP = async () => {
  // 1. Direct browser-IP lookup via GeoJS (CORS-friendly)
  const geojs = await fetchJsonWithTimeout("https://get.geojs.io/v1/ip/geo.json");
  if (geojs && Number.isFinite(Number(geojs.latitude)) && Number.isFinite(Number(geojs.longitude))) {
    return {
      latitude: Number(geojs.latitude),
      longitude: Number(geojs.longitude),
      city: geojs.city || "",
    };
  }

  // 2. Fallback browser-IP lookup via ipwho.is
  const ipwho = await fetchJsonWithTimeout("https://ipwho.is/");
  if (
    ipwho &&
    ipwho.success !== false &&
    Number.isFinite(Number(ipwho.latitude)) &&
    Number.isFinite(Number(ipwho.longitude))
  ) {
    return {
      latitude: Number(ipwho.latitude),
      longitude: Number(ipwho.longitude),
      city: ipwho.city || "",
    };
  }

  // 3. Server-side forwarded-IP fallback
  const localApi = await fetchJsonWithTimeout("/api/locate");
  if (
    localApi &&
    Number.isFinite(Number(localApi.latitude)) &&
    Number.isFinite(Number(localApi.longitude))
  ) {
    return {
      latitude: Number(localApi.latitude),
      longitude: Number(localApi.longitude),
      city: localApi.city || "",
    };
  }

  return null;
};

const currentLocation = async function (isUserTriggered = false) {
  if (isLocating) return;
  const strings = t(getCurrentLang());
  isLocating = true;
  setLocatingButton(true);
  setLoadingState(true, strings.detectingLocation);

  try {
    try {
      const pos = await getBrowserPosition();
      const lat = Number(pos.coords.latitude.toFixed(4));
      const lon = Number(pos.coords.longitude.toFixed(4));
      window.history.replaceState(null, "", `#/weather?lat=${lat}&lon=${lon}`);
      await updateWeather(`lat=${lat}`, `lon=${lon}`);
      return;
    } catch {
      // Browser GPS denied, blocked in iframe, or timed out — try IP geolocation
    }

    const ipLoc = await resolveLocationByIP();
    if (ipLoc) {
      const lat = Number(ipLoc.latitude.toFixed(4));
      const lon = Number(ipLoc.longitude.toFixed(4));
      window.history.replaceState(null, "", `#/weather?lat=${lat}&lon=${lon}`);
      await updateWeather(`lat=${lat}`, `lon=${lon}`);
      if (isUserTriggered) {
        showToast(strings.geoBlockedToast(ipLoc.city || ""));
      }
      return;
    }

    if (isUserTriggered) {
      showToast(strings.geoFailedToast);
    }
    window.history.replaceState(null, "", defaultLocation);
    await updateWeather(`lat=${defaultLat}`, `lon=${defaultLon}`);
  } finally {
    isLocating = false;
    setLocatingButton(false);
    setLoadingState(false);
  }
};

/**
 * Parse query string and load weather
 * @param {string} query
 */
const searchedLocation = (query) => {
  if (!query) {
    window.location.hash = defaultLocation;
    return;
  }
  const params = new URLSearchParams(query);
  const lat = params.get("lat");
  const lon = params.get("lon");
  if (!lat || !lon) {
    error404();
    return;
  }
  updateWeather(`lat=${lat}`, `lon=${lon}`);
};

const routes = new Map([
  ["/current-location", () => currentLocation(false)],
  ["/weather", searchedLocation],
]);

const checkHash = function () {
  const requestURL = window.location.hash.slice(1);
  const [route, query] = requestURL.includes("?")
    ? requestURL.split("?")
    : [requestURL, ""];

  const handler = routes.get(route);
  if (handler) {
    handler(query);
  } else {
    error404();
  }
};

const currentLocationBtn = document.querySelector("[data-current-location-btn]");
if (currentLocationBtn) {
  currentLocationBtn.addEventListener("click", () => {
    currentLocation(true);
  });
}

window.addEventListener("hashchange", checkHash);

window.addEventListener("load", function () {
  if (!window.location.hash) {
    window.history.replaceState(null, "", "#/current-location");
    currentLocation(false);
  } else {
    checkHash();
  }
});