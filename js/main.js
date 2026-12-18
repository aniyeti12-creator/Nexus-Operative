import { WindowManager } from './core/window-manager.js';
import { StorageManager } from './core/storage.js';
import { AppManager, MAX_APPS } from './core/app-manager.js';
import { TaskbarUI } from './ui/taskbar.js';
import { NexusSupabaseService } from './services/supabase.js';

const ECOSYSTEM_URLS = {
  launcher: 'https://aniyeti12-creator.github.io/Nexus_launcher/',
  bible: 'https://aniyeti12-creator.github.io/DailyBible/'
};

const PRESET_THEMES = [
  { name: 'Cian Nexus', color: '#00f0ff' },
  { name: 'Azul Hiper', color: '#3b82f6' },
  { name: 'Violeta Neon', color: '#a855f7' },
  { name: 'Verde Matrix', color: '#22c55e' },
  { name: 'Rojo Cyber', color: '#f43f5e' }
];

const storage = new StorageManager();
const supabase = new NexusSupabaseService();

function notify(message) {
  const container = document.getElementById('notifications');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3400);
}

function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function applyAccentColor(hex) {
  const root = document.documentElement;
  root.style.setProperty('--accent', hex);
  root.style.setProperty('--border-accent', `${hex}8c`);
  root.style.setProperty('--accent-soft', `${hex}38`);
  root.style.setProperty('--accent-glow', `0 0 18px ${hex}59`);
}

function applyWallpaper(url) {
  const desktopEl = document.getElementById('desktop');
  if (url && url.trim()) {
    desktopEl.style.backgroundImage = `linear-gradient(rgba(6,9,17,0.45), rgba(6,9,17,0.55)), url("${url.trim()}")`;
  } else {
    desktopEl.style.backgroundImage = '';
  }
}

function buildWebAppHtml(label, url) {
  const safeUrl = escapeHtml(url);
  return `
    <div style="display:flex;flex-direction:column;height:100%;gap:8px;">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:0.82rem;">
        <span style="color:var(--text-muted);">Ecosistema Nexus · <b>${escapeHtml(label)}</b></span>
        <div style="display:flex;gap:6px;">
          <button type="button" class="start-footer-btn js-reload-frame">↻ Recargar</button>
          <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="start-footer-btn" style="text-decoration:none;">↗ Abrir fuera</a>
        </div>
      </div>
      <iframe
        class="js-app-frame"
        src="${safeUrl}"
        style="flex:1;width:100%;border:1px solid var(--border-subtle);border-radius:8px;background:#0a0e17;"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
      ></iframe>
    </div>
  `;
}

