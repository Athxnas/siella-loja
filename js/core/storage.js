/* =========================================================
   storage.js — adaptador de armazenamento (localStorage)

   COMO TROCAR PARA UM BANCO REAL (ex.: Supabase):
   crie um objeto com a mesma interface de LocalAdapter
   (getAll, getOne, put, putMany, remove, getSettings,
   saveSettings, getMeta, setMeta, exportAll, importAll,
   clearAll) e registre-o com Loja.Repo.use(meuAdaptador)
   antes de Repo.init(). Nenhuma outra parte do sistema
   fala direto com localStorage — tudo passa por Repo.
   Veja o README, seção "Conectar ao Supabase".
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = (global.Loja = global.Loja || {});
  const PREFIX = 'loja:v1:';
  const COLLECTIONS = ['products', 'categories', 'orders'];

  function quotaError() {
    const err = new Error(
      'O armazenamento do navegador está cheio. Use fotos menores, remova imagens que não usa ou exporte um backup e libere espaço.'
    );
    err.code = 'QUOTA';
    return err;
  }

  const LocalAdapter = {
    name: 'localStorage',

    _read(key, fallback) {
      try {
        const raw = global.localStorage.getItem(PREFIX + key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) {
        return fallback;
      }
    },
    _write(key, value) {
      try {
        global.localStorage.setItem(PREFIX + key, JSON.stringify(value));
      } catch (e) {
        throw quotaError();
      }
    },

    async getAll(collection) { return this._read(collection, []); },
    async getOne(collection, id) { return (await this.getAll(collection)).find((x) => x.id === id) || null; },
    async put(collection, item) {
      const all = await this.getAll(collection);
      const i = all.findIndex((x) => x.id === item.id);
      if (i >= 0) all[i] = item; else all.push(item);
      this._write(collection, all);
      return item;
    },
    async putMany(collection, items) { this._write(collection, items); return items; },
    async remove(collection, id) {
      const all = await this.getAll(collection);
      this._write(collection, all.filter((x) => x.id !== id));
    },

    async getSettings() { return this._read('settings', null); },
    async saveSettings(settings) { this._write('settings', settings); return settings; },

    async getMeta(key) { return this._read('meta:' + key, null); },
    async setMeta(key, value) { this._write('meta:' + key, value); },

    async exportAll() {
      const out = { settings: await this.getSettings() };
      for (const c of COLLECTIONS) out[c] = await this.getAll(c);
      return out;
    },
    async importAll(data) {
      for (const c of COLLECTIONS) this._write(c, Array.isArray(data[c]) ? data[c] : []);
      if (data.settings) this._write('settings', data.settings);
    },
    async clearAll() {
      Object.keys(global.localStorage)
        .filter((k) => k.startsWith(PREFIX))
        .forEach((k) => global.localStorage.removeItem(k));
    },

    /** Bytes ocupados por este sistema no localStorage (aproximado, UTF-16). */
    usage() {
      let chars = 0;
      Object.keys(global.localStorage).forEach((k) => {
        if (k.startsWith('loja:')) chars += k.length + (global.localStorage.getItem(k) || '').length;
      });
      return chars * 2;
    },
  };

  Loja.LocalAdapter = LocalAdapter;
  Loja.STORAGE_PREFIX = PREFIX;
})(window);
