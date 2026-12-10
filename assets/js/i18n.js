/**
 * @license MIT
 * @fileoverview Bilingual localization dictionary & formatting helpers (English & Persian)
 */

"use strict";

export const getSavedLang = () => {
  try {
    return localStorage.getItem("ow-lang") === "fa" ? "fa" : "en";
  } catch {
    return "en";
  }
};

export const toLocaleDigits = (value, lang = "en") => {
  const str = String(value ?? "");
  if (lang !== "fa") return str;
  const persianDigits = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
  return str.replace(/\d/g, (d) => persianDigits[Number(d)]);
};

const regionFormatterEn =
  typeof Intl !== "undefined" && Intl.DisplayNames
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;
const regionFormatterFa =
  typeof Intl !== "undefined" && Intl.DisplayNames
    ? new Intl.DisplayNames(["fa"], { type: "region" })
    : null;

export const formatCountryName = (countryCode, lang = "en") => {
  if (!countryCode) return "";
  if (lang !== "fa") return countryCode;
  try {
    if (countryCode.length === 2 && regionFormatterFa) {
      return regionFormatterFa.of(countryCode.toUpperCase()) || countryCode;
    }
  } catch {
    // ignore invalid region code
  }
  return countryCode;
};

export const formatRegionOrCountry = (countryCode, lang = "en") => {
  if (!countryCode) return "";
  try {
    if (countryCode.length === 2) {
      if (lang === "fa" && regionFormatterFa) {
        return regionFormatterFa.of(countryCode.toUpperCase()) || countryCode;
      }
      if (lang === "en" && regionFormatterEn) {
        return countryCode;
      }
    }
  } catch {
    // ignore
  }
  return countryCode;
};

const HUB_NAMES_FA = {
  "New York": "نیویورک",
  London: "لندن",
  Tehran: "تهران",
  Dubai: "دبی",
  Tokyo: "توکیو",
  Sydney: "سیدنی",
};

export const translateHubName = (name, lang = "en") => {
  if (lang !== "fa") return name;
  return HUB_NAMES_FA[name] || name;
};

const WEATHER_MAIN_FA = {
  Clear: "آسمان صاف",
  Clouds: "ابری",
  Rain: "بارانی",
  Drizzle: "نم‌نم باران",
  Thunderstorm: "رعدوبرق",
  Snow: "برفی",
  Mist: "غبارآلود",
  Smoke: "دودگرفته",
  Haze: "غبار رقیق",
  Dust: "گردوغبار",
  Fog: "مه‌آلود",
  Sand: "شن‌باد",
  Ash: "خاکستر",
  Squall: "تندباد",
  Tornado: "گردباد",
  Sunny: "آفتابی",
  Bright: "آفتابی",
  Rainy: "بارانی",
};

export const translateWeatherMain = (condition, lang = "en") => {
  if (!condition) return "";
  if (lang !== "fa") return condition;
  return WEATHER_MAIN_FA[condition] || condition;
};