const INITIAL_APPS = [
  {
    id: 'explorer',
    name: 'Explorador',
    glyph: 'EX',
    system: true,
    content: `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
          <strong>Almacenamiento local (IndexedDB)</strong>
          <div style="display:flex;gap:8px;">
            <button id="btn-add-note-exp" class="start-footer-btn">+ Nota</button>
            <button id="btn-export-backup" class="start-footer-btn">Exportar PC</button>
            <button id="btn-refresh-files" class="start-footer-btn">Refrescar</button>
          </div>
        </div>
        <div id="explorer-list" style="display:flex;flex-direction:column;gap:6px;font-family:var(--font-mono);font-size:0.82rem;">Cargando...</div>
      </div>
    `
  },
  {
    id: 'browser',
    name: 'Navegador',
    glyph: 'WB',
    system: true,
    width: 880,
    height: 560,
    content: `
      <div style="display:flex;flex-direction:column;height:100%;gap:8px;">
        <div style="display:flex;gap:6px;align-items:center;">
          <button id="br-reload" class="start-footer-btn" title="Recargar">↻</button>
          <input id="br-url" type="text" value="${ECOSYSTEM_URLS.launcher}" style="flex:1;padding:6px 10px;border-radius:6px;border:1px solid var(--border-subtle);background:rgba(0,0,0,0.45);font-family:var(--font-mono);font-size:0.8rem;" />
          <button id="br-go" class="start-footer-btn">Ir</button>
          <a id="br-ext" href="${ECOSYSTEM_URLS.launcher}" target="_blank" rel="noopener noreferrer" class="start-footer-btn" style="text-decoration:none;">↗ Fuera</a>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="start-footer-btn br-quick" data-url="${ECOSYSTEM_URLS.launcher}">Nexus Launcher</button>
          <button class="start-footer-btn br-quick" data-url="${ECOSYSTEM_URLS.bible}">DailyBible</button>
          <button class="start-footer-btn br-quick" data-url="https://es.wikipedia.org/wiki/Wikipedia:Portada">Wikipedia</button>
        </div>
        <iframe id="br-frame" src="${ECOSYSTEM_URLS.launcher}" style="flex:1;width:100%;border:1px solid var(--border-subtle);border-radius:8px;background:#0a0e17;" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"></iframe>
      </div>
    `
  },
  {
    id: 'settings',
    name: 'Ajustes',
    glyph: 'ST',
    system: true,
    width: 580,
    height: 440,
    content: `
      <div style="display:flex;flex-direction:column;gap:18px;">
        <section>
          <strong style="display:block;margin-bottom:8px;">Tema neón</strong>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
            ${PRESET_THEMES.map((t) => `<button class="start-footer-btn theme-preset-btn" data-color="${t.color}" style="border-color:${t.color};">${t.name}</button>`).join('')}
          </div>
          <label style="display:flex;align-items:center;gap:10px;font-size:0.86rem;">
            <span>Color personalizado:</span>
            <input id="accent-picker" type="color" value="#00f0ff" />
          </label>
        </section>

        <section>
          <strong style="display:block;margin-bottom:8px;">Fondo de escritorio</strong>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <input id="wallpaper-url" type="text" placeholder="URL de imagen de fondo..." style="flex:1;min-width:200px;padding:7px 10px;border-radius:6px;border:1px solid var(--border-subtle);background:rgba(0,0,0,0.45);font-size:0.82rem;" />
            <button id="wallpaper-apply" class="start-footer-btn">Aplicar</button>
            <button id="wallpaper-reset" class="start-footer-btn">Por defecto</button>
          </div>
        </section>

        <section style="color:var(--text-muted);font-size:0.8rem;">
          Guardado automático en <b>IndexedDB</b>.
        </section>
      </div>
    `
  },
  {
    id: 'nexus-launcher',
    name: 'Nexus Launcher',
    glyph: 'NL',
    system: false,
    width: 1020,
    height: 620,
    content: buildWebAppHtml('Nexus Launcher', ECOSYSTEM_URLS.launcher)
  },
  {
    id: 'daily-bible',
    name: 'DailyBible',
    glyph: 'DB',
    system: false,
    width: 960,
    height: 600,
    content: buildWebAppHtml('DailyBible', ECOSYSTEM_URLS.bible)
  },
  {
    id: 'account',
    name: 'Cuenta Nexus',
    glyph: 'ID',
    system: true,
    width: 480,
    height: 410,
    content: `
      <div id="nexus-auth-box" style="display:flex;flex-direction:column;gap:12px;">
        <strong>Cuenta compartida del ecosistema (Supabase Auth)</strong>
        <div id="auth-status" style="font-size:0.84rem;color:var(--text-muted);">Comprobando sesión...</div>
        <div id="auth-config-fields" style="display:flex;flex-direction:column;gap:8px;">
          <input id="sb-url" type="text" placeholder="Supabase Project URL (https://xxxx.supabase.co)" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-subtle);background:rgba(0,0,0,0.45);font-size:0.82rem;" />
          <input id="sb-key" type="password" placeholder="Supabase anon public key" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-subtle);background:rgba(0,0,0,0.45);font-size:0.82rem;" />
          <button id="sb-save-cfg" class="start-footer-btn">Guardar conexión Supabase</button>
        </div>
        <hr style="border:none;border-top:1px solid var(--border-subtle);" />
        <div id="auth-login-fields" style="display:flex;flex-direction:column;gap:8px;">
          <input id="auth-email" type="email" placeholder="Correo electrónico" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-subtle);background:rgba(0,0,0,0.45);font-size:0.84rem;" />
          <input id="auth-pass" type="password" placeholder="Contraseña" style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-subtle);background:rgba(0,0,0,0.45);font-size:0.84rem;" />
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="auth-signin" class="start-footer-btn">Iniciar sesión</button>
            <button id="auth-signup" class="start-footer-btn">Crear cuenta</button>
            <button id="auth-signout" class="start-footer-btn hidden">Cerrar sesión</button>
          </div>
        </div>
      </div>
    `
  }
];

const appManager = new AppManager(INITIAL_APPS.filter((a) => a.id !== 'account'));
const windowsLayer = document.getElementById('windows-layer');
const desktopIconsEl = document.getElementById('desktop-icons');
const contextMenu = document.getElementById('context-menu');

let taskbar;

const windowManager = new WindowManager({
  layerEl: windowsLayer,
  onChange: (openWindows) => {
    taskbar?.renderOpenWindows(openWindows);
  }
});

function hydrateWebFrame(winState) {
  const reloadBtn = winState?.el?.querySelector('.js-reload-frame');
  const frame = winState?.el?.querySelector('.js-app-frame');
  if (reloadBtn && frame) {
    reloadBtn.addEventListener('click', () => {
      frame.src = frame.src;
    });
  }
}

