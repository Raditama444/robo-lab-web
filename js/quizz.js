/* ROBO LAB — Quizz Terpadu: Tebak Soal, Tebak Resistor, Tebak Pinout IoT, Hitung Hukum Ohm */
'use strict';

(function initTheme() {
  const root = document.documentElement;
  const btn = document.getElementById('themeToggle');
  function applyTheme(t) {
    if (t === 'dark') {
      root.setAttribute('data-theme', 'dark');
      btn.textContent = '☀️ Tema Terang';
    } else {
      root.setAttribute('data-theme', 'light');
      btn.textContent = '🌙 Tema Gelap';
    }
  }
  let saved = 'light';
  try {
    saved = localStorage.getItem('robolab_theme') ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  } catch (e) {}
  applyTheme(saved);
  btn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('robolab_theme', next); } catch (e) {}
    applyTheme(next);
  });
})();

const MODES = {
  soal: ['tabSoal', 'panelSoal'],
  res: ['tabRes', 'panelRes'],
  pin: ['tabPin', 'panelPin'],
  ohm: ['tabOhm', 'panelOhm']
};

function switchMode(m) {
  Object.keys(MODES).forEach((k) => {
    const [tabId, panelId] = MODES[k];
    document.getElementById(tabId).classList.toggle('active', k === m);
    document.getElementById(panelId).style.display = k === m ? 'block' : 'none';
  });
}

// ---- MODE 1: TEBAK SOAL ----
const QUESTIONS = [
  {
    q: 'Pada breadboard, 5 lubang di dalam satu kolom area tengah (a–e atau f–j) terhubung secara...',
    opts: ['Vertikal per kolom', 'Horizontal seluruh panjang board', 'Diagonal antar rel daya', 'Tidak terhubung sama sekali'],
    ans: 0,
    exp: 'Lubang a–e dan f–j terhubung secara vertikal per kolom, dipisahkan oleh celah tengah.'
  },
  {
    q: 'Mengapa LED wajib dipasang seri dengan resistor saat dihubungkan ke pin digital Arduino 5V?',
    opts: ['Agar warna LED berubah otomatis', 'Untuk membatasi arus agar LED tidak terbakar', 'Supaya LED bisa membaca suhu', 'Agar tegangan naik menjadi 12V'],
    ans: 1,
    exp: 'Sesuai Hukum Ohm (V = I × R), resistor membatasi arus agar tetap aman (~10–20 mA) bagi LED dan pin MCU.'
  },
  {
    q: 'Fungsi Arduino manakah yang digunakan untuk menghasilkan sinyal PWM (0–255)?',
    opts: ['digitalRead()', 'analogRead()', 'analogWrite()', 'Serial.begin()'],
    ans: 2,
    exp: 'analogWrite(pin, nilai) menghasilkan gelombang PWM dengan duty cycle 0 hingga 255.'
  },
  {
    q: 'Berapa rentang nilai yang dihasilkan fungsi analogRead(A0) pada Arduino Uno (ADC 10-bit)?',
    opts: ['0 hingga 255', '0 hingga 1023', '0 hingga 180', '0 hingga 500'],
    ans: 1,
    exp: 'ADC 10-bit pada Arduino Uno memetakan tegangan 0–5V ke angka 0–1023.'
  },
  {
    q: 'Pin apa pada Arduino Uno yang berfungsi sebagai jalur data SDA dan clock SCL untuk LCD/OLED I2C?',
    opts: ['D2 dan D3', 'D9 dan D10', 'A4 (SDA) dan A5 (SCL)', 'A0 dan A1'],
    ans: 2,
    exp: 'Pada Arduino Uno R3, bus I2C berada di pin A4 (SDA) dan A5 (SCL).'
  },
  {
    q: 'Pada sensor ultrasonik HC-SR04, pin TRIG dan ECHO berturut-turut berfungsi untuk...',
    opts: ['Daya 5V dan Ground', 'Memancarkan pulsa suara dan menerima pantulan', 'Membaca suhu dan kelembapan', 'Mengatur sudut servo'],
    ans: 1,
    exp: 'TRIG memicu gelombang ultrasonik 40 kHz, sedangkan ECHO menghasilkan pulsa sesuai waktu pantulnya.'
  },
  {
    q: 'Sensor PIR (Passive Infrared) paling cocok digunakan dalam sistem IoT untuk...',
    opts: ['Mengukur kecepatan angin', 'Mendeteksi gerakan manusia di ruangan', 'Menampilkan teks 16x2 karakter', 'Mengukur tekanan air'],
    ans: 1,
    exp: 'Sensor PIR mendeteksi perubahan radiasi inframerah dari pergerakan tubuh manusia.'
  },
  {
    q: 'Mengapa aktuator berdaya besar (lampu AC atau pompa) sebaiknya dikendalikan lewat Relay Module?',
    opts: ['Relay mengisolasi sinyal kontrol kecil dari beban arus besar', 'Relay menggantikan Wi-Fi', 'Relay menurunkan resolusi ADC', 'Relay hanya bekerja dengan OLED'],
    ans: 0,
    exp: 'Pin mikrokontroler tidak kuat menyalurkan arus besar; Relay bertindak sebagai saklar elektromagnetik terisolasi.'
  },
  {
    q: 'Keunggulan utama ESP32 dibanding Arduino Uno untuk proyek IoT adalah...',
    opts: ['Memiliki 2 kaki seperti LED', 'Sudah terintegrasi Wi-Fi & Bluetooth bawaan', 'Tidak membutuhkan ground', 'Hanya berjalan pada 12V'],
    ans: 1,
    exp: 'ESP32 memiliki modul Wi-Fi dan Bluetooth terintegrasi sehingga siap terhubung langsung ke internet/cloud.'
  },
  {
    q: 'Pada protokol IoT MQTT, istilah mengirim data telemetri ke topik broker disebut...',
    opts: ['Compile', 'Publish', 'Debouncing', 'Routing'],
    ans: 1,
    exp: 'Perangkat mengirim pesan ke topik tertentu dengan Publish, dan menerima perintah dengan Subscribe.'
  }
];

