export class TaskbarUI {
  constructor({ onLaunchApp, onToggleMinimize, onAccountClick }) {
    this.onLaunchApp = onLaunchApp;
    this.onToggleMinimize = onToggleMinimize;
    this.onAccountClick = onAccountClick;

    this.btnStart = document.getElementById('btn-start');
    this.startMenu = document.getElementById('start-menu');
    this.startAppsGrid = document.getElementById('start-apps-grid');
    this.limitCounter = document.getElementById('app-limit-counter');
    this.taskbarApps = document.getElementById('taskbar-apps');
    this.clockTime = document.getElementById('clock-time');
    this.clockDate = document.getElementById('clock-date');
    this.btnAccount = document.getElementById('btn-account');

    this._bindEvents();
    this._startClock();
  }

  _bindEvents() {
    this.btnStart.addEventListener('click', (e) => {
      e.stopPropagation();
      this.startMenu.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
      if (!this.startMenu.contains(e.target) && e.target !== this.btnStart) {
        this.startMenu.classList.add('hidden');
      }
    });

    this.btnAccount.addEventListener('click', () => {
      this.startMenu.classList.add('hidden');
      this.onAccountClick?.();
    });
  }

  renderStartApps(apps, maxApps = 15) {
    this.limitCounter.textContent = `Apps: ${apps.length} / ${maxApps}`;
    this.startAppsGrid.innerHTML = '';

    apps.forEach((app) => {
      const tile = document.createElement('button');
      tile.className = 'start-app-tile';
      tile.innerHTML = `
        <span class="desktop-icon__glyph">${app.glyph || app.name.slice(0, 2).toUpperCase()}</span>
        <span>${app.name}</span>
      `;
      tile.addEventListener('click', () => {
        this.startMenu.classList.add('hidden');
        this.onLaunchApp(app.id);
      });
      this.startAppsGrid.appendChild(tile);
    });
  }

  renderOpenWindows(windows) {
    this.taskbarApps.innerHTML = '';

    windows.forEach((win) => {
      const btn = document.createElement('button');
      btn.className = `taskbar-app ${win.active ? 'is-active' : ''}`;
      btn.textContent = win.title;
      btn.addEventListener('click', () => this.onToggleMinimize(win.id));
      this.taskbarApps.appendChild(btn);
    });
  }

  _startClock() {
    const update = () => {
      const now = new Date();
      this.clockTime.textContent = now.toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit'
      });
      this.clockDate.textContent = now.toLocaleDateString('es-ES', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    };
    update();
    setInterval(update, 15000);
  }
}