async function hydrateExplorerWindow() {
  const listEl = document.getElementById('explorer-list');
  if (!listEl) return;

  const [notes, files] = await Promise.all([storage.getNotes(), storage.listFiles()]);
  const rows = [
    ...files.map((f) => `<div style="padding:8px 10px;border:1px solid var(--border-subtle);border-radius:6px;background:rgba(255,255,255,0.03);">📄 ${escapeHtml(f.path)}</div>`),
    ...notes.map((n) => `<div style="padding:8px 10px;border:1px solid var(--border-subtle);border-radius:6px;background:rgba(255,255,255,0.03);">📝 <b>${escapeHtml(n.title)}:</b> ${escapeHtml(n.content)}</div>`)
  ];

  listEl.innerHTML = rows.length ? rows.join('') : '<div style="color:var(--text-muted);">Sin archivos ni notas todavía.</div>';

  document.getElementById('btn-refresh-files')?.addEventListener('click', hydrateExplorerWindow);
  document.getElementById('btn-add-note-exp')?.addEventListener('click', async () => {
    const text = prompt('Escribe tu nota rápida:');
    if (text && text.trim()) {
      await storage.addNote('Nota rápida', text.trim());
      notify('Nota guardada.');
      hydrateExplorerWindow();
    }
  });
  document.getElementById('btn-export-backup')?.addEventListener('click', async () => {
    const res = await storage.exportJsonToHost();
    if (res.ok) notify('Backup exportado en tu PC.');
    else if (res.reason === 'unsupported') notify('Tu navegador no soporta File System Access API aquí.');
  });
}

function hydrateBrowserWindow() {
  const urlInput = document.getElementById('br-url');
  const frame = document.getElementById('br-frame');
  const extLink = document.getElementById('br-ext');
  if (!urlInput || !frame) return;

  const navigate = (raw) => {
    let url = raw.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    urlInput.value = url;
    frame.src = url;
    if (extLink) extLink.href = url;
  };

  document.getElementById('br-go')?.addEventListener('click', () => navigate(urlInput.value));
  document.getElementById('br-reload')?.addEventListener('click', () => {
    frame.src = frame.src;
  });
  urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') navigate(urlInput.value);
  });
  document.querySelectorAll('.br-quick').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.url));
  });
}

async function hydrateSettingsWindow() {
  const picker = document.getElementById('accent-picker');
  const wpInput = document.getElementById('wallpaper-url');
  if (!picker) return;

  const [currentAccent, currentWp] = await Promise.all([
    storage.getSetting('accent', '#00f0ff'),
    storage.getSetting('wallpaper', '')
  ]);

  picker.value = currentAccent;
  if (wpInput) wpInput.value = currentWp;

  const saveAccent = async (color) => {
    picker.value = color;
    applyAccentColor(color);
    await storage.setSetting('accent', color);
  };

  picker.addEventListener('input', (e) => saveAccent(e.target.value));
  document.querySelectorAll('.theme-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => saveAccent(btn.dataset.color));
  });

  document.getElementById('wallpaper-apply')?.addEventListener('click', async () => {
    const url = wpInput?.value || '';
    applyWallpaper(url);
    await storage.setSetting('wallpaper', url);
    notify('Fondo actualizado.');
  });

  document.getElementById('wallpaper-reset')?.addEventListener('click', async () => {
    if (wpInput) wpInput.value = '';
    applyWallpaper('');
    await storage.setSetting('wallpaper', '');
    notify('Fondo restaurado.');
  });
}

