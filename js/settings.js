var STORAGE_KEY = "prayerAppSettings";

var DEFAULT_SETTINGS = {
  adhanEnabled: false,
  theme: "light",
  textSize: "normal",
  language: "en",
};

/**
 * Clamps volume to [0, 1] and falls back to DEFAULT_SETTINGS.volume if invalid.
 *
 * @param {*} value
 * @returns {number}
 */
/**
 * Normalizes a settings object against DEFAULT_SETTINGS.
 *
 * @param {*} raw
 * @returns {{ adhanEnabled: boolean, volume: number, theme: string }}
 */
function normalizeSettings(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      adhanEnabled: DEFAULT_SETTINGS.adhanEnabled,
      theme: DEFAULT_SETTINGS.theme,
      textSize: DEFAULT_SETTINGS.textSize,
      language: DEFAULT_SETTINGS.language,
    };
  }

  var theme =
    raw.theme === "light" || raw.theme === "dark"
      ? raw.theme
      : DEFAULT_SETTINGS.theme;

  return {
    adhanEnabled:
      typeof raw.adhanEnabled === "boolean"
        ? raw.adhanEnabled
        : DEFAULT_SETTINGS.adhanEnabled,
    theme: theme,
    textSize:
      raw.textSize === "compact" || raw.textSize === "large"
        ? raw.textSize
        : DEFAULT_SETTINGS.textSize,
    language:
      raw.language === "sv" || raw.language === "ar"
        ? raw.language
        : DEFAULT_SETTINGS.language,
  };
}

/**
 * Loads settings from localStorage, returning defaults if missing,
 * unreadable, or malformed JSON.
 *
 * @returns {{ adhanEnabled: boolean, volume: number, theme: string }}
 */
function loadSettings() {
  try {
    if (typeof localStorage === "undefined" || !localStorage) {
      return normalizeSettings(null);
    }

    var rawJson = localStorage.getItem(STORAGE_KEY);
    if (!rawJson) {
      return normalizeSettings(null);
    }

    return normalizeSettings(JSON.parse(rawJson));
  } catch (err) {
    return normalizeSettings(null);
  }
}

/**
 * Persists normalized settings to localStorage as JSON.
 *
 * @param {Object} settings
 * @returns {boolean}
 */
function saveSettings(settings) {
  try {
    if (typeof localStorage === "undefined" || !localStorage) {
      return false;
    }

    var normalized = normalizeSettings(settings);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return true;
  } catch (err) {
    return false;
  }
}
