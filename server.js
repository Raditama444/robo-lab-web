/* ROBO LAB — Full-Stack Server & ROBO AI Internet Lookup API (Zero External Dependencies) */
'use strict';

const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = __dirname;
const LENTERA_DIR = path.join(ROOT, 'games', 'lentera-desa');
const AETHERIA_DIR = path.resolve(ROOT, '..', 'aetheria-open-world-quiz');
const PORT = parseInt(process.env.PORT || '4173', 10);
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.data': 'application/octet-stream',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg'
};

function fetchJson(targetUrl, options = {}, bodyStr = null, timeoutMs = 6000) {
  return new Promise((resolve, reject) => {
    const u = new URL(targetUrl);
    const req = https.request(
      {
        hostname: u.hostname,
        path: u.pathname + u.search,
        method: options.method || 'GET',
        headers: Object.assign(
          {
            'User-Agent': 'ROBO-LAB-AI/1.0 (Educational Robotics Platform)',
            Accept: 'application/json'
          },
          options.headers || {}
        )
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, data: JSON.parse(raw) });
          } catch (e) {
            reject(new Error('Invalid JSON from ' + u.hostname));
          }
        });
      }
    );
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('Timeout'));
    });
    req.on('error', reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

function cleanQuery(text) {
  let q = String(text || '')
    .replace(/[?!.]+$/g, '')
    .replace(/^(tolong\s+)?(carikan|cari|jelaskan|terangkan|ceritakan|apa itu|apakah|siapa itu|siapakah|siapa|kapan|dimana|di mana|mengapa|kenapa|bagaimana|definisi|pengertian|tentang|info tentang|what is|who is)\s+/i, '')
    .replace(/^(tentang|mengenai|dari)\s+/i, '')
    .trim();

  // Expand common Indonesian school/institution abbreviations for better accuracy
  q = q
    .replace(/\bsmpn\b/gi, 'SMP Negeri')
    .replace(/\bsman\b/gi, 'SMA Negeri')
    .replace(/\bsmkn\b/gi, 'SMK Negeri')
    .replace(/\bsdn\b/gi, 'SD Negeri');
  return q;
}

function scoreWikipediaHit(hit, query) {
  const title = (hit.title || '').toLowerCase();
  const snippet = String(hit.snippet || '').replace(/<[^>]+>/g, ' ').toLowerCase();
  const combined = title + ' ' + snippet;

  const stop = new Set(['yang', 'dan', 'atau', 'dari', 'untuk', 'pada', 'dengan', 'adalah', 'itu', 'ini', 'penemu', 'pendiri', 'pencipta', 'sejarah', 'negeri']);
  const rawTokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  const tokens = rawTokens.filter((t) => (t.length >= 2 || /\d/.test(t)) && !stop.has(t));
  if (!tokens.length) return 0;

  // Every numeric token (like "174" or "32") must appear in title or snippet
  const numTokens = tokens.filter((t) => /\d/.test(t));
  for (const nt of numTokens) {
    if (!combined.includes(nt)) return 0;
  }

  let titleMatches = 0;
  let totalMatches = 0;
  for (const tk of tokens) {
    if (title.includes(tk)) titleMatches++;
    if (combined.includes(tk)) totalMatches++;
  }

  const titleRatio = titleMatches / tokens.length;
  const totalRatio = totalMatches / tokens.length;

  // Require strong overlap: at least one core token in title and >= 75% overall match
  if (titleMatches === 0 || totalRatio < 0.75) return 0;
  return titleRatio * 2 + totalRatio;
}

async function searchWikipedia(query, lang) {
  const q = cleanQuery(query);
  if (!q) return null;

  const searchUrl =
    `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=` +
    encodeURIComponent(q) +
    '&srlimit=5&format=json';

  const sRes = await fetchJson(searchUrl);
  let hits = sRes.data && sRes.data.query && sRes.data.query.search;

  // Retry stripping "penemu/pendiri/pencipta" if initial search didn't match well
  let evalQuery = q;
  if (!hits || !hits.length || !hits.some((h) => scoreWikipediaHit(h, q) > 0)) {
    const stripped = q.replace(/^(penemu|pendiri|pencipta|sejarah)\s+/i, '').trim();
    if (stripped && stripped !== q) {
      evalQuery = stripped;
      const retryUrl =
        `https://${lang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=` +
        encodeURIComponent(stripped) +
        '&srlimit=5&format=json';
      const rRes = await fetchJson(retryUrl);
      hits = rRes.data && rRes.data.query && rRes.data.query.search;
    }
  }

  if (!hits || !hits.length) return null;

  const ranked = hits
    .map((h) => ({ hit: h, score: scoreWikipediaHit(h, evalQuery) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  if (!ranked.length) return null;

  const title = ranked[0].hit.title;
  const extractUrl =
    `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts|info&inprop=url&exintro=1&explaintext=1&exsentences=5&titles=` +
    encodeURIComponent(title) +
    '&format=json';

  const eRes = await fetchJson(extractUrl);
  const pages = eRes.data && eRes.data.query && eRes.data.query.pages;
  if (!pages) return null;
  const page = Object.values(pages)[0];
  if (!page || !page.extract) return null;

  return {
    title: page.title,
    extract: page.extract.trim(),
    url: page.fullurl || `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
    source: lang === 'id' ? 'Wikipedia Indonesia' : 'Wikipedia English'
  };
}

async function searchDuckDuckGo(query) {
  const q = cleanQuery(query);
  if (!q) return null;
  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1`;
  const res = await fetchJson(url);
  const d = res.data;
  if (d && d.AbstractText) {
    return {
      title: d.Heading || q,
      extract: d.AbstractText.trim(),
      url: d.AbstractURL || '',
      source: d.AbstractSource || 'DuckDuckGo Instant Answer'
    };
  }
  return null;
}

async function askGeminiServer(message, history, labContext, webContext) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(GEMINI_KEY)}`;
  const sysText =
    'Anda adalah ROBO AI, asisten cerdas di platform ROBO LAB (Robotika, IoT, Elektronika, Sains, dan pengetahuan umum). ' +
    'Jawab pertanyaan pengguna dengan jelas, akurat, ramah, dan berbahasa Indonesia.' +
    (labContext ? ` Status Lab 3D pengguna: ${labContext.compCount} komponen, ${labContext.wireCount} kabel.` : '') +
    (webContext ? `\n\nReferensi web terbaru (${webContext.source} - ${webContext.title}):\n${webContext.extract}` : '');

  const contents = Array.isArray(history) && history.length
    ? history.slice(-10).map((h) => ({
        role: h.role === 'user' ? 'user' : 'model',
        parts: [{ text: String(h.text || '') }]
      }))
    : [{ role: 'user', parts: [{ text: message }] }];

  const payload = JSON.stringify({
    systemInstruction: { parts: [{ text: sysText }] },
    contents
  });

  const res = await fetchJson(
    url,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    },
    payload,
    12000
  );

  const parts = res.data && res.data.candidates && res.data.candidates[0] &&
    res.data.candidates[0].content && res.data.candidates[0].content.parts;
  const text = parts ? parts.map((p) => p.text || '').join('\n').trim() : '';
  return text || null;
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 100000) req.destroy(new Error('Payload too large'));
    });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function sendStaticFile(req, res, filePath) {
  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404);
      return res.end('Not found');
    }

    const acceptEnc = String((req.headers && req.headers['accept-encoding']) || '');
    const lower = filePath.toLowerCase();

    // Serve Unity/pre-compressed .br or .gz assets with proper Content-Encoding & inner MIME type
    if (lower.endsWith('.br') || lower.endsWith('.gz')) {
      const isBr = lower.endsWith('.br');
      const enc = isBr ? 'br' : 'gzip';
      const innerExt = path.extname(lower.slice(0, -3));
      const innerMime = MIME[innerExt] || 'application/octet-stream';

      if (acceptEnc.includes(enc)) {
        res.writeHead(200, {
          'Content-Type': innerMime,
          'Content-Encoding': enc,
          'Content-Length': st.size,
          Vary: 'Accept-Encoding'
        });
      } else {
        // Fallback so Unity loader's JS decompressor handles raw compressed bytes cleanly
        res.writeHead(200, {
          'Content-Type': 'application/octet-stream',
          'Content-Length': st.size
        });
      }
      return fs.createReadStream(filePath).pipe(res);
    }

    const ext = path.extname(lower);
    const contentType = MIME[ext] || 'application/octet-stream';
    const compressible = /\.(html|css|js|mjs|json|svg|wasm|data)$/i.test(lower);

    if (compressible && st.size >= 1024 && /\bgzip\b/i.test(acceptEnc)) {
      res.writeHead(200, {
        'Content-Type': contentType,
        'Content-Encoding': 'gzip',
        Vary: 'Accept-Encoding'
      });
      return fs.createReadStream(filePath).pipe(zlib.createGzip({ level: 6 })).pipe(res);
    }

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': st.size
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

function serveMountedDir(req, res, urlPath, prefix, baseDir) {
  if (urlPath === prefix) {
    res.writeHead(302, { Location: `${prefix}/` });
    return res.end();
  }
  const sub = urlPath.slice(prefix.length + 1);
  const rel = sub === '' ? 'index.html' : sub;
  const safeSub = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
  const targetPath = path.join(baseDir, safeSub);
  if (!targetPath.startsWith(baseDir)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  return sendStaticFile(req, res, targetPath);
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  if (urlPath === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, {
      ok: true,
      service: 'ROBO AI Backend API',
      geminiConfigured: Boolean(GEMINI_KEY)
    });
  }

  if (urlPath === '/api/audio-list' && req.method === 'GET') {
    const audioDir = path.join(ROOT, 'audio');
    fs.readdir(audioDir, (err, files) => {
      if (err || !Array.isArray(files)) return sendJson(res, 200, { files: [] });
      const valid = files.filter((f) => /\.(mp3|wav|m4a|ogg)$/i.test(f));
      return sendJson(res, 200, { files: valid });
    });
    return;
  }

  if (urlPath === '/api/robo-ai' && req.method === 'POST') {
    try {
      const body = await readBody(req);
      const message = String(body.message || '').trim();
      if (!message) return sendJson(res, 400, { ok: false, error: 'Pesan kosong' });

      // 1. Live Web Knowledge Search (Wikipedia ID -> Wikipedia EN -> DuckDuckGo)
      let webHit = null;
      try {
        webHit = await searchWikipedia(message, 'id');
        if (!webHit) webHit = await searchWikipedia(message, 'en');
        if (!webHit) webHit = await searchDuckDuckGo(message);
      } catch (e) {
        webHit = null;
      }

      // 2. If server GEMINI_API_KEY is configured, generate rich answer with web context
      if (GEMINI_KEY) {
        try {
          const reply = await askGeminiServer(message, body.history, body.labContext, webHit);
          if (reply) {
            return sendJson(res, 200, {
              ok: true,
              mode: 'gemini-web',
              reply,
              title: webHit ? webHit.title : null,
              url: webHit ? webHit.url : null,
              source: webHit ? `Gemini + ${webHit.source}` : 'Gemini Server API'
            });
          }
        } catch (e) {}
      }

      // 3. Direct live web summary response
      if (webHit) {
        return sendJson(res, 200, {
          ok: true,
          mode: 'web',
          title: webHit.title,
          reply: webHit.extract,
          url: webHit.url,
          source: webHit.source
        });
      }

      return sendJson(res, 200, {
        ok: true,
        mode: 'miss',
        reply: null
      });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  // Mount Unity WebGL build for Games 1: Lentera Desa
  if (urlPath === '/games/lentera-desa' || urlPath.startsWith('/games/lentera-desa/')) {
    return serveMountedDir(req, res, urlPath, '/games/lentera-desa', LENTERA_DIR);
  }

  // Mount Three.js Open-World Horror Quiz for Games 2: Aetheria
  if (urlPath === '/games/aetheria' || urlPath.startsWith('/games/aetheria/')) {
    return serveMountedDir(req, res, urlPath, '/games/aetheria', AETHERIA_DIR);
  }

  // Static files
  const safePath = path.normalize(urlPath === '/' ? '/index.html' : urlPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(ROOT, safePath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  return sendStaticFile(req, res, filePath);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`ROBO LAB + AI API Server running at http://127.0.0.1:${PORT}`);
});
