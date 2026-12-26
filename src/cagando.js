// ============================================================
// cagando.js — Entrar coa conta única de Cagando
// ============================================================
// As contas de ImproApp de sempre seguen valendo. A lóxica común vive en
// https://cagar.vercel.app/conta.js, que tamén decide se se ve o botón.
import { supabase } from './supabase.js';

const lib = () => new Promise((si, non) => {
  if (window.Cagando) return si(window.Cagando);
  const s = document.createElement('script');
  s.src = 'https://cagar.vercel.app/conta.js';
  s.onload = () => (window.Cagando ? si(window.Cagando) : non(new Error('conta.js')));
  s.onerror = () => non(new Error('conta.js'));
  document.head.appendChild(s);
});

export const TEXTO_CAGANDO = { gl: 'Entrar con Cagando', es: 'Entrar con Cagando', ca: 'Entrar amb Cagando', eu: 'Sartu Cagandorekin', pt: 'Entrar com Cagando', it: 'Accedi con Cagando', en: 'Sign in with Cagando' };
export const cagandoVisible = () => lib().then(C => C.visible('improapp')).catch(() => false);
export const entrarConCagando = () => lib().then(C => C.entrar('improapp'));
export const voltaDeCagando = () => window.location.hash.includes('cag_codigo=');

// Remata a volta: cambia o código dun só uso pola sesión de ImproApp.
export async function rematarCagando() {
  try {
    const C = await lib();
    const r = await new Promise(f => { if (!C.volta('improapp', f)) f(null); });
    if (!r?.access_token) return false;
    const { error } = await supabase.auth.setSession({ access_token: r.access_token, refresh_token: r.refresh_token });
    return !error;
  } catch { return false; }
}
