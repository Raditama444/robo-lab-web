/* ROBO AI — Hybrid Built-in + Live Internet Backend API (/api/robo-ai) */
(function () {
  'use strict';

  const pageName = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const isLab = pageName.includes('lab-praktikum');
  let chatHistory = [];
  let apiOnline = false;
  let geminiReady = false;

  function inspectLabContext() {
    try {
      const raw = localStorage.getItem('robolab_sim3d');
      if (!raw) return null;
      const st = JSON.parse(raw);
      if (!st || !Array.isArray(st.c)) return null;
      const counts = {};
      st.c.forEach((c) => { counts[c.t] = (counts[c.t] || 0) + 1; });
      return {
        compCount: st.c.length,
        wireCount: (st.w || []).length,
        types: Object.keys(counts),
        hasUno: !!counts.uno,
        hasEsp: !!counts.esp,
        hasLed: !!counts.led,
        hasRes: !!counts.res
      };
    } catch (e) {
      return null;
    }
  }

  // Safe arithmetic parser (+ - * / % ^ parentheses) without eval()
  function tryEvalMath(exprRaw) {
    const cleaned = exprRaw
      .replace(/^(berapa|hitung|hasil|kalkulasi|math|tolong hitung)\s+/i, '')
      .replace(/×/g, '*')
      .replace(/÷/g, '/')
      .replace(/\^/g, '**')
      .replace(/[=?]/g, '')
      .trim();

    if (!/^[0-9+\-*/().%\s*]+$/.test(cleaned) || !/\d/.test(cleaned) || !/[+\-*/%]/.test(cleaned)) {
      return null;
    }

    try {
      let pos = 0;
      const s = cleaned.replace(/\s+/g, '');
      function parseExpr() {
        let v = parseTerm();
        while (s[pos] === '+' || s[pos] === '-') {
          const op = s[pos++];
          const r = parseTerm();
          v = op === '+' ? v + r : v - r;
        }
        return v;
      }
      function parseTerm() {
        let v = parsePow();
        while (s[pos] === '*' || s[pos] === '/' || s[pos] === '%') {
          if (s[pos] === '*' && s[pos + 1] === '*') break;
          const op = s[pos++];
          const r = parsePow();
          v = op === '*' ? v * r : op === '/' ? v / r : v % r;
        }
        return v;
      }
      function parsePow() {
        let v = parseFactor();
        if (s[pos] === '*' && s[pos + 1] === '*') {
          pos += 2;
          v = Math.pow(v, parsePow());
        }
        return v;
      }
      function parseFactor() {
        if (s[pos] === '+') { pos++; return parseFactor(); }
        if (s[pos] === '-') { pos++; return -parseFactor(); }
        if (s[pos] === '(') {
          pos++;
          const v = parseExpr();
          if (s[pos] === ')') pos++;
          return v;
        }
        const m = s.slice(pos).match(/^\d+(?:\.\d+)?/);
        if (!m) throw new Error('bad');
        pos += m[0].length;
        return parseFloat(m[0]);
      }
      const val = parseExpr();
      if (pos !== s.length || !isFinite(val)) return null;
      return { expr: cleaned, val: Number.isInteger(val) ? val : Number(val.toFixed(6)) };
    } catch (e) {
      return null;
    }
  }

  function tryInstantLocal(qRaw) {
    const q = qRaw.toLowerCase().trim();

    const mathRes = tryEvalMath(qRaw);
    if (mathRes) {
      return { html: `🧮 Hasil perhitungan:<br><code>${mathRes.expr}</code> = <b>${mathRes.val}</b>` };
    }

    const sqrtMatch = q.match(/(?:akar|sqrt)\s*(?:dari\s*)?(\d+(?:\.\d+)?)/);
    if (sqrtMatch) {
      const n = parseFloat(sqrtMatch[1]);
      return { html: `🧮 Akar kuadrat dari <b>${n}</b> adalah <b>${Number(Math.sqrt(n).toFixed(6))}</b>.` };
    }

    const binMatch = q.match(/(?:biner|binary)\s*(?:dari\s*)?(\d+)/);
    if (binMatch) {
      const n = parseInt(binMatch[1], 10);
      return { html: `🔢 Bilangan <b>${n}</b>:<br>• Biner: <code>0b${n.toString(2)}</code><br>• Heksadesimal: <code>0x${n.toString(16).toUpperCase()}</code>` };
    }

    const tempMatch = q.match(/(-?\d+(?:\.\d+)?)\s*°?\s*([cf])\s*(?:ke|to)\s*°?\s*([cfk])/i);
    if (tempMatch) {
      const v = parseFloat(tempMatch[1]);
      const from = tempMatch[2].toUpperCase();
      const to = tempMatch[3].toUpperCase();
      const c = from === 'C' ? v : ((v - 32) * 5) / 9;
      const out = to === 'C' ? c : to === 'F' ? (c * 9) / 5 + 32 : c + 273.15;
      return { html: `🌡️ Konversi suhu: <b>${v}°${from}</b> = <b>${Number(out.toFixed(2))}°${to}</b>.` };
    }

    if (/^(halo|hai|hi|hey|selamat|assalamualaikum|pagi|siang|sore|malam|siapa kamu|kamu siapa)/.test(q)) {
      return {
        html: `Halo! Saya <b>✦ ROBO AI</b>, asisten belajar pintar Anda di platform <b>ROBO LAB</b>.<br><br>
        Tanyakan apa saja kepada saya — mulai dari pengetahuan umum, materi IoT Arduino &amp; ESP32, diagnosa rangkaian Lab 3D, coding, hingga hitungan matematika.`
      };
    }

    if (/cek rangkaian|rangkaian saya|lab saya|korslet|tidak menyala|nggak nyala|gak nyala/.test(q)) {
      const ctx = inspectLabContext();
      let statusLine = '';
      if (ctx) {
        statusLine = `<br><br><b>Status Lab 3D Anda saat ini:</b> ${ctx.compCount} komponen, ${ctx.wireCount} kabel.`;
        if (ctx.hasLed && !ctx.hasRes) {
          statusLine += ' ⚠️ Terdeteksi ada <b>LED tanpa Resistor</b> — pasang resistor 220 Ω secara seri!';
        }
      }
      return {
        html: `<b>Checklist Diagnosa Rangkaian LED di Lab 3D:</b><br>
        1. Pastikan kaki <b>LED</b> dan <b>Resistor</b> tertancap pas di lubang breadboard.<br>
        2. Hubungkan <b>Pin D13</b> → <b>Resistor 220 Ω</b> → <b>Anoda (A) LED</b>.<br>
        3. Hubungkan <b>Katoda (K) LED</b> → <b>GND</b> Arduino.<br>
        4. Pastikan <code>5V/3V3</code> tidak terhubung langsung ke <code>GND</code>.${statusLine}`,
        link: { href: 'lab-praktikum.html?preset=0', label: '🧪 Buka Preset LED Blink' }
      };
    }

    return null;
  }

  const KB = [
    {
      test: /arduino.*esp|esp.*arduino|beda.*esp32|esp32.*uno/,
      reply: () => ({
        html: `<b>Arduino Uno R3 vs ESP32 DevKit:</b><br>
        • <b>Arduino Uno R3:</b> Logika 5V, cocok untuk belajar dasar I/O, sensor, servo, dan LCD.<br>
        • <b>ESP32 DevKit:</b> Logika 3.3V, dual-core, sudah punya <b>Wi-Fi + Bluetooth</b> bawaan untuk IoT.`,
        link: { href: 'materi.html?modul=1', label: '📚 Buka Modul 1' }
      })
    },
    {
      test: /i2c|lcd|oled|sda|scl/,
      reply: () => ({
        html: `<b>Panduan Wiring I2C (LCD 16x2 &amp; OLED SSD1306):</b><br>
        • <b>VCC</b> → <code>5V</code> · <b>GND</b> → <code>GND</code> · <b>SDA</b> → <code>A4</code> · <b>SCL</b> → <code>A5</code>`,
        link: { href: 'lab-praktikum.html?preset=4', label: '🖥️ Muat Proyek LCD I2C' }
      })
    },
    {
      test: /resistor|gelang|warna|220|1k|10k|hukum ohm/,
      reply: () => ({
        html: `<b>Panduan Resistor &amp; Hukum Ohm (V = I × R):</b><br>
        • <b>220 Ω:</b> Merah – Merah – Cokelat – Emas<br>
        • <b>1 kΩ:</b> Cokelat – Hitam – Merah – Emas<br>
        • <b>10 kΩ:</b> Cokelat – Hitam – Oranye – Emas`,
        link: { href: 'quizz.html', label: '📝 Latihan di Quizz' }
      })
    },
    {
      test: /ultrasonik|hc-?sr04/,
      reply: () => ({
        html: `<b>Sensor Ultrasonik HC-SR04:</b><br>Pin <code>TRIG</code> memancarkan pulsa 40 kHz dan <code>ECHO</code> menerima pantulan. Jarak (cm) = <code>(durasi × 0.034) / 2</code>.`,
        code: `int jarak = readUltrasonic(7, 6);\nif (jarak < 30) tone(8, 880);\nelse noTone(8);`,
        link: { href: 'lab-praktikum.html?preset=3', label: '📡 Coba Preset Ultrasonik' }
      })
    },
    {
      test: /servo|pwm|potensiometer/,
      reply: () => ({
        html: `<b>Kontrol Servo &amp; Potensiometer:</b><br>Baca <code>analogRead(A0)</code> (0–1023), ubah ke 0°–180° dengan <code>map()</code>.`,
        code: `int val = analogRead(A0);\nint sudut = map(val, 0, 1023, 0, 180);\nmyServo.write(sudut);`,
        link: { href: 'lab-praktikum.html?preset=2', label: '⚙️ Coba Preset Servo' }
      })
    },
    {
      test: /python/,
      reply: () => ({
        html: `<b>Contoh Dasar Bahasa Python:</b>`,
        code: `data_suhu = [26.5, 27.0, 28.5]\nrata2 = sum(data_suhu) / len(data_suhu)\nprint(f"Rata-rata suhu: {rata2:.1f} °C")`
      })
    }
  ];

  function fallbackLocal(qRaw) {
    const q = qRaw.toLowerCase();
    for (const item of KB) {
      if (item.test.test(q)) return item.reply();
    }
    return {
      html: `Maaf, saya belum menemukan informasi yang akurat tentang <i>"${qRaw.replace(/</g, '&lt;')}"</i> di referensi internet yang tersedia.<br><br>
      Coba perjelas kata kunci (misalnya tambahkan nama kota/topik lengkap), atau tanyakan seputar <b>IoT, Arduino, ESP32, rangkaian Lab 3D, coding, maupun hitungan cepat</b>.`
    };
  }

  function formatMarkdown(txt) {
    let s = txt.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const codeBlocks = [];
    s = s.replace(/```[\w-]*\n([\s\S]*?)```/g, (_, code) => {
      const idx = codeBlocks.length;
      codeBlocks.push(`<pre><code>${code.trim()}</code></pre>`);
      return `@@CODE${idx}@@`;
    });
    s = s
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/\*([^*\n]+)\*/g, '<i>$1</i>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\n/g, '<br>');
    codeBlocks.forEach((blk, idx) => {
      s = s.replace(`@@CODE${idx}@@`, blk);
    });
    return s;
  }

  // Build Floating UI
  const fab = document.createElement('button');
  fab.type = 'button';
  fab.className = 'ai-fab';
  fab.id = 'roboAiFab';
  fab.innerHTML = '<span class="ai-fab-spark">✦</span><span>Tanya ROBO AI</span>';

  const panel = document.createElement('section');
  panel.className = 'ai-panel';
  panel.id = 'roboAiPanel';
  panel.setAttribute('aria-label', 'ROBO AI Assistant');
  panel.innerHTML = `
    <div class="ai-head">
      <div class="ai-head-title">
        <b>✦ ROBO AI</b>
        <span id="aiModeLabel">Asisten Pintar ROBO LAB</span>
      </div>
      <div class="ai-head-actions">
        <button type="button" class="ai-icon-btn" id="aiNewChatBtn" title="Percakapan baru">🗑️</button>
        <button type="button" class="ai-icon-btn" id="aiExpandBtn" title="Perluas / perkecil">⤢</button>
        <button type="button" class="ai-icon-btn" id="aiCloseBtn" title="Tutup">✕</button>
      </div>
    </div>
    <div class="ai-chips">
      <button type="button" class="ai-chip" data-q="Apa itu Internet of Things">🌐 Apa itu IoT?</button>
      <button type="button" class="ai-chip" data-q="Siapa penemu Arduino">⚡ Penemu Arduino</button>
      <button type="button" class="ai-chip" data-q="Cek rangkaian LED saya kenapa tidak menyala?">💡 Cek LED</button>
      <button type="button" class="ai-chip" data-q="25 * 16 + 120">🧮 Hitung 25*16+120</button>
      <button type="button" class="ai-chip" data-q="Pin SDA dan SCL LCD I2C di mana?">🖥️ Pin I2C</button>
    </div>
    <div class="ai-msgs" id="aiMsgs"></div>
    <form class="ai-input-row" id="aiForm">
      <input id="aiInput" type="text" placeholder="Tanya apa saja (internet + IoT + hitung)..." autocomplete="off">
      <button type="submit" class="ai-send-btn">Kirim</button>
    </form>
  `;

  document.body.appendChild(fab);
  document.body.appendChild(panel);

  const msgs = document.getElementById('aiMsgs');
  const input = document.getElementById('aiInput');
  const modeLabel = document.getElementById('aiModeLabel');

  // Check backend API health
  fetch('/api/health')
    .then((r) => r.json())
    .then((d) => {
      if (d && d.ok) {
        apiOnline = true;
        geminiReady = !!d.geminiConfigured;
        modeLabel.textContent = 'Asisten Pintar ROBO LAB · Online';
      }
    })
    .catch(() => {
      apiOnline = false;
      modeLabel.textContent = 'Asisten Pintar ROBO LAB';
    });

  function renderWelcome() {
    msgs.innerHTML = `
      <div class="ai-msg bot">
        Halo! Saya <b>✦ ROBO AI</b>, asisten pintar Anda di <b>ROBO LAB</b>.<br>
        ${isLab ? 'Saya siap membantu merangkai komponen 3D, mengecek kabel, menulis kode Arduino, serta menjawab pertanyaan apa saja.' : 'Saya siap membantu Anda belajar 10 Modul IoT, merangkai di Lab 3D, coding, hitung cepat, maupun menjawab pertanyaan umum.'}
      </div>
    `;
  }
  renderWelcome();

  function appendMsg(role, html) {
    const d = document.createElement('div');
    d.className = 'ai-msg ' + role;
    d.innerHTML = html;
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }

  async function handleAsk(text) {
    const q = text.trim();
    if (!q) return;
    appendMsg('user', q.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
    input.value = '';
    chatHistory.push({ role: 'user', text: q });

    // 1. Instant local checks (math, conversions, greetings, Lab 3D diagnostics)
    const instant = tryInstantLocal(q);
    if (instant) {
      let html = instant.html;
      if (instant.link) html += `<br><a class="ai-action-link" href="${instant.link.href}">${instant.link.label}</a>`;
      chatHistory.push({ role: 'bot', text: html });
      appendMsg('bot', html);
      return;
    }

    // 2. Query backend /api/robo-ai (live internet search + optional server Gemini)
    if (location.protocol.startsWith('http')) {
      const loading = appendMsg('bot', '<i>✦ ROBO AI sedang mencari informasi di internet...</i>');
      try {
        const res = await fetch('/api/robo-ai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: q,
            history: chatHistory,
            labContext: inspectLabContext()
          })
        });
        const data = await res.json();
        if (data && data.ok && data.reply) {
          let html = '';
          if (data.title && data.mode === 'web') {
            html += `<b>${data.title.replace(/</g, '&lt;')}</b><br>`;
          }
          html += formatMarkdown(data.reply);
          if (data.url) {
            html += `<br><a class="ai-action-link" href="${data.url}" target="_blank" rel="noopener">🔗 Sumber: ${data.source || 'Web'}</a>`;
          } else if (data.source) {
            html += `<br><span style="font-size:11px;color:var(--muted);">Sumber: ${data.source}</span>`;
          }
          loading.innerHTML = html;
          chatHistory.push({ role: 'bot', text: data.reply });
          msgs.scrollTop = msgs.scrollHeight;
          return;
        }
      } catch (e) {}
      loading.remove();
    }

    // 3. Local IoT/Coding fallback
    const fb = fallbackLocal(q);
    let html = fb.html;
    if (fb.code) html += `<pre><code>${fb.code.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</code></pre>`;
    if (fb.link) html += `<br><a class="ai-action-link" href="${fb.link.href}">${fb.link.label}</a>`;
    chatHistory.push({ role: 'bot', text: html });
    appendMsg('bot', html);
  }

  fab.addEventListener('click', () => {
    panel.classList.toggle('open');
    if (panel.classList.contains('open')) input.focus();
  });

  document.getElementById('aiCloseBtn').addEventListener('click', () => panel.classList.remove('open'));
  document.getElementById('aiExpandBtn').addEventListener('click', () => {
    panel.classList.toggle('expanded');
    document.getElementById('aiExpandBtn').textContent = panel.classList.contains('expanded') ? '⤡' : '⤢';
  });
  document.getElementById('aiNewChatBtn').addEventListener('click', () => {
    chatHistory = [];
    renderWelcome();
  });

  panel.querySelectorAll('.ai-chip').forEach((chip) => {
    chip.addEventListener('click', () => handleAsk(chip.dataset.q));
  });

  document.getElementById('aiForm').addEventListener('submit', (e) => {
    e.preventDefault();
    handleAsk(input.value);
  });

  window.openRoboAI = function (prefill) {
    panel.classList.add('open');
    if (prefill) handleAsk(prefill);
    else input.focus();
  };
})();
