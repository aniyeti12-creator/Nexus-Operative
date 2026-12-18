const DB_NAME = 'nexus_operative_db';
const DB_VERSION = 1;

export class StorageManager {
  constructor() {
    this.db = null;
  }

  async init() {
    if (this.db) return this.db;

    this.db = await new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('notes')) {
          db.createObjectStore('notes', { keyPath: 'id', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains('files')) {
          db.createObjectStore('files', { keyPath: 'path' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    return this.db;
  }

  async getSetting(key, fallback = null) {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('settings', 'readonly');
      const req = tx.objectStore('settings').get(key);
      req.onsuccess = () => resolve(req.result ? req.result.value : fallback);
      req.onerror = () => reject(req.error);
    });
  }

  async setSetting(key, value) {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('settings', 'readwrite');
      const req = tx.objectStore('settings').put({ key, value });
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async addNote(title, content) {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('notes', 'readwrite');
      const req = tx.objectStore('notes').add({
        title,
        content,
        updatedAt: Date.now()
      });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async getNotes() {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('notes', 'readonly');
      const req = tx.objectStore('notes').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async putFile(path, content) {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('files', 'readwrite');
      const req = tx.objectStore('files').put({
        path,
        content,
        updatedAt: Date.now()
      });
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async listFiles() {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('files', 'readonly');
      const req = tx.objectStore('files').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  supportsFileSystemAccess() {
    return typeof window.showSaveFilePicker === 'function' && window.isSecureContext;
  }

  async exportJsonToHost(filename = 'nexus-operative-backup.json') {
    if (!this.supportsFileSystemAccess()) {
      return { ok: false, reason: 'unsupported' };
    }

    const payload = {
      exportedAt: new Date().toISOString(),
      accent: await this.getSetting('accent', '#00f0ff'),
      notes: await this.getNotes(),
      files: await this.listFiles()
    };

    const handle = await window.showSaveFilePicker({
      suggestedName: filename,
      types: [{ description: 'JSON Backup', accept: { 'application/json': ['.json'] } }]
    });

    const writable = await handle.createWritable();
    await writable.write(JSON.stringify(payload, null, 2));
    await writable.close();
    return { ok: true };
  }
}