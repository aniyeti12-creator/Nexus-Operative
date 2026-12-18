const SUPABASE_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

export class NexusSupabaseService {
  constructor({ url = '', anonKey = '' } = {}) {
    this.url = url.trim();
    this.anonKey = anonKey.trim();
    this.client = null;
    this.user = null;
    this.listeners = new Set();
  }

  isConfigured() {
    return Boolean(this.url && this.anonKey && !this.url.includes('TU-PROYECTO'));
  }

  onAuthChange(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  _notify() {
    this.listeners.forEach((cb) => cb(this.user));
  }

  async init() {
    if (!this.isConfigured()) {
      this.user = null;
      this._notify();
      return null;
    }

    const { createClient } = await import(SUPABASE_CDN);
    this.client = createClient(this.url, this.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });

    const { data } = await this.client.auth.getSession();
    this.user = data?.session?.user ?? null;
    this._notify();

    this.client.auth.onAuthStateChange((_event, session) => {
      this.user = session?.user ?? null;
      this._notify();
    });

    return this.user;
  }

  async signIn(email, password) {
    if (!this.client) throw new Error('Configura primero la URL y la anon key de Supabase.');
    const { data, error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    this.user = data.user;
    this._notify();
    return data.user;
  }

  async signUp(email, password) {
    if (!this.client) throw new Error('Configura primero la URL y la anon key de Supabase.');
    const { data, error } = await this.client.auth.signUp({ email, password });
    if (error) throw error;
    return data.user;
  }

  async signOut() {
    if (!this.client) return;
    const { error } = await this.client.auth.signOut();
    if (error) throw error;
    this.user = null;
    this._notify();
  }
}