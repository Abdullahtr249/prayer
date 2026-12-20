/* Dependency-free dashboard for GitHub Pages and older tablets. */
var PRAYERS = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
var prayerState = {
  schedules: {},
  displayedDate: "",
  lastAdhan: "",
  audioUnlocked: false,
  settings: null,
};
function padTwoDigits(v) {
  return v < 10 ? "0" + v : String(v);
}
function dateKey(d) {
  return (
    d.getFullYear() +
    "-" +
    padTwoDigits(d.getMonth() + 1) +
    "-" +
    padTwoDigits(d.getDate())
  );
}
function displayDate(d) {
  var a = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ],
    b = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
  return (
    a[d.getDay()] +
    ", " +
    d.getDate() +
    " " +
    b[d.getMonth()] +
    " " +
    d.getFullYear()
  );
}
function recordFor(d) {
  var data = prayerState.schedules[d.getFullYear()];
  return data && data[dateKey(d)] ? data[dateKey(d)] : null;
}
function setStatus(s) {
  document.getElementById("schedule-status").textContent = s;
}
function render(record) {
  var i, n, v;
  for (i = 0; i < PRAYERS.length; i++) {
    n = PRAYERS[i];
    v = record ? readPrayerTimeValue(record, n) : null;
    document.getElementById("time-" + n.toLowerCase()).textContent =
      v || "--:--";
  }
}
function loadYear(year, callback) {
  if (prayerState.schedules[year]) {
    callback(null);
    return;
  }
  loadPrayerTimes(year, function (err, data) {
    if (!err && data) {
      prayerState.schedules[year] = data;
    }
    callback(err);
  });
}
function loadToday(now) {
  var year = now.getFullYear(),
    tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  prayerState.displayedDate = dateKey(now);
  loadYear(year, function (err) {
    function finish() {
      var r = recordFor(now);
      render(r);
      if (err) {
        setStatus(
          window.location.protocol === "file:"
            ? "Open this app through GitHub Pages or a local web server to load the official timetable."
            : "Official timetable for " + year + " is unavailable.",
        );
      } else if (!r) {
        setStatus(
          "No official Stockholm timetable entry for " + dateKey(now) + ".",
        );
      } else {
        setStatus("Official Islamiska Förbundet timetable · " + dateKey(now));
      }
      updatePrayerState();
    }
    if (tomorrow.getFullYear() !== year) {
      loadYear(tomorrow.getFullYear(), function () {
        finish();
      });
    } else {
      finish();
    }
  });
}
function updateClock() {
  var n = new Date();
  document.getElementById("clock-time").textContent =
    padTwoDigits(n.getHours()) +
    ":" +
    padTwoDigits(n.getMinutes()) +
    ":" +
    padTwoDigits(n.getSeconds());
  document.getElementById("clock-date").textContent = displayDate(n);
  if (prayerState.displayedDate !== dateKey(n)) {
    loadToday(n);
  }
}
function getNext(now, today, tomorrow) {
  var names = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"],
    i,
    v,
    t;
  for (i = 0; i < names.length; i++) {
    v = readPrayerTimeValue(today, names[i]);
    t = parsePrayerTimeOnDate(now, v);
    if (t && t.getTime() > now.getTime()) {
      return { name: names[i], time: t };
    }
  }
  v = readPrayerTimeValue(tomorrow, "Fajr");
  t = parsePrayerTimeOnDate(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
    v,
  );
  return t ? { name: "Fajr", time: t } : null;
}
function highlight(name) {
  var rows = document.querySelectorAll(".prayer-row"),
    i;
  for (i = 0; i < rows.length; i++) {
    if (rows[i].getAttribute("data-prayer") === name) {
      rows[i].classList.add("next-prayer");
    } else {
      rows[i].classList.remove("next-prayer");
    }
  }
}
function checkAdhan(now, record) {
  var names = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"],
    i,
    v,
    key,
    a;
  if (!record || now.getSeconds() !== 0) {
    return;
  }
  for (i = 0; i < names.length; i++) {
    v = readPrayerTimeValue(record, names[i]);
    if (
      v ===
      padTwoDigits(now.getHours()) + ":" + padTwoDigits(now.getMinutes())
    ) {
      key = dateKey(now) + names[i];
      if (prayerState.lastAdhan === key) {
        return;
      }
      prayerState.lastAdhan = key;
      a = document.getElementById("adhan-audio");
      if (prayerState.settings.adhanEnabled && prayerState.audioUnlocked) {
        a.currentTime = 0;
        a.play();
        document.getElementById("adhan-status").textContent =
          "Playing " + names[i] + " Adhan";
      }
      return;
    }
  }
}
function updatePrayerState() {
  var now = new Date(),
    tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
    next = getNext(now, recordFor(now), recordFor(tomorrow));
  if (!next) {
    document.getElementById("next-prayer-name").textContent = "Unavailable";
    document.getElementById("prayer-countdown").textContent = "--:--:--";
    highlight("");
    return;
  }
  document.getElementById("next-prayer-name").textContent = next.name;
  document.getElementById("prayer-countdown").textContent = getCountdown(
    next.time,
  );
  highlight(next.name);
  checkAdhan(now, recordFor(now));
}
function applySettings() {
  var s = prayerState.settings;
  document.documentElement.setAttribute("data-theme", s.theme);
  document.documentElement.setAttribute("data-text-size", s.textSize);
  document.getElementById("adhan-enabled-toggle").checked = s.adhanEnabled;
  document.getElementById("text-size-select").value = s.textSize;
  document.getElementById("theme-select").value = s.theme;
}
function initSettings() {
  var toggle = document.getElementById("adhan-enabled-toggle"),
    previewButton = document.getElementById("preview-adhan-btn"),
    theme = document.getElementById("theme-select"),
    textSize = document.getElementById("text-size-select"),
    panel = document.getElementById("settings-panel"),
    opener = document.getElementById("settings-toggle"),
    audio = document.getElementById("adhan-audio");

  function setAdhanStatus(message) {
    document.getElementById("adhan-status").textContent = message;
  }

  function unlockAudio(callback) {
    audio.muted = true;
    var result = audio.play();
    function finish(ok) {
      audio.pause();
      audio.currentTime = 0;
      audio.muted = false;
      prayerState.audioUnlocked = ok;
      callback(ok);
    }
    if (result && result.then) {
      result.then(function () { finish(true); }, function () { finish(false); });
    } else {
      finish(true);
    }
  }

  prayerState.settings = loadSettings();
  applySettings();
  opener.onclick = function () {
    var open = panel.hidden;
    panel.hidden = !open;
    opener.setAttribute("aria-expanded", open ? "true" : "false");
  };
  toggle.onchange = function () {
    prayerState.settings.adhanEnabled = toggle.checked;
    if (!toggle.checked) {
      audio.pause();
      audio.currentTime = 0;
      setAdhanStatus("Ljud av");
      saveSettings(prayerState.settings);
      return;
    }
    unlockAudio(function (ok) {
      if (!ok) {
        prayerState.settings.adhanEnabled = false;
        toggle.checked = false;
        setAdhanStatus("Kunde inte aktivera ljudet");
      } else {
        setAdhanStatus("Adhan är på");
      }
      saveSettings(prayerState.settings);
    });
  };
  textSize.onchange = function () {
    prayerState.settings.textSize = textSize.value;
    saveSettings(prayerState.settings);
    applySettings();
  };
  theme.onchange = function () {
    prayerState.settings.theme = theme.value === "dark" ? "dark" : "light";
    applySettings();
    saveSettings(prayerState.settings);
  };
  previewButton.onclick = function () {
    function playPreview() {
      audio.currentTime = 0;
      var result = audio.play();
      if (result && result.catch) {
        result.catch(function () { setAdhanStatus("Kunde inte spela upp testet"); });
      }
      setAdhanStatus("Spelar test");
    }
    if (prayerState.audioUnlocked) {
      playPreview();
    } else {
      unlockAudio(function (ok) {
        if (ok) { playPreview(); } else { setAdhanStatus("Kunde inte aktivera ljudet"); }
      });
    }
  };
}
function init() {
  initSettings();
  updateClock();
  setInterval(updateClock, 1000);
  setInterval(updatePrayerState, 1000);
}
init();
