/* =========================================================
   auth.js — acesso ao painel (VERSÃO LOCAL)

   ATENÇÃO: isto NÃO é segurança de produção. A senha é
   guardada (com hash PBKDF2) no próprio navegador, e quem
   tem acesso ao navegador consegue apagá-la. Serve para
   evitar que um cliente abra o painel por engano.
   Para publicar de verdade, use autenticação do servidor
   (ex.: Supabase Auth) — veja o README.
   Nenhuma senha vem escrita no código.
   ========================================================= */
(function (global) {
  'use strict';
  const Loja = (global.Loja = global.Loja || {});
  const KEY = 'loja:auth';
  const SESSION = 'loja:session';
  const ITER = 150000;

  const enc = new TextEncoder();
  const toHex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  const fromHex = (hex) => new Uint8Array(hex.match(/.{2}/g).map((h) => parseInt(h, 16)));

  async function derive(password, saltHex) {
    if (!global.crypto || !global.crypto.subtle) {
      throw new Error('Este navegador não permite proteger a senha. Abra o painel por https:// ou http://localhost.');
    }
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: fromHex(saltHex), iterations: ITER, hash: 'SHA-256' }, key, 256);
    return toHex(bits);
  }

  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };

  let failures = 0;
  let lockedUntil = 0;

  const Auth = {
    hasPassword() { const r = read(); return !!(r && r.hash && r.salt); },
    isLoggedIn() { try { return sessionStorage.getItem(SESSION) === '1' && Auth.hasPassword(); } catch (e) { return false; } },

    async setPassword(password) {
      const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
      const hash = await derive(password, salt);
      localStorage.setItem(KEY, JSON.stringify({ salt, hash, v: 1 }));
      sessionStorage.setItem(SESSION, '1');
    },

    /** Retorna { ok, wait } — wait = segundos de espera após várias tentativas erradas. */
    async login(password) {
      const now = Date.now();
      if (now < lockedUntil) return { ok: false, wait: Math.ceil((lockedUntil - now) / 1000) };
      const r = read();
      if (!r) return { ok: false };
      const hash = await derive(password, r.salt);
      if (hash === r.hash) {
        failures = 0;
        sessionStorage.setItem(SESSION, '1');
        return { ok: true };
      }
      failures += 1;
      if (failures >= 5) { lockedUntil = Date.now() + 30000; failures = 0; return { ok: false, wait: 30 }; }
      return { ok: false };
    },

    async verify(password) {
      const r = read();
      return !!r && (await derive(password, r.salt)) === r.hash;
    },

    logout() { try { sessionStorage.removeItem(SESSION); } catch (e) { /* ok */ } },
    /** Remove a senha deste navegador (os dados da loja não são apagados). */
    resetPassword() { localStorage.removeItem(KEY); Auth.logout(); },
  };

  Loja.Auth = Auth;
})(window);
