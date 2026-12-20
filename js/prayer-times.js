/**
 * Loads prayer times JSON for a given year using XMLHttpRequest.
 * Uses Node-style (error, data) callback convention.
 *
 * @param {number|string} year - Target year for data/prayer-times-{year}.json
 * @param {function(Error|null, Object|null): void} callback
 */
function loadPrayerTimes(year, callback) {
  if (typeof callback !== "function") {
    return;
  }

  if (window.location.protocol === "file:") {
    callback(
      new Error("Prayer timetable JSON requires a web server (not file://)."),
      null,
    );
    return;
  }

  var url = "data/prayer-times-" + encodeURIComponent(String(year)) + ".json";
  var xhr = new XMLHttpRequest();
  var settled = false;

  function finish(err, data) {
    if (settled) {
      return;
    }
    settled = true;
    callback(err, data);
  }

  xhr.open("GET", url, true);
  xhr.setRequestHeader("Accept", "application/json");

  xhr.onreadystatechange = function () {
    if (xhr.readyState !== 4) {
      return;
    }

    // HTTP 2xx (or 0 for local/file contexts where status may be 0 with content)
    var isSuccess =
      (xhr.status >= 200 && xhr.status < 300) ||
      (xhr.status === 0 && xhr.responseText);

    if (!isSuccess) {
      finish(
        new Error(
          "Failed to load prayer times (HTTP " + xhr.status + ") from " + url,
        ),
        null,
      );
      return;
    }

    var parsed;
    try {
      parsed = JSON.parse(xhr.responseText);
    } catch (parseError) {
      finish(
        new Error(
          "Invalid JSON in prayer times response: " + parseError.message,
        ),
        null,
      );
      return;
    }

    finish(null, parsed);
  };

  xhr.onerror = function () {
    finish(new Error("Network error while loading " + url), null);
  };

  xhr.ontimeout = function () {
    finish(new Error("Request timed out while loading " + url), null);
  };

  xhr.send();
}
/**
 * Formats a Date instance as local YYYY-MM-DD (avoids UTC shifts from toISOString()).
 *
 * @param {Date} date
 * @returns {string}
 */
function formatLocalDateKey(date) {
  var year = date.getFullYear();
  var month =
    date.getMonth() + 1 < 10
      ? "0" + (date.getMonth() + 1)
      : String(date.getMonth() + 1);
  var day = date.getDate() < 10 ? "0" + date.getDate() : String(date.getDate());
  return year + "-" + month + "-" + day;
}

/**
 * Returns today's prayer times from loaded prayer-times data using local time.
 * Supports either a date-keyed object ({ "2026-12-20": { ... } }) or an array
 * of records containing a `date` field.
 *
 * @param {Object|Array|null|undefined} data
 * @returns {Object|null}
 */
function getTodayPrayerTimes(data) {
  if (!data || typeof data !== "object") {
    return null;
  }

  var key = formatLocalDateKey(new Date());

  if (Array.isArray(data)) {
    for (var i = 0; i < data.length; i++) {
      var entry = data[i];
      if (entry && entry.date === key) {
        return entry;
      }
    }
    return null;
  }

  if (!Object.prototype.hasOwnProperty.call(data, key)) {
    return null;
  }

  return data[key] != null ? data[key] : null;
}

/**
 * Parses a "HH:mm" or "HH:mm:ss" string into a local Date for a given base date.
 *
 * @param {Date} baseDate
 * @param {string} timeStr
 * @returns {Date|null}
 */
function parsePrayerTimeOnDate(baseDate, timeStr) {
  if (typeof timeStr !== "string") {
    return null;
  }

  var match = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) {
    return null;
  }

  var hours = parseInt(match[1], 10);
  var minutes = parseInt(match[2], 10);
  var seconds = match[3] ? parseInt(match[3], 10) : 0;

  if (
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59 ||
    seconds < 0 ||
    seconds > 59
  ) {
    return null;
  }

  return new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
    hours,
    minutes,
    seconds,
    0,
  );
}

/**
 * Reads a prayer time value from a record using case-insensitive key lookup.
 *
 * @param {Object|null|undefined} record
 * @param {string} prayerName
 * @returns {string|null}
 */
function readPrayerTimeValue(record, prayerName) {
  if (!record || typeof record !== "object") {
    return null;
  }

  if (Object.prototype.hasOwnProperty.call(record, prayerName)) {
    return record[prayerName];
  }

  var lower = prayerName.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(record, lower)) {
    return record[lower];
  }

  return null;
}

/**
 * Finds the next upcoming prayer relative to the current local time.
 * Excludes Sunrise and falls back to tomorrow's Fajr if Isha has passed.
 *
 * @param {Object|null|undefined} todayTimes
 * @param {Object|null|undefined} tomorrowTimes
 * @returns {{ name: string, time: Date }|null}
 */
function getNextPrayer(todayTimes, tomorrowTimes) {
  var prayers = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
  var now = new Date();
  var i;

  for (i = 0; i < prayers.length; i++) {
    var name = prayers[i];
    var timeStr = readPrayerTimeValue(todayTimes, name);
    var scheduled = parsePrayerTimeOnDate(now, timeStr);

    if (scheduled && scheduled.getTime() > now.getTime()) {
      return {
        name: name,
        time: scheduled,
      };
    }
  }

  var tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  var fajrStr = readPrayerTimeValue(tomorrowTimes, "Fajr");
  var tomorrowFajr = parsePrayerTimeOnDate(tomorrow, fajrStr);

  if (tomorrowFajr) {
    return {
      name: "Fajr",
      time: tomorrowFajr,
    };
  }

  return null;
}
