import { WindowManager } from './core/window-manager.js';
import { StorageManager } from './core/storage.js';
import { AppManager, MAX_APPS } from './core/app-manager.js';
import { TaskbarUI } from './ui/taskbar.js';

const INITIAL_APPS = [
  {
    id: 'explorer',
    name: 'Explorador',
    glyph: 'EX',
    system: true,
    content: `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <strong>Almacenamiento local (IndexedDB)</strong>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button id="btn-export-backup" class="start-footer-btn">Exportar backup (PC)</button>
          <button id="btn-refresh-files" class="start-footer-btn">Refrescar</button>
        </div>
        <div id="explorer-list" style="font-family:var(--font-mono);font-size:0.82rem;">Cargando...</div>
      </div>
    `
  },
  {
    id: 'browser',
    name: 'Navegador',
    glyph: 'WB',
    system: true,
    content: `<p><strong>Nexus Browser</strong></p><p>Listo para accesos rápidos a Nexus Launcher y Daily Bible.</p>`
  },
  {
    id: 'settings',
    name: 'Ajustes',
    glyph: 'ST',
    system: true,
    content: `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <strong>Personalización del sistema</strong>
        <label style="display:flex;align-items:center;gap:10px;">
          <span>Color de acento neón:</span>
          <input id="accent-picker" type="color" value="#00f0ff" />
        </label>
        <p style="color:var(--text-muted);font-size:0.82rem;">Se guarda automáticamente en IndexedDB.</p>
      </div>
    `
  },
  {
    id: 'nexus-launcher',
    name: 'Nexus Launcher',
    glyph: 'NL',
    system: false,
    content: `<p>Ecosistema Nexus: biblioteca y lanzador de juegos.</p>`
  },
  {
    id: 'daily-bible',
    name: 'Daily Bible',
    glyph: 'DB',
    system: false,
    content: `<p>Ecosistema Nexus: lectura diaria de la Biblia.</p>`
  }
];

function notify(message) {
  const container = document.getElementById('notifications');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

function applyAccentColor(hex) {
  const root = document.documentElement;
  root.style.setProperty('--accent', hex);
  root.style.setProperty('--border-accent', `${hex}8c`);
  root.style.setProperty('--accent-soft', `${hex}38`);
  root.style.setProperty('--accent-glow', `0 0 18px ${hex}59`);
}

const storage = new StorageManager();
const appManager = new AppManager(INITIAL_APPS);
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

async function hydrateExplorerWindow() {
  const listEl = document.getElementById('explorer-list');
  if (!listEl) return;

  const [notes, files] = await Promise.all([storage.getNotes(), storage.listFiles()]);
  const noteItems = notes.map((n) => `• [NOTA] ${n.title}: ${n.content}`);
  const fileItems = files.map((f) => `• [ARCHIVO] ${f.path}`);
  const combined = [...fileItems, ...noteItems];

  listEl.innerHTML = combined.length
    ? combined.map((line) => `<div>${line}</div>`).join('')
    : '<div>Sin archivos ni notas guardadas todavía.</div>';

  document.getElementById('btn-refresh-files')?.addEventListener('click', hydrateExplorerWindow);
  document.getElementById('btn-export-backup')?.addEventListener('click', async () => {
    const res = await storage.exportJsonToHost();
    if (res.ok) {
      notify('Backup exportado en tu PC.');
    } else if (res.reason === 'unsupported') {
      notify('Tu navegador no soporta File System Access API aquí.');
    }
  });
}

async function hydrateSettingsWindow() {
  const picker = document.getElementById('accent-picker');
  if (!picker) return;

  const currentAccent = await storage.getSetting('accent', '#00f0ff');
  picker.value = currentAccent;

  picker.addEventListener('input', async (e) => {
    const color = e.target.value;
    applyAccentColor(color);
    await storage.setSetting('accent', color);
  });
}

function launchApp(appId) {
  const app = appManager.get(appId);
  if (!app) return;

  const winState = windowManager.open({
    id: app.id,
    title: app.name,
    contentHtml: app.content
  });

  if (winState && app.id === 'explorer') hydrateExplorerWindow();
  if (winState && app.id === 'settings') hydrateSettingsWindow();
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
  onAccountClick: () => notify('Cuenta Nexus (Supabase Auth): pendiente en Fase 3.')
});

const desktopEl = document.getElementById('desktop');
desktopEl.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  contextMenu.style.left = `${Math.min(e.clientX, window.innerWidth - 210)}px`;
  contextMenu.style.top = `${Math.min(e.clientY, window.innerHeight - 140)}px`;
  contextMenu.classList.remove('hidden');
});

document.addEventListener('click', (e) => {
  if (!contextMenu.contains(e.target)) {
    contextMenu.classList.add('hidden');
  }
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
  const savedAccent = await storage.getSetting('accent', '#00f0ff');
  applyAccentColor(savedAccent);

  renderDesktopIcons();
  taskbar.renderStartApps(appManager.list(), MAX_APPS);
  notify('Nexus Operative Beta listo (IndexedDB activo).');
})();