let qIdx = 0;
let qScore = 0;
let qAnswered = false;

function renderSoal() {
  const el = document.getElementById('panelSoal');
  if (qIdx >= QUESTIONS.length) {
    el.innerHTML = `
      <h2>🎉 Tebak Soal Selesai!</h2>
      <p style="font-size:1.15rem;">Skor Anda: <b>${qScore} / ${QUESTIONS.length}</b> (${Math.round((qScore / QUESTIONS.length) * 100)}%)</p>
      <div class="feedback-box">
        ${qScore >= 8 ? 'Luar biasa! Pemahaman konsep IoT & elektronika Anda sangat kuat.' : 'Bagus! Coba tinjau kembali modul di halaman Materi lalu ulangi latihan.'}
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button type="button" class="btn btn-primary" onclick="restartSoal()">↺ Ulangi Tebak Soal</button>
        <a class="btn btn-secondary" href="materi.html">📚 Buka Materi</a>
      </div>
    `;
    return;
  }

  const item = QUESTIONS[qIdx];
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
      <span class="tag ready">Tebak Soal · ${qIdx + 1} / ${QUESTIONS.length}</span>
      <b>Skor: ${qScore}</b>
    </div>
    <h2 style="margin:0 0 8px;">${item.q}</h2>
    <div class="opt-list">
      ${item.opts.map((o, i) => `<button type="button" class="opt-btn" id="opt_${i}" onclick="pickOpt(${i})">${String.fromCharCode(65 + i)}. ${o}</button>`).join('')}
    </div>
    <div id="qFeedback" style="display:none;" class="feedback-box"></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap;">
      <button type="button" class="btn btn-primary" id="qNext" style="display:none;" onclick="nextQ()">
        ${qIdx === QUESTIONS.length - 1 ? 'Lihat Hasil →' : 'Soal Berikutnya →'}
      </button>
    </div>
  `;
  qAnswered = false;
}

function pickOpt(i) {
  if (qAnswered) return;
  qAnswered = true;
  const item = QUESTIONS[qIdx];
  const ok = i === item.ans;
  if (ok) qScore++;

  item.opts.forEach((_, idx) => {
    const b = document.getElementById('opt_' + idx);
    b.disabled = true;
    if (idx === item.ans) b.classList.add('correct');
    else if (idx === i) b.classList.add('wrong');
  });

  const fb = document.getElementById('qFeedback');
  fb.style.display = 'block';
  fb.innerHTML = `${ok ? '✅ <b>Benar!</b>' : '❌ <b>Kurang tepat.</b>'} ${item.exp}`;
  document.getElementById('qNext').style.display = 'inline-flex';
}

function nextQ() {
  qIdx++;
  renderSoal();
}

function restartSoal() {
  qIdx = 0;
  qScore = 0;
  renderSoal();
}

// ---- MODE 2: TEBAK RESISTOR ----
const RESISTORS = [
  { label: '220 Ω', bands: ['#c0392b', '#c0392b', '#7b4a1e', '#d4af37'], hint: 'Merah (2) – Merah (2) – Cokelat (×10¹) – Emas (±5%)' },
  { label: '330 Ω', bands: ['#e67e22', '#e67e22', '#7b4a1e', '#d4af37'], hint: 'Oranye (3) – Oranye (3) – Cokelat (×10¹) – Emas (±5%)' },
  { label: '470 Ω', bands: ['#f1c40f', '#8e44ad', '#7b4a1e', '#d4af37'], hint: 'Kuning (4) – Ungu (7) – Cokelat (×10¹) – Emas (±5%)' },
  { label: '1 kΩ', bands: ['#7b4a1e', '#111111', '#c0392b', '#d4af37'], hint: 'Cokelat (1) – Hitam (0) – Merah (×10²) – Emas (±5%)' },
  { label: '4.7 kΩ', bands: ['#f1c40f', '#8e44ad', '#c0392b', '#d4af37'], hint: 'Kuning (4) – Ungu (7) – Merah (×10²) – Emas (±5%)' },
  { label: '10 kΩ', bands: ['#7b4a1e', '#111111', '#e67e22', '#d4af37'], hint: 'Cokelat (1) – Hitam (0) – Oranye (×10³) – Emas (±5%)' },
  { label: '100 kΩ', bands: ['#7b4a1e', '#111111', '#f1c40f', '#d4af37'], hint: 'Cokelat (1) – Hitam (0) – Kuning (×10⁴) – Emas (±5%)' }
];

let rScore = 0, rStreak = 0, rCur = null, rDone = false;

function nextResistor() {
  const target = RESISTORS[Math.floor(Math.random() * RESISTORS.length)];
  const pool = RESISTORS.filter((r) => r.label !== target.label).sort(() => Math.random() - 0.5).slice(0, 3);
  rCur = { target, choices: [target, ...pool].sort(() => Math.random() - 0.5) };
  rDone = false;
  renderResGame();
}

function renderResGame() {
  const { target, choices } = rCur;
  document.getElementById('panelRes').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
      <div>
        <h2 style="margin:0;">〰️ Tebak Nilai Resistor 4-Gelang</h2>
        <p style="margin:4px 0 0;color:var(--muted);">Baca gelang warna dari kiri ke kanan dan pilih nilai hambatan yang tepat.</p>
      </div>
      <div><b>Skor: ${rScore}</b> · 🔥 Streak: <b>${rStreak}</b></div>
    </div>
    <div class="resistor-stage">
      <div class="res-wire"></div>
      <div class="res-body">${target.bands.map((b) => `<div class="res-band" style="background:${b};"></div>`).join('')}</div>
      <div class="res-wire"></div>
    </div>
    <div class="opt-list opt-grid-2">
      ${choices.map((c, i) => `<button type="button" class="opt-btn" id="ropt_${i}" onclick="pickRes('${c.label}', ${i})">${c.label}</button>`).join('')}
    </div>
    <div id="rFeedback" style="display:none;" class="feedback-box"></div>
    <button type="button" class="btn btn-primary" id="rNext" style="display:none;" onclick="nextResistor()">Tantangan Berikutnya →</button>
  `;
}

