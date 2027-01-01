/* ==========================================================================
   ZAKK DRACUL BALEN TURNS 3 — BIDIRECTIONAL SCROLL MOTION ENGINE, MUSIC & RSVP
   ========================================================================== */

/**
 * --------------------------------------------------------------------------
 * RSVP CONFIGURATION (Google Sheets Auto-Sync via Google Apps Script)
 * --------------------------------------------------------------------------
 */
const RSVP_CONFIG = {
  mode: 'google_script', // 'google_script' | 'web3forms' | 'formspree' | 'whatsapp' | 'demo'
  web3formsKey: '',
  formspreeUrl: '',
  googleScriptUrl: 'https://script.google.com/macros/s/AKfycbwMbaUDlLW8ayhpCAYYsOSSfr8tE9AoBW_yk8x0IwAX2b3HHSH-wcvObpc1DQ3r8VMP/exec',
  whatsappPhone: '',
  googleFormUrl: '',
};

/**
 * --------------------------------------------------------------------------
 * BACKGROUND MUSIC CONFIGURATION — TROLLS "CAN'T STOP THE FEELING!"
 * --------------------------------------------------------------------------
 * Playback priority:
 *  1) Local MP3 at `assets/music/cant-stop-the-feeling.mp3` (if you place one)
 *  2) Official DreamWorks Trolls / Justin Timberlake YouTube IFrame Audio
 *     (automatically tries each official ID in order)
 *  3) Cheerful 113 BPM Web Audio dance-pop synth party groove fallback if offline
 *     or if a guest's browser/network blocks YouTube embeds
 */
const MUSIC_CONFIG = {
  localMp3Url: 'assets/music/cant-stop-the-feeling.mp3',
  youtubeVideoIds: ['9QZ0N5bWwV8', 'ru0K8uYEZWw'],
  volume: 55, // 0 to 100
};

const EVENT_INFO = {
  celebrant: 'Zakk Dracul Balen',
  age: 3,
  dateDisplay: 'January 30, 2027',
  timeDisplay: '9:30 A.M.',
  venue: 'Jollibee Bayani Road',
  mapsUrl: 'https://maps.app.goo.gl/9dciQDqSXgGb9wyJ6?g_st=ac',
  // January 30, 2027 at 9:30 A.M. Philippine Standard Time (UTC+8)
  targetISO: '2027-01-30T09:30:00+08:00',
};

