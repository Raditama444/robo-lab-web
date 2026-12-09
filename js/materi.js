/* ROBO LAB — 10 Modul Pembelajaran Berbasis IoT */
'use strict';

const MODULES = [
  {
    id: 1,
    level: 'Dasar',
    duration: '15 Menit',
    preset: null,
    title: 'Pengenalan IoT, Mikrokontroler & Breadboard',
    summary: 'Memahami arsitektur sistem Internet of Things (IoT), perbedaan Arduino Uno vs ESP32, dan jalur koneksi breadboard.',
    goals: [
      'Menjelaskan 4 lapisan utama sistem IoT: Sensor/Aktuator, Mikrokontroler, Konektivitas, dan Aplikasi/Cloud.',
      'Membedakan fungsi Arduino Uno R3 (pembelajaran I/O dasar) dan ESP32 DevKit (Wi-Fi & Bluetooth bawaan untuk IoT).',
      'Menggunakan breadboard 30 kolom dan rel daya (+ / −) dengan benar tanpa korsleting.'
    ],
    concepts: [
      'Internet of Things (IoT) menghubungkan perangkat fisik ke jaringan agar dapat memantau data sensor atau mengendalikan aktuator secara otomatis maupun jarak jauh.',
      'Pada breadboard: 5 lubang dalam satu kolom (a–e atau f–j) terhubung secara vertikal, sedangkan baris rel daya atas/bawah (+ dan −) terhubung secara horizontal.',
      'Celah tengah breadboard memisahkan sisi atas (a–e) dan sisi bawah (f–j) agar pin komponen tidak saling terhubung singkat.'
    ],
    components: ['Arduino Uno R3 / ESP32 DevKit', 'Breadboard 30 Kolom', 'Kabel Jumper'],
    wiring: [
      ['5V / 3V3', 'Rel Daya (+) Breadboard', 'Sumber tegangan positif untuk sensor & modul'],
      ['GND', 'Rel Daya (−) Breadboard', 'Referensi ground bersama seluruh rangkaian']
    ],
    code: `// Cek kesiapan papan mikrokontroler lewat Serial Monitor
void setup() {
  Serial.begin(9600);
  Serial.println("ROBO LAB IoT Node Siap!");
}

void loop() {
  delay(2000);
  Serial.println("Status perangkat: ONLINE");
}`
  },
  {
    id: 2,
    level: 'Dasar',
    duration: '20 Menit',
    preset: 0,
    title: 'Dasar Elektronika, Hukum Ohm & Resistor',
    summary: 'Menghitung arus aman LED dengan Hukum Ohm serta membaca nilai kode warna resistor 220 Ω, 1 kΩ, dan 10 kΩ.',
    goals: [
      'Menerapkan rumus Hukum Ohm (V = I × R) untuk menghitung resistor pembatas arus.',
      'Membaca gelang warna resistor standar 4-band.',
      'Memasang LED (Anoda & Katoda) secara seri dengan resistor di breadboard.'
    ],
    concepts: [
      'Pin digital Arduino mengeluarkan tegangan 5V (ESP32 3.3V). Jika LED dipasang langsung tanpa resistor, arus berlebih akan merusak LED dan pin mikrokontroler.',
      'Dengan tegangan jatuh LED ~2V dan target arus 15 mA: R = (5V − 2V) / 0.015A = 200 Ω → gunakan resistor standar 220 Ω (Merah–Merah–Cokelat–Emas).',
      'Anoda LED (kaki panjang) terhubung ke kutub positif/resistor, sedangkan Katoda (kaki pendek) terhubung ke GND.'
    ],
    components: ['Arduino Uno R3', 'LED', 'Resistor 220 Ω / 1 kΩ / 10 kΩ', 'Breadboard'],
    wiring: [
      ['Pin D13', 'Kaki 1 Resistor 220 Ω', 'Sinyal kontrol digital melalui resistor'],
      ['Kaki 2 Resistor', 'Anoda (A) LED', 'Arus dibatasi sebelum masuk LED'],
      ['Katoda (K) LED', 'GND Arduino', 'Menutup rangkaian ke ground']
    ],
    code: `// Praktikum Dasar LED + Resistor 220 Ohm
void setup() {
  pinMode(13, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH); // LED menyala aman
  delay(600);
  digitalWrite(13, LOW);  // LED padam
  delay(600);
}`
  },
  {
    id: 3,
    level: 'Dasar',
    duration: '20 Menit',
    preset: 0,
    title: 'Digital Output: Indikator Status LED & Buzzer',
    summary: 'Mengendalikan sinyal logika HIGH/LOW dan frekuensi nada audio menggunakan Buzzer sebagai notifikasi sistem IoT.',
    goals: [
      'Mengatur mode pin sebagai OUTPUT dengan pinMode().',
      'Menghasilkan pola kedip status perangkat IoT (koneksi, peringatan, error).',
      'Membunyikan Buzzer dengan fungsi tone(pin, frekuensi) dan noTone(pin).'
    ],
    concepts: [
      'Sinyal Digital Output hanya memiliki dua kondisi: HIGH (5V/3.3V) dan LOW (0V).',
      'Dalam perangkat IoT, LED status sering dipakai untuk menandakan koneksi Wi-Fi atau aktivitas pengiriman data, sedangkan Buzzer memberi peringatan lokal.',
      'Fungsi tone(pin, freq) menghasilkan gelombang kotak pada frekuensi tertentu (misal 880 Hz atau 1000 Hz).'
    ],
    components: ['Arduino Uno R3', 'LED + Resistor 220 Ω', 'Buzzer'],
    wiring: [
      ['Pin D13', 'Resistor → Anoda LED', 'Indikator visual status'],
      ['Pin D8', 'Buzzer (+)', 'Sinyal nada peringatan'],
      ['GND', 'Katoda LED & Buzzer (−)', 'Jalur ground bersama']
    ],
    code: `// Indikator LED & Buzzer Notifikasi IoT
void setup() {
  pinMode(13, OUTPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  digitalWrite(13, HIGH);
  tone(8, 880);
  delay(200);
  digitalWrite(13, LOW);
  noTone(8);
  delay(1000);
}`
  },
  {
    id: 4,
    level: 'Menengah',
    duration: '25 Menit',
    preset: null,
    title: 'Digital Input: Push Button & Sensor Gerak PIR',
    summary: 'Membaca input tombol manual serta mendeteksi pergerakan manusia menggunakan Sensor PIR untuk smart security IoT.',
    goals: [
      'Membaca status tombol dengan digitalRead() dan memahami INPUT_PULLUP.',
      'Menghubungkan Sensor PIR (Passive Infrared) ke pin input digital.',
      'Membuat logika pemicu alarm/notifikasi saat gerakan terdeteksi.'
    ],
    concepts: [
      'Push Button menghubungkan pasangan kaki 1a–1b dengan 2a–2b hanya saat tombol ditekan.',
      'Mode INPUT_PULLUP mengaktifkan resistor tarik-atas internal agar pin tidak mengambang (floating) saat tombol dilepas.',
      'Sensor PIR mendeteksi perubahan radiasi inframerah tubuh manusia dan mengirim sinyal HIGH pada pin OUT.'
    ],
    components: ['Arduino Uno R3', 'Push Button', 'Sensor PIR', 'LED + Resistor'],
    wiring: [
      ['PIR VCC', '5V Arduino', 'Daya sensor PIR'],
      ['PIR GND', 'GND Arduino', 'Ground sensor PIR'],
      ['PIR OUT', 'Pin D4 Arduino', 'Output deteksi gerakan (HIGH/LOW)'],
      ['Pin D13', 'Resistor → LED → GND', 'Indikator saat gerakan terdeteksi']
    ],
    code: `// Deteksi Gerakan PIR untuk Keamanan IoT
void setup() {
  pinMode(4, INPUT);
  pinMode(13, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int gerak = digitalRead(4);
  if (gerak == HIGH) {
    digitalWrite(13, HIGH);
    Serial.println("ALERT: Gerakan terdeteksi!");
  } else {
    digitalWrite(13, LOW);
  }
  delay(200);
}`
  },
  {
    id: 5,
    level: 'Menengah',
    duration: '25 Menit',
    preset: 2,
    title: 'Analog Input & PWM: Potensiometer, RGB LED & Servo',
    summary: 'Mengubah sinyal analog menjadi kendali presisi PWM pada RGB LED dan sudut putaran Motor Servo.',
    goals: [
      'Membaca nilai ADC 10-bit (0–1023) dari Potensiometer melalui pin A0.',
      'Mengatur kecerahan/warna RGB LED dengan analogWrite() (0–255).',
      'Memetakan nilai analog ke sudut Servo 0°–180° menggunakan map().'
    ],
    concepts: [
      'Pin analog (A0–A5) membaca variasi tegangan 0–5V menjadi angka 0–1023.',
      'PWM (Pulse Width Modulation) mensimulasikan tegangan analog dengan mengatur lebar pulsa HIGH dalam satu siklus.',
      'Motor Servo banyak dipakai di proyek IoT seperti kunci pintu pintar, katup air otomatis, atau pelacak cahaya.'
    ],
    components: ['Arduino Uno R3', 'Potensiometer', 'Servo Motor', 'RGB LED'],
    wiring: [
      ['Potensiometer Kaki 1', '5V', 'Tegangan referensi'],
      ['Potensiometer Wiper (W)', 'Pin A0', 'Output tegangan variabel'],
      ['Potensiometer Kaki 2', 'GND', 'Ground'],
      ['Servo SIG / VCC / GND', 'D9 / 5V / GND', 'Sinyal PWM kontrol sudut servo']
    ],
    code: `// Kontrol Servo Pintar dengan Potensiometer
#include <Servo.h>
Servo myServo;

void setup() {
  myServo.attach(9);
  Serial.begin(9600);
}

void loop() {
  int val = analogRead(A0);
  int sudut = map(val, 0, 1023, 0, 180);
  myServo.write(sudut);
  Serial.print("Sudut: ");
  Serial.println(sudut);
  delay(150);
}`
  },
  {
    id: 6,
    level: 'Menengah',
    duration: '25 Menit',
    preset: 4,
    title: 'Monitoring Lingkungan IoT: Sensor Suhu & Kelembapan DHT11',
    summary: 'Mengukur suhu (°C) dan kelembapan udara (%) secara real-time untuk sistem smart home atau smart greenhouse.',
    goals: [
      'Memahami cara kerja komunikasi data digital single-wire pada DHT11.',
      'Membaca parameter suhu dan kelembapan secara berkala.',
      'Membuat ambang batas (threshold) otomatisasi pendingin saat suhu tinggi.'
    ],
    concepts: [
      'DHT11 memiliki termistor untuk suhu dan sensor kapasitif untuk kelembapan udara dalam satu modul.',
      'Dalam ekosistem IoT pertanian pintar (smart farming), data suhu dan kelembapan dikirim ke dashboard untuk memantau kondisi tanaman.',
      'Logika kondisi seperti if (suhu > 30) dapat menyalakan kipas atau mengirim notifikasi.'
    ],
    components: ['Arduino Uno R3', 'Sensor DHT11', 'Relay / Motor DC'],
    wiring: [
      ['DHT11 VCC', '5V Arduino', 'Suplai daya 5V'],
      ['DHT11 DAT', 'Pin D2 Arduino', 'Jalur data digital suhu & kelembapan'],
      ['DHT11 GND', 'GND Arduino', 'Ground']
    ],
    code: `// Pembacaan Sensor DHT11 untuk Smart Environment
void setup() {
  Serial.begin(9600);
}

void loop() {
  float suhu = readTemp();
  float lembap = readHum();
  Serial.print("Suhu: ");
  Serial.print(suhu);
  Serial.print(" C | Lembap: ");
  Serial.print(lembap);
  Serial.println("%");
  delay(1000);
}`
  },
  {
    id: 7,
    level: 'Menengah',
    duration: '25 Menit',
    preset: 3,
    title: 'Sensor Jarak Ultrasonik HC-SR04 (Smart Parking)',
    summary: 'Mengukur jarak objek tanpa sentuhan memakai gelombang ultrasonik untuk aplikasi parkir pintar dan level ketinggian air.',
    goals: [
      'Memahami fungsi pin TRIG (pemancar) dan ECHO (penerima) pada HC-SR04.',
      'Menghitung jarak dalam sentimeter dari waktu pantul gelombang suara.',
      'Mengintegrasikan sensor jarak dengan Buzzer sebagai alarm jarak dekat.'
    ],
    concepts: [
      'HC-SR04 memancarkan pulsa ultrasonik 40 kHz dan mengukur durasi pantulan kembali ke sensor.',
      'Kecepatan suara di udara sekitar 340 m/s (0.034 cm/µs), sehingga Jarak = (Durasi × 0.034) / 2.',
      'Aplikasi IoT populer: sensor parkir otomatis, tempat sampah pintar, dan pemantau ketinggian air sungai/tandon.'
    ],
    components: ['Arduino Uno R3', 'Ultrasonik HC-SR04', 'Buzzer'],
    wiring: [
      ['HC-SR04 VCC / GND', '5V / GND', 'Daya modul ultrasonik'],
      ['HC-SR04 TRIG', 'Pin D7 Arduino', 'Pemicu pulsa ultrasonik'],
      ['HC-SR04 ECHO', 'Pin D6 Arduino', 'Penerima sinyal pantul'],
      ['Buzzer (+ / −)', 'Pin D8 / GND', 'Alarm ketika jarak < 30 cm']
    ],
    code: `// Sistem Smart Parking dengan HC-SR04 & Buzzer
void setup() {
  pinMode(7, OUTPUT);
  pinMode(6, INPUT);
  pinMode(8, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int jarak = readUltrasonic(7, 6);
  Serial.print("Jarak: ");
  Serial.println(jarak);
  if (jarak < 30) tone(8, 880);
  else noTone(8);
  delay(250);
}`
  },
  {
    id: 8,
    level: 'Menengah',
    duration: '30 Menit',
    preset: 4,
    title: 'Display IoT: Komunikasi I2C pada LCD 16x2 & OLED SSD1306',
    summary: 'Menampilkan data telemetri sensor secara lokal menggunakan protokol bus I2C (hanya 2 kabel data SDA & SCL).',
    goals: [
      'Memahami keunggulan protokol I2C dibanding koneksi paralel (hemat pin).',
      'Mengidentifikasi pin SDA (A4) dan SCL (A5) pada Arduino Uno.',
      'Menampilkan teks dinamis di LCD 16x2 I2C dan OLED SSD1306.'
    ],
    concepts: [
      'I2C (Inter-Integrated Circuit) hanya membutuhkan 2 jalur komunikasi: SDA (Serial Data) dan SCL (Serial Clock).',
      'Setiap perangkat I2C memiliki alamat unik (misal 0x27 untuk LCD atau 0x3C untuk OLED) sehingga beberapa modul dapat berbagi bus yang sama.',
      'Layar lokal membantu teknisi memantau nilai sensor dan status koneksi langsung di perangkat IoT.'
    ],
    components: ['Arduino Uno R3', 'LCD 16x2 I2C', 'OLED SSD1306', 'Sensor DHT11'],
    wiring: [
      ['LCD / OLED VCC', '5V Arduino', 'Daya layar'],
      ['LCD / OLED GND', 'GND Arduino', 'Ground'],
      ['LCD / OLED SDA', 'Pin A4 (SDA)', 'Jalur data I2C'],
      ['LCD / OLED SCL', 'Pin A5 (SCL)', 'Jalur clock I2C']
    ],
    code: `// Tampilkan Data Sensor di LCD 16x2 I2C
#include <LiquidCrystal_I2C.h>
LiquidCrystal_I2C lcd(0x27, 16, 2);

void setup() {
  lcd.init();
  lcd.backlight();
}

void loop() {
  lcd.clear();
  lcd.setCursor(0, 0);
  lcd.print("Suhu: ");
  lcd.print(readTemp());
  lcd.print(" C");
  lcd.setCursor(0, 1);
  lcd.print("Lembap: ");
  lcd.print(readHum());
  lcd.print("%");
  delay(500);
}`
  },
  {
    id: 9,
    level: 'Lanjut',
    duration: '30 Menit',
    preset: 5,
    title: 'Otomatisasi Daya & Aktuator: Relay Module & Motor DC',
    summary: 'Mengendalikan perangkat berdaya lebih besar menggunakan Relay serta mengatur kecepatan dan arah putaran Motor DC via PWM.',
    goals: [
      'Memahami isolasi rangkaian kontrol vs beban pada Relay Module.',
      'Mengontrol kecepatan Motor DC menggunakan driver (IN1, IN2) dan PWM.',
      'Menggabungkan tampilan status motor pada OLED SSD1306.'
    ],
    concepts: [
      'Pin mikrokontroler tidak mampu menyalurkan arus besar ke pompa air atau lampu AC; Relay bertindak sebagai saklar elektromagnetik yang dikendalikan sinyal kecil.',
      'Driver Motor DC menggunakan dua pin input (IN1 & IN2) untuk menentukan arah putar maju, mundur, atau berhenti, serta PWM untuk mengatur kecepatan.',
      'Kombinasi sensor + aktuator ini menjadi inti sistem otomasi rumah pintar dan robot bergerak.'
    ],
    components: ['Arduino Uno R3', 'Relay Module', 'Motor DC + Driver', 'OLED SSD1306'],
    wiring: [
      ['Motor Driver VCC / GND', '5V / GND', 'Daya driver motor'],
      ['Motor IN1 / IN2', 'Pin D5 / D6', 'Kontrol PWM kecepatan & arah motor'],
      ['Relay VCC / GND / IN', '5V / GND / D4', 'Kontrol saklar relay']
    ],
    code: `// Kontrol Kecepatan Motor DC + Status OLED
void setup() {
  pinMode(5, OUTPUT);
  pinMode(6, OUTPUT);
  oled.begin();
}

void loop() {
  analogWrite(5, 220);
  digitalWrite(6, LOW);
  oled.clearDisplay();
  oled.setCursor(4, 14);
  oled.println("ROBO LAB MOTOR");
  oled.setCursor(4, 34);
  oled.println("Status: MAJU PWM 220");
  oled.display();
  delay(1200);
}`
  },
  {
    id: 10,
    level: 'Lanjut',
    duration: '35 Menit',
    preset: 1,
    title: 'Konektivitas IoT ESP32: Wi-Fi, JSON & Protokol MQTT',
    summary: 'Menghubungkan perangkat IoT ke jaringan Wi-Fi, memformat payload JSON, dan mengirim/menerima perintah via MQTT Broker.',
    goals: [
      'Memahami siklus koneksi Wi-Fi pada ESP32 DevKit.',
      'Menjelaskan arsitektur Publish / Subscribe pada protokol MQTT.',
      'Merancang format payload JSON telemetri sensor dan topik kontrol jarak jauh.'
    ],
    concepts: [
      'MQTT (Message Queuing Telemetry Transport) adalah protokol ringan standar IoT berbasis Publish/Subscribe melalui Broker.',
      'Perangkat ESP32 melakukan Publish data sensor ke topik seperti robolab/ruang1/telemetri dalam format JSON: {"suhu": 26.5, "lembap": 60}.',
      'Untuk mengendalikan lampu atau relay dari aplikasi web/mobile, ESP32 melakukan Subscribe ke topik perintah seperti robolab/ruang1/lampu.'
    ],
    components: ['ESP32 DevKit V1', 'Sensor DHT11 / HC-SR04', 'LED / Relay'],
    wiring: [
      ['ESP32 3V3 / GND', 'Rel Daya Breadboard', 'Daya logika 3.3V khusus ESP32'],
      ['ESP32 GPIO D2 / D4', 'Sensor / Aktuator', 'Pin GPIO digital/PWM ESP32']
    ],
    code: `// Kerangka Kode IoT ESP32 (Wi-Fi + MQTT Publish/Subscribe)
#include <WiFi.h>
#include <PubSubClient.h>

const char* ssid = "ROBO_LAB_WIFI";
const char* broker = "broker.hivemq.com";

void setup() {
  Serial.begin(115200);
  WiFi.begin(ssid, "password123");
  Serial.println("Menghubungkan ke Wi-Fi...");
}

void loop() {
  // Simulasi kirim payload JSON ke MQTT Broker
  Serial.println("MQTT Publish -> {\\"suhu\\":26.5,\\"status\\":\\"OK\\"}");
  delay(2000);
}`
  }
];