export const DICT = {
  en: {
    docTitle: "OpenWeather",
    headerContextDefault: "Global Weather Overview",
    railOverview: "Overview",
    railMap: "Weather Map",
    railHourly: "Today's Temperature",
    railForecast: "5-Day Forecast",
    railAir: "Air Quality & Solar",
    railRefresh: "Refresh weather",
    searchPlaceholder: "Search city, region, or postal code...",
    openSearch: "Open search",
    closeSearch: "Close search",
    searchError: "Unable to search right now.",
    searchEmpty: (q) => `No matching cities found for "${q}".`,
    currentLocation: "Current Location",
    locating: "Locating...",
    switchToLight: "Switch to light mode",
    switchToDark: "Switch to dark mode",
    weather: "Weather",
    now: "Now",
    feelsLike: "Feels like",
    visibility: "Visibility",
    humidity: "Humidity",
    changeLocation: "Change location",
    mapAria: "Interactive global weather map",
    resetMap: "Reset global view",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    centerCity: (name) => `Center on ${name}`,
    switchLayer: (layer) => `Layer: ${layer}`,
    mapOverlayToast: (layer) => `Map overlay: ${layer}`,
    mapLayers: {
      temp: "Temperature",
      wind: "Wind",
      humidity: "Humidity",
    },
    humidityAndAir: "Humidity & Air",
    airQualityLabel: (level) => `${level} Air Quality`,
    humidityValueLabel: (pct) => `${pct}% Humidity`,
    todayHeadingHTML: "How is the<br>temperature today?",
    tabTemp: "Temperature",
    tabWind: "Wind",
    tabPrecip: "Precipitation",
    phases: {
      Morning: "Morning",
      Afternoon: "Afternoon",
      Evening: "Evening",
      Night: "Night",
    },
    tomorrow: "Tomorrow",
    forecastTitle: "5-Day Forecast",
    today: "Today",
    currentTempTitle: "Current temperature",
    aqiTitle: "Air Quality Index",
    sunriseSunset: "Sunrise & Sunset",
    sunrise: "Sunrise",
    sunset: "Sunset",
    pressure: "Pressure",
    hpaUnit: "hPa",
    windAndFeel: "Wind & Thermal Feel",
    speedUnits: { metric: "km/h", imperial: "mph" },
    distUnits: { metric: "km", imperial: "mi" },
    tempUnits: { metric: "°C", imperial: "°F" },
    microgram: "µg",
    fetchingData: "Fetching atmospheric data...",
    detectingLocation: "Detecting your location...",
    loadErrorTitle: "Unable to load weather",
    loadErrorDesc:
      "The atmospheric data service could not be reached for this location.",
    notFoundTitle: "404 · Page not found",
    notFoundDesc: "We could not find the requested location or weather route.",
    backHome: "Back to London",
    footerCopy: "© 2025 Alireza Tahriri. All Rights Reserved.",
    footerLink: "OpenWeather API",
    geoBlockedToast: (city) =>
      `Browser location is blocked; using approximate IP location${
        city ? ` (${city})` : ""
      }.`,
    geoFailedToast: "Could not detect your location. Showing London instead.",
  },
  fa: {
    docTitle: "OpenWeather · وضعیت آب‌وهوا",
    headerContextDefault: "نمای کلی آب‌وهوای جهان",
    railOverview: "نمای کلی",
    railMap: "نقشه آب‌وهوا",
    railHourly: "دمای امروز",
    railForecast: "پیش‌بینی ۵ روزه",
    railAir: "کیفیت هوا و خورشید",
    railRefresh: "به‌روزرسانی اطلاعات",
    searchPlaceholder: "جستجوی شهر، منطقه یا کد پستی...",
    openSearch: "باز کردن جستجو",
    closeSearch: "بستن جستجو",
    searchError: "در حال حاضر امکان جستجو وجود ندارد.",
    searchEmpty: (q) => `شهری مطابق با «${q}» پیدا نشد.`,
    currentLocation: "موقعیت فعلی",
    locating: "در حال مکان‌یابی...",
    switchToLight: "تغییر به حالت روشن",
    switchToDark: "تغییر به حالت تاریک",
    weather: "وضعیت هوا",
    now: "اکنون",
    feelsLike: "دمای حسی",
    visibility: "دید افقی",
    humidity: "رطوبت",
    changeLocation: "تغییر شهر",
    mapAria: "نقشه تعاملی آب‌وهوای جهان",
    resetMap: "نمای کامل جهان",
    zoomIn: "بزرگ‌نمایی",
    zoomOut: "کوچک‌نمایی",
    centerCity: (name) => `تمرکز روی ${name}`,
    switchLayer: (layer) => `لایه نقشه: ${layer}`,
    mapOverlayToast: (layer) => `لایه نقشه: ${layer}`,
    mapLayers: {
      temp: "دما",
      wind: "سرعت باد",
      humidity: "رطوبت",
    },
    humidityAndAir: "رطوبت و کیفیت هوا",
    airQualityLabel: (level) => `کیفیت هوا: ${level}`,
    humidityValueLabel: (pct) => `${pct}٪ رطوبت`,
    todayHeadingHTML: "دمای امروز<br>چطور است؟",
    tabTemp: "دما",
    tabWind: "باد",
    tabPrecip: "بارش",
    phases: {
      Morning: "صبح",
      Afternoon: "بعدازظهر",
      Evening: "عصر",
      Night: "شب",
    },
    tomorrow: "فردا",
    forecastTitle: "پیش‌بینی ۵ روزه",
    today: "امروز",
    currentTempTitle: "دمای فعلی",
    aqiTitle: "شاخص کیفیت هوا",
    sunriseSunset: "طلوع و غروب خورشید",
    sunrise: "طلوع",
    sunset: "غروب",
    pressure: "فشار هوا",
    hpaUnit: "هکتوپاسکال",
    windAndFeel: "باد و دمای حسی",
    speedUnits: { metric: "کیلومتر/ساعت", imperial: "مایل/ساعت" },
    distUnits: { metric: "کیلومتر", imperial: "مایل" },
    tempUnits: { metric: "°C", imperial: "°F" },
    microgram: "میکروگرم",
    fetchingData: "در حال دریافت اطلاعات جوی...",
    detectingLocation: "در حال تشخیص موقعیت شما...",
    loadErrorTitle: "خطا در دریافت اطلاعات آب‌وهوا",
    loadErrorDesc:
      "دسترسی به سرویس داده‌های جوی برای این موقعیت امکان‌پذیر نبود.",
    notFoundTitle: "۴۰۴ · صفحه یافت نشد",
    notFoundDesc: "موقعیت یا مسیر آب‌وهوای درخواستی پیدا نشد.",
    backHome: "بازگشت به لندن",
    footerCopy: "© ۲۰۲۵ علیرضا تحریری. تمامی حقوق محفوظ است.",
    footerLink: "سرویس OpenWeather",
    geoBlockedToast: (city) =>
      `دسترسی مکان‌یابی مرورگر مسدود است؛ موقعیت تقریبی IP نمایش داده می‌شود${
        city ? ` (${city})` : ""
      }.`,
    geoFailedToast:
      "تشخیص موقعیت امکان‌پذیر نبود. شهر لندن نمایش داده می‌شود.",
  },
};

export const t = (lang = "en") => DICT[lang === "fa" ? "fa" : "en"];