(function initCarnivalInvitation() {
  'use strict';

  /* ========================================================================
     DOM REFERENCES
     ======================================================================== */
  const runway = document.getElementById('scrollRunway');
  const navSteps = Array.from(document.querySelectorAll('.nav-step'));
  const navProgressFill = document.getElementById('navProgressFill');
  const musicToggle = document.getElementById('musicToggle');
  const musicLabel = document.getElementById('musicLabel');
  const musicNudge = document.getElementById('musicNudge');
  const bgAudio = document.getElementById('bgAudio');
  const ytMusicHost = document.getElementById('ytMusicHost');

  // Scene 1
  const scene1 = document.getElementById('scene1');
  const s1BgWrap = document.getElementById('s1BgWrap');
  const s1Hero = document.getElementById('s1Hero');
  const s1ZakkWrap = document.getElementById('s1ZakkWrap');
  const s1Balloons = document.getElementById('s1Balloons');
  const scrollCue = document.getElementById('scrollCue');

  // Scene 2
  const scene2 = document.getElementById('scene2');
  const s2BgWrap = document.getElementById('s2BgWrap');
  const s2Accents = document.getElementById('s2Accents');
  const s2ZakkWrap = document.getElementById('s2ZakkWrap');
  const s2CardWrap = document.getElementById('s2CardWrap');
  const detailRows = [
    document.getElementById('detailRow1'),
    document.getElementById('detailRow2'),
    document.getElementById('detailRow3'),
    document.getElementById('detailFooter'),
  ];
  const marqueeBulbs = document.getElementById('marqueeBulbs');
  const countdownText = document.getElementById('countdownText');
  const addToCalendarBtn = document.getElementById('addToCalendarBtn');

  // Scene 3
  const scene3 = document.getElementById('scene3');
  const s3BgWrap = document.getElementById('s3BgWrap');
  const s3ZakkWrap = document.getElementById('s3ZakkWrap');
  const s3CardWrap = document.getElementById('s3CardWrap');
  const replayBtn = document.getElementById('replayBtn');

  // Curtains
  const curtainOverlay = document.getElementById('curtainOverlay');
  const curtainLeft = document.getElementById('curtainLeft');
  const curtainRight = document.getElementById('curtainRight');
  const curtainValance = document.getElementById('curtainValance');
  const curtainEmblem = document.getElementById('curtainEmblem');

  // Interactive Zakk Cutouts
  const zakkImages = Array.from(document.querySelectorAll('.zakk-interactive'));

  // RSVP Elements
  const rsvpForm = document.getElementById('rsvpForm');
  const rsvpFormView = document.getElementById('rsvpFormView');
  const rsvpSuccessView = document.getElementById('rsvpSuccessView');
  const guestNameInput = document.getElementById('guestName');
  const guestCountsRow = document.getElementById('guestCountsRow');
  const adultsInput = document.getElementById('adultsCount');
  const kidsInput = document.getElementById('kidsCount');
  const guestMessageInput = document.getElementById('guestMessage');
  const formError = document.getElementById('formError');
  const rsvpSubmitBtn = document.getElementById('rsvpSubmitBtn');
  const googleFormLink = document.getElementById('googleFormLink');
  const successTitle = document.getElementById('successTitle');
  const successSubtitle = document.getElementById('successSubtitle');
  const vipPassSummary = document.getElementById('vipPassSummary');
  const resetRsvpBtn = document.getElementById('resetRsvpBtn');

  // FX Canvas
  const canvas = document.getElementById('fxCanvas');
  const ctx = canvas.getContext('2d');

  /* ========================================================================
     MATH & EASING HELPERS
     ======================================================================== */
  const clamp = (val, min = 0, max = 1) => Math.max(min, Math.min(max, val));
  const lerp = (a, b, t) => a + (b - a) * t;
  const range = (p, start, end) => clamp((p - start) / (end - start), 0, 1);
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOutBack = (t) => {
    const c1 = 1.45;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };

  /* ========================================================================
     BACKGROUND MUSIC CONTROLLER (Local MP3 -> YouTube Trolls -> Synth Groove)
     ======================================================================== */
  let audioCtx = null;
  let musicPlaying = false;
  let userPausedMusic = false;
  let musicSourceMode = 'pending'; // 'mp3' | 'youtube' | 'synth' | 'pending'
  let mp3Available = null; // null = unchecked, true/false
  let ytPlayer = null;
  let ytReady = false;
  let ytScriptLoaded = false;
  let ytIdIndex = 0;
  let pendingPlayAfterYtReady = false;
  let synthTimer = null;
  let synthStep = 0;

  function ensureAudioCtx() {
    if (!audioCtx) {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioContextCtor) audioCtx = new AudioContextCtor();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  // Subtle celebratory sparkle chimes on Zakk tap & RSVP submit (when music is on)
  function playNotes(freqs, spacing = 0.08, duration = 0.28, gainPeak = 0.05) {
    if (!musicPlaying) return;
    const ac = ensureAudioCtx();
    if (!ac) return;
    const now = ac.currentTime;
    freqs.forEach((freq, i) => {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * spacing);
      gain.gain.setValueAtTime(0.0001, now + i * spacing);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + i * spacing + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * spacing + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now + i * spacing);
      osc.stop(now + i * spacing + duration + 0.02);
    });
  }

  function updateMusicUI(playing) {
    musicPlaying = playing;
    if (musicToggle) {
      musicToggle.setAttribute('aria-pressed', String(playing));
      musicToggle.classList.toggle('is-playing', playing);
    }
    if (musicLabel) {
      musicLabel.textContent = playing ? 'Playing' : 'Play Music';
    }
    if (musicNudge && (playing || userPausedMusic)) {
      musicNudge.classList.add('is-hidden');
    }
  }

  // Probe once whether optional local MP3 exists (works on GitHub Pages / localhost)
  async function checkLocalMp3() {
    if (mp3Available !== null) return mp3Available;
    if (window.location.protocol === 'file:') {
      mp3Available = false;
      return false;
    }
    try {
      const res = await fetch(MUSIC_CONFIG.localMp3Url, { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      mp3Available = res.ok && !contentType.includes('text/html');
    } catch (_) {
      mp3Available = false;
    }
    return mp3Available;
  }

  // Load Official YouTube IFrame Player API on demand
  function loadYouTubePlayer(autoplayOnReady) {
    pendingPlayAfterYtReady = autoplayOnReady;
    if (ytReady && ytPlayer) {
      if (autoplayOnReady) startYouTubePlayback();
      return;
    }
    if (ytScriptLoaded) return;
    ytScriptLoaded = true;

    const createPlayer = () => {
      if (!ytMusicHost || !window.YT || !window.YT.Player) return;
      const vid = MUSIC_CONFIG.youtubeVideoIds[ytIdIndex] || '9QZ0N5bWwV8';
      ytPlayer = new window.YT.Player(ytMusicHost, {
        width: '200',
        height: '200',
        videoId: vid,
        playerVars: {
          autoplay: 0,
          controls: 0,
          loop: 1,
          playlist: vid,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          origin: window.location.origin !== 'null' ? window.location.origin : undefined,
        },
        events: {
          onReady: (ev) => {
            ytReady = true;
            ev.target.setVolume(MUSIC_CONFIG.volume);
            if (pendingPlayAfterYtReady && !userPausedMusic) {
              startYouTubePlayback();
            }
          },
          onStateChange: (ev) => {
            if (window.YT && ev.data === window.YT.PlayerState.PLAYING) {
              musicSourceMode = 'youtube';
              stopSynthGroove();
              updateMusicUI(true);
            } else if (window.YT && ev.data === window.YT.PlayerState.ENDED) {
              ev.target.seekTo(0);
              ev.target.playVideo();
            }
          },
          onError: () => {
            // Try next official YouTube ID before falling back to upbeat Web Audio groove
            ytIdIndex += 1;
            if (ytIdIndex < MUSIC_CONFIG.youtubeVideoIds.length && ytPlayer) {
              const nextId = MUSIC_CONFIG.youtubeVideoIds[ytIdIndex];
              ytPlayer.loadPlaylist({ playlist: [nextId], index: 0 });
              if (!userPausedMusic && pendingPlayAfterYtReady) {
                ytPlayer.playVideo();
              }
            } else if (!userPausedMusic && pendingPlayAfterYtReady) {
              musicSourceMode = 'synth';
              startSynthGroove();
              updateMusicUI(true);
            }
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      createPlayer();
    } else {
      window.onYouTubeIframeAPIReady = createPlayer;
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => {
        if (!userPausedMusic && pendingPlayAfterYtReady) {
          musicSourceMode = 'synth';
          startSynthGroove();
          updateMusicUI(true);
        }
      };
      document.head.appendChild(tag);
    }
  }

  function startYouTubePlayback() {
    if (!ytPlayer || !ytReady) return;
    try {
      ytPlayer.unMute();
      ytPlayer.setVolume(MUSIC_CONFIG.volume);
      ytPlayer.playVideo();
      musicSourceMode = 'youtube';
      updateMusicUI(true);
    } catch (_) {
      musicSourceMode = 'synth';
      startSynthGroove();
      updateMusicUI(true);
    }
  }

  // Cheerful 113 BPM Disco-Pop Party Groove Fallback (only used if MP3 & YouTube unavailable)
  function startSynthGroove() {
    if (synthTimer) return;
    const ac = ensureAudioCtx();
    if (!ac) return;
    const stepMs = Math.round((60000 / 113) / 2); // Eighth-note pulse at 113 BPM
    // Upbeat sunny C - Am - F - G disco-pop chord & bouncy bass progression
    const chords = [
      [261.63, 329.63, 392.0],  // C
      [220.0, 261.63, 329.63],  // Am
      [174.61, 220.0, 261.63],  // F
      [196.0, 246.94, 293.66],  // G
    ];
    const bassRoots = [130.81, 110.0, 87.31, 98.0];

    const playStep = () => {
      if (!musicPlaying || musicSourceMode !== 'synth') return;
      const now = ac.currentTime;
      const bar = Math.floor(synthStep / 8) % 4;
      const beatInBar = synthStep % 8;

      // Bouncy funk bassline on 0, 2, 3, 5, 6
      if ([0, 2, 3, 5, 6].includes(beatInBar)) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        const freq = beatInBar === 6 ? bassRoots[bar] * 1.5 : bassRoots[bar];
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.09, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.22);
      }

      // Sunny offbeat pop-piano stabs on 0, 3, 6
      if ([0, 3, 6].includes(beatInBar)) {
        chords[bar].forEach((f) => {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f * 2, now);
          g.gain.setValueAtTime(0.0001, now);
          g.gain.exponentialRampToValueAtTime(0.028, now + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
          osc.connect(g);
          g.connect(ac.destination);
          osc.start(now);
          osc.stop(now + 0.26);
        });
      }

      // Crisp party handclap / snare pulse on beats 2 and 6
      if (beatInBar === 2 || beatInBar === 6) {
        const bufLen = Math.floor(ac.sampleRate * 0.06);
        const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
        const chData = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) {
          chData[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.28));
        }
        const noise = ac.createBufferSource();
        noise.buffer = buf;
        const filter = ac.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1800;
        const g = ac.createGain();
        g.gain.value = 0.045;
        noise.connect(filter);
        filter.connect(g);
        g.connect(ac.destination);
        noise.start(now);
      }

      synthStep++;
    };

    playStep();
    synthTimer = setInterval(playStep, stepMs);
  }

  function stopSynthGroove() {
    if (synthTimer) {
      clearInterval(synthTimer);
      synthTimer = null;
    }
  }

  async function startBackgroundMusic() {
    userPausedMusic = false;
    if (musicNudge) musicNudge.classList.add('is-hidden');

    // 1) Try local MP3 first if present
    const hasMp3 = await checkLocalMp3();
    if (hasMp3 && bgAudio) {
      try {
        bgAudio.volume = MUSIC_CONFIG.volume / 100;
        await bgAudio.play();
        musicSourceMode = 'mp3';
        updateMusicUI(true);
        return;
      } catch (_) {
        // Fall through to YouTube if browser blocked audio
      }
    }

    // 2) Official YouTube IFrame Player for Trolls "Can't Stop the Feeling!"
    if (ytReady && ytPlayer) {
      startYouTubePlayback();
    } else {
      updateMusicUI(true);
      loadYouTubePlayer(true);
      // Safety net: if YouTube takes >4s or is blocked silently, start synth groove until YT responds
      setTimeout(() => {
        if (musicPlaying && musicSourceMode === 'pending') {
          musicSourceMode = 'synth';
          startSynthGroove();
        }
      }, 4000);
    }
  }

  function pauseBackgroundMusic(byUser = true) {
    if (byUser) userPausedMusic = true;
    if (bgAudio && !bgAudio.paused) bgAudio.pause();
    if (ytPlayer && ytReady && typeof ytPlayer.pauseVideo === 'function') {
      try {
        ytPlayer.pauseVideo();
      } catch (_) {}
    }
    stopSynthGroove();
    updateMusicUI(false);
  }

  // Pre-warm YouTube player silently so first tap starts music immediately!
  checkLocalMp3().then((hasMp3) => {
    if (!hasMp3 && MUSIC_CONFIG.youtubeVideoIds.length > 0) {
      loadYouTubePlayer(false);
    }
  });

  if (musicToggle) {
    musicToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      if (musicPlaying) {
        pauseBackgroundMusic(true);
      } else {
        startBackgroundMusic();
      }
    });
  }

  if (musicNudge) {
    musicNudge.addEventListener('click', (e) => {
      e.stopPropagation();
      startBackgroundMusic();
    });
  }

  // Auto-start gently on first user click/tap anywhere if not yet started or paused
  let firstGestureHandled = false;
  function handleFirstGesture(ev) {
    if (firstGestureHandled) return;
    // Ignore if user specifically clicked the music toggle button itself
    if (musicToggle && musicToggle.contains(ev.target)) {
      firstGestureHandled = true;
      return;
    }
    firstGestureHandled = true;
    if (!musicPlaying && !userPausedMusic) {
      startBackgroundMusic();
    }
  }
  window.addEventListener('pointerdown', handleFirstGesture, { once: true, passive: true });

  // Respect mobile tab switching — pause when hidden, resume when returning
  let wasPlayingBeforeHide = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      wasPlayingBeforeHide = musicPlaying;
      if (musicPlaying) pauseBackgroundMusic(false);
    } else if (wasPlayingBeforeHide && !userPausedMusic) {
      startBackgroundMusic();
    }
  });

  /* ========================================================================
     MARQUEE PERIMETER BULBS GENERATOR
     ======================================================================== */
  function buildMarqueeBulbs() {
    if (!marqueeBulbs) return;
    marqueeBulbs.innerHTML = '';

    const frag = document.createDocumentFragment();
    const topCount = 14;
    const sideCount = 10;
    let idx = 0;

    const addBulb = (leftPct, topPct) => {
      const b = document.createElement('span');
      b.className = idx % 2 === 0 ? 'marquee-bulb' : 'marquee-bulb alt';
      b.style.left = `${leftPct}%`;
      b.style.top = `${topPct}%`;
      frag.appendChild(b);
      idx++;
    };

    for (let i = 0; i <= topCount; i++) addBulb((i / topCount) * 100, 0);
    for (let i = 1; i < sideCount; i++) addBulb(100, (i / sideCount) * 100);
    for (let i = topCount; i >= 0; i--) addBulb((i / topCount) * 100, 100);
    for (let i = sideCount - 1; i >= 1; i--) addBulb(0, (i / sideCount) * 100);

    marqueeBulbs.appendChild(frag);
  }
  buildMarqueeBulbs();

  /* ========================================================================
     LIVE COUNTDOWN TO JANUARY 30, 2027 · 9:30 A.M. PHT
     ======================================================================== */
  const targetTimeMs = new Date(EVENT_INFO.targetISO).getTime();

  function updateCountdown() {
    if (!countdownText) return;
    const diff = targetTimeMs - Date.now();
    if (diff <= 0) {
      countdownText.textContent = "🎉 It's Zakk's Carnival Party Day!";
      return;
    }
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);
    countdownText.textContent = `${days}d · ${hours}h · ${mins}m · ${secs}s until showtime!`;
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* ========================================================================
     ADD TO CALENDAR (.ics) GENERATOR
     ======================================================================== */
  if (addToCalendarBtn) {
    addToCalendarBtn.addEventListener('click', () => {
      const icsContent = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Zakk 3rd Birthday Carnival//EN',
        'BEGIN:VEVENT',
        'UID:zakk-3rd-birthday-20270130@carnival',
        'DTSTAMP:20270101T000000Z',
        'DTSTART:20270130T013000Z',
        'DTEND:20270130T043000Z',
        "SUMMARY:Zakk Dracul Balen's 3rd Birthday Carnival!",
        'LOCATION:Jollibee Bayani Road',
        `DESCRIPTION:Step right up! Join us for Zakk Dracul Balen's 3rd Birthday Carnival at Jollibee Bayani Road.\\nGoogle Maps: ${EVENT_INFO.mapsUrl}`,
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n');

      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Zakk-3rd-Birthday-Carnival.ics';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      playNotes([587.33, 739.99, 880], 0.06, 0.22, 0.045);
      spawnBurst(window.innerWidth * 0.65, window.innerHeight * 0.72, 24);
    });
  }

  /* ========================================================================
     INTERACTIVE CANVAS PARTICLES (Fairy Dust, Scroll-Reactive Confetti, Bursts)
     ======================================================================== */
  let cw = 0;
  let ch = 0;
  let dpr = 1;
  const ambientParticles = [];
  const burstParticles = [];
  const CONFETTI_COLORS = ['#ff4d6d', '#ffd166', '#38b6ff', '#4ade80', '#ff9f1c', '#f472b6', '#ffffff'];

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = window.innerWidth;
    ch = window.innerHeight;
    canvas.width = Math.floor(cw * dpr);
    canvas.height = Math.floor(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initAmbientParticles() {
    ambientParticles.length = 0;
    const count = window.innerWidth < 768 ? 38 : 64;
    for (let i = 0; i < count; i++) {
      const isConfetti = i % 3 === 0;
      ambientParticles.push({
        x: Math.random() * cw,
        y: Math.random() * ch,
        r: isConfetti ? 3.5 + Math.random() * 4 : 1.5 + Math.random() * 2.5,
        vy: isConfetti ? 0.35 + Math.random() * 0.65 : -(0.12 + Math.random() * 0.28),
        vx: (Math.random() - 0.5) * 0.45,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.07,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        type: isConfetti ? 'confetti' : 'sparkle',
        phase: Math.random() * Math.PI * 2,
        parallax: 0.4 + Math.random() * 1.4,
      });
    }
  }

  function spawnBurst(x, y, count = 34) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 2.6 + Math.random() * 6.8;
      burstParticles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2,
        size: 4 + Math.random() * 5,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        life: 1,
        decay: 0.012 + Math.random() * 0.014,
      });
    }
  }

  function renderParticles(p, scrollDelta, timeSec) {
    ctx.clearRect(0, 0, cw, ch);
    const confettiAlpha = p > 0.72 ? 0.85 : p < 0.25 ? 0.65 : 0.42;

    for (let i = 0; i < ambientParticles.length; i++) {
      const pt = ambientParticles[i];
      pt.x += pt.vx + Math.sin(timeSec * 1.4 + pt.phase) * 0.28;
      pt.y += pt.vy - scrollDelta * 900 * pt.parallax;
      pt.angle += pt.spin + scrollDelta * 18;

      if (pt.y > ch + 20) pt.y = -20;
      if (pt.y < -20) pt.y = ch + 20;
      if (pt.x > cw + 20) pt.x = -20;
      if (pt.x < -20) pt.x = cw + 20;

      if (pt.type === 'sparkle') {
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * 2.2 + pt.phase));
        ctx.save();
        ctx.globalAlpha = twinkle * 0.75;
        ctx.fillStyle = '#ffe994';
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = confettiAlpha;
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.angle);
        ctx.fillStyle = pt.color;
        ctx.fillRect(-pt.r, -pt.r * 0.55, pt.r * 2, pt.r * 1.1);
        ctx.restore();
      }
    }

    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const bp = burstParticles[i];
      bp.x += bp.vx;
      bp.y += bp.vy;
      bp.vy += 0.14;
      bp.vx *= 0.985;
      bp.rot += bp.vrot;
      bp.life -= bp.decay;

      if (bp.life <= 0) {
        burstParticles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = clamp(bp.life, 0, 1);
      ctx.translate(bp.x, bp.y);
      ctx.rotate(bp.rot);
      ctx.fillStyle = bp.color;
      ctx.fillRect(-bp.size * 0.6, -bp.size * 0.35, bp.size * 1.2, bp.size * 0.7);
      ctx.restore();
    }
  }

  resizeCanvas();
  initAmbientParticles();
  window.addEventListener('resize', () => {
    resizeCanvas();
    initAmbientParticles();
  });

  // Tap Zakk for a joyful hop + sparkle burst!
  zakkImages.forEach((img) => {
    img.addEventListener('click', (e) => {
      e.stopPropagation();
      img.classList.remove('is-popping');
      void img.offsetWidth;
      img.classList.add('is-popping');
      const rect = img.getBoundingClientRect();
      spawnBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.32, 26);
      playNotes([523.25, 659.25, 783.99], 0.055, 0.2, 0.045);
    });
  });

  /* ========================================================================
     BIDIRECTIONAL SCROLL-SCRUBBED MOTION ENGINE
     ======================================================================== */
  let targetP = 0;
  let currentP = 0;
  let prevP = 0;
  let autoScrollAnim = null;

  function getMaxScroll() {
    return Math.max(1, runway.offsetHeight - window.innerHeight);
  }

  function readScrollTarget() {
    targetP = clamp(window.scrollY / getMaxScroll(), 0, 1);
  }

  window.addEventListener('scroll', readScrollTarget, { passive: true });
  readScrollTarget();
  currentP = targetP;
  prevP = targetP;

  function scrollToProgress(destP, durationMs = 1050) {
    if (autoScrollAnim) cancelAnimationFrame(autoScrollAnim);

    const startY = window.scrollY;
    const endY = clamp(destP, 0, 1) * getMaxScroll();
    const diff = endY - startY;
    const startTime = performance.now();

    function step(now) {
      const t = clamp((now - startTime) / durationMs, 0, 1);
      const eased = easeInOutCubic(t);
      window.scrollTo(0, startY + diff * eased);
      if (t < 1) {
        autoScrollAnim = requestAnimationFrame(step);
      } else {
        autoScrollAnim = null;
      }
    }
    autoScrollAnim = requestAnimationFrame(step);
  }

  ['wheel', 'touchstart', 'keydown'].forEach((evt) => {
    window.addEventListener(
      evt,
      () => {
        if (autoScrollAnim) {
          cancelAnimationFrame(autoScrollAnim);
          autoScrollAnim = null;
        }
      },
      { passive: true }
    );
  });

  navSteps.forEach((btn) => {
    btn.addEventListener('click', () => {
      const dest = parseFloat(btn.dataset.target || '0');
      scrollToProgress(dest, 1100);
    });
  });

  if (scrollCue) {
    scrollCue.addEventListener('click', () => scrollToProgress(0.56, 1300));
  }

  if (replayBtn) {
    replayBtn.addEventListener('click', () => scrollToProgress(0.0, 1500));
  }

  function curtainBell(p, start, peak, end) {
    if (p <= start || p >= end) return 0;
    if (p <= peak) return easeInOutCubic(range(p, start, peak));
    return 1 - easeInOutCubic(range(p, peak, end));
  }

  function applySceneTransforms(p) {
    const isMobile = window.innerWidth < 768;

    /* NAV PROGRESS & ACTIVE CHAPTER */
    navProgressFill.style.width = `${(p * 100).toFixed(2)}%`;
    const newChapter = p < 0.30 ? 0 : p < 0.72 ? 1 : 2;
    navSteps.forEach((btn, idx) => {
      btn.classList.toggle('is-active', idx === newChapter);
    });

    /* SCENE 1: WELCOME AT THE CARNIVAL ENTRANCE (p: 0.00 -> 0.33) */
    const s1Visible = p < 0.35;
    scene1.style.visibility = s1Visible ? 'visible' : 'hidden';
    scene1.classList.toggle('is-interactive', p < 0.26);

    if (s1Visible) {
      const s1FadeOut = 1 - range(p, 0.26, 0.32);
      scene1.style.opacity = s1FadeOut.toFixed(4);

      const dollyT = easeInOutCubic(range(p, 0.0, 0.30));
      const s1Scale = lerp(1.0, 1.54, dollyT);
      const s1BgY = lerp(0, -3.5, dollyT);
      s1BgWrap.style.transform = `translate3d(0, ${s1BgY}%, 0) scale(${s1Scale.toFixed(4)})`;

      const balT = range(p, 0.0, 0.28);
      s1Balloons.style.transform = `translate3d(0, ${(-balT * 260).toFixed(1)}px, 0)`;

      const heroExit = easeInOutCubic(range(p, 0.06, 0.22));
      s1Hero.style.opacity = (1 - heroExit).toFixed(4);
      s1Hero.style.transform = `translate3d(-50%, ${(-heroExit * 84).toFixed(1)}px, 0) scale(${lerp(1, 0.88, heroExit).toFixed(4)})`;

      const zakkExit = easeInOutCubic(range(p, 0.09, 0.25));
      const zScale = lerp(1, 1.2, zakkExit);
      const zY = lerp(0, 95, zakkExit);
      s1ZakkWrap.style.opacity = (1 - zakkExit).toFixed(4);
      s1ZakkWrap.style.transform = `translate3d(-50%, ${zY.toFixed(1)}px, 0) scale(${zScale.toFixed(4)})`;

      const cueFade = 1 - range(p, 0.01, 0.06);
      scrollCue.style.opacity = cueFade.toFixed(4);
      scrollCue.style.pointerEvents = cueFade > 0.2 ? 'auto' : 'none';
    }

    /* SCENE 2: INSIDE THE BIG TOP — ANIMALS & PARTY DETAILS (p: 0.26 -> 0.76) */
    const s2Visible = p > 0.25 && p < 0.77;
    scene2.style.visibility = s2Visible ? 'visible' : 'hidden';
    scene2.classList.toggle('is-interactive', p > 0.34 && p < 0.70);

    if (s2Visible) {
      const s2In = range(p, 0.27, 0.33);
      const s2Out = 1 - range(p, 0.70, 0.76);
      scene2.style.opacity = Math.min(s2In, s2Out).toFixed(4);

      const panT = range(p, 0.28, 0.74);
      const s2Scale = 1.07 - Math.sin(panT * Math.PI) * 0.06;
      const s2Y = lerp(-1.2, 1.4, panT);
      s2BgWrap.style.transform = `translate3d(0, ${s2Y.toFixed(2)}%, 0) scale(${s2Scale.toFixed(4)})`;

      const tagIn = easeOutCubic(range(p, 0.34, 0.43));
      const tagOut = easeInOutCubic(range(p, 0.63, 0.69));
      const tagAlpha = clamp(tagIn - tagOut, 0, 1);
      s2Accents.style.opacity = tagAlpha.toFixed(4);
      s2Accents.style.transform = `translate3d(-50%, ${lerp(-28, 0, tagIn) - tagOut * 28}px, 0)`;

      const z2In = easeOutBack(range(p, 0.35, 0.46));
      const z2Out = easeInOutCubic(range(p, 0.63, 0.70));
      const z2X = lerp(isMobile ? -70 : -130, 0, z2In) - z2Out * (isMobile ? 70 : 120);
      const z2Y = lerp(45, 0, z2In) + z2Out * 45;
      const z2Scale = lerp(0.84, 1, clamp(z2In, 0, 1.06)) * lerp(1, 0.9, z2Out);
      const z2Alpha = clamp(range(p, 0.35, 0.42) * (1 - z2Out), 0, 1);
      s2ZakkWrap.style.opacity = z2Alpha.toFixed(4);
      s2ZakkWrap.style.transform = `translate3d(${z2X.toFixed(1)}px, ${z2Y.toFixed(1)}px, 0) scale(${z2Scale.toFixed(4)})`;

      const c2In = easeOutCubic(range(p, 0.37, 0.48));
      const c2Out = easeInOutCubic(range(p, 0.63, 0.70));
      const c2X = lerp(isMobile ? 0 : 110, 0, c2In) + c2Out * (isMobile ? 0 : 110);
      const c2Y = lerp(isMobile ? 55 : 26, 0, c2In) - c2Out * 40;
      const c2Scale = lerp(0.9, 1, c2In) * lerp(1, 0.92, c2Out);
      const c2Alpha = clamp(c2In * (1 - c2Out), 0, 1);
      s2CardWrap.style.opacity = c2Alpha.toFixed(4);
      s2CardWrap.style.transform = `translate3d(${c2X.toFixed(1)}px, ${c2Y.toFixed(1)}px, 0) scale(${c2Scale.toFixed(4)})`;

      detailRows.forEach((row, i) => {
        if (!row) return;
        const start = 0.39 + i * 0.020;
        const end = start + 0.055;
        const rt = easeOutCubic(range(p, start, end));
        row.style.opacity = rt.toFixed(4);
        row.style.transform = `translate3d(0, ${lerp(20, 0, rt).toFixed(1)}px, 0)`;
      });
    }

    /* SCENE 3: GRAND FINALE — THANK YOU BOW & RSVP (p: 0.70 -> 1.00) */
    const s3Visible = p > 0.69;
    scene3.style.visibility = s3Visible ? 'visible' : 'hidden';
    scene3.classList.toggle('is-interactive', p > 0.78);

    if (s3Visible) {
      const s3In = range(p, 0.70, 0.76);
      scene3.style.opacity = s3In.toFixed(4);

      const bgT = easeOutCubic(range(p, 0.71, 0.98));
      const s3Scale = lerp(1.16, 1.0, bgT);
      s3BgWrap.style.transform = `translate3d(0, ${lerp(2.5, 0, bgT).toFixed(2)}%, 0) scale(${s3Scale.toFixed(4)})`;

      const z3In = easeOutBack(range(p, 0.77, 0.89));
      const z3Alpha = range(p, 0.76, 0.84);
      const z3Y = lerp(isMobile ? 45 : 70, 0, z3In);
      const z3Rot = lerp(-3.5, 0, clamp(z3In, 0, 1));
      s3ZakkWrap.style.opacity = z3Alpha.toFixed(4);
      s3ZakkWrap.style.transform = `translate3d(0, ${z3Y.toFixed(1)}px, 0) rotate(${z3Rot.toFixed(2)}deg)`;

      const c3In = easeOutCubic(range(p, 0.80, 0.92));
      const c3Y = lerp(75, 0, c3In);
      const c3Scale = lerp(0.92, 1, c3In);
      s3CardWrap.style.opacity = c3In.toFixed(4);
      s3CardWrap.style.transform = `translate3d(0, ${c3Y.toFixed(1)}px, 0) scale(${c3Scale.toFixed(4)})`;
    }

    /* BIDIRECTIONAL VELVET CARNIVAL CURTAINS */
    const t1Curtain = curtainBell(p, 0.19, 0.295, 0.41);
    const t2Curtain = curtainBell(p, 0.64, 0.73, 0.84);
    const curtainAmt = Math.max(t1Curtain, t2Curtain);

    if (curtainAmt > 0.002) {
      curtainOverlay.style.visibility = 'visible';
      const leftX = lerp(-104, 0, curtainAmt);
      const rightX = lerp(104, 0, curtainAmt);
      const valY = lerp(-105, 0, clamp(curtainAmt * 1.45, 0, 1));

      curtainLeft.style.transform = `translate3d(${leftX.toFixed(2)}%, 0, 0)`;
      curtainRight.style.transform = `translate3d(${rightX.toFixed(2)}%, 0, 0)`;
      curtainValance.style.transform = `translate3d(0, ${valY.toFixed(2)}%, 0)`;

      const embT = easeOutBack(range(curtainAmt, 0.55, 0.98));
      const embAlpha = range(curtainAmt, 0.55, 0.86);
      curtainEmblem.style.opacity = embAlpha.toFixed(4);
      curtainEmblem.style.transform = `translate3d(-50%, -50%, 0) scale(${lerp(0.55, 1.0, embT).toFixed(4)}) rotate(${lerp(-14, 0, clamp(embT, 0, 1)).toFixed(1)}deg)`;
    } else {
      curtainOverlay.style.visibility = 'hidden';
    }
  }

  /* ========================================================================
     MAIN 60FPS ANIMATION LOOP
     ======================================================================== */
  let lastSceneCelebrated = false;

  function tick(nowMs) {
    const diff = targetP - currentP;
    if (Math.abs(diff) > 0.00015) {
      currentP += diff * 0.16;
    } else {
      currentP = targetP;
    }

    const scrollDelta = currentP - prevP;
    prevP = currentP;

    if (currentP > 0.91 && !lastSceneCelebrated) {
      lastSceneCelebrated = true;
      spawnBurst(cw * 0.25, ch * 0.35, 22);
      spawnBurst(cw * 0.75, ch * 0.32, 22);
    } else if (currentP < 0.72) {
      lastSceneCelebrated = false;
    }

    applySceneTransforms(currentP);
    renderParticles(currentP, scrollDelta, nowMs * 0.001);

    requestAnimationFrame(tick);
  }

  applySceneTransforms(currentP);
  requestAnimationFrame(tick);

  /* ========================================================================
     INTERACTIVE RSVP FORM LOGIC (Auto-Updates Google Sheets!)
     ======================================================================== */
  if (RSVP_CONFIG.googleFormUrl && googleFormLink) {
    googleFormLink.href = RSVP_CONFIG.googleFormUrl;
    googleFormLink.hidden = false;
  }

  const attendRadios = Array.from(document.querySelectorAll('input[name="attendance"]'));
  function syncGuestCountsVisibility() {
    const selected = attendRadios.find((r) => r.checked);
    const isAttending = selected ? selected.value.startsWith('Yes') : true;
    guestCountsRow.classList.toggle('is-hidden', !isAttending);
  }
  attendRadios.forEach((r) => r.addEventListener('change', syncGuestCountsVisibility));
  syncGuestCountsVisibility();

  document.querySelectorAll('.step-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.step === 'adults' ? adultsInput : kidsInput;
      const dir = parseInt(btn.dataset.dir || '0', 10);
      const min = parseInt(target.min || '0', 10);
      const max = parseInt(target.max || '15', 10);
      const next = clamp((parseInt(target.value || '0', 10) || 0) + dir, min, max);
      target.value = String(next);
      playNotes([dir > 0 ? 698.46 : 523.25], 0.04, 0.14, 0.035);
    });
  });

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function showSuccessPass(data, deliveryNote) {
    successTitle.textContent = data.isAttending
      ? "Yay! You're on the Guest List!"
      : 'Thank You for Sending Love!';
    successSubtitle.textContent = deliveryNote;

    const rows = [
      `<div><strong>Guest:</strong> ${escapeHtml(data.name)}</div>`,
      `<div><strong>Response:</strong> ${escapeHtml(data.attendance)}</div>`,
    ];
    if (data.isAttending) {
      rows.push(`<div><strong>Party Size:</strong> ${data.adults} Adult(s) &amp; ${data.kids} Kid(s)</div>`);
    }
    if (data.message) {
      rows.push(`<div><strong>Wish for Zakk:</strong> &ldquo;${escapeHtml(data.message)}&rdquo;</div>`);
    }
    vipPassSummary.innerHTML = rows.join('');

    rsvpFormView.hidden = true;
    rsvpSuccessView.hidden = false;

    spawnBurst(cw * 0.3, ch * 0.45, 45);
    spawnBurst(cw * 0.7, ch * 0.45, 45);
    playNotes([523.25, 659.25, 783.99, 1046.5], 0.075, 0.32, 0.06);
  }

  rsvpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError.textContent = '';

    const name = guestNameInput.value.trim();
    if (!name) {
      formError.textContent = 'Please enter your name or family name so Zakk knows who is coming!';
      guestNameInput.focus();
      return;
    }

    const selected = attendRadios.find((r) => r.checked);
    const attendance = selected ? selected.value : "Yes, we'll be there!";
    const isAttending = attendance.startsWith('Yes');
    const adults = isAttending ? parseInt(adultsInput.value || '0', 10) : 0;
    const kids = isAttending ? parseInt(kidsInput.value || '0', 10) : 0;
    const message = guestMessageInput.value.trim();

    if (isAttending && adults + kids < 1) {
      formError.textContent = 'Please include at least 1 adult or kid guest.';
      return;
    }

    const payload = { name, attendance, isAttending, adults, kids, message };
    rsvpSubmitBtn.disabled = true;
    const origBtnHtml = rsvpSubmitBtn.innerHTML;
    rsvpSubmitBtn.innerHTML = '<span class="btn-text">✨ Saving to Guest List...</span>';

    try {
      if (RSVP_CONFIG.mode === 'google_script' && RSVP_CONFIG.googleScriptUrl) {
        const res = await fetch(RSVP_CONFIG.googleScriptUrl, {
          method: 'POST',
          redirect: 'follow',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload),
        });
        let result = { ok: true };
        try {
          result = await res.json();
        } catch (_) {
          if (!res.ok && res.type !== 'opaque') {
            throw new Error('Could not record RSVP.');
          }
        }
        if (result && result.ok === false) {
          throw new Error(result.error || 'Could not record RSVP.');
        }
        showSuccessPass(
          payload,
          payload.isAttending
            ? "Your RSVP is confirmed! See you at Jollibee Bayani Road on Jan 30, 2027 at 9:30 A.M.!"
            : "Thank you for letting us know and sending warm wishes for Zakk's 3rd birthday!"
        );
      } else if (RSVP_CONFIG.mode === 'web3forms' && RSVP_CONFIG.web3formsKey) {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: RSVP_CONFIG.web3formsKey,
            subject: `🎪 Zakk's 3rd Birthday RSVP — ${name} (${attendance})`,
            from_name: name,
            ...payload,
          }),
        });
        if (!res.ok) throw new Error('Web3Forms rejected the request.');
        showSuccessPass(payload, "Your RSVP has been sent straight to Zakk's parents! See you at Jollibee Bayani Road!");
      } else if (RSVP_CONFIG.mode === 'formspree' && RSVP_CONFIG.formspreeUrl) {
        const res = await fetch(RSVP_CONFIG.formspreeUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Formspree rejected the request.');
        showSuccessPass(payload, "Your RSVP has been delivered! See you at Zakk's 3rd Birthday Carnival!");
      } else {
        showSuccessPass(
          payload,
          payload.isAttending
            ? "See you at Jollibee Bayani Road on January 30, 2027 at 9:30 A.M.!"
            : "Thank you for sending your warm wishes for Zakk's 3rd birthday!"
        );
      }
    } catch (err) {
      formError.textContent = 'Could not save right now — please check your internet connection and tap Confirm again.';
    } finally {
      rsvpSubmitBtn.disabled = false;
      rsvpSubmitBtn.innerHTML = origBtnHtml;
    }
  });

  if (resetRsvpBtn) {
    resetRsvpBtn.addEventListener('click', () => {
      rsvpSuccessView.hidden = true;
      rsvpFormView.hidden = false;
      rsvpForm.reset();
      adultsInput.value = '2';
      kidsInput.value = '1';
      syncGuestCountsVisibility();
    });
  }
})();