// Theme setup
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

// State
let activeId = 1;
let activeLevel = 'Semua';
let doneSet = new Set();
try {
  const savedDone = JSON.parse(localStorage.getItem('robolab_mod_done') || '[]');
  if (Array.isArray(savedDone)) doneSet = new Set(savedDone);
} catch (e) {}

const urlId = new URLSearchParams(location.search).get('modul');
if (urlId && MODULES.some((m) => m.id === +urlId)) activeId = +urlId;

function saveDone() {
  try { localStorage.setItem('robolab_mod_done', JSON.stringify([...doneSet])); } catch (e) {}
}

function updateProgress() {
  const pct = Math.round((doneSet.size / MODULES.length) * 100);
  document.getElementById('progText').textContent = `${doneSet.size}/${MODULES.length} Selesai`;
  document.getElementById('progFill').style.width = `${pct}%`;
}

function renderList(filter = '') {
  const q = filter.trim().toLowerCase();
  const listEl = document.getElementById('modList');
  const filtered = MODULES.filter((m) =>
    (activeLevel === 'Semua' || m.level === activeLevel) &&
    (!q ||
      m.title.toLowerCase().includes(q) ||
      m.summary.toLowerCase().includes(q) ||
      ('modul ' + m.id).includes(q))
  );

  if (!filtered.length) {
    listEl.innerHTML = '<div style="color:var(--muted);font-size:0.88rem;padding:8px;">Modul tidak ditemukan.</div>';
    return;
  }

  listEl.innerHTML = filtered.map((m) => {
    const isDone = doneSet.has(m.id);
    const isActive = m.id === activeId;
    return `
      <button type="button" class="mod-item ${isActive ? 'active' : ''}" onclick="selectModule(${m.id})">
        <div class="mod-item-top">
          <span>MODUL ${m.id} · ${m.level}</span>
          <span>${isDone ? '✅' : '○'}</span>
        </div>
        <div class="mod-item-title">${m.title}</div>
        <div class="mod-item-meta">⏱ ${m.duration}</div>
      </button>
    `;
  }).join('');
}

function escHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function highlightArduino(src) {
  const tokenRe = /(\/\/[^\n]*)|("(?:\\.|[^"\\])*")|\b(void|int|float|const|char|if|else|return|HIGH|LOW|OUTPUT|INPUT|INPUT_PULLUP)\b|\b(\d+(?:\.\d+)?)\b/g;
  return escHtml(src).replace(tokenRe, (m, cm, str, kw, num) => {
    if (cm) return `<span class="hl-cm">${cm}</span>`;
    if (str) return `<span class="hl-str">${str}</span>`;
    if (kw) return `<span class="hl-kw">${kw}</span>`;
    if (num) return `<span class="hl-num">${num}</span>`;
    return m;
  });
}

const MODULE_TIPS = {
  1: 'Selalu hubungkan GND Arduino/ESP32 ke rel biru (−) breadboard terlebih dahulu agar semua sensor punya referensi ground yang sama.',
  2: 'Jangan pernah menghubungkan LED langsung ke pin 5V tanpa resistor pembatas arus (minimal 220 Ω) karena LED bisa langsung putus.',
  3: 'Pin D13 pada Arduino Uno terhubung ke LED built-in di papan, sehingga sangat cocok untuk uji coba program kedip pertama Anda.',
  4: 'Jika nilai digitalRead() berubah acak saat tombol dilepas, gunakan mode INPUT_PULLUP agar pin tidak mengambang.',
  5: 'Hanya pin bertanda ~ (D3, D5, D6, D9, D10, D11 pada Arduino Uno) yang mendukung keluaran PWM analogWrite().',
  6: 'Beri jeda delay minimal 500–1000 ms di antara pembacaan DHT11 karena sensor ini butuh waktu konversi internal.',
  7: 'Pastikan bagian depan dua tabung sensor HC-SR04 menghadap lurus ke objek agar gelombang pantul kembali sempurna ke ECHO.',
  8: 'Jika layar LCD I2C tidak menampilkan karakter, pastikan kabel SDA terpasang ke A4 dan SCL terpasang ke A5 (bukan tertukar).',
  9: 'Gunakan Relay saat memutus-sambung beban arus besar, dan hindari menarik arus motor langsung dari pin sinyal GPIO.',
  10: 'Pada ESP32, gunakan pin 3V3 sebagai referensi daya logika agar modul Wi-Fi bekerja stabil dan aman.'
};

