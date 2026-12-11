/*
 * Jelajah Baduy — video dan musik latar.
 * - Musik tidak diputar otomatis (browser memblokirnya). Pengunjung menyalakannya lewat tombol.
 * - Pilihan pengunjung diingat. Jika sebelumnya menyala, musik lanjut pada interaksi pertama.
 * - Musik berhenti sementara saat video diputar, lalu lanjut lagi saat video dijeda atau selesai.
 * - Jika file musik atau video belum ada, tombol atau pesan menyesuaikan diri tanpa merusak halaman.
 */
(function () {
  "use strict";

  var STORAGE_KEY = "jb-musik";
  var VOLUME = 0.35;

  function readPref() {
    try { return window.localStorage.getItem(STORAGE_KEY) === "on"; } catch (e) { return false; }
  }
  function savePref(on) {
    try { window.localStorage.setItem(STORAGE_KEY, on ? "on" : "off"); } catch (e) { /* diabaikan */ }
  }

  /* ---------- Musik latar ---------- */
  var audio = document.getElementById("bgMusic");
  var toggle = document.getElementById("musicToggle");
  var wantsMusic = readPref();   // pilihan pengunjung
  var pausedByVideo = false;     // dijeda otomatis karena video
  var pausedByTab = false;       // dijeda otomatis karena tab disembunyikan

  function setUI(playing) {
    if (!toggle) return;
    toggle.setAttribute("aria-pressed", playing ? "true" : "false");
    var label = playing ? "Matikan musik latar" : "Putar musik latar";
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }

  function playMusic() {
    if (!audio) return Promise.resolve(false);
    audio.volume = VOLUME;
    var attempt = audio.play();
    if (attempt && attempt.then) {
      return attempt.then(function () { setUI(true); return true; }, function () { setUI(false); return false; });
    }
    setUI(true);
    return Promise.resolve(true);
  }

  function stopMusic() {
    if (audio) audio.pause();
    setUI(false);
  }

  if (audio && toggle) {
    var ready = false;
    function showButton() {
      if (ready) return;
      ready = true;
      toggle.hidden = false;
      setUI(false);
      if (wantsMusic) armResume();
    }

    // Tombol baru muncul jika file musik benar-benar bisa dibaca.
    audio.addEventListener("loadedmetadata", showButton);
    audio.addEventListener("canplay", showButton);
    audio.addEventListener("error", function () { toggle.hidden = true; }, true);
    var sources = audio.querySelectorAll("source");
    if (sources.length) sources[sources.length - 1].addEventListener("error", function () { toggle.hidden = true; });
    if (audio.readyState >= 1) showButton();

    toggle.addEventListener("click", function () {
      if (audio.paused) {
        wantsMusic = true;
        savePref(true);
        pausedByVideo = false;
        playMusic();
      } else {
        wantsMusic = false;
        savePref(false);
        pausedByVideo = false;
        stopMusic();
      }
    });

    // Pengunjung yang sebelumnya menyalakan musik: lanjutkan pada klik/ketukan/tombol pertama.
    function armResume() {
      function resume() {
        document.removeEventListener("pointerdown", resume, true);
        document.removeEventListener("keydown", resume, true);
        if (wantsMusic && audio.paused && !pausedByVideo) playMusic();
      }
      document.addEventListener("pointerdown", resume, true);
      document.addEventListener("keydown", resume, true);
    }

    // Jeda saat tab disembunyikan agar tidak berbunyi di latar belakang.
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        if (!audio.paused) { pausedByTab = true; audio.pause(); }
      } else if (pausedByTab) {
        pausedByTab = false;
        if (wantsMusic && !pausedByVideo) playMusic();
      }
    });

    audio.addEventListener("pause", function () { if (!pausedByVideo && !pausedByTab) setUI(false); });
    audio.addEventListener("play", function () { setUI(true); });
  }

  /* ---------- Video ---------- */
  var frame = document.getElementById("videoFrame");
  var note = document.getElementById("videoNote");
  if (!frame) return;

  function duckMusic() {
    if (audio && !audio.paused) { pausedByVideo = true; audio.pause(); }
  }
  function restoreMusic() {
    if (pausedByVideo) {
      pausedByVideo = false;
      if (wantsMusic) playMusic();
    }
  }
  function showUnavailable() {
    if (note) note.hidden = false;
    var v = frame.querySelector("video");
    if (v) v.hidden = true;
  }

  var youtubeId = (frame.getAttribute("data-youtube") || "").trim();

  if (youtubeId) {
    // Mode YouTube: tampilkan sampul dulu, muat iframe hanya setelah diklik.
    if (!/^[A-Za-z0-9_-]{6,15}$/.test(youtubeId)) { showUnavailable(); return; }
    frame.classList.remove("video-frame--portrait"); // YouTube memakai bingkai 16:9
    var oldVideo = frame.querySelector("video");
    if (oldVideo) oldVideo.remove();

    var trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "video-yt";
    trigger.setAttribute("aria-label", "Putar video");
    trigger.style.backgroundImage = "url('https://i.ytimg.com/vi/" + youtubeId + "/hqdefault.jpg'), url('assets/img/hero.jpg')";
    trigger.innerHTML = '<span class="video-yt-play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>';
    frame.appendChild(trigger);

    trigger.addEventListener("click", function () {
      duckMusic(); // video YouTube tidak bisa dipantau, jadi musik tetap berhenti sampai tombol musik ditekan lagi
      pausedByVideo = false;
      var iframe = document.createElement("iframe");
      iframe.src = "https://www.youtube-nocookie.com/embed/" + youtubeId + "?autoplay=1&rel=0";
      iframe.title = "Video Jelajah Baduy";
      iframe.allow = "accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      frame.replaceChild(iframe, trigger);
    }, { once: true });
    return;
  }

  // Mode file lokal.
  var video = frame.querySelector("video");
  if (!video) return;
  video.addEventListener("play", duckMusic);
  video.addEventListener("pause", restoreMusic);
  video.addEventListener("ended", restoreMusic);
  var src = video.querySelector("source");
  if (src) src.addEventListener("error", showUnavailable);
  video.addEventListener("error", showUnavailable);
})();
