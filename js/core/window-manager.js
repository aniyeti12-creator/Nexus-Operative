export class WindowManager {
  constructor({ layerEl, onChange }) {
    this.layerEl = layerEl;
    this.onChange = onChange || (() => {});
    this.windows = new Map(); // id -> state
    this.zCounter = 10;
    this.offsetStep = 0;

    this.dragState = null;
    this.resizeState = null;

    this._bindGlobalPointerEvents();
  }

  open({ id, title, contentHtml = '', width = 620, height = 400 }) {
    // Si ya existe, la restauramos y enfocamos
    if (this.windows.has(id)) {
      const existing = this.windows.get(id);
      existing.minimized = false;
      existing.el.classList.remove('is-minimized');
      this.focus(id);
      this.onChange(this.getList());
      return existing;
    }

    const winId = `win-${id}`;
    const el = document.createElement('section');
    el.className = 'window';
    el.dataset.winId = id;
    el.id = winId;
    el.style.width = `${width}px`;
    el.style.height = `${height}px`;

    el.innerHTML = `
      <header class="window__header">
        <span class="window__title">${this._escape(title)}</span>
        <div class="window__controls">
          <button class="window__btn" data-action="minimize" title="Minimizar">—</button>
          <button class="window__btn" data-action="maximize" title="Maximizar">□</button>
          <button class="window__btn window__btn--close" data-action="close" title="Cerrar">✕</button>
        </div>
      </header>
      <div class="window__body">${contentHtml}</div>
      <div class="window__resize" title="Redimensionar"></div>
    `;

    // Posición escalonada para que no se pisen todas igual
    const offset = (this.offsetStep % 6) * 28;
    this.offsetStep += 1;
    const x = 80 + offset;
    const y = 56 + offset;

    const state = {
      id,
      title,
      el,
      x,
      y,
      width,
      height,
      minimized: false,
      maximized: false,
      restoreRect: null
    };

    this._applyTransform(state);
    this.layerEl.appendChild(el);
    this.windows.set(id, state);

    this._bindWindowEvents(state);
    this.focus(id);
    this.onChange(this.getList());
    return state;
  }

  focus(id) {
    const target = this.windows.get(id);
    if (!target) return;

    this.zCounter += 1;
    target.el.style.zIndex = String(this.zCounter);

    for (const [winId, state] of this.windows.entries()) {
      state.el.classList.toggle('is-active', winId === id && !state.minimized);
    }
    this.activeId = id;
    this.onChange(this.getList());
  }

  toggleMinimize(id) {
    const state = this.windows.get(id);
    if (!state) return;

    if (!state.minimized && this.activeId === id) {
      state.minimized = true;
      state.el.classList.add('is-minimized');
      state.el.classList.remove('is-active');
      this.activeId = null;
    } else {
      state.minimized = false;
      state.el.classList.remove('is-minimized');
      this.focus(id);
    }
    this.onChange(this.getList());
  }

  toggleMaximize(id) {
    const state = this.windows.get(id);
    if (!state) return;

    if (!state.maximized) {
      state.restoreRect = {
        x: state.x,
        y: state.y,
        width: state.width,
        height: state.height
      };
      state.maximized = true;
      state.el.classList.add('is-maximized');
    } else {
      state.maximized = false;
      state.el.classList.remove('is-maximized');
      if (state.restoreRect) {
        Object.assign(state, state.restoreRect);
        state.el.style.width = `${state.width}px`;
        state.el.style.height = `${state.height}px`;
        this._applyTransform(state);
      }
    }
    this.focus(id);
  }

  close(id) {
    const state = this.windows.get(id);
    if (!state) return;

    state.el.remove();
    this.windows.delete(id);
    if (this.activeId === id) {
      this.activeId = null;
    }
    this.onChange(this.getList());
  }

  getList() {
    return Array.from(this.windows.values()).map((s) => ({
      id: s.id,
      title: s.title,
      minimized: s.minimized,
      maximized: s.maximized,
      active: s.id === this.activeId && !s.minimized
    }));
  }

  _bindWindowEvents(state) {
    const { id, el } = state;
    const header = el.querySelector('.window__header');
    const resizeHandle = el.querySelector('.window__resize');

    el.addEventListener('pointerdown', () => this.focus(id));

    el.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const action = btn.dataset.action;
        if (action === 'minimize') this.toggleMinimize(id);
        if (action === 'maximize') this.toggleMaximize(id);
        if (action === 'close') this.close(id);
      });
    });

    header.addEventListener('dblclick', () => this.toggleMaximize(id));

    header.addEventListener('pointerdown', (e) => {
      if (e.target.closest('[data-action]') || state.maximized) return;
      this.focus(id);
      header.setPointerCapture(e.pointerId);
      this.dragState = {
        id,
        startX: e.clientX,
        startY: e.clientY,
        origX: state.x,
        origY: state.y
      };
    });

    resizeHandle.addEventListener('pointerdown', (e) => {
      if (state.maximized) return;
      e.stopPropagation();
      this.focus(id);
      resizeHandle.setPointerCapture(e.pointerId);
      this.resizeState = {
        id,
        startX: e.clientX,
        startY: e.clientY,
        origW: state.width,
        origH: state.height
      };
    });
  }

  _bindGlobalPointerEvents() {
    window.addEventListener('pointermove', (e) => {
      if (this.dragState) {
        const state = this.windows.get(this.dragState.id);
        if (!state) return;

        const maxX = Math.max(0, this.layerEl.clientWidth - 140);
        const maxY = Math.max(0, this.layerEl.clientHeight - 40);

        state.x = Math.min(Math.max(0, this.dragState.origX + (e.clientX - this.dragState.startX)), maxX);
        state.y = Math.min(Math.max(0, this.dragState.origY + (e.clientY - this.dragState.startY)), maxY);
        this._applyTransform(state);
      }

      if (this.resizeState) {
        const state = this.windows.get(this.resizeState.id);
        if (!state) return;

        const newW = Math.max(320, this.resizeState.origW + (e.clientX - this.resizeState.startX));
        const newH = Math.max(200, this.resizeState.origH + (e.clientY - this.resizeState.startY));
        state.width = newW;
        state.height = newH;
        state.el.style.width = `${newW}px`;
        state.el.style.height = `${newH}px`;
      }
    });

    const clearPointers = () => {
      this.dragState = null;
      this.resizeState = null;
    };

    window.addEventListener('pointerup', clearPointers);
    window.addEventListener('pointercancel', clearPointers);
  }

  _applyTransform(state) {
    state.el.style.transform = `translate3d(${state.x}px, ${state.y}px, 0)`;
  }

  _escape(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));
  }
}