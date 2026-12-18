export const MAX_APPS = 15;

export class AppManager {
  constructor(initialApps = []) {
    this.apps = new Map();
    initialApps.forEach((app) => this.register(app, { silent: true }));
  }

  register(manifest, { silent = false } = {}) {
    if (!manifest?.id || !manifest?.name) {
      return { ok: false, error: 'Manifest de app inválido.' };
    }

    if (this.apps.has(manifest.id)) {
      this.apps.set(manifest.id, { ...this.apps.get(manifest.id), ...manifest });
      return { ok: true, updated: true };
    }

    if (this.apps.size >= MAX_APPS) {
      return {
        ok: false,
        error: `Límite alcanzado: Nexus Operative Beta admite un máximo de ${MAX_APPS} aplicaciones.`
      };
    }

    this.apps.set(manifest.id, {
      system: false,
      glyph: manifest.name.slice(0, 2).toUpperCase(),
      ...manifest
    });

    return { ok: true, silent };
  }

  uninstall(appId) {
    const app = this.apps.get(appId);
    if (!app) return { ok: false, error: 'La app no existe.' };
    if (app.system) {
      return { ok: false, error: 'No puedes desinstalar una aplicación del sistema.' };
    }

    this.apps.delete(appId);
    return { ok: true };
  }

  get(appId) {
    return this.apps.get(appId) || null;
  }

  list() {
    return Array.from(this.apps.values());
  }

  count() {
    return this.apps.size;
  }
}