function renderModule() {
  const m = MODULES.find((x) => x.id === activeId) || MODULES[0];
  const isDone = doneSet.has(m.id);
  const labHref = m.preset != null ? `lab-praktikum.html?preset=${m.preset}` : 'lab-praktikum.html';
  const prev = MODULES.find((x) => x.id === m.id - 1);
  const next = MODULES.find((x) => x.id === m.id + 1);

  document.getElementById('modContent').innerHTML = `
    <div class="mod-header">
      <div class="mod-badges">
        <span class="mod-badge">Modul ${m.id} dari ${MODULES.length}</span>
        <span class="mod-badge">Level: ${m.level}</span>
        <span class="mod-badge">⏱ ${m.duration}</span>
        ${isDone ? '<span class="mod-badge" style="background:rgba(46,204,113,.25);border-color:#2ecc71;">✅ Selesai</span>' : ''}
      </div>
      <h1>${m.title}</h1>
      <p>${m.summary}</p>
    </div>

    <section class="video-player-card">
      <div class="video-top">
        <span>🎬 Video Animasi Penjelasan · Modul ${m.id}</span>
        <span class="video-live-pill">● HD Visual</span>
      </div>
      <div class="video-canvas-wrap">
        <canvas class="video-canvas" id="modVideoCanvas"></canvas>
        <div class="video-play-overlay" id="vOverlay">
          <button type="button" class="video-play-big" id="vOverlayBtn">▶ Putar Video Penjelasan</button>
          <span class="video-play-hint">Klik untuk memulai animasi Modul ${m.id}</span>
        </div>
      </div>
      <div class="video-chapters" id="vChapters">
        <button type="button" class="v-chap active" data-t="0">Bagian 1</button>
        <button type="button" class="v-chap" data-t="6">Bagian 2</button>
        <button type="button" class="v-chap" data-t="12">Bagian 3</button>
      </div>
      <div class="video-caption" id="vCaption"></div>
      <div class="video-controls">
        <button type="button" class="v-btn" id="vPlayBtn">▶ Putar</button>
        <button type="button" class="v-btn" id="vReplayBtn">↺ Ulang</button>
        <input type="range" class="v-scrub" id="vScrub" min="0" max="100" step="0.5" value="0">
        <span class="v-time" id="vTime">0.0s / 18s</span>
        <button type="button" class="v-btn" id="vSpdBtn">1x</button>
      </div>
    </section>

    <section class="panel-card">
      <h2>🕹️ Simulasi Mini Interaktif (Coba Langsung)</h2>
      <div class="minilab-box" id="miniLabBox"></div>
    </section>

    <section class="panel-card">
      <h2>🎯 Tujuan Pembelajaran</h2>
      <ul>${m.goals.map((g) => `<li>${g}</li>`).join('')}</ul>
    </section>

    <section class="panel-card">
      <h2>📖 Konsep Inti IoT</h2>
      <ul>${m.concepts.map((c) => `<li>${c}</li>`).join('')}</ul>
    </section>

    <section class="panel-card">
      <h2>🧰 Komponen yang Digunakan</h2>
      <div class="comp-chips">
        ${m.components.map((c) => `<span class="comp-chip">${c}</span>`).join('')}
      </div>
    </section>

    <section class="panel-card">
      <h2>🔌 Panduan Pin &amp; Wiring</h2>
      <table class="wiring-table">
        <thead>
          <tr><th>Pin Sumber</th><th>Tujuan</th><th>Keterangan</th></tr>
        </thead>
        <tbody>
          ${m.wiring.map((w) => `<tr><td><b>${w[0]}</b></td><td>${w[1]}</td><td>${w[2]}</td></tr>`).join('')}
        </tbody>
      </table>
    </section>

    <section class="panel-card">
      <h2>💻 Contoh Kode Program</h2>
      <div class="code-wrap">
        <button type="button" class="copy-btn" onclick="copyCode()">📋 Salin Kode</button>
        <pre id="modCode">${highlightArduino(m.code)}</pre>
      </div>
    </section>

    <div class="tip-callout">
      <b>💡 Tips Praktikum &amp; Anti-Error</b>
      <span>${MODULE_TIPS[m.id] || ''}</span>
    </div>

    <section class="panel-card">
      <h2>⚡ Cek Pemahaman Cepat</h2>
      <div id="quickCheckBox"></div>
    </section>

    <div class="mod-actions">
      <div class="mod-nav-group">
        <button type="button" class="btn ${isDone ? 'btn-secondary' : 'btn-primary'}" onclick="toggleDone(${m.id})">
          ${isDone ? '↺ Tandai Belum Selesai' : '✔ Tandai Modul Selesai'}
        </button>
        <a class="btn btn-primary" href="${labHref}">🧪 Praktikkan di Lab 3D</a>
      </div>
      <div class="mod-nav-group">
        ${prev ? `<button type="button" class="btn btn-secondary" onclick="selectModule(${prev.id})">← Modul ${prev.id}</button>` : ''}
        ${next ? `<button type="button" class="btn btn-secondary" onclick="selectModule(${next.id})">Modul ${next.id} →</button>` : ''}
      </div>
    </div>
  `;

  if (window.ROBO_INTERACTIVE) {
    window.ROBO_INTERACTIVE.initVideo(m.id);
    window.ROBO_INTERACTIVE.renderMiniLab(m.id, document.getElementById('miniLabBox'));
    window.ROBO_INTERACTIVE.renderQuickCheck(m.id, document.getElementById('quickCheckBox'));
  }
}

function selectModule(id) {
  activeId = id;
  renderList(document.getElementById('modSearch').value);
  renderModule();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleDone(id) {
  if (doneSet.has(id)) doneSet.delete(id);
  else doneSet.add(id);
  saveDone();
  updateProgress();
  renderList(document.getElementById('modSearch').value);
  renderModule();
}

function copyCode() {
  const txt = document.getElementById('modCode').textContent;
  navigator.clipboard.writeText(txt).then(() => {
    const btn = document.querySelector('.copy-btn');
    if (btn) {
      btn.textContent = '✅ Tersalin!';
      setTimeout(() => { btn.textContent = '📋 Salin Kode'; }, 1800);
    }
  }).catch(() => {});
}

document.getElementById('modSearch').addEventListener('input', (e) => renderList(e.target.value));
document.querySelectorAll('#levelFilters .lvl-pill').forEach((pill) => {
  pill.addEventListener('click', () => {
    activeLevel = pill.dataset.lvl;
    document.querySelectorAll('#levelFilters .lvl-pill').forEach((p) => p.classList.toggle('active', p === pill));
    renderList(document.getElementById('modSearch').value);
  });
});
updateProgress();
renderList();
renderModule();
