/* ROBO LAB 3D Simulator — Theme Helper */
// Theme init
function initTheme() {
  let t = 'light';
  try {
    t = localStorage.getItem('robolab_theme') ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  } catch (e) {}
  document.documentElement.setAttribute('data-theme', t);
  const b = document.querySelector('#themeBtn');
  if (b) b.textContent = t === 'dark' ? '☀️ Tema Terang' : '🌙 Tema Gelap';
}

function toggleTheme() {
  const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  const next = cur === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('robolab_theme', next); } catch (e) {}
  location.reload();
}

initTheme();
