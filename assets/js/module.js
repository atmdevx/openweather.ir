/**
 * @license MIT
 * @fileoverview Weather formatting, unit conversion, localization, and astronomical helpers
 */

"use strict";

import { toLocaleDigits } from "./i18n.js";

export const weekDayNames = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const weekDayNamesFa = [
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنج‌شنبه",
  "جمعه",
  "شنبه",
];

export const weekDayShort = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const weekDayShortFa = [
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنج‌شنبه",
  "جمعه",
  "شنبه",
];

export const monthNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const getWeekDayName = (dayIndex, lang = "en") =>
  lang === "fa" ? weekDayNamesFa[dayIndex] : weekDayNames[dayIndex];

export const getShortDateLabel = (utcDate, lang = "en") => {
  if (lang === "fa") {
    try {
      return new Intl.DateTimeFormat("fa-IR", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }).format(utcDate);
    } catch {
      // fallback below
    }
  }
  return `${monthNames[utcDate.getUTCMonth()]} ${utcDate.getUTCDate()}`;
};

/**
 * Format unix timestamp + timezone offset into readable date string
 */
export const getDate = function (dateUnix, timezone, lang = "en") {
  const date = new Date((dateUnix + timezone) * 1000);
  const weekDayName = getWeekDayName(date.getUTCDay(), lang);
  if (lang === "fa") {
    return `${weekDayName}، ${getShortDateLabel(date, "fa")}`;
  }
  const monthName = monthNames[date.getUTCMonth()];
  return `${weekDayName}, ${monthName} ${date.getUTCDate()}`;
};

/**
 * Legacy export alias preserved for safety
 */
export const gatDate = getDate;

/**
 * Format unix timestamp + timezone offset into "H:MM AM/PM" or Persian equivalent
 */
export const getTime = function (timeUnix, timezone, lang = "en") {
  const date = new Date((timeUnix + timezone) * 1000);
  const hours = date.getUTCHours();
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  if (lang === "fa") {
    const period = hours >= 12 ? "ب.ظ" : "ق.ظ";
    return toLocaleDigits(`${hours % 12 || 12}:${minutes} ${period}`, "fa");
  }
  const period = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12}:${minutes} ${period}`;
};

/**
 * Format unix timestamp + timezone offset into "H AM/PM" or Persian equivalent
 */
export const getHours = function (timeUnix, timezone, lang = "en") {
  const date = new Date((timeUnix + timezone) * 1000);
  const hours = date.getUTCHours();
  if (lang === "fa") {
    const period = hours >= 12 ? "ب.ظ" : "ق.ظ";
    return toLocaleDigits(`${hours % 12 || 12} ${period}`, "fa");
  }
  const period = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12} ${period}`;
};

/**
 * Format temperature in metric (°C) or imperial (°F)
 */
export const formatTemp = (celsius, unit = "metric") => {
  if (unit === "imperial") {
    return Math.round((celsius * 9) / 5 + 32);
  }
  return Math.round(celsius);
};

/**
 * Format wind speed from m/s to km/h or mph
 */
export const formatWindSpeed = (mps, unit = "metric") => {
  if (unit === "imperial") {
    return Math.round(mps * 2.23694);
  }
  return Math.round(mps * 3.6);
};

export const mps_to_kmh = (mps) => (mps * 3600) / 1000;

/**
 * Format visibility in km or mi
 */
export const formatVisibility = (meters, unit = "metric", lang = "en") => {
  if (unit === "imperial") {
    const val = (meters / 1609.34).toFixed(1);
    return lang === "fa" ? `${toLocaleDigits(val, "fa")} مایل` : `${val} mi`;
  }
  const val = (meters / 1000).toFixed(1);
  return lang === "fa" ? `${toLocaleDigits(val, "fa")} کیلومتر` : `${val} km`;
};

/**
 * Convert wind degree to 8-point cardinal direction
 */
export const getCardinalDirection = (deg, lang = "en") => {
  const directionsEn = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const directionsFa = [
    "شمال",
    "شمال‌شرق",
    "شرق",
    "جنوب‌شرق",
    "جنوب",
    "جنوب‌غرب",
    "غرب",
    "شمال‌غرب",
  ];
  const idx = Math.round(deg / 45) % 8;
  return lang === "fa" ? directionsFa[idx] : directionsEn[idx];
};

/**
 * Compute daylight duration and normalized solar progress [0..1]
 */
export const getSolarProgress = (nowUnix, sunriseUnix, sunsetUnix, lang = "en") => {
  const totalDaylight = Math.max(sunsetUnix - sunriseUnix, 1);
  const hours = Math.floor(totalDaylight / 3600);
  const mins = Math.floor((totalDaylight % 3600) / 60);
  const rawProgress = (nowUnix - sunriseUnix) / totalDaylight;
  const clamped = Math.max(0, Math.min(1, rawProgress));
  const isDaytime = nowUnix >= sunriseUnix && nowUnix <= sunsetUnix;
  const durationText =
    lang === "fa"
      ? toLocaleDigits(`${hours} ساعت و ${mins} دقیقه`, "fa")
      : `${hours}h ${mins}m`;
  return {
    durationText,
    progress: clamped,
    isDaytime,
  };
};

/**
 * Classify humidity level for human-readable description
 */
