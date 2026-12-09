/* ROBO LAB — HD Animated Video Explainer, 10 Module Mini-Labs & Quick Checks */
'use strict';

window.ROBO_INTERACTIVE = (function () {
  let animId = 0;
  let playing = true;
  let soundOn = true;
  let speed = 1;
  let tSec = 0;
  let lastTs = 0;
  let lastSpokenScene = -1;
  let idVoice = null;
  let customAudioFiles = [];
  let audioListLoaded = false;
  let activeAudioEl = null;
  const DURATION = 18;

  if (location.protocol.startsWith('http')) {
    fetch('/api/audio-list')
      .then((r) => r.json())
      .then((d) => {
        if (d && Array.isArray(d.files)) customAudioFiles = d.files;
        audioListLoaded = true;
      })
      .catch(() => { audioListLoaded = true; });
  }

  function findCustomAudio(modId, sceneIdx) {
    const partRegex = new RegExp(`^modul-${modId}-${sceneIdx + 1}\\.(mp3|wav|m4a|ogg)$`, 'i');
    const partHit = customAudioFiles.find((f) => partRegex.test(f));
    if (partHit) return { file: partHit, perPart: true };
    const fullRegex = new RegExp(`^modul-${modId}\\.(mp3|wav|m4a|ogg)$`, 'i');
    const fullHit = customAudioFiles.find((f) => fullRegex.test(f));
    if (fullHit) return { file: fullHit, perPart: false };
    return null;
  }

  const VOICE_SCRIPTS = {
    1: [
      'Bagian satu. Sensor membaca kondisi lingkungan seperti suhu atau jarak, lalu mengirim datanya ke mikrokontroler.',
      'Bagian dua. Modul ESP32 mengolah data sensor dan mengirimkannya lewat jaringan Wi-Fi menuju cloud dashboard.',
      'Bagian tiga. Pada breadboard, lubang tengah terhubung vertikal per kolom, sedangkan rel daya atas terhubung horizontal.'
    ],
    2: [
      'Bagian satu. Pin lima volt Arduino mendorong arus ke lampu LED. Tanpa resistor, arus listrik menjadi terlalu besar dan bisa merusak komponen.',
      'Bagian dua. Resistor dua ratus dua puluh ohm membatasi arus sesuai hukum Ohm agar LED tetap aman.',
      'Bagian tiga. Dengan arus sekitar tiga belas koma enam miliampere, lampu LED menyala terang dan awet.'
    ],
    3: [
      'Bagian satu. Perintah digital write high mengirim tegangan lima volt ke pin tiga belas sehingga lampu LED menyala.',
      'Bagian dua. Perintah digital write low menurunkan tegangan ke nol volt sehingga membentuk pola kedip digital.',
      'Bagian tiga. Perintah tone delapan ratus delapan puluh hertz membunyikan suara alarm pada buzzer.'
    ],
    4: [
      'Bagian satu. Saat ruangan kosong, sensor gerak PIR menjaga sinyal keluaran tetap pada kondisi rendah atau nol volt.',
      'Bagian dua. Ketika ada orang melintas di depan sensor inframerah, sinyal keluaran langsung berubah menjadi tinggi.',
      'Bagian tiga. Arduino membaca sinyal tersebut lalu mengaktifkan alarm keamanan secara otomatis.'
    ],
    5: [
      'Bagian satu. Putaran potensiometer mengubah tegangan analog menjadi angka nol sampai seribu dua puluh tiga pada pin analog nol.',
      'Bagian dua. Fungsi map mengubah rentang angka tersebut menjadi sudut putaran servo dari nol hingga seratus delapan puluh derajat.',
      'Bagian tiga. Sinyal modulasi lebar pulsa menggerakkan lengan motor servo secara presisi.'
    ],
    6: [
      'Bagian satu. Sensor suhu dan kelembapan mengukur temperatur ruangan dalam derajat Celcius serta kelembapan udara dalam persen.',
      'Bagian dua. Ketika suhu ruangan naik melewati batas tiga puluh derajat, logika kendali aktif secara otomatis.',
      'Bagian tiga. Kipas pendingin langsung berputar untuk menjaga suhu ruangan tetap stabil.'
    ],
    7: [
      'Bagian satu. Pin pemicu pada sensor ultrasonik memancarkan gelombang suara berfrekuensi tinggi ke depan.',
      'Bagian dua. Gelombang suara memantul saat mengenai objek lalu diterima kembali oleh pin penerima.',
      'Bagian tiga. Jarak benda dihitung dari waktu pantul gelombang suara dalam satuan sentimeter.'
    ],
    8: [
      'Bagian satu. Komunikasi dua kabel sangat hemat pin karena hanya memakai jalur data dan jalur clock.',
      'Bagian dua. Sinyal clock menyinkronkan pengiriman bit data menuju layar penampil.',
      'Bagian tiga. Layar menampilkan bacaan suhu dan status perangkat secara langsung.'
    ],
    9: [
      'Bagian satu. Sinyal kecil lima volt dari Arduino mengaktifkan kumparan elektromagnetik di dalam modul relai.',
      'Bagian dua. Saklar internal relai menutup sehingga dapat mengalirkan daya ke beban yang lebih besar dengan aman.',
      'Bagian tiga. Pengatur kecepatan mengatur putaran baling-baling motor arus searah.'
    ],
    10: [
      'Bagian satu. Papan mikrokontroler terhubung ke jaringan Wi-Fi untuk mengakses internet.',
      'Bagian dua. Data sensor dikemas menjadi format data terstruktur lalu dikirim ke server broker.',
      'Bagian tiga. Dasbor web menerima data tersebut secara langsung untuk menampilkan grafik pemantauan.'
    ]
  };

  function pickIndonesianVoice() {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const idVoices = voices.filter((v) => /^id([-_]|$)/i.test(v.lang) || /indones/i.test(v.name));
    if (!idVoices.length) return null;
    return (
      idVoices.find((v) => /natural|online|gadis|ardi|google/i.test(v.name)) ||
      idVoices[0]
    );
  }

  if ('speechSynthesis' in window) {
    idVoice = pickIndonesianVoice();
    window.speechSynthesis.onvoiceschanged = () => {
      const prev = idVoice;
      idVoice = pickIndonesianVoice();
      if (!prev && idVoice && playing && soundOn && lastSpokenScene >= 0) {
        const activeMod = document.querySelector('.mod-item.active');
        if (activeMod) {
          const m = activeMod.textContent.match(/MODUL\s+(\d+)/);
          if (m) speakScene(+m[1], lastSpokenScene);
        }
      }
    };
    window.addEventListener('beforeunload', () => window.speechSynthesis.cancel());
  }

  function stopVoice() {
    if (activeAudioEl) {
      try {
        activeAudioEl.pause();
        activeAudioEl = null;
      } catch (e) {}
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  function speakScene(modId, sceneIdx, seekTime) {
    if (!soundOn || !playing) return;

    const custom = findCustomAudio(modId, sceneIdx);
    if (custom) {
      try {
        stopVoice();
        const aud = new Audio('/audio/' + encodeURIComponent(custom.file));
        aud.playbackRate = speed;
        if (!custom.perPart && typeof seekTime === 'number') {
          aud.currentTime = Math.max(0, seekTime);
        }
        activeAudioEl = aud;
        aud.play().catch(() => {});
        return;
      } catch (e) {}
    }

    if (!('speechSynthesis' in window)) return;
    const scripts = VOICE_SCRIPTS[modId] || VOICE_SCRIPTS[1];
    const txt = scripts[sceneIdx];
    if (!txt) return;
    try {
      if (!idVoice) idVoice = pickIndonesianVoice();
      // Only speak via speechSynthesis when an Indonesian voice is actually available
      if (!idVoice) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(txt);
      if (idVoice) u.voice = idVoice;
      u.lang = 'id-ID';
      u.rate = speed === 1 ? 0.96 : 1.25;
      u.pitch = 1.0;
      u.volume = 1.0;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  const CAPTIONS = {
    1: [
      [0, 'Bagian 1/3: Sensor membaca kondisi fisik (suhu, jarak, cahaya) dan mengirim sinyal ke Mikrokontroler.'],
      [4, 'Bagian 2/3: ESP32/Mikrokontroler memproses data lalu mengirimkannya ke Cloud Dashboard via Wi-Fi.'],
      [8, 'Bagian 3/3: Di breadboard, kolom tengah (a–e) terhubung vertikal, sedangkan rel daya (+ / −) horizontal.']
    ],
    2: [
      [0, 'Bagian 1/3: Pin 5V Arduino mendorong arus ke LED — tanpa resistor, arus melonjak berbahaya!'],
      [4, 'Bagian 2/3: Resistor 220 Ω (Merah–Merah–Cokelat) membatasi arus sesuai Hukum Ohm (I = V / R).'],
      [8, 'Bagian 3/3: Dengan arus aman ~13.6 mA, LED menyala stabil dan komponen tetap awet.']
    ],
    3: [
      [0, 'Bagian 1/3: digitalWrite(13, HIGH) mengirim tegangan 5V untuk menyalakan indikator LED.'],
      [4, 'Bagian 2/3: digitalWrite(13, LOW) menurunkan tegangan ke 0V sehingga membentuk sinyal pulsa kotak.'],
      [8, 'Bagian 3/3: tone(8, 880) membangkitkan frekuensi 880 Hz untuk membunyikan alarm Buzzer.']
    ],
    4: [
      [0, 'Bagian 1/3: Saat area kosong, sensor PIR menjaga sinyal output pada kondisi LOW (0V).'],
      [4, 'Bagian 2/3: Ketika tubuh manusia memasuki zona inframerah PIR, sinyal OUT langsung naik ke HIGH!'],
      [8, 'Bagian 3/3: Arduino membaca digitalRead() == HIGH dan mengaktifkan alarm keamanan IoT.']
    ],
    5: [
      [0, 'Bagian 1/3: Putaran Potensiometer mengubah tegangan analog menjadi angka ADC 0–1023 di pin A0.'],
      [4, 'Bagian 2/3: Fungsi map() menerjemahkan 0–1023 menjadi sudut putaran Servo 0° hingga 180°.'],
      [8, 'Bagian 3/3: Sinyal PWM mengatur lebar pulsa secara presisi untuk menggerakkan lengan Servo.']
    ],
    6: [
      [0, 'Bagian 1/3: Sensor DHT11 membaca suhu (°C) dan kelembapan udara (%) secara berkala.'],
      [4, 'Bagian 2/3: Ketika suhu naik melewati ambang batas (> 30°C), logika kontrol aktif otomatis.'],
      [8, 'Bagian 3/3: Kipas pendingin langsung berputar untuk menstabilkan suhu ruangan/greenhouse.']
    ],
    7: [
      [0, 'Bagian 1/3: Pin TRIG memicu sensor HC-SR04 memancarkan gelombang ultrasonik 40 kHz.'],
      [4, 'Bagian 2/3: Gelombang memantul ketika mengenai objek di depannya dan kembali ke pin ECHO.'],
      [8, 'Bagian 3/3: Jarak dihitung dari waktu pantul: Jarak = (Durasi × 0.034) / 2 cm.']
    ],
    8: [
      [0, 'Bagian 1/3: Bus I2C menghemat pin karena hanya memakai 2 jalur: SDA (A4) dan SCL (A5).'],
      [4, 'Bagian 2/3: Pulsa clock SCL menyinkronkan pengiriman bit data alamat 0x27 ke layar LCD.'],
      [8, 'Bagian 3/3: Layar LCD 16x2 I2C menampilkan pembacaan suhu & status perangkat secara real-time.']
    ],
    9: [
      [0, 'Bagian 1/3: Arus kecil dari pin Arduino (5V) mengalir mengaktifkan kumparan elektromagnetik Relay.'],
      [4, 'Bagian 2/3: Saklar internal Relay tertarik menutup sehingga menyalurkan daya ke beban lebih besar.'],
      [8, 'Bagian 3/3: Driver PWM (IN1, IN2) mengatur kecepatan dan putaran baling-baling Motor DC.']
    ],
    10: [
      [0, 'Bagian 1/3: ESP32 DevKit terhubung ke jaringan Wi-Fi untuk berkomunikasi dengan internet.'],
      [4, 'Bagian 2/3: Data sensor dikemas menjadi paket JSON lalu di-Publish ke MQTT Broker.'],
      [8, 'Bagian 3/3: Dashboard web melakukan Subscribe ke topik Broker dan memperbarui grafik seketika.']
    ]
  };

  function getSceneIndex(t) {
    return t < 6 ? 0 : t < 12 ? 1 : 2;
  }

  function getCaption(modId, t) {
    const list = CAPTIONS[modId] || CAPTIONS[1];
    return list[getSceneIndex(t)][1];
  }

  function drawScene(ctx, w, h, modId, t) {
    ctx.clearRect(0, 0, w, h);

    // Subtle atmospheric radial spotlight
    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, w * 0.65);
    bgGrad.addColorStop(0, 'rgba(0, 184, 217, 0.14)');
    bgGrad.addColorStop(1, 'rgba(5, 13, 28, 0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Precision grid
    ctx.strokeStyle = 'rgba(0, 184, 217, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 30) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 30) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const rRect = (x, y, bw, bh, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + bw - r, y);
      ctx.quadraticCurveTo(x + bw, y, x + bw, y + r);
      ctx.lineTo(x + bw, y + bh - r);
      ctx.quadraticCurveTo(x + bw, y + bh, x + bw - r, y + bh);
      ctx.lineTo(x + r, y + bh);
      ctx.quadraticCurveTo(x, y + bh, x, y + bh - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    const compact = w < 460;

    const box = (x, y, bw, bh, title, sub, col = '#102d54', border = '#00b8d9', glow = false) => {
      ctx.save();
      if (glow) {
        ctx.shadowColor = border;
        ctx.shadowBlur = 18;
      }
      const g = ctx.createLinearGradient(x, y, x, y + bh);
      g.addColorStop(0, col);
      g.addColorStop(1, '#08172e');
      ctx.fillStyle = g;
      ctx.strokeStyle = border;
      ctx.lineWidth = 2;
      rRect(x, y, bw, bh, compact ? 10 : 14);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#ffffff';
      ctx.font = compact ? 'bold 11px system-ui,sans-serif' : 'bold 13.5px system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(title, x + bw / 2, y + bh / 2 - (sub ? 6 : -4), bw - 8);
      if (sub) {
        ctx.fillStyle = '#9fe7ff';
        ctx.font = compact ? '9.5px system-ui,sans-serif' : '11.5px system-ui,sans-serif';
        ctx.fillText(sub, x + bw / 2, y + bh / 2 + 12, bw - 8);
      }
    };

    const wireFlow = (x1, y1, x2, y2, phase, color = '#7cffb2', count = 3) => {
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 184, 217, 0.32)';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -t * 36;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < count; i++) {
        const p = ((phase + i / count) % 1 + 1) % 1;
        const px = x1 + (x2 - x1) * p;
        const py = y1 + (y2 - y1) * p;
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    };

    const drawLED = (lx, ly, r, color, on, intensity = 1) => {
      ctx.save();
      if (on) {
        const halo = ctx.createRadialGradient(lx, ly, 4, lx, ly, r * 2.4);
        halo.addColorStop(0, color);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.75 * intensity;
        ctx.fillStyle = halo;
        ctx.beginPath(); ctx.arc(lx, ly, r * 2.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = on ? color : '#283548';
      ctx.strokeStyle = on ? '#ffffff' : '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(lx, ly, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = on ? '#041224' : '#94a3b8';
      ctx.font = 'bold 12px system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LED', lx, ly + 4);
      ctx.restore();
    };

    const drawHud = (label) => {
      const idx = getSceneIndex(t) + 1;
      const hudText = `MODUL ${modId} · BAGIAN ${idx}/3 · ${label}`;
      ctx.save();
      ctx.font = compact ? 'bold 9.5px system-ui,sans-serif' : 'bold 11px system-ui,sans-serif';
      const tw = ctx.measureText(hudText).width;
      const pillW = Math.min(w - 20, tw + 24);
      ctx.fillStyle = 'rgba(0, 184, 217, 0.16)';
      ctx.strokeStyle = 'rgba(0, 184, 217, 0.48)';
      ctx.lineWidth = 1;
      rRect(10, 10, pillW, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9beeff';
      ctx.textAlign = 'left';
      ctx.fillText(hudText, 22, 26, pillW - 24);
      ctx.restore();
    };

    const drawFooter = (text, accent = '#7cffb2') => {
      ctx.save();
      ctx.fillStyle = 'rgba(6, 16, 34, 0.78)';
      ctx.strokeStyle = 'rgba(0, 184, 217, 0.25)';
      ctx.lineWidth = 1;
      rRect(10, h - 34, w - 20, 24, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.font = compact ? 'bold 10px ui-monospace,Consolas,monospace' : 'bold 11.5px ui-monospace,Consolas,monospace';
      ctx.textAlign = 'center';
      ctx.fillText(text, w * 0.5, h - 18, w - 32);
      ctx.restore();
    };

    const cy = h * 0.47;
    const cx = w * 0.5;
    const pad = compact ? 10 : Math.max(20, w * 0.05);
    const gap = compact ? 16 : 34;
    const bw = Math.min(156, Math.max(76, Math.floor((w - pad * 2 - gap * 2) / 3)));
    const xL = pad;
    const xR = w - pad - bw;
    const sceneIdx = getSceneIndex(t);

    if (modId === 1) {
      drawHud('ARSITEKTUR & BREADBOARD');
      if (sceneIdx < 2) {
        const midExtra = compact ? 4 : 12;
        box(xL, cy - 38, bw, 76, '📡 Sensor', 'Input Lingkungan', '#102d54', '#00b8d9', sceneIdx === 0);
        box(cx - (bw + midExtra) / 2, cy - 42, bw + midExtra, 84, '⚡ ESP32 / Uno', 'Olah Data IoT', '#0b4b6b', '#22d3ee', true);
        box(xR, cy - 38, bw, 76, '☁️ Cloud IoT', 'Dashboard Web', '#272262', '#8b5cf6', sceneIdx === 1);
        wireFlow(xL + bw, cy, cx - (bw + midExtra) / 2, cy, t * 0.65, '#7cffb2', 3);
        wireFlow(cx + (bw + midExtra) / 2, cy, xR, cy, t * 0.65 + 0.3, '#a78bfa', 3);
        drawFooter(sceneIdx === 0 ? 'DATA IN: Pembacaan sensor masuk ke pin GPIO / ADC' : 'WI-FI TX: Payload dikirim ke Cloud Dashboard', '#7cffb2');
      } else {
        const bbW = Math.min(430, w - 48);
        const bbX = cx - bbW / 2;
        rRect(bbX, cy - 66, bbW, 132, 12);
        ctx.fillStyle = '#ebe8dc';
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Top red & blue power rails (horizontal)
        ctx.fillStyle = 'rgba(239, 68, 68, 0.24)';
        ctx.fillRect(bbX + 18, cy - 54, bbW - 36, 14);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(bbX + 18, cy - 56, bbW - 36, 2);

        const cols = 10;
        const stepX = (bbW - 60) / (cols - 1);
        const activeCol = Math.floor(t * 2.2) % cols;
        const colX = bbX + 30 + activeCol * stepX;
        ctx.fillStyle = 'rgba(0, 184, 217, 0.35)';
        rRect(colX - 10, cy - 28, 20, 74, 5);
        ctx.fill();

        for (let c = 0; c < cols; c++) {
          for (let r = 0; r < 4; r++) {
            ctx.fillStyle = c === activeCol ? '#0284c7' : '#1e293b';
            ctx.fillRect(bbX + 26 + c * stepX, cy - 22 + r * 17, 8, 8);
          }
        }
        drawFooter(`KOLOM ${activeCol + 1}: Lubang a–d terhubung vertikal | Rel (+) atas horizontal`, '#60a5fa');
      }
    } else if (modId === 2) {
      drawHud('HUKUM OHM & RESISTOR');
      const safe = t >= 6;
      box(xL, cy - 36, bw, 72, '🔋 Pin 5V', 'Sumber Daya', '#102d54', '#00b8d9', true);
      const resW = Math.min(136, w * 0.22);
      rRect(cx - resW / 2, cy - 22, resW, 44, 14);
      ctx.fillStyle = safe ? '#d9b98a' : '#471919';
      ctx.fill();
      ctx.strokeStyle = safe ? '#f59e0b' : '#ef4444';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (safe) {
        ['#dc2626', '#dc2626', '#78350f', '#eab308'].forEach((bc, i) => {
          ctx.fillStyle = bc;
          ctx.fillRect(cx - resW * 0.32 + i * (resW * 0.18), cy - 21, 10, 42);
        });
      }
      const ledX = xR + bw * 0.5;
      wireFlow(xL + bw, cy, cx - resW / 2, cy, t * (safe ? 0.65 : 1.7), safe ? '#7cffb2' : '#ff6b6b');
      wireFlow(cx + resW / 2, cy, ledX - 30, cy, t * (safe ? 0.65 : 1.7), safe ? '#7cffb2' : '#ff6b6b');
      drawLED(ledX, cy, 30, safe ? '#ff4d4f' : '#ff9999', true, safe ? 1 : 0.45);
      drawFooter(safe ? 'V = 5V | R = 220 Ω | Arus Aman = 13.6 mA (LED Stabil)' : '⚠️ TANPA RESISTOR: Arus melonjak tinggi — LED berisiko rusak!', safe ? '#7cffb2' : '#ff6b6b');
    } else if (modId === 3) {
      drawHud('DIGITAL OUTPUT & BUZZER');
      const hi = Math.floor(t * 1.5) % 2 === 0;
      box(xL, cy - 48, bw, 70, '🟦 Pin D13', hi ? 'HIGH (5V)' : 'LOW (0V)', '#102d54', hi ? '#7cffb2' : '#475569', hi);
      wireFlow(xL + bw, cy - 13, cx - 32, cy - 13, t * 1.1, hi ? '#7cffb2' : '#475569');
      drawLED(cx, cy - 13, 30, '#facc15', hi, 1);

      // Oscilloscope square wave bar
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const sx = 30 + i * ((w - 60) / 12);
        const nx = 30 + (i + 1) * ((w - 60) / 12);
        const sy = (i + Math.floor(t * 2)) % 2 === 0 ? h - 78 : h - 52;
        const ny = (i + 1 + Math.floor(t * 2)) % 2 === 0 ? h - 78 : h - 52;
        if (i === 0) ctx.moveTo(sx, sy);
        ctx.lineTo(nx, sy);
        ctx.lineTo(nx, ny);
      }
      ctx.stroke();

      const buzOn = t >= 12;
      box(xR, cy - 48, bw, 70, '🔔 Buzzer', buzOn ? 'tone(8, 880)' : 'Standby', '#102d54', buzOn ? '#f59e0b' : '#475569', buzOn);
      if (buzOn) {
        for (let k = 0; k < 2; k++) {
          const rWave = ((t * 42 + k * 24) % 44) + 22;
          ctx.strokeStyle = `rgba(251, 191, 36, ${1 - (rWave - 22) / 44})`;
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(xR + bw * 0.5, cy - 13, rWave, 0, Math.PI * 2); ctx.stroke();
        }
      }
      drawFooter(`D13: ${hi ? 'HIGH (5V)' : 'LOW (0V)'} | Buzzer Pin D8: ${buzOn ? '880 Hz AKTIF' : 'Siaga'}`, hi ? '#7cffb2' : '#9beeff');
    } else if (modId === 4) {
      drawHud('PUSH BUTTON & SENSOR PIR');
      const detected = t >= 6 && t <= 16;
      const px = xL + 20 + ((t / DURATION) * (cx - xL - 80));
      ctx.fillStyle = detected ? 'rgba(46, 204, 113, 0.18)' : 'rgba(148, 163, 184, 0.08)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(xL, cy - 64);
      ctx.lineTo(xL, cy + 64);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = detected ? '#7cffb2' : '#94a3b8';
      ctx.beginPath(); ctx.arc(px, cy - 20, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(px - 8, cy - 6, 16, 36);
      box(cx - bw / 2, cy - 36, bw, 72, '👁️ Sensor PIR', detected ? 'OUT: HIGH!' : 'OUT: LOW', detected ? '#14532d' : '#102d54', detected ? '#2ecc71' : '#00b8d9', detected);
      wireFlow(cx + bw / 2, cy, xR, cy, t * 1.1, detected ? '#7cffb2' : '#475569');
      box(xR, cy - 34, bw, 68, '🚨 Alarm IoT', detected ? 'AKTIF!' : 'Standby', detected ? '#7f1d1d' : '#1e293b', detected ? '#ef4444' : '#475569', detected);
      drawFooter(detected ? 'STATUS PIR: HIGH (1) — Gerakan terdeteksi, alarm aktif!' : 'STATUS PIR: LOW (0) — Area aman, tidak ada pergerakan', detected ? '#7cffb2' : '#9beeff');
    } else if (modId === 5) {
      drawHud('ANALOG INPUT & PWM SERVO');
      const ratio = (Math.sin(t * 1.1) + 1) / 2;
      const adc = Math.round(ratio * 1023);
      const deg = Math.round(ratio * 180);
      box(xL, cy - 38, bw, 76, '🎛️ Potensio A0', 'ADC: ' + adc, '#102d54', '#00b8d9', true);
      wireFlow(xL + bw, cy, cx - bw / 2, cy, t * 0.9, '#60a5fa');
      box(cx - bw / 2, cy - 34, bw, 68, 'PWM · map()', 'Sudut: ' + deg + '°', '#1e293b', '#8b5cf6', true);
      wireFlow(cx + bw / 2, cy, xR + 10, cy, t * 0.9, '#c084fc');
      const sx = xR + bw * 0.55;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sx, cy + 12, 54, Math.PI, 0); ctx.stroke();
      ctx.save();
      ctx.translate(sx, cy + 12);
      ctx.fillStyle = '#2563eb';
      rRect(-34, -18, 68, 42, 8);
      ctx.fill();
      ctx.rotate(ratio * Math.PI - Math.PI / 2);
      ctx.fillStyle = '#f8fafc';
      rRect(-6, -52, 12, 56, 6);
      ctx.fill();
      ctx.restore();
      drawFooter(`analogRead(A0) = ${adc}  →  PWM Duty = ${Math.round(ratio * 100)}%  →  Servo = ${deg}°`, '#c4b5fd');
    } else if (modId === 6) {
      drawHud('DHT11 & OTOMATISASI KIPAS');
      const temp = Math.round(24 + Math.sin(t * 0.75) * 9);
      const fanOn = temp > 29;
      box(xL, cy - 38, bw, 76, '🌡️ DHT11', `${temp} °C · 62% RH`, '#102d54', fanOn ? '#f97316' : '#00b8d9', true);
      wireFlow(xL + bw, cy, cx - bw / 2, cy, t * 0.85, fanOn ? '#fb923c' : '#7cffb2');
      box(cx - bw / 2, cy - 34, bw, 68, 'if (temp > 29)', fanOn ? 'Kipas: ON' : 'Kipas: OFF', '#102d54', fanOn ? '#2ecc71' : '#64748b', fanOn);
      wireFlow(cx + bw / 2, cy, xR + 10, cy, t * 0.85, fanOn ? '#7cffb2' : '#475569');
      const fx = xR + bw * 0.55;
      ctx.save();
      ctx.translate(fx, cy);
      ctx.strokeStyle = fanOn ? 'rgba(0, 229, 255, 0.45)' : 'rgba(100,116,139,0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
      if (fanOn) ctx.rotate(t * 7);
      ctx.fillStyle = fanOn ? '#00e5ff' : '#475569';
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        rRect(-6, 4, 12, 32, 6);
        ctx.fill();
      }
      ctx.restore();
      drawFooter(`SUHU DHT11: ${temp}°C | KELEMBAPAN: 62% | KIPAS: ${fanOn ? 'MENYALA OTOMATIS' : 'STANDBY'}`, fanOn ? '#7cffb2' : '#9beeff');
    } else if (modId === 7) {
      drawHud('RADAR ULTRASONIK HC-SR04');
      const dist = Math.round(36 + Math.sin(t * 0.9) * 24);
      const danger = dist < 30;
      const maxSpan = xR - (xL + bw) - 20;
      const objX = xL + bw + 30 + ((dist - 12) / 48) * Math.max(80, maxSpan);
      box(xL, cy - 38, bw, 76, '📡 HC-SR04', `Jarak: ${dist} cm`, '#102d54', danger ? '#ef4444' : '#00b8d9', true);
      for (let k = 0; k < 2; k++) {
        const span = Math.max(40, objX - (xL + bw + 8));
        const wx = xL + bw + 8 + ((t * 145 + k * (span / 2)) % span);
        ctx.strokeStyle = danger ? '#ff6b6b' : '#22d3ee';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(wx, cy, 16, -0.75, 0.75); ctx.stroke();
      }
      box(Math.min(xR + 20, objX), cy - 40, Math.min(90, bw), 80, '🚗', danger ? 'DEKAT!' : 'Aman', danger ? '#7f1d1d' : '#1e293b', danger ? '#ef4444' : '#64748b', danger);
      drawFooter(`FREKUENSI: 40 kHz | JARAK TERUKUR: ${dist} cm | STATUS: ${danger ? '⚠️ BAHAYA (< 30 cm)' : '✅ AMAN'}`, danger ? '#ff6b6b' : '#7cffb2');
    } else if (modId === 8) {
      drawHud('DISPLAY I2C · SDA & SCL');
      box(xL, cy - 42, bw, 84, '🟦 Arduino Uno', 'A4 SDA · A5 SCL', '#102d54', '#00b8d9', true);
      const lcdW = Math.min(240, Math.max(130, w - xL * 2 - bw - (compact ? 24 : 44)));
      const lcdX = w - xL - lcdW;
      wireFlow(xL + bw, cy - 16, lcdX, cy - 16, t * 1.3, '#2ecc71');
      wireFlow(xL + bw, cy + 16, lcdX, cy + 16, t * 1.3 + 0.4, '#60a5fa');
      rRect(lcdX, cy - 54, lcdW, 108, 12);
      ctx.fillStyle = '#157a3c';
      ctx.fill();
      ctx.strokeStyle = '#2ecc71';
      ctx.lineWidth = 2;
      ctx.stroke();
      rRect(lcdX + 12, cy - 40, lcdW - 24, 80, 6);
      ctx.fillStyle = '#8fd14f';
      ctx.fill();
      ctx.fillStyle = '#10260a';
      ctx.font = compact ? 'bold 12px ui-monospace,monospace' : 'bold 14.5px ui-monospace,monospace';
      ctx.textAlign = 'left';
      ctx.fillText('ROBO LAB I2C', lcdX + 20, cy - 8, lcdW - 40);
      ctx.fillText(`Suhu: ${(26 + Math.sin(t) * 1.5).toFixed(1)} C`, lcdX + 20, cy + 20, lcdW - 40);
      drawFooter('BUS I2C: Alamat 0x27 | Pin A4 (SDA) & A5 (SCL) aktif mengirim karakter', '#7cffb2');
    } else if (modId === 9) {
      drawHud('RELAY MODULE & MOTOR DC');
      const on = Math.floor(t / 3) % 2 === 1;
      box(xL, cy - 36, bw, 72, '🟦 Pin D5 PWM', on ? 'ON (PWM 220)' : 'OFF (0)', '#102d54', on ? '#7cffb2' : '#475569', on);
      wireFlow(xL + bw, cy, cx - bw / 2, cy, t * 1.0, on ? '#7cffb2' : '#475569');
      box(cx - bw / 2, cy - 36, bw, 72, '🔌 Relay', on ? 'Kontak Tutup' : 'Terbuka', on ? '#14532d' : '#1e293b', on ? '#2ecc71' : '#64748b', on);
      wireFlow(cx + bw / 2, cy, xR + 10, cy, t * 1.0, on ? '#22d3ee' : '#475569');
      const mx = xR + bw * 0.55;
      ctx.save();
      ctx.translate(mx, cy);
      ctx.strokeStyle = on ? 'rgba(0, 184, 217, 0.45)' : 'rgba(100,116,139,0.2)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke();
      if (on) ctx.rotate(t * 8);
      ctx.fillStyle = on ? '#00b8d9' : '#475569';
      rRect(-34, -7, 68, 14, 7); ctx.fill();
      rRect(-7, -34, 14, 68, 7); ctx.fill();
      ctx.restore();
      drawFooter(`RELAY: ${on ? 'TERTUTUP (ON)' : 'TERBUKA (OFF)'} | MOTOR DC PWM: ${on ? '220/255 (86%)' : '0/255 (0%)'}`, on ? '#7cffb2' : '#9beeff');
    } else {
      drawHud('ESP32 WI-FI & MQTT CLOUD');
      const midExtra = compact ? 4 : 12;
      box(xL, cy - 38, bw, 76, '⚡ ESP32', 'Wi-Fi Connected', '#0b4b6b', '#22d3ee', sceneIdx === 0);
      box(cx - (bw + midExtra) / 2, cy - 42, bw + midExtra, 84, '📨 MQTT Broker', 'Publish/Subscribe', '#1e3a8a', '#60a5fa', sceneIdx === 1);
      box(xR, cy - 38, bw, 76, '📱 Dashboard', '{"suhu":26.5}', '#272262', '#8b5cf6', sceneIdx === 2);
      wireFlow(xL + bw, cy, cx - (bw + midExtra) / 2, cy, t * 0.85, '#7cffb2');
      wireFlow(cx + (bw + midExtra) / 2, cy, xR, cy, t * 0.85 + 0.35, '#c084fc');
      drawFooter('TOPIK: robolab/node1/telemetri  →  {"suhu": 26.5, "status": "ONLINE"}', '#c4b5fd');
    }
  }

  function initVideo(modId) {
    cancelAnimationFrame(animId);
    stopVoice();
    lastSpokenScene = -1;
    const cv = document.getElementById('modVideoCanvas');
    const scrub = document.getElementById('vScrub');
    const timeEl = document.getElementById('vTime');
    const capEl = document.getElementById('vCaption');
    const playBtn = document.getElementById('vPlayBtn');
    const spdBtn = document.getElementById('vSpdBtn');
    const overlay = document.getElementById('vOverlay');
    const chapBtns = Array.from(document.querySelectorAll('#vChapters .v-chap'));
    if (!cv) return;

    const ctx = cv.getContext('2d');
    tSec = 0;
    playing = false;
    lastTs = performance.now();

    function syncUI(forceSpeak = false) {
      if (scrub) scrub.value = ((tSec / DURATION) * 100).toFixed(1);
      if (timeEl) timeEl.textContent = `${tSec.toFixed(1)}s / ${DURATION}s`;
      if (capEl) capEl.textContent = getCaption(modId, tSec);
      if (playBtn) playBtn.textContent = playing ? '⏸ Jeda' : '▶ Putar';
      if (overlay) overlay.classList.toggle('hidden', playing);
      const idx = getSceneIndex(tSec);
      chapBtns.forEach((b, i) => b.classList.toggle('active', i === idx));
      if (playing && soundOn && (forceSpeak || idx !== lastSpokenScene)) {
        const custom = findCustomAudio(modId, idx);
        if (custom && !custom.perPart && activeAudioEl && !forceSpeak && lastSpokenScene >= 0) {
          lastSpokenScene = idx;
        } else {
          lastSpokenScene = idx;
          speakScene(modId, idx, tSec);
        }
      }
    }

    function startPlayback() {
      playing = true;
      lastTs = performance.now();
      lastSpokenScene = -1;
      syncUI(true);
    }

    if (overlay) {
      overlay.onclick = startPlayback;
    }

    function frame(now) {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      if (playing) {
        const nextT = tSec + dt * speed;
        if (nextT >= DURATION) {
          tSec = 0;
          lastSpokenScene = -1;
        } else {
          tSec = nextT;
        }
      }
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = cv.clientWidth || 640;
      const h = cv.clientHeight || 260;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawScene(ctx, w, h, modId, tSec);
      syncUI(false);
      animId = requestAnimationFrame(frame);
    }

    if (playBtn) {
      playBtn.onclick = () => {
        playing = !playing;
        if (!playing) stopVoice();
        syncUI(playing);
      };
    }
    if (spdBtn) {
      spdBtn.onclick = () => {
        speed = speed === 1 ? 1.5 : 1;
        spdBtn.textContent = speed + 'x';
        if (playing && soundOn) syncUI(true);
      };
    }
    if (scrub) {
      scrub.oninput = () => {
        tSec = (parseFloat(scrub.value) / 100) * DURATION;
        lastSpokenScene = -1;
        syncUI(true);
      };
    }
    chapBtns.forEach((b) => {
      b.onclick = () => {
        tSec = parseFloat(b.dataset.t) || 0;
        playing = true;
        lastSpokenScene = -1;
        syncUI(true);
      };
    });
    const replayBtn = document.getElementById('vReplayBtn');
    if (replayBtn) {
      replayBtn.onclick = () => {
        tSec = 0;
        playing = true;
        lastSpokenScene = -1;
        syncUI(true);
      };
    }

    syncUI(false);
    animId = requestAnimationFrame(frame);
  }

  function renderMiniLab(modId, container) {
    if (!container) return;

    if (modId === 1) {
      let html = `<p style="margin:0;">Klik salah satu lubang di kolom (1–10) untuk melihat jalur koneksi vertikal pada breadboard:</p><div class="mini-bb-grid">`;
      for (let r = 0; r < 3; r++) {
        for (let c = 1; c <= 10; c++) {
          html += `<button type="button" class="mini-hole" data-col="${c}" onclick="ROBO_INTERACTIVE.bbClick(${c})">${'abc'[r]}${c}</button>`;
        }
      }
      html += `</div><div class="minilab-readout" id="mlOut">Pilih lubang breadboard di atas...</div>`;
      container.innerHTML = html;
      return;
    }

    if (modId === 2) {
      container.innerHTML = `
        <div class="minilab-row">
          <label>Tegangan: <input type="range" min="3" max="9" step="0.5" value="5" id="mlV" oninput="ROBO_INTERACTIVE.ohmUpdate()"> <span id="mlVVal">5V</span></label>
          <label>Resistor:
            <select class="minilab-input" id="mlR" onchange="ROBO_INTERACTIVE.ohmUpdate()">
              <option value="220">220 Ω</option>
              <option value="1000">1 kΩ (1000 Ω)</option>
              <option value="10000">10 kΩ (10000 Ω)</option>
            </select>
          </label>
        </div>
        <div class="minilab-readout" id="mlOut">Arus I = (5V - 2V) / 220 Ω = 13.6 mA (Aman & Terang!)</div>
      `;
      return;
    }

    if (modId === 3) {
      container.innerHTML = `
        <div class="minilab-row">
          <button type="button" class="v-btn" onclick="ROBO_INTERACTIVE.toggleLed(1)">💡 Nyalakan LED</button>
          <button type="button" class="v-btn" onclick="ROBO_INTERACTIVE.toggleLed(0)">🌑 Matikan LED</button>
          <button type="button" class="v-btn" onclick="ROBO_INTERACTIVE.beep()">🔔 Bunyikan Buzzer (880 Hz)</button>
        </div>
        <div class="minilab-readout" id="mlOut">Status Pin D13: LOW (0V) · Buzzer: Diam</div>
      `;
      return;
    }

    if (modId === 4) {
      container.innerHTML = `
        <div class="minilab-row">
          <button type="button" class="v-btn" onclick="ROBO_INTERACTIVE.pirSim(1)">🚶 Simulasikan Orang Lewat</button>
          <button type="button" class="v-btn" onclick="ROBO_INTERACTIVE.pirSim(0)">🛑 Area Kosong</button>
        </div>
        <div class="minilab-readout" id="mlOut">PIR OUT = LOW (0) · Tidak ada gerakan terdeteksi.</div>
      `;
      return;
    }

    if (modId === 5) {
      container.innerHTML = `
        <div class="minilab-row">
          <label>Potensiometer (A0): <input type="range" min="0" max="1023" value="512" id="mlPot" oninput="ROBO_INTERACTIVE.servoUpdate()"></label>
        </div>
        <div class="minilab-readout" id="mlOut">analogRead(A0) = 512 → map() → Sudut Servo = 90°</div>
      `;
      return;
    }

    if (modId === 6) {
      container.innerHTML = `
        <div class="minilab-row">
          <label>Suhu DHT11: <input type="range" min="18" max="42" value="27" id="mlT" oninput="ROBO_INTERACTIVE.dhtUpdate()"></label>
          <label>Kelembapan: <input type="range" min="30" max="95" value="60" id="mlH" oninput="ROBO_INTERACTIVE.dhtUpdate()"></label>
        </div>
        <div class="minilab-readout" id="mlOut">Suhu: 27°C · Lembap: 60% · Status Kipas: MATI (Ambang > 30°C)</div>
      `;
      return;
    }

    if (modId === 7) {
      container.innerHTML = `
        <div class="minilab-row">
          <label>Jarak Objek (HC-SR04): <input type="range" min="5" max="150" value="45" id="mlD" oninput="ROBO_INTERACTIVE.distUpdate()"></label>
        </div>
        <div class="minilab-readout" id="mlOut">Jarak: 45 cm · Status: Aman (Alarm aktif jika &lt; 30 cm)</div>
      `;
      return;
    }

    if (modId === 8) {
      container.innerHTML = `
        <div class="minilab-row">
          <input class="minilab-input" id="mlL1" maxlength="16" value="ROBO LAB IoT" placeholder="Baris 1 (max 16)">
          <input class="minilab-input" id="mlL2" maxlength="16" value="Suhu: 26.5 C" placeholder="Baris 2 (max 16)">
          <button type="button" class="v-btn" onclick="ROBO_INTERACTIVE.lcdSend()">🖥️ Kirim ke LCD I2C</button>
        </div>
        <div class="mini-lcd" id="mlLcd">ROBO LAB IoT<br>Suhu: 26.5 C</div>
      `;
      return;
    }

    if (modId === 9) {
      container.innerHTML = `
        <div class="minilab-row">
          <label>Kecepatan PWM (0–255): <input type="range" min="0" max="255" value="180" id="mlPwm" oninput="ROBO_INTERACTIVE.motorUpdate()"></label>
          <button type="button" class="v-btn" id="mlRelBtn" onclick="ROBO_INTERACTIVE.toggleRelay()">🔌 Relay: ON</button>
        </div>
        <div class="minilab-readout" id="mlOut">Relay: AKTIF · Motor DC berputar pada PWM 180 (71% daya)</div>
      `;
      return;
    }

    container.innerHTML = `
      <div class="minilab-row">
        <button type="button" class="v-btn" onclick="ROBO_INTERACTIVE.mqttPub()">📡 Publish Telemetri JSON</button>
      </div>
      <div class="minilab-readout" id="mlOut">Broker: broker.hivemq.com · Klik tombol untuk simulasi kirim JSON via MQTT.</div>
    `;
  }

  const QUICK_CHECKS = {
    1: { q: 'Pada breadboard, lubang a1, b1, c1, d1, e1 terhubung secara...', opts: ['Vertikal dalam satu kolom', 'Horizontal seluruh papan'], ans: 0 },
    2: { q: 'Berapa nilai resistor standar yang umum dipakai untuk LED pada 5V Arduino?', opts: ['220 Ω', '0 Ω (langsung hubung)'], ans: 0 },
    3: { q: 'Perintah untuk mematikan nada pada Buzzer adalah...', opts: ['noTone(pin)', 'digitalRead(pin)'], ans: 0 },
    4: { q: 'Mode pin Arduino yang mengaktifkan resistor tarik-atas internal adalah...', opts: ['INPUT_PULLUP', 'OUTPUT'], ans: 0 },
    5: { q: 'Fungsi analogRead() pada Arduino Uno menghasilkan rentang nilai...', opts: ['0 – 1023', '0 – 180'], ans: 0 },
    6: { q: 'Sensor DHT11 mengukur dua parameter sekaligus, yaitu...', opts: ['Suhu & Kelembapan', 'Jarak & Kecepatan'], ans: 0 },
    7: { q: 'Pin yang bertugas memancarkan gelombang suara pada HC-SR04 adalah...', opts: ['TRIG', 'ECHO'], ans: 0 },
    8: { q: 'Pada Arduino Uno R3, jalur SDA dan SCL terletak pada pin...', opts: ['A4 dan A5', 'D2 dan D3'], ans: 0 },
    9: { q: 'Fungsi utama Relay dalam rangkaian IoT adalah...', opts: ['Saklar terisolasi untuk beban daya lebih besar', 'Menggantikan fungsi sensor suhu'], ans: 0 },
    10: { q: 'Istilah mengirim data ke topik MQTT Broker adalah...', opts: ['Publish', 'Compile'], ans: 0 }
  };

  function renderQuickCheck(modId, container) {
    const qc = QUICK_CHECKS[modId];
    if (!qc || !container) return;
    container.innerHTML = `
      <p style="margin:0;font-weight:700;">${qc.q}</p>
      <div class="quick-opts">
        ${qc.opts.map((o, i) => `<button type="button" class="quick-opt" id="qopt_${i}" onclick="ROBO_INTERACTIVE.checkQuick(${modId}, ${i})">${o}</button>`).join('')}
      </div>
      <div id="qQuickRes" style="margin-top:8px;font-weight:700;"></div>
    `;
  }

  let relayOn = true;

  return {
    initVideo,
    renderMiniLab,
    renderQuickCheck,
    bbClick(col) {
      document.querySelectorAll('.mini-hole').forEach((h) => {
        h.classList.toggle('lit', +h.dataset.col === col);
      });
      const out = document.getElementById('mlOut');
      if (out) out.textContent = `Kolom ${col}: Lubang a${col}, b${col}, c${col} (serta d${col}, e${col}) saling terhubung listrik!`;
    },
    ohmUpdate() {
      const v = parseFloat(document.getElementById('mlV').value);
      const r = parseFloat(document.getElementById('mlR').value);
      document.getElementById('mlVVal').textContent = v + 'V';
      const iMa = Math.max(0, ((v - 2) / r) * 1000).toFixed(2);
      const status = iMa > 25 ? '⚠️ Arus terlalu besar!' : iMa < 2 ? '🌑 Redup' : '✅ Aman & Terang!';
      document.getElementById('mlOut').textContent = `Arus I = (${v}V - 2V) / ${r} Ω = ${iMa} mA (${status})`;
    },
    toggleLed(on) {
      document.getElementById('mlOut').textContent = on
        ? 'Status Pin D13: HIGH (5V) → LED MENYALA TERANG 💡'
        : 'Status Pin D13: LOW (0V) → LED PADAM 🌑';
    },
    beep() {
      try {
        const AC = new (window.AudioContext || window.webkitAudioContext)();
        const osc = AC.createOscillator();
        const g = AC.createGain();
        osc.type = 'square';
        osc.frequency.value = 880;
        g.gain.value = 0.04;
        osc.connect(g); g.connect(AC.destination);
        osc.start();
        setTimeout(() => { osc.stop(); AC.close(); }, 180);
      } catch (e) {}
      document.getElementById('mlOut').textContent = 'tone(8, 880) dijalankan → Buzzer berbunyi! 🔔';
    },
    pirSim(on) {
      document.getElementById('mlOut').textContent = on
        ? 'PIR OUT = HIGH (1) 🚨 Gerakan terdeteksi! Lampu/Alarm menyala.'
        : 'PIR OUT = LOW (0) · Area aman, tidak ada gerakan.';
    },
    servoUpdate() {
      const v = parseInt(document.getElementById('mlPot').value, 10);
      const deg = Math.round((v / 1023) * 180);
      document.getElementById('mlOut').textContent = `analogRead(A0) = ${v} → map() → Sudut Servo = ${deg}°`;
    },
    dhtUpdate() {
      const t = parseInt(document.getElementById('mlT').value, 10);
      const h = parseInt(document.getElementById('mlH').value, 10);
      document.getElementById('mlOut').textContent = `Suhu: ${t}°C · Lembap: ${h}% · Status Kipas: ${t > 30 ? 'MENYALA OTOMATIS 🌀' : 'MATI (Normal)'}`;
    },
    distUpdate() {
      const d = parseInt(document.getElementById('mlD').value, 10);
      document.getElementById('mlOut').textContent = `Jarak: ${d} cm · Status: ${d < 30 ? '🚨 BAHAYA TERLALU DEKAT! Buzzer ON' : '✅ Aman'}`;
    },
    lcdSend() {
      const l1 = (document.getElementById('mlL1').value || '').slice(0, 16);
      const l2 = (document.getElementById('mlL2').value || '').slice(0, 16);
      const lcd = document.getElementById('mlLcd');
      if (lcd) lcd.innerHTML = `${l1.replace(/</g, '&lt;')}<br>${l2.replace(/</g, '&lt;')}`;
    },
    toggleRelay() {
      relayOn = !relayOn;
      const b = document.getElementById('mlRelBtn');
      if (b) b.textContent = relayOn ? '🔌 Relay: ON' : '🔌 Relay: OFF';
      this.motorUpdate();
    },
    motorUpdate() {
      const pwm = parseInt(document.getElementById('mlPwm').value, 10);
      const pct = Math.round((pwm / 255) * 100);
      document.getElementById('mlOut').textContent = relayOn
        ? `Relay: AKTIF · Motor DC berputar pada PWM ${pwm} (${pct}% daya)`
        : 'Relay: MATI · Daya motor terputus (0% putaran)';
    },
    mqttPub() {
      const temp = (25 + Math.random() * 6).toFixed(1);
      const hum = Math.round(55 + Math.random() * 20);
      document.getElementById('mlOut').textContent =
        `MQTT Publish → topik "robolab/node1/telemetri" → {"suhu":${temp},"lembap":${hum},"status":"OK"}`;
    },
    checkQuick(modId, idx) {
      const qc = QUICK_CHECKS[modId];
      const ok = idx === qc.ans;
      qc.opts.forEach((_, i) => {
        const b = document.getElementById('qopt_' + i);
        if (!b) return;
        b.disabled = true;
        if (i === qc.ans) b.classList.add('ok');
        else if (i === idx) b.classList.add('bad');
      });
      const res = document.getElementById('qQuickRes');
      if (res) {
        res.textContent = ok ? '🎉 Benar! Pemahaman Anda tepat.' : '💡 Kurang tepat — cek penjelasan di atas ya!';
      }
    }
  };
})();
