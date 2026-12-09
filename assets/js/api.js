/**
 * @license MIT
 * @fileoverview OpenWeather API client
 */

"use strict";

const api_key = "7929133882c204759289ce01d55ad3f6";

/**
 * Fetch data from OpenWeather API with error handling
 * @param {string} URL API URL
 * @param {Function} callback callback(data, error)
 */
export const fetchData = function (URL, callback) {
  fetch(`${URL}&appid=${api_key}`)
    .then(async (res) => {
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.message || `HTTP ${res.status}`);
      }
      return data;
    })
    .then((data) => callback(data, null))
    .catch((err) => {
      console.error("Weather API error:", err);
      callback(null, err);
    });
};

/**
 * Promise wrapper for cleaner parallel API fetching
 * @param {string} URL
 * @returns {Promise<any>}
 */
export const fetchAsync = (URL) =>
  new Promise((resolve, reject) => {
    fetchData(URL, (data, err) => {
      if (err) reject(err);
      else resolve(data);
    });
  });

export const url = {
  currentWeather(lat, lon, lang = "en") {
    return `https://api.openweathermap.org/data/2.5/weather?${lat}&${lon}&units=metric&lang=${encodeURIComponent(
      lang
    )}`;
  },
  forecast(lat, lon, lang = "en") {
    return `https://api.openweathermap.org/data/2.5/forecast?${lat}&${lon}&units=metric&lang=${encodeURIComponent(
      lang
    )}`;
  },
  airPollution(lat, lon) {
    return `https://api.openweathermap.org/data/2.5/air_pollution?${lat}&${lon}`;
  },
  reverseGeo(lat, lon) {
    return `https://api.openweathermap.org/geo/1.0/reverse?${lat}&${lon}&limit=5`;
  },
  geo(query) {
    return `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=5`;
  },
};
