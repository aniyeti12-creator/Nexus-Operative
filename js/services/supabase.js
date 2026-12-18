const DEFAULT_SUPABASE_URL = 'https://mtqswaptaygimspteuin.supabase.co';
const DEFAULT_SUPABASE_KEY = 'sb_publishable_rTjB0bKVgqZ0aBTtwhV01g_YQAOjCQm';

const STORAGE_KEY = 'nexus_supabase_config_v1';

export class NexusSupabaseService {
  constructor() {
    this.config = this.loadConfig();
    this.session = this.loadSession();
  }

  loadConfig() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    } catch {
      saved = null;
    }

    const url = (saved?.url || DEFAULT_SUPABASE_URL).trim();
    const anonKey = (saved?.anonKey || DEFAULT_SUPABASE_KEY).trim();

    return { url, anonKey };
  }

  saveConfig(url, anonKey) {
    this.config = {
      url: (url || '').trim().replace(/\/+$/, ''),
      anonKey: (anonKey || '').trim()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.config));
  }

  isConfigured() {
    return Boolean(this.config.url && this.config.anonKey);
  }

  loadSession() {
    try {
      return JSON.parse(localStorage.getItem('nexus_supabase_session_v1') || 'null');
    } catch {
      return null;
    }
  }

  saveSession(session) {
    this.session = session;
    if (session) {
      localStorage.setItem('nexus_supabase_session_v1', JSON.stringify(session));
    } else {
      localStorage.removeItem('nexus_supabase_session_v1');
    }
  }

  getUser() {
    return this.session?.user || null;
  }

  async request(path, options = {}) {
    if (!this.isConfigured()) {
      throw new Error('Configura primero la URL y la clave de Supabase.');
    }

    const res = await fetch(`${this.config.url}${path}`, {
      ...options,
      headers: {
        apikey: this.config.anonKey,
        Authorization: `Bearer ${this.config.anonKey}`,
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.msg || data.error_description || data.message || `Error HTTP ${res.status}`);
    }
    return data;
  }

  async signUp(email, password) {
    const data = await this.request('/auth/v1/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (data.session) {
      this.saveSession(data.session);
    }
    return data;
  }

  async signIn(email, password) {
    const data = await this.request('/auth/v1/token?grant_type=password', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    this.saveSession(data);
    return data;
  }

  async signOut() {
    if (this.session?.access_token) {
      try {
        await this.request('/auth/v1/logout', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.session.access_token}`
          }
        });
      } catch {
        // Si el token ya caducó, limpiamos sesión local igual.
      }
    }
    this.saveSession(null);
  }
}