function pickRes(label, idx) {
  if (rDone) return;
  rDone = true;
  const ok = label === rCur.target.label;
  rScore += ok ? 10 : 0;
  rStreak = ok ? rStreak + 1 : 0;
  rCur.choices.forEach((c, i) => {
    const b = document.getElementById('ropt_' + i);
    b.disabled = true;
    if (c.label === rCur.target.label) b.classList.add('correct');
    else if (i === idx) b.classList.add('wrong');
  });
  const fb = document.getElementById('rFeedback');
  fb.style.display = 'block';
  fb.innerHTML = `${ok ? '✅ <b>Tepat! +10 poin.</b>' : '❌ <b>Salah!</b>'} ${rCur.target.label} = ${rCur.target.hint}`;
  document.getElementById('rNext').style.display = 'inline-flex';
}

// ---- MODE 3: TEBAK PINOUT IOT ----
const PIN_TASKS = [
  { prompt: 'Pin SDA untuk komunikasi I2C (LCD 16x2 / OLED) pada Arduino Uno R3', ans: 'A4', opts: ['A4', 'D13', 'D2', '3V3'], exp: 'SDA pada Arduino Uno terletak di pin A4, dan SCL di pin A5.' },
  { prompt: 'Pin SCL untuk clock I2C pada Arduino Uno R3', ans: 'A5', opts: ['A0', 'A5', 'D7', 'VIN'], exp: 'Pin A5 berfungsi sebagai jalur clock SCL pada bus I2C Arduino Uno.' },
  { prompt: 'Pin LED bawaan (built-in) pada papan Arduino Uno R3', ans: 'D13', opts: ['D13', 'D2', 'A1', 'RESET'], exp: 'Arduino Uno memiliki LED bawaan yang terhubung ke pin digital D13.' },
  { prompt: 'Pin input analog untuk membaca tegangan variabel Wiper Potensiometer', ans: 'A0', opts: ['GND', 'A0', 'TX', 'AREF'], exp: 'Pin analog A0–A5 digunakan untuk membaca sinyal ADC dari Potensiometer.' },
  { prompt: 'Pin daya logika utama untuk modul ESP32 DevKit', ans: '3V3', opts: ['3V3', '9V', 'A5', 'D12'], exp: 'ESP32 bekerja pada level tegangan logika 3.3V (pin 3V3).' },
  { prompt: 'Kaki LED yang wajib mengarah ke jalur Ground (GND)', ans: 'Katoda (K)', opts: ['Anoda (A)', 'Katoda (K)', 'VCC', 'SCL'], exp: 'Arus mengalir dari Anoda (+) ke Katoda (− / GND).' }
];