export const getHumiditySummary = (humidity, lang = "en") => {
  if (lang === "fa") {
    if (humidity < 30) return "هوای خشک";
    if (humidity <= 60) return "مطلوب";
    if (humidity <= 75) return "نسبتاً مرطوب";
    return "رطوبت بالا";
  }
  if (humidity < 30) return "Dry air";
  if (humidity <= 60) return "Comfortable";
  if (humidity <= 75) return "Moderately humid";
  return "High humidity";
};

/**
 * Classify atmospheric pressure in hPa
 */
export const getPressureSummary = (pressure, lang = "en") => {
  if (lang === "fa") {
    if (pressure < 1005) return "فشار پایین";
    if (pressure <= 1020) return "پایدار · عادی";
    return "فشار بالا";
  }
  if (pressure < 1005) return "Low pressure";
  if (pressure <= 1020) return "Steady · Normal";
  return "High pressure";
};

/**
 * Classify visibility in meters
 */
export const getVisibilitySummary = (meters, lang = "en") => {
  if (lang === "fa") {
    if (meters >= 10000) return "بسیار شفاف";
    if (meters >= 5000) return "دید مناسب";
    if (meters >= 2000) return "غبار متوسط";
    return "دید محدود";
  }
  if (meters >= 10000) return "Crystal clear";
  if (meters >= 5000) return "Good visibility";
  if (meters >= 2000) return "Moderate haze";
  return "Low visibility";
};

/**
 * Compute 1..5 visual bar level for visibility (10km = 5 bars)
 */
export const getVisibilityBars = (meters) => {
  if (meters >= 10000) return 5;
  if (meters >= 7500) return 4;
  if (meters >= 5000) return 3;
  if (meters >= 2500) return 2;
  return 1;
};

/**
 * Estimate dew point in Celsius via Magnus approximation
 */
export const getDewPointC = (tempC, humidityPct) => {
  const h = Math.max(1, Math.min(100, humidityPct));
  const a = 17.27;
  const b = 237.7;
  const alpha = (a * tempC) / (b + tempC) + Math.log(h / 100);
  return (b * alpha) / (a - alpha);
};

/**
 * Human-readable comparison between actual temp and feels_like
 */
export const getFeelsLikeSummary = (tempC, feelsLikeC, lang = "en") => {
  const diff = Math.round(feelsLikeC - tempC);
  if (lang === "fa") {
    if (diff <= -2) return "خنک‌تر به‌دلیل وزش باد";
    if (diff >= 2) return "گرم‌تر به‌دلیل رطوبت";
    return "مطابق با دمای واقعی";
  }
  if (diff <= -2) return "Cooler due to wind";
  if (diff >= 2) return "Feels warmer with humidity";
  return "Matches actual temperature";
};

/**
 * Compute next sunrise/sunset countdown label
 */
export const getNextSolarCountdown = (nowUnix, sunriseUnix, sunsetUnix, lang = "en") => {
  let eventType = "sunset";
  let diffSec = sunsetUnix - nowUnix;
  if (nowUnix < sunriseUnix) {
    eventType = "sunrise";
    diffSec = sunriseUnix - nowUnix;
  } else if (nowUnix > sunsetUnix) {
    eventType = "sunrise";
    diffSec = sunriseUnix + 86400 - nowUnix;
  }
  const safeSec = Math.max(0, diffSec);
  const h = Math.floor(safeSec / 3600);
  const m = Math.floor((safeSec % 3600) / 60);
  if (lang === "fa") {
    const label = eventType === "sunrise" ? "طلوع" : "غروب";
    return toLocaleDigits(`${label} تا ${h} ساعت و ${m} دقیقه دیگر`, "fa");
  }
  const label = eventType === "sunrise" ? "Sunrise" : "Sunset";
  return `${label} in ${h}h ${m}m`;
};

export const aqiText = {
  1: {
    level: "Good",
    message:
      "Air quality is satisfactory and poses little or no health risk.",
  },
  2: {
    level: "Fair",
    message:
      "Air quality is acceptable; unusually sensitive individuals may experience minor symptoms.",
  },
  3: {
    level: "Moderate",
    message:
      "Sensitive groups may experience health effects; general public is unlikely to be affected.",
  },
  4: {
    level: "Poor",
    message:
      "Everyone may begin to experience health effects; sensitive groups face greater risk.",
  },
  5: {
    level: "Very Poor",
    message:
      "Health warning of emergency conditions. The entire population is more likely to be affected.",
  },
};

export const aqiTextFa = {
  1: {
    level: "خوب",
    message: "کیفیت هوا رضایت‌بخش است و خطر سلامتی ندارد.",
  },
  2: {
    level: "مناسب",
    message:
      "کیفیت هوا قابل قبول است؛ افراد بسیار حساس ممکن است علائم خفیفی داشته باشند.",
  },
  3: {
    level: "متوسط",
    message:
      "گروه‌های حساس ممکن است تحت تأثیر قرار گیرند؛ عموم مردم در امان هستند.",
  },
  4: {
    level: "ناسالم",
    message:
      "همه افراد ممکن است آثار نامطلوب را تجربه کنند؛ گروه‌های حساس در خطر بیشتری هستند.",
  },
  5: {
    level: "بسیار ناسالم",
    message:
      "هشدار وضعیت اضطراری هوا؛ احتمال آسیب برای تمام جمعیت وجود دارد.",
  },
};

export const getAqiInfo = (aqi, lang = "en") => {
  const dict = lang === "fa" ? aqiTextFa : aqiText;
  return dict[aqi] || dict[1];
};
