(() => {
  "use strict";

  const VIDEO_URL =
    "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261118_005751_ccbea518-0364-45d9-8951-be0c8e36bd0a.mp4";
  const STILL_URL =
    "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_005657_e8371ddf-b918-4539-b7c2-07cd5010e4e6.png&w=1920&q=85";
  const TRACKS = [
    {
      title: "Slow Bloom",
      artist: "Nami",
      image:
        "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_005653_8b53b6f2-a379-434c-9c37-3766a3c6ae3f.png&w=400&q=85",
      length: 204,
    },
    {
      title: "Sea Glass",
      artist: "Oda Marin",
      image:
        "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_005653_bd9be7e9-7cc8-4336-9688-ba74f5a13e75.png&w=400&q=85",
      length: 226,
    },
    {
      title: "Fern Light",
      artist: "Juniper",
      image:
        "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_005653_60c08159-38f9-4ed3-a13d-e9c65cee4f7b.png&w=400&q=85",
      length: 198,
    },
  ];
  const ROOMS = {
    living: {
      label: "Living room",
      camera:
        "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_005657_e8371ddf-b918-4539-b7c2-07cd5010e4e6.png&w=1920&q=85",
      dialName: "Thermostat",
      dial: 22,
      min: 16,
      max: 30,
      scene: "Morning",
      device: "Robot vacuum",
      idle: "Ready when you are",
      running: "Cleaning",
      lights: "Ceiling lights",
      brightness: 72,
    },
    kitchen: {
      label: "Kitchen",
      camera:
        "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_005653_23f1bd6a-f11f-492b-99af-c726f290bb4e.png&w=1100&q=85",
      dialName: "Oven",
      dial: 180,
      min: 50,
      max: 250,
      scene: "Breakfast",
      device: "Dishwasher",
      idle: "Idle",
      running: "Washing",
      lights: "Pendant lights",
      brightness: 68,
    },
    bathroom: {
      label: "Bathroom",
      camera:
        "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_005653_c18141e3-13e9-4ca0-b182-094207ea14b2.png&w=1100&q=85",
      dialName: "Floor heat",
      dial: 26,
      min: 16,
      max: 30,
      scene: "Spa",
      device: "Towel warmer",
      idle: "Off",
      running: "Warming",
      lights: "Mirror light",
      brightness: 54,
    },
    bedroom: {
      label: "Bedroom",
      camera:
        "https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261118_005652_b7c02446-6122-4a60-bf93-2f968214b55e.png&w=1100&q=85",
      dialName: "Thermostat",
      dial: 19,
      min: 16,
      max: 30,
      scene: "Wind down",
      device: "Air purifier",
      idle: "Standby",
      running: "Purifying",
      lights: "Bedside lamps",
      brightness: 38,
    },
  };

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const roomVideo = $("#room-video");
  const cameraVideo = $("#camera-video");
  const cameraCard = $(".camera-card");
  const cameraStill = $(".camera-still");
  const windowPanel = $(".window");
  const tabs = $(".tabs");
  const tabButtons = $$(".tab");
  const tabIndicator = $(".tab-indicator");
  const dial = $("#dial");
  const dialArc = $("#dial-arc");
  const dialGlow = $("#dial-glow-arc");
  const dialKnob = $("#dial-knob");
  const ticks = $("#ticks");
  const brightnessTrack = $(".brightness-track");
  const musicCard = $(".music-card");
  const album = $("#album-art");
  const currentRoom = "living";
  let roomKey = currentRoom;
  let dialValue = ROOMS[roomKey].dial;
  let dialOn = true;
  let lightsOn = true;
  let brightness = ROOMS[roomKey].brightness;
  let vacuumRunning = false;
  let vacuumProgress = 0;
  let musicPlaying = true;
  let trackIndex = 0;
  let trackTime = 72;
  let toastTimer;
  let draggingDial = false;
  let draggingBrightness = false;
  let pointerX = 0;
  let pointerY = 0;
  let smoothX = 0;
  let smoothY = 0;
  let vacuumTimer;

  roomVideo.src = VIDEO_URL;
  roomVideo.poster = STILL_URL;
  cameraVideo.src = VIDEO_URL;
  cameraVideo.poster = STILL_URL;
  album.src = TRACKS[trackIndex].image;

  if (new URLSearchParams(location.search).has("rec")) {
    document.body.classList.add("recording");
  }

  function formatTime(seconds) {
    const whole = Math.max(0, Math.floor(seconds));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
  }

  function showToast(message) {
    $("#toast-message").textContent = message;
    const toast = $(".toast");
    toast.classList.add("visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 2400);
  }

  function setBrightness(value) {
    brightness = Math.max(1, Math.min(100, Math.round(value)));
    $("#brightness-value").textContent = `${brightness}%`;
    $(".brightness-fill").style.width = `${Math.max(18, brightness)}%`;
    brightnessTrack.setAttribute("aria-valuenow", String(brightness));
    $(".lights-copy p").textContent = `${lightsOn ? "On" : "Off"} · ${brightness}%`;
    $(".room-glow").style.opacity = String(brightness / 100);
    $("#room-dim").style.opacity = lightsOn
      ? String(((100 - brightness) / 100) * 0.28)
      : "0.32";
    $(".bulb-icon").style.setProperty(
      "--bulb-glow",
      String(0.12 + (brightness / 100) * 0.78),
    );
  }

  function updateLights(on, showMessage = false) {
    lightsOn = on;
    const card = $(".lights-card");
    card.classList.toggle("on", on);
    card.classList.toggle("off", !on);
    $(".lights-toggle").classList.toggle("on", on);
    $(".lights-toggle").setAttribute(
      "aria-label",
      on ? "Turn lights off" : "Turn lights on",
    );
    $("#lights-status").textContent = on ? "On" : "Off";
    brightnessTrack.setAttribute("aria-disabled", String(!on));
    brightnessTrack.tabIndex = on ? 0 : -1;
    brightnessTrack.classList.toggle("disabled", !on);
    setBrightness(brightness);
    if (showMessage) showToast(on ? "Lights on" : "Lights off");
  }

  function updateDial(value, notify = false) {
    const room = ROOMS[roomKey];
    dialValue = Math.max(room.min, Math.min(room.max, Math.round(value)));
    const ratio = (dialValue - room.min) / (room.max - room.min);
    const circumference = 2 * Math.PI * 104;
    const sweep = circumference * 0.75;
    const offset = sweep * (1 - ratio);
    dialArc.style.strokeDasharray = `${sweep} ${circumference}`;
    dialGlow.style.strokeDasharray = `${sweep} ${circumference}`;
    dialArc.style.strokeDashoffset = String(offset);
    dialGlow.style.strokeDashoffset = String(offset);

    const angle = (-135 + ratio * 270 + 90) * (Math.PI / 180);
    dialKnob.setAttribute("cx", String(130 + 104 * Math.cos(angle)));
    dialKnob.setAttribute("cy", String(130 + 104 * Math.sin(angle)));
    $$(".dial-tick", dial).forEach((tick, index) => {
      tick.classList.toggle("lit", index / 30 <= ratio);
    });

    const degrees = roomKey === "kitchen" ? "" : "°";
    const displayValue = `${dialValue}${degrees}`;
    $("#dial-heading").textContent = `${room.dialName} · ${displayValue}`;
    $("#dial-value").textContent = displayValue;
    $("#heat-status").textContent =
      roomKey === "kitchen"
        ? "Preheating"
        : dialOn
            ? dialValue >= room.dial
            ? "Heating"
            : "Cooling"
          : "Off";
    $(".status-chip i").style.background =
      !dialOn ? "#a4a8a2" : dialValue > room.dial ? "#ffb27b" : "#91f0c8";
    $(".status-chip i").style.boxShadow = dialOn
      ? `0 0 1rem ${dialValue > room.dial ? "#ffb27b" : "#91f0c8"}`
      : "none";
    $(".thermostat-card").classList.toggle("is-off", !dialOn);
    $(".power").classList.toggle("off", !dialOn);
    $(".power").setAttribute(
      "aria-label",
      dialOn ? "Turn thermostat off" : "Turn thermostat on",
    );
    if (notify) showToast(`${room.dialName} set to ${displayValue}`);
  }

  function createTicks() {
    for (let index = 0; index <= 30; index += 1) {
      const degrees = -135 + index * 9 + 90;
      const angle = (degrees * Math.PI) / 180;
      const major = index % 5 === 0;
      const outerRadius = 104 - 15;
      const innerRadius = outerRadius - (major ? 7 : 4);
      const x1 = 130 + Math.cos(angle) * innerRadius;
      const y1 = 130 + Math.sin(angle) * innerRadius;
      const x2 = 130 + Math.cos(angle) * outerRadius;
      const y2 = 130 + Math.sin(angle) * outerRadius;
      const tick = document.createElementNS("http://www.w3.org/2000/svg", "line");
      tick.setAttribute("x1", String(x1));
      tick.setAttribute("y1", String(y1));
      tick.setAttribute("x2", String(x2));
      tick.setAttribute("y2", String(y2));
      tick.setAttribute("class", "dial-tick");
      ticks.appendChild(tick);
    }
  }

  function setFromDialPointer(event) {
    const rect = dial.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    let degrees = (Math.atan2(y, x) * 180) / Math.PI;
    degrees = ((degrees + 180) % 360 + 360) % 360 - 180;
    degrees = Math.max(-135, Math.min(135, degrees));
    const ratio = (degrees + 135) / 270;
    const room = ROOMS[roomKey];
    updateDial(room.min + ratio * (room.max - room.min));
  }

  function setRoom(key) {
    if (key === "favorites") key = "living";
    if (!ROOMS[key] || key === roomKey) return;
    roomKey = key;
    const room = ROOMS[key];
    const cameraFeed = cameraCard;

    cameraFeed.classList.remove("wiping");
    void cameraFeed.offsetWidth;
    cameraFeed.classList.add("wiping");
    windowPanel.classList.add("switching");
    window.setTimeout(() => {
      cameraCard.dataset.room = key;
      $(".camera-caption b").textContent = room.label;
      cameraStill.style.backgroundImage = `url("${room.camera}")`;
      $("#scene-name").textContent = room.scene;
      $("#vacuum-name").textContent = room.device;
      $("#vacuum-detail").textContent = vacuumRunning
        ? `${room.running} · ${vacuumProgress}% done`
        : room.idle;
      $("#vacuum-status").textContent = vacuumRunning
        ? `${vacuumProgress}%`
        : key === "living"
          ? "Docked"
          : "Ready";
      $("#lights-name").textContent = room.lights;
      updateDial(room.dial);
      setBrightness(room.brightness);
      window.setTimeout(() => cameraFeed.classList.remove("wiping"), 1000);
      window.setTimeout(() => windowPanel.classList.remove("switching"), 550);
    }, 350);
    showToast(`${room.label} selected`);
  }

  function updateTabIndicator(button) {
    if (!button || window.matchMedia("(max-width: 900px)").matches) return;
    const barRect = tabs.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    tabIndicator.style.left = `${buttonRect.left - barRect.left}px`;
    tabIndicator.style.width = `${buttonRect.width}px`;
  }

  function setVacuum(on) {
    vacuumRunning = on;
    const card = $(".vacuum-card");
    card.classList.toggle("cleaning", on);
    $(".vacuum-toggle").classList.toggle("on", on);
    $(".vacuum-toggle").setAttribute(
      "aria-label",
      on ? "Stop device" : "Start device",
    );
    if (!on) {
      window.clearInterval(vacuumTimer);
      $("#vacuum-status").textContent = roomKey === "living" ? "Docked" : "Idle";
      $("#vacuum-detail").textContent = ROOMS[roomKey].idle;
      vacuumProgress = 0;
      $(".vacuum-progress i").style.width = "0%";
      return;
    }
    $("#vacuum-status").textContent = `${vacuumProgress}%`;
    $("#vacuum-detail").textContent =
      `${ROOMS[roomKey].running} · ${vacuumProgress}% done`;
    window.clearInterval(vacuumTimer);
    vacuumTimer = window.setInterval(() => {
      vacuumProgress = Math.min(100, vacuumProgress + 2);
      $(".vacuum-progress i").style.width = `${vacuumProgress}%`;
      $("#vacuum-status").textContent = `${vacuumProgress}%`;
      $("#vacuum-detail").textContent =
        `${ROOMS[roomKey].running} · ${vacuumProgress}% done`;
      if (vacuumProgress >= 100) {
        setVacuum(false);
        showToast(`${ROOMS[roomKey].device} finished`);
      }
    }, 1000);
  }

  function updateTrack(index, animate = true) {
    trackIndex = (index + TRACKS.length) % TRACKS.length;
    trackTime = 0;
    const track = TRACKS[trackIndex];
    if (animate) {
      $(".album-wrap").classList.add("changing");
      window.setTimeout(() => {
        album.src = track.image;
        album.alt = `${track.title} album artwork`;
        $("#track-title").textContent = track.title;
        $("#track-artist").textContent = track.artist;
        $("#music-duration").textContent = formatTime(track.length);
        $(".album-wrap").classList.remove("changing");
      }, 280);
    } else {
      album.src = track.image;
      album.alt = `${track.title} album artwork`;
      $("#track-title").textContent = track.title;
      $("#track-artist").textContent = track.artist;
      $("#music-duration").textContent = formatTime(track.length);
    }
    updateMusicProgress();
  }

  function updateMusicProgress() {
    const track = TRACKS[trackIndex];
    $("#music-current").textContent = formatTime(trackTime);
    $("#music-duration").textContent = formatTime(track.length);
    $(".music-progress span").style.width =
      `${Math.min(100, (trackTime / track.length) * 100)}%`;
  }

  function toggleMusic() {
    musicPlaying = !musicPlaying;
    musicCard.classList.toggle("paused", !musicPlaying);
    $("#music-toggle").setAttribute(
      "aria-label",
      musicPlaying ? "Pause music" : "Play music",
    );
  }

  function setBrightnessFromPointer(event) {
    const rect = brightnessTrack.getBoundingClientRect();
    setBrightness(((event.clientX - rect.left) / rect.width) * 100);
  }

  function updateParallax() {
    smoothX += (pointerX - smoothX) * 0.05;
    smoothY += (pointerY - smoothY) * 0.05;
    $("#room").style.transform =
      `scale(1.04) translate(${smoothX * 18}px, ${smoothY * 12}px)`;
    $(".ui-stage").style.transform =
      `rotateY(${smoothX * 4}deg) rotateX(${-smoothY * 3}deg) translate(${smoothX * -14}px, ${smoothY * -10}px)`;
    requestAnimationFrame(updateParallax);
  }

  function updateClock() {
    const now = new Date();
    const baseSeconds =
      now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const hours = String(Math.floor(baseSeconds / 3600) % 24).padStart(2, "0");
    const minutes = String(Math.floor(baseSeconds / 60) % 60).padStart(2, "0");
    const seconds = String(baseSeconds % 60).padStart(2, "0");
    $("#clock").textContent = `${hours}:${minutes}:${seconds}`;
  }

  createTicks();
  setRoom("living");
  updateDial(dialValue);
  updateLights(true);
  updateTabIndicator($(".tab.active"));
  updateTrack(0, false);
  updateClock();
  window.setInterval(updateClock, 1000);
  window.setInterval(() => {
    if (!musicPlaying) return;
    trackTime += 1;
    if (trackTime >= TRACKS[trackIndex].length) {
      updateTrack(trackIndex + 1);
    } else {
      updateMusicProgress();
    }
  }, 1000);

  window.addEventListener("pointermove", (event) => {
    pointerX = event.clientX / window.innerWidth - 0.5;
    pointerY = event.clientY / window.innerHeight - 0.5;
    const cursor = $(".cursor");
    if (document.body.classList.contains("recording")) {
      cursor.style.left = `${event.clientX}px`;
      cursor.style.top = `${event.clientY}px`;
      cursor.classList.toggle(
        "hover",
        Boolean(event.target.closest("button, .camera-card, [role=slider]")),
      );
    }
    if (draggingDial) setFromDialPointer(event);
    if (draggingBrightness && lightsOn) setBrightnessFromPointer(event);
  });

  window.addEventListener("pointerdown", () => {
    $(".cursor").classList.add("pressed");
  });
  window.addEventListener("pointerup", () => {
    $(".cursor").classList.remove("pressed");
    if (draggingDial) {
      draggingDial = false;
      dial.classList.remove("dragging");
      updateDial(dialValue, true);
    }
    draggingBrightness = false;
  });

  dial.addEventListener("pointerdown", (event) => {
    draggingDial = true;
    dial.classList.add("dragging");
    dial.setPointerCapture(event.pointerId);
    setFromDialPointer(event);
  });
  dial.addEventListener("pointermove", (event) => {
    if (draggingDial) setFromDialPointer(event);
  });
  dial.addEventListener("pointerup", () => {
    if (!draggingDial) return;
    draggingDial = false;
    dial.classList.remove("dragging");
    updateDial(dialValue, true);
  });
  dial.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
    event.preventDefault();
    updateDial(dialValue + (event.key === "ArrowUp" ? 1 : -1), true);
  });

  brightnessTrack.addEventListener("pointerdown", (event) => {
    if (!lightsOn) return;
    draggingBrightness = true;
    brightnessTrack.setPointerCapture(event.pointerId);
    setBrightnessFromPointer(event);
  });
  brightnessTrack.addEventListener("pointermove", (event) => {
    if (draggingBrightness && lightsOn) setBrightnessFromPointer(event);
  });
  brightnessTrack.addEventListener("keydown", (event) => {
    if (!lightsOn || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    if (event.key === "Home") setBrightness(1);
    else if (event.key === "End") setBrightness(100);
    else setBrightness(brightness + (event.key === "ArrowRight" ? 1 : -1));
  });

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      tabButtons.forEach((tab) => tab.classList.toggle("active", tab === button));
      updateTabIndicator(button);
      setRoom(button.dataset.room);
    });
  });
  $(".add-room").addEventListener("click", () => showToast("Your rooms are up to date"));
  $$(".rail-button").forEach((button) => {
    button.addEventListener("click", () => {
      $$(".rail-button").forEach((item) => item.classList.toggle("selected", item === button));
      showToast(`${button.dataset.tip} controls selected`);
    });
  });

  $(".scene-card").addEventListener("click", () => {
    const card = $(".scene-card");
    card.classList.remove("playing");
    void card.offsetWidth;
    card.classList.add("playing");
    updateLights(true);
    setBrightness(86);
    updateDial(ROOMS[roomKey].dial);
    if (!musicPlaying) toggleMusic();
    showToast(
      `${ROOMS[roomKey].scene} scene · lights 86%, ${ROOMS[roomKey].dial}°, music on`,
    );
    window.setTimeout(() => card.classList.remove("playing"), 2400);
  });

  $(".lights-toggle").addEventListener("click", () => updateLights(!lightsOn, true));
  $(".power").addEventListener("click", () => {
    dialOn = !dialOn;
    updateDial(dialValue, true);
  });
  $(".vacuum-toggle").addEventListener("click", () => {
    setVacuum(!vacuumRunning);
    showToast(vacuumRunning ? `${ROOMS[roomKey].device} started` : "Device stopped");
  });

  cameraCard.dataset.room = roomKey;
  cameraStill.style.backgroundImage = `url("${ROOMS[roomKey].camera}")`;
  cameraCard.addEventListener("click", () => {
    document.body.classList.toggle("expanded-camera");
  });
  cameraCard.addEventListener("animationend", (event) => {
    if (event.animationName === "camera-wipe") {
      cameraCard.classList.remove("wiping");
    }
  });

  $("#music-toggle").addEventListener("click", toggleMusic);
  $("#track-next").addEventListener("click", () => {
    updateTrack(trackIndex + 1);
  });
  $("#track-prev").addEventListener("click", () => {
    if (trackTime > 5) {
      trackTime = 0;
      updateMusicProgress();
    } else {
      updateTrack(trackIndex - 1);
    }
  });
  $(".music-progress").addEventListener("click", (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    trackTime = ((event.clientX - rect.left) / rect.width) * TRACKS[trackIndex].length;
    updateMusicProgress();
  });

  window.addEventListener("resize", () => {
    updateTabIndicator($(".tab.active"));
  });
  window.addEventListener("pointerleave", () => {
    pointerX = 0;
    pointerY = 0;
  });

  const cursor = $(".cursor");
  cameraCard.addEventListener("pointerenter", () => cursor.classList.add("hover"));
  cameraCard.addEventListener("pointerleave", () => cursor.classList.remove("hover"));
  requestAnimationFrame(updateParallax);

  if (document.body.classList.contains("recording")) {
    const start = Date.now();
    window.setInterval(() => {
      const elapsed = ((Date.now() - start) / 1000) % 10;
      [roomVideo, cameraVideo].forEach((video) => {
        if (video.readyState >= 2 && Math.abs(video.currentTime - elapsed) > 0.6) {
          video.currentTime = elapsed;
        }
      });
    }, 1000);
  }
})();