let pScore = 0, pCur = null, pDone = false;

function nextPin() {
  pCur = PIN_TASKS[Math.floor(Math.random() * PIN_TASKS.length)];
  pDone = false;
  document.getElementById('panelPin').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
      <h2 style="margin:0;">🔌 Tebak Pinout IoT &amp; Wiring</h2>
      <b>Skor: ${pScore}</b>
    </div>
    <p style="font-size:1.1rem;margin:18px 0 6px;"><b>Target Pin:</b> ${pCur.prompt}</p>
    <div class="opt-list opt-grid-2">
      ${pCur.opts.map((o, i) => `<button type="button" class="opt-btn" id="popt_${i}" onclick="pickPin('${o}', ${i})">${o}</button>`).join('')}
    </div>
    <div id="pFeedback" style="display:none;" class="feedback-box"></div>
    <button type="button" class="btn btn-primary" id="pNext" style="display:none;" onclick="nextPin()">Soal Berikutnya →</button>
  `;
}

function pickPin(val, idx) {
  if (pDone) return;
  pDone = true;
  const ok = val === pCur.ans;
  if (ok) pScore += 10;
  pCur.opts.forEach((o, i) => {
    const b = document.getElementById('popt_' + i);
    b.disabled = true;
    if (o === pCur.ans) b.classList.add('correct');
    else if (i === idx) b.classList.add('wrong');
  });
  const fb = document.getElementById('pFeedback');
  fb.style.display = 'block';
  fb.innerHTML = `${ok ? '✅ <b>Benar! +10 poin.</b>' : '❌ <b>Kurang tepat.</b>'} ${pCur.exp}`;
  document.getElementById('pNext').style.display = 'inline-flex';
}

// ---- MODE 4: HITUNG HUKUM OHM ----
const OHM_TASKS = [
  { q: 'Sumber 5V, hambatan resistor 250 Ω. Berapa arus (I = V / R) yang mengalir?', ans: '20 mA', opts: ['20 mA', '50 mA', '2 mA', '200 mA'], exp: 'I = 5 V / 250 Ω = 0.02 A = 20 mA.' },
  { q: 'Arus 10 mA (0.01 A) melewati resistor 1 kΩ (1000 Ω). Berapa tegangan jatuh (V = I × R)?', ans: '10 V', opts: ['1 V', '5 V', '10 V', '100 V'], exp: 'V = 0.01 A × 1000 Ω = 10 V.' },
  { q: 'Tegangan resistor 3V dengan target arus LED 15 mA (0.015 A). Berapa resistor ideal (R = V / I)?', ans: '200 Ω', opts: ['20 Ω', '200 Ω', '2 kΩ', '45 Ω'], exp: 'R = 3 V / 0.015 A = 200 Ω (pakai 220 Ω standar).' },
  { q: 'Pin ESP32 3.3V, LED jatuh 1.8V, resistor 150 Ω. Berapa arus yang mengalir?', ans: '10 mA', opts: ['5 mA', '10 mA', '33 mA', '15 mA'], exp: 'V_res = 3.3 − 1.8 = 1.5 V → I = 1.5 / 150 = 0.01 A = 10 mA.' }
];

let oScore = 0, oCur = null, oDone = false;

function nextOhm() {
  oCur = OHM_TASKS[Math.floor(Math.random() * OHM_TASKS.length)];
  oDone = false;
  document.getElementById('panelOhm').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
      <h2 style="margin:0;">⚡ Hitung Hukum Ohm (V = I × R)</h2>
      <b>Skor: ${oScore}</b>
    </div>
    <p style="font-size:1.1rem;margin:18px 0 6px;">${oCur.q}</p>
    <div class="opt-list opt-grid-2">
      ${oCur.opts.map((o, i) => `<button type="button" class="opt-btn" id="oopt_${i}" onclick="pickOhm('${o}', ${i})">${o}</button>`).join('')}
    </div>
    <div id="oFeedback" style="display:none;" class="feedback-box"></div>
    <button type="button" class="btn btn-primary" id="oNext" style="display:none;" onclick="nextOhm()">Soal Berikutnya →</button>
  `;
}

function pickOhm(val, idx) {
  if (oDone) return;
  oDone = true;
  const ok = val === oCur.ans;
  if (ok) oScore += 10;
  oCur.opts.forEach((o, i) => {
    const b = document.getElementById('oopt_' + i);
    b.disabled = true;
    if (o === oCur.ans) b.classList.add('correct');
    else if (i === idx) b.classList.add('wrong');
  });
  const fb = document.getElementById('oFeedback');
  fb.style.display = 'block';
  fb.innerHTML = `${ok ? '✅ <b>Benar! +10 poin.</b>' : '❌ <b>Kurang tepat.</b>'} ${oCur.exp}`;
  document.getElementById('oNext').style.display = 'inline-flex';
}

renderSoal();
nextResistor();
nextPin();
nextOhm();
