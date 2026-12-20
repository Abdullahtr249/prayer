/**
 * Pads a non-negative integer to two digits for older browser compatibility.
 *
 * @param {number} value
 * @returns {string}
 */
function padCountdownUnit(value) {
  return value < 10 ? "0" + value : String(value);
}

/**
 * Returns the remaining time until targetTime formatted as HH:mm:ss.
 * Returns "00:00:00" if targetTime has passed or is invalid.
 *
 * @param {Date|number|string} targetTime
 * @returns {string}
 */
function getCountdown(targetTime) {
  var targetMs =
    targetTime instanceof Date ? targetTime.getTime() : Number(targetTime);
  if (!isFinite(targetMs)) {
    return "00:00:00";
  }

  var remainingMs = targetMs - Date.now();
  if (remainingMs <= 0) {
    return "00:00:00";
  }

  var totalSeconds = Math.floor(remainingMs / 1000);
  var hours = Math.floor(totalSeconds / 3600);
  var minutes = Math.floor((totalSeconds % 3600) / 60);
  var seconds = totalSeconds % 60;

  return (
    padCountdownUnit(hours) +
    ":" +
    padCountdownUnit(minutes) +
    ":" +
    padCountdownUnit(seconds)
  );
}