async function hydrateAccountWindow() {
  const statusEl = document.getElementById('auth-status');
  const urlInput = document.getElementById('sb-url');
  const keyInput = document.getElementById('sb-key');
  const signOutBtn = document.getElementById('auth-signout');
  if (!statusEl || !urlInput || !keyInput) return;

  const [savedUrl, savedKey] = await Promise.all([
    storage.getSetting('supabase_url', ''),
    storage.getSetting('supabase_anon_key', '')
  ]);
  urlInput.value = savedUrl;
  keyInput.value = savedKey;

  const refreshStatus = () => {
    if (!supabase.isConfigured()) {
      statusEl.textContent = 'Sin configurar todavía. Pega tu URL y anon key de Supabase.';
      signOutBtn?.classList.add('hidden');
      return;
    }
    if (supabase.user) {
      statusEl.textContent = `Conectado como ${supabase.user.email}`;
      signOutBtn?.classList.remove('hidden');
    } else {
      statusEl.textContent = 'Supabase listo. Inicia sesión con tu cuenta Nexus.';
      signOutBtn?.classList.add('hidden');
    }
  };

  refreshStatus();

  document.getElementById('sb-save-cfg')?.addEventListener('click', async () => {
    const url = urlInput.value.trim();
    const key = keyInput.value.trim();
    await storage.setSetting('supabase_url', url);
    await storage.setSetting('supabase_anon_key', key);
    supabase.url = url;
    supabase.anonKey = key;
    await supabase.init();
    refreshStatus();
    notify('Conexión Supabase guardada.');
  });

  document.getElementById('auth-signin')?.addEventListener('click', async () => {
    const email = document.getElementById('auth-email')?.value.trim() || '';
    const pass = document.getElementById('auth-pass')?.value || '';
    try {
      await supabase.signIn(email, pass);
      refreshStatus();
      notify('Sesión iniciada en Nexus.');
    } catch (err) {
      notify(err.message || 'Error al iniciar sesión.');
    }
  });

  document.getElementById('auth-signup')?.addEventListener('click', async () => {
    const email = document.getElementById('auth-email')?.value.trim() || '';
    const pass = document.getElementById('auth-pass')?.value || '';
    try {
      await supabase.signUp(email, pass);
      notify('Cuenta creada. Revisa tu correo si pide confirmación.');
    } catch (err) {
      notify(err.message || 'Error al crear cuenta.');
    }
  });

  signOutBtn?.addEventListener('click', async () => {
    await supabase.signOut();
    refreshStatus();
    notify('Sesión cerrada.');
  });
}

function launchApp(appId) {
  const accountApp = INITIAL_APPS.find((a) => a.id === 'account');
  const app = appId === 'account' ? accountApp : appManager.get(appId);
  if (!app) return;

  const winState = windowManager.open({
    id: app.id,
    title: app.name,
    contentHtml: app.content,
    width: app.width || 620,
    height: app.height || 400
  });

  if (!winState) return;
  if (app.id === 'explorer') hydrateExplorerWindow();
  if (app.id === 'browser') hydrateBrowserWindow();
  if (app.id === 'settings') hydrateSettingsWindow();
  if (app.id === 'account') hydrateAccountWindow();
  if (app.id === 'nexus-launcher' || app.id === 'daily-bible') hydrateWebFrame(winState);
}

function renderDesktopIcons() {
  desktopIconsEl.innerHTML = '';
  appManager.list().forEach((app) => {
    const btn = document.createElement('button');
    btn.className = 'desktop-icon';
    btn.innerHTML = `
      <span class="desktop-icon__glyph">${app.glyph}</span>
      <span class="desktop-icon__label">${app.name}</span>
    `;
    btn.addEventListener('click', () => {
      document.querySelectorAll('.desktop-icon').forEach((el) => el.classList.remove('selected'));
      btn.classList.add('selected');
    });
    btn.addEventListener('dblclick', () => launchApp(app.id));
    desktopIconsEl.appendChild(btn);
  });
}

taskbar = new TaskbarUI({
  onLaunchApp: launchApp,
  onToggleMinimize: (id) => windowManager.toggleMinimize(id),
  onAccountClick: () => launchApp('account')
});

const desktopEl = document.getElementById('desktop');
desktopEl.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  contextMenu.style.left = `${Math.min(e.clientX, window.innerWidth - 210)}px`;
  contextMenu.style.top = `${Math.min(e.clientY, window.innerHeight - 140)}px`;
  contextMenu.classList.remove('hidden');
});

document.addEventListener('click', (e) => {
  if (!contextMenu.contains(e.target)) contextMenu.classList.add('hidden');
});

contextMenu.addEventListener('click', async (e) => {
  const action = e.target.dataset.action;
  contextMenu.classList.add('hidden');
  if (action === 'open-settings') launchApp('settings');
  if (action === 'new-note') {
    const text = prompt('Escribe tu nota rápida:');
    if (text && text.trim()) {
      await storage.addNote('Nota rápida', text.trim());
      notify('Nota guardada en IndexedDB.');
      hydrateExplorerWindow();
    }
  }
  if (action === 'refresh') {
    renderDesktopIcons();
    taskbar.renderStartApps(appManager.list(), MAX_APPS);
    notify('Escritorio actualizado.');
  }
});

(async function boot() {
  await storage.init();
  const [savedAccent, savedWp, savedSbUrl, savedSbKey] = await Promise.all([
    storage.getSetting('accent', '#00f0ff'),
    storage.getSetting('wallpaper', ''),
    storage.getSetting('supabase_url', ''),
    storage.getSetting('supabase_anon_key', '')
  ]);

  applyAccentColor(savedAccent);
  applyWallpaper(savedWp);

  supabase.url = savedSbUrl;
  supabase.anonKey = savedSbKey;
  await supabase.init().catch(() => {});

  renderDesktopIcons();
  taskbar.renderStartApps(appManager.list(), MAX_APPS);
  notify('Nexus Operative Beta listo.');
})();