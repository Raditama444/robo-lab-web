(function () {
  const N = 1, E = 2, S = 4, W = 8;
  const BASE_MASK = {
    I: N | S,
    L: N | E,
    T: N | E | W,
    X: N | E | S | W,
    E: N
  };

  function rotateMask(type, rot) {
    const base = BASE_MASK[type] || 0;
    let m = 0;
    for (let i = 0; i < 4; i++) {
      if (base & (1 << i)) m |= 1 << ((i + rot) % 4);
    }
    return m;
  }

  // Verified solvable village grid levels
  const LD_LEVELS = [
    {
      name: 'Level 1 · Dusun Terang (5×5)',
      size: 5,
      grid: [
        [{ t: 'E', role: 'source', r: 1 }, { t: 'I', r: 0 }, { t: 'T', r: 0 }, { t: 'I', r: 0 }, { t: 'E', role: 'house', r: 0 }],
        [{ t: '.' }, { t: '.' }, { t: 'I', r: 1 }, { t: '.' }, { t: '.' }],
        [{ t: '.' }, { t: 'L', r: 2 }, { t: 'T', r: 2 }, { t: 'L', r: 0 }, { t: '.' }],
        [{ t: '.' }, { t: 'I', r: 1 }, { t: '.' }, { t: 'L', r: 1 }, { t: 'L', r: 3 }],
        [{ t: '.' }, { t: 'E', role: 'house', r: 2 }, { t: '.' }, { t: '.' }, { t: 'E', role: 'house', r: 1 }]
      ]
    },
    {
      name: 'Level 2 · Desa Mandiri (5×5)',
      size: 5,
      grid: [
        [{ t: '.' }, { t: 'L', r: 2 }, { t: 'I', r: 0 }, { t: 'E', role: 'house', r: 1 }, { t: '.' }],
        [{ t: '.' }, { t: 'I', r: 1 }, { t: '.' }, { t: 'L', r: 3 }, { t: 'E', role: 'house', r: 0 }],
        [{ t: 'E', role: 'source', r: 1 }, { t: 'X', r: 0 }, { t: 'I', r: 0 }, { t: 'T', r: 1 }, { t: '.' }],
        [{ t: '.' }, { t: 'I', r: 1 }, { t: '.' }, { t: 'L', r: 2 }, { t: 'E', role: 'house', r: 1 }],
        [{ t: '.' }, { t: 'L', r: 1 }, { t: 'E', role: 'house', r: 0 }, { t: '.' }, { t: '.' }]
      ]
    },
    {
      name: 'Level 3 · Smart Village IoT (6×6)',
      size: 6,
      grid: [
        [{ t: 'E', role: 'source', r: 1 }, { t: 'T', r: 0 }, { t: 'I', r: 0 }, { t: 'T', r: 3 }, { t: 'I', r: 0 }, { t: 'E', role: 'house', r: 1 }],
        [{ t: '.' }, { t: 'I', r: 1 }, { t: '.' }, { t: 'I', r: 1 }, { t: '.' }, { t: '.' }],
        [{ t: '.' }, { t: 'L', r: 2 }, { t: 'T', r: 0 }, { t: 'X', r: 0 }, { t: 'L', r: 3 }, { t: '.' }],
        [{ t: '.' }, { t: 'L', r: 3 }, { t: 'L', r: 0 }, { t: 'I', r: 1 }, { t: 'L', r: 2 }, { t: 'E', role: 'house', r: 0 }],
        [{ t: '.' }, { t: 'E', role: 'house', r: 2 }, { t: '.' }, { t: 'T', r: 2 }, { t: 'L', r: 0 }, { t: '.' }],
        [{ t: '.' }, { t: 'E', role: 'house', r: 3 }, { t: 'I', r: 0 }, { t: 'L', r: 1 }, { t: 'L', r: 3 }, { t: 'E', role: 'house', r: 0 }]
      ]
    }
  ];

  // Elements IoT crafting definitions
  const ELEMENTS = {
    power:   { id: 'power',   icon: '⚡', name: 'Listrik 5V',      desc: 'Sumber tegangan utama rangkaian IoT.' },
    mcu:     { id: 'mcu',     icon: '🧠', name: 'Mikrokontroler',  desc: 'Otak pemroses logika digital dan analog.' },
    sensor:  { id: 'sensor',  icon: '📡', name: 'Sensor Dasar',    desc: 'Mengubah besaran fisik menjadi sinyal listrik.' },
    wifi:    { id: 'wifi',    icon: '🌐', name: 'Modul Wi-Fi',     desc: 'Koneksi jaringan nirkabel ke internet/cloud.' },
    battery: { id: 'battery', icon: '🔋', name: 'Baterai Li-Ion',  desc: 'Penyimpan daya portabel untuk node IoT.' },
    led:     { id: 'led',     icon: '💡', name: 'Dioda LED',       desc: 'Indikator cahaya digital berdaya rendah.' },
    uno:     { id: 'uno',     icon: '🟦', name: 'Arduino Uno',     desc: 'Board mikrokontroler populer dengan pin 5V.' },
    esp32:   { id: 'esp32',   icon: '📶', name: 'ESP32 Wi-Fi',     desc: 'Mikrokontroler bertenaga dengan Wi-Fi & BLE.' },
    dht11:   { id: 'dht11',   icon: '🌡️', name: 'Sensor DHT11',    desc: 'Mengukur suhu dan kelembapan udara.' },
    sonar:   { id: 'sonar',   icon: '🦇', name: 'HC-SR04 Sonar',   desc: 'Sensor ultrasonik pengukur jarak pantul.' },
    servo:   { id: 'servo',   icon: '⚙️', name: 'Motor Servo',     desc: 'Aktuator sudut presisi 0°–180° via PWM.' },
    relay:   { id: 'relay',   icon: '🔌', name: 'Modul Relay',     desc: 'Saklar elektromagnetik pemutus arus beban.' },
    traffic: { id: 'traffic', icon: '🚦', name: 'Lampu Lalu Lintas', desc: 'Simulasi pengendali LED hijau-kuning-merah.' },
    weather: { id: 'weather', icon: '🌤️', name: 'Stasiun Cuaca IoT', desc: 'Pantau suhu ruangan real-time lewat internet.' },
    smarthome: { id: 'smarthome', icon: '🏠', name: 'Smart Home IoT', desc: 'Kontrol lampu dan peralatan rumah jarak jauh.' },
    radar:   { id: 'radar',   icon: '🛸', name: 'Radar Parkir 3D', desc: 'Sistem peringatan jarak otomatis berbasis sonar.' },
    robot:   { id: 'robot',   icon: '🤖', name: 'Robot Pintar',    desc: 'Robot otonom penghindar rintangan otomatis.' },
    smartcity: { id: 'smartcity', icon: '🌆', name: 'Smart City Hub', desc: 'Ekosistem kota cerdas terintegrasi penuh!' }
  };

  const RECIPES = [
    ['power', 'power', 'battery'],
    ['power', 'wifi', 'led'],
    ['power', 'mcu', 'uno'],
    ['mcu', 'wifi', 'esp32'],
    ['power', 'sensor', 'dht11'],
    ['sensor', 'wifi', 'sonar'],
    ['power', 'battery', 'servo'],
    ['mcu', 'battery', 'relay'],
    ['uno', 'led', 'traffic'],
    ['esp32', 'dht11', 'weather'],
    ['esp32', 'relay', 'smarthome'],
    ['uno', 'sonar', 'radar'],
    ['radar', 'servo', 'robot'],
    ['weather', 'smarthome', 'smartcity']
  ];

  // State
  let activeGame = 'lentera';
  let ldLvlIdx = 0;
  let ldMoves = 0;
  let ldState = [];

  const STARTER_IDS = ['power', 'mcu', 'sensor', 'wifi'];
  let discovered = new Set(STARTER_IDS);
  try {
    const savedEl = JSON.parse(localStorage.getItem('robolab_elements_iot') || '[]');
    if (Array.isArray(savedEl)) {
      savedEl.forEach((id) => { if (ELEMENTS[id]) discovered.add(id); });
    }
  } catch (e) {}

  let slotA = null;
  let slotB = null;
  let lastCraftMsg = 'Pilih 2 elemen dari inventori di bawah untuk dirakit menjadi perangkat IoT baru!';
  let lastCraftOk = false;
  let newlyFoundId = null;

  function loadLevel(idx) {
    ldLvlIdx = idx;
    ldMoves = 0;
    const lvl = LD_LEVELS[idx];
    ldState = lvl.grid.map((row) => row.map((c) => ({ ...c })));
  }
  loadLevel(0);

  function computePower() {
    const size = LD_LEVELS[ldLvlIdx].size;
    const powered = Array.from({ length: size }, () => Array(size).fill(false));
    const queue = [];

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (ldState[r][c].role === 'source') {
          powered[r][c] = true;
          queue.push([r, c]);
        }
      }
    }

    const dirs = [
      { dr: -1, dc: 0, out: N, opp: S },
      { dr: 0, dc: 1, out: E, opp: W },
      { dr: 1, dc: 0, out: S, opp: N },
      { dr: 0, dc: -1, out: W, opp: E }
    ];

    while (queue.length) {
      const [r, c] = queue.shift();
      const cell = ldState[r][c];
      if (cell.t === '.') continue;
      const mask = rotateMask(cell.t, cell.r);
      for (const d of dirs) {
        if (!(mask & d.out)) continue;
        const nr = r + d.dr;
        const nc = c + d.dc;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size || powered[nr][nc]) continue;
        const nextCell = ldState[nr][nc];
        if (nextCell.t === '.') continue;
        const nextMask = rotateMask(nextCell.t, nextCell.r);
        if (nextMask & d.opp) {
          powered[nr][nc] = true;
          queue.push([nr, nc]);
        }
      }
    }
    return powered;
  }

  function pipeSvg(type, rot, isPowered) {
    const mask = rotateMask(type, rot);
    const stroke = isPowered ? '#facc15' : '#475569';
    const glow = isPowered ? 'stroke-opacity="0.45"' : 'stroke-opacity="0"';
    let lines = '';
    if (mask & N) lines += `<line x1="50" y1="50" x2="50" y2="0"/>`;
    if (mask & E) lines += `<line x1="50" y1="50" x2="100" y2="50"/>`;
    if (mask & S) lines += `<line x1="50" y1="50" x2="50" y2="100"/>`;
    if (mask & W) lines += `<line x1="50" y1="50" x2="0" y2="50"/>`;

    return `
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <g stroke="#facc15" stroke-width="26" stroke-linecap="round" ${glow}>${lines}</g>
        <g stroke="${stroke}" stroke-width="14" stroke-linecap="round">${lines}</g>
        <circle cx="50" cy="50" r="10" fill="${stroke}"/>
      </svg>
    `;
  }

  let ldLaunched = false;
  let aetheriaLaunched = false;
  let iotCarLaunched = false;

  function getLenteraUrl() {
    if (location.protocol.startsWith('http')) {
      return '/games/lentera-desa/index.html';
    }
    return 'http://127.0.0.1:4173/games/lentera-desa/index.html';
  }

  function getAetheriaUrl() {
    if (location.protocol.startsWith('http')) {
      return '/games/aetheria/index.html';
    }
    return 'http://127.0.0.1:4173/games/aetheria/index.html';
  }

  function getIoTCarUrl() {
    if (location.protocol.startsWith('http')) {
      return '/games/iot-car.html';
    }
    return 'games/iot-car.html';
  }

  function renderEmbeddedGame(arena, cfg) {
    const launched = cfg.isLaunched();
    arena.innerHTML = `
      <div class="arena-head">
        <h2>${cfg.title}</h2>
        <div class="arena-stats">
          <span class="stat-pill">${cfg.badge}</span>
          ${launched ? `<button type="button" class="g-btn" id="${cfg.id}ReloadBtn">↺ Muat Ulang</button>` : ''}
          <button type="button" class="g-btn" id="${cfg.id}FullBtn">⛶ Layar Penuh</button>
          <a class="g-btn" href="${cfg.url}" target="_blank" rel="noopener" style="text-decoration:none;">↗ Tab Baru</a>
        </div>
      </div>

      <div class="ld-stage" id="${cfg.id}Stage">
        ${launched ? `
          <iframe class="ld-iframe" id="${cfg.id}Iframe" src="${cfg.url}" title="${cfg.iframeTitle}" allow="fullscreen; autoplay" allowfullscreen></iframe>
        ` : `
          <div class="ld-splash">
            <div style="font-size:3rem;line-height:1;">${cfg.splashIcon}</div>
            <h3>${cfg.splashTitle}</h3>
            <p>${cfg.splashDesc}</p>
            <button type="button" class="ld-launch-btn" id="${cfg.id}StartBtn">${cfg.launchLabel}</button>
            <span style="font-size:12px;color:#8eb5db;">${cfg.splashNote}</span>
          </div>
        `}
      </div>

      <div class="ld-controls-bar">
        ${cfg.controls.map((c) => `<span class="ld-key">${c}</span>`).join('')}
      </div>
    `;

    const startBtn = arena.querySelector(`#${cfg.id}StartBtn`);
    if (startBtn) {
      startBtn.addEventListener('click', () => {
        cfg.setLaunched(true);
        renderEmbeddedGame(arena, cfg);
      });
    }

    const reloadBtn = arena.querySelector(`#${cfg.id}ReloadBtn`);
    if (reloadBtn) {
      reloadBtn.addEventListener('click', () => {
        const ifr = arena.querySelector(`#${cfg.id}Iframe`);
        if (ifr) ifr.src = cfg.url;
      });
    }

    const fullBtn = arena.querySelector(`#${cfg.id}FullBtn`);
    if (fullBtn) {
      fullBtn.addEventListener('click', () => {
        if (!cfg.isLaunched()) {
          cfg.setLaunched(true);
          renderEmbeddedGame(arena, cfg);
        }
        const target = arena.querySelector(`#${cfg.id}Stage`);
        if (target && target.requestFullscreen) {
          target.requestFullscreen().catch(() => {});
        }
      });
    }
  }

  function renderLenteraDesa(arena) {
    renderEmbeddedGame(arena, {
      id: 'ld',
      title: '🏮 Games 1 · Lentera Desa (3D Horor IoT)',
      badge: '🎮 Three.js 3D · 64 Soal IoT',
      url: getLenteraUrl(),
      iframeTitle: 'Lentera Desa — Kuis Horor 3D IoT',
      splashIcon: '🏮',
      splashTitle: 'Lentera Desa: Kuis Horor 3D IoT',
      splashDesc: 'Jelajahi 20 bangunan desa gelap dengan lentera, jawab <b>64 soal IoT</b> untuk mengusir 3 tipe hantu &amp; Ratu Kuntilanak, dan jaga api lentera tetap menyala! Mendukung PC &amp; HP.',
      launchLabel: '▶ Mulai Game 3D Lentera Desa',
      splashNote: 'Versi Three.js WebGL ringan (non-Unity, cepat dimuat di HP &amp; PC).',
      controls: [
        '<b>WASD / Panah / Joystick</b> Berjalan (<b>Shift</b> Lari)',
        '<b>Mouse / Seret Layar</b> Kamera 360°',
        '<b>E / Aksi</b> Lawan Hantu / Meja / Lampu',
        '<b>F / Korek</b> Nyalakan Korek Api',
        '<b>1–4</b> Pilih Jawaban Kuis IoT',
        '<b>M</b> Mute Suara'
      ],
      isLaunched: () => ldLaunched,
      setLaunched: (v) => { ldLaunched = v; }
    });
  }

  function renderAetheria(arena) {
    renderEmbeddedGame(arena, {
      id: 'aetheria',
      title: '🕯️ Games 2 · Aetheria (Kuis Horror 3D IoT)',
      badge: '🗺️ Three.js 3D · 3 Map Open World IoT',
      url: getAetheriaUrl(),
      iframeTitle: 'Aetheria: Malam Terkutuk IoT — Kuis Horror 3D Open World',
      splashIcon: '🕯️',
      splashTitle: 'Aetheria: Kuis Horror 3D IoT',
      splashDesc: 'Jelajahi 3 map open-world 3D (<b>Map Desa</b>, <b>Map Perkotaan</b>, &amp; <b>Map Gedung Sekolah</b>), temukan titik soal IoT di radar mini, dan hindari Hantu Pemburu!',
      launchLabel: '▶ Mulai Game 3D Aetheria',
      splashNote: 'Dimuat langsung dari server lokal dan mendukung layar penuh.',
      controls: [
        '<b>WASD / Panah</b> Berjalan',
        '<b>Mouse / Drag</b> Kamera 360°',
        '<b>Shift</b> Lari',
        '<b>E</b> Kerjakan Soal / Periksa Meja',
        '<b>F</b> Korek Api',
        '<b>1–4 / Esc</b> Jawab Soal / Kabur'
      ],
      isLaunched: () => aetheriaLaunched,
      setLaunched: (v) => { aetheriaLaunched = v; }
    });
  }

  function renderIoTCar(arena) {
    renderEmbeddedGame(arena, {
      id: 'iotCar',
      title: '🏎️ Games 3 · IoT Car (IoT Turbo Race)',
      badge: '🏁 Three.js 3D · 5 Sirkuit & Kuis IoT',
      url: getIoTCarUrl(),
      iframeTitle: 'IoT TURBO RACE — Game Balapan 3D Edukatif SMK SIJA',
      splashIcon: '🏎️',
      splashTitle: 'IoT TURBO RACE — Balapan 3D Edukatif',
      splashDesc: 'Balapan 3D otomatis di <b>5 sirkuit IoT</b> (Smart City, Grand Prix, Alpine Rally, Desert Canyon, &amp; Cyber Arena). Jawab kuis IoT cepat untuk mengaktifkan <b>Turbo Boost</b> dan menyalip Bot Alpha &amp; Bot Beta!',
      launchLabel: '▶ Mulai Game 3D IoT Car',
      splashNote: 'Mendukung layar penuh, Learning Center, audio sintetis, dan penyimpanan progres bintang.',
      controls: [
        '<b>A–D / 1–4</b> Pilih Jawaban Kuis IoT',
        '<b>P / Esc</b> Pause Balapan',
        '<b>Klik</b> Pilih Sirkuit, Learning Center &amp; Pengaturan Audio'
      ],
      isLaunched: () => iotCarLaunched,
      setLaunched: (v) => { iotCarLaunched = v; }
    });
  }

  function selectGame(gameId) {
    activeGame = gameId;
    document.querySelectorAll('.game-card[data-game]').forEach((card) => {
      card.classList.toggle('active', card.dataset.game === gameId);
    });
    const arena = document.getElementById('gameArena');
    if (!arena) return;
    if (gameId === 'lentera') renderLenteraDesa(arena);
    else if (gameId === 'aetheria') renderAetheria(arena);
    else renderIoTCar(arena);
  }

  function initGames() {
    const hub = document.getElementById('gamesHub');
    if (!hub) return;
    hub.querySelectorAll('.game-card[data-game]').forEach((card) => {
      card.addEventListener('click', () => selectGame(card.dataset.game));
    });
    selectGame(activeGame);
  }

  window.initRoboGames = initGames;
  initGames();
})();
