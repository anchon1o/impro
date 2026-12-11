// ============================================================
// auth.js — Autenticación e xestión de perfís
// ============================================================

import { supabase } from './supabase.js';

// ── SESIÓN ──
export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data?.session || null;
}

// ⚠️ O TIPO DE EVENTO PASA AO CHAMANTE, e non é un detalle.
// Antes descartábase (`_event`), e por iso a recuperación de contrasinal
// estaba rota sen que o parecese: ao premer a ligazón do correo, Supabase
// crea unha sesión e emite `PASSWORD_RECOVERY`. A app quedábase co
// «entraches» e ignoraba o «e agora pídelle un contrasinal novo», así que
// se iniciaba sesión e o contrasinal seguía sendo o vello, para sempre.
export function onAuthChange(callback) {
  const { data } = supabase.auth.onAuthStateChange((evento, session) => {
    callback(session, evento);
  });
  return () => data?.subscription?.unsubscribe();
}

// ── REXISTRO E LOGIN ──
// Nome de usuario de ImproApp: 3-24 caracteres, minúsculas, números,
// punto, guión e guión baixo. Sen @: así se distingue do correo ao entrar.
export const FORMATO_USUARIO = /^[a-z0-9_.-]{3,24}$/;
export const normalizarUsuario = (u) => String(u || '').trim().toLowerCase();

export async function usuarioLibre(usuario) {
  const u = normalizarUsuario(usuario);
  if (!FORMATO_USUARIO.test(u)) return { ok: false, erro: 'auth.usuarioFormato' };
  try {
    const { data, error } = await supabase.rpc('usuario_libre', { p_usuario: u });
    if (error) return { ok: true };   // sen comprobar: decide a BD ao crear
    return data ? { ok: true } : { ok: false, erro: 'auth.usuarioOcupado' };
  } catch { return { ok: true }; }
}

export async function signUp(email, password, nome, usuario) {
  // ⚠️ `app` marca a conta como de ImproApp. O proxecto de Supabase
  // (`cousas`) compárteno varias apps cun só sistema de contas: sen
  // esta marca, a base de datos non sabe de que app vén cada rexistro
  // e todas acababan como «pendentes» en Admin.
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { nome, app: 'improapp', usuario: normalizarUsuario(usuario) } },
  });
  if (error) return { ok: false, error: traducirErro(error.message) };
  return { ok: true, data };
}

// Entrar co CORREO (leva @) ou co NOME DE USUARIO (non leva @).
// ⚠️ Co nome de usuario non se busca o correo desde aquí: iso deixaría
// a calquera averiguar o correo de calquera persoa a partir do seu
// usuario. Faino a función `entrar-usuario` no servidor, que devolve
// só a sesión.
export async function signIn(identificador, password) {
  const id = String(identificador || '').trim();
  if (id.includes('@')) {
    const { data, error } = await supabase.auth.signInWithPassword({ email: id, password });
    if (error) return { ok: false, error: traducirErro(error.message) };
    return { ok: true, data };
  }
  try {
    const { data, error } = await supabase.functions.invoke('entrar-usuario', {
      body: { usuario: normalizarUsuario(id), contrasinal: password },
    });
    if (error || !data?.access_token) {
      const cod = data?.erro || 'credenciais';
      return { ok: false, error: cod === 'confirmar' ? 'auth.erroConfirmar' : cod === 'demasiados' ? 'auth.erroDemasiados' : 'auth.erroCredenciais' };
    }
    const r = await supabase.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token });
    if (r.error) return { ok: false, error: traducirErro(r.error.message) };
    return { ok: true, data: r.data };
  } catch {
    return { ok: false, error: 'auth.erroSesion' };
  }
}

// Cambiar o propio nome de usuario. A BD garante que é único.
export async function cambiarUsuario(userId, usuario) {
  const u = normalizarUsuario(usuario);
  if (!FORMATO_USUARIO.test(u)) return { ok: false, erro: 'auth.usuarioFormato' };
  const { error } = await supabase.from('perfis').update({ usuario: u }).eq('id', userId);
  if (!error) return { ok: true, usuario: u };
  return { ok: false, erro: error.code === '23505' ? 'auth.usuarioOcupado' : 'auth.erroDescoñecido' };
}

export async function signOut() {
  await supabase.auth.signOut();
}

// PASO 1 de 2. Isto só MANDA a ligazón; quen cambia o contrasinal é
// `actualizarContrasinal()`, aquí embaixo. Faltaba a metade.
//
// ⚠️ `redirectTo` ten que estar dado de alta en Supabase → Authentication
// → URL Configuration → Redirect URLs. Se non está, a ligazón vai parar
// ao Site URL e semella que o correo non chegou.
export async function resetPassword(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin,
  });
  return { ok: !error, error: error ? traducirErro(error.message) : null };
}

// PASO 2 de 2. Vale tanto para a recuperación por correo coma para
// cambialo desde Axustes estando dentro: as dúas cousas son a mesma
// chamada, o que cambia é de onde vén a sesión.
export async function actualizarContrasinal(novo) {
  const { error } = await supabase.auth.updateUser({ password: novo });
  return { ok: !error, error: error ? traducirErro(error.message) : null };
}

// Supabase deixa o resultado da ligazón no FRAGMENTO da URL, e cando algo
// sae mal non hai evento ningún: só `#error=...`. Sen ler isto, unha
// ligazón caducada non se distingue de non facer nada.
export function avisoDaUrl() {
  const h = (typeof window !== 'undefined' && window.location.hash) || '';
  if (h.length < 2) return null;
  const p = new URLSearchParams(h.slice(1));
  const cod = p.get('error_code') || p.get('error');
  if (!cod) return null;
  return /expired|invalid/i.test(cod) ? 'auth.ligazonCaducada' : 'auth.ligazonErro';
}

// ⚠️ Límpase SEMPRE despois de tratala. Se o fragmento queda na barra,
// recargar a páxina volve amosar o mesmo aviso ou a mesma pantalla.
export function limparUrl() {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
}

// ── PERFIL ──
// ¿É unha conta de ImproApp? As contas son de todo o proxecto `cousas`
// (Xōgun e outras apps usan o mesmo sistema), así que alguén podería
// entrar aquí co usuario doutra app. Só son de ImproApp as que teñen
// fila en `perfis` (créase ao rexistrarse DESDE ImproApp).
// Devolve true, false ou null (non se puido saber: sen rede, etc.).
// ⚠️ Con null NON se pecha a sesión: un corte de rede non pode botar
// a ninguén fóra.
export async function contaDeImproApp(userId) {
  if (!userId) return false;
  try {
    const { data, error } = await supabase.from('perfis').select('id').eq('id', userId).maybeSingle();
    if (error) return null;
    return !!data;
  } catch { return null; }
}

export async function getPerfil(userId) {
  if (!userId) return null;
  const { data, error } = await supabase
    .from('perfis')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) return null;
  return data;
}

export async function updatePerfil(userId, campos) {
  const { error } = await supabase.from('perfis').update(campos).eq('id', userId);
  return !error;
}

// ── ADMIN: XESTIÓN DE USUARIOS ──
export async function listarUsuarios() {
  const { data, error } = await supabase
    .from('perfis')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) return [];
  return data || [];
}

export async function aprobarUsuario(userId, aprobado) {
  const { error } = await supabase.from('perfis').update({ aprobado }).eq('id', userId);
  return !error;
}

export async function cambiarRol(userId, rol) {
  const { error } = await supabase.from('perfis').update({ rol }).eq('id', userId);
  return !error;
}

export async function editarNomeUsuario(userId, nome) {
  const { error } = await supabase.from('perfis').update({ nome }).eq('id', userId);
  return !error;
}

// ── DINÁMICAS COMPARTIDAS ──
export async function proporCompartir(dinamicaId) {
  const { error } = await supabase
    .from('dinamicas')
    .update({ proposta_compartir: true })
    .eq('id', dinamicaId);
  return !error;
}

export async function listarPropostasCompartir() {
  const { data, error } = await supabase
    .from('dinamicas')
    .select('*')
    .eq('proposta_compartir', true)
    .eq('compartida', false);
  if (error) { console.error('[auth] listarPropostas:', error.message); return []; }
  const filas = data || [];
  const ids = [...new Set(filas.map(f => f.user_id).filter(Boolean))];
  if (ids.length === 0) return filas;
  const { data: perfis } = await supabase.from('perfis').select('id,nome,email').in('id', ids);
  const mapa = Object.fromEntries((perfis || []).map(p => [p.id, p]));
  return filas.map(f => ({ ...f, perfis: f.user_id ? mapa[f.user_id] : null }));
}

export async function aprobarCompartir(dinamicaId, aprobar) {
  const campos = aprobar
    ? { compartida: true, proposta_compartir: false }
    : { proposta_compartir: false };
  const { error } = await supabase.from('dinamicas').update(campos).eq('id', dinamicaId);
  return !error;
}

// ── PLANTILLAS DE ESCENA ──
export async function getPlantillas(userId) {
  if (!userId) return [];
  const { data, error } = await supabase
    .from('plantillas_escena')
    .select('*')
    .eq('user_id', userId)
    .order('created_at');
  if (error) return [];
  return data || [];
}

export async function savePlantilla(userId, nome, cats) {
  const { data, error } = await supabase
    .from('plantillas_escena')
    .insert({ user_id: userId, nome, cats })
    .select()
    .single();
  return error ? null : data;
}

export async function deletePlantilla(id) {
  const { error } = await supabase.from('plantillas_escena').delete().eq('id', id);
  return !error;
}

// ── UTILIDADES ──
// ⚠️ I02 · Devolve CLAVES, non frases. Este módulo é puro e non sabe en
// que idioma está a interface: unha frase feita aquí sairía sempre en
// galego. Quen pinta resolve con `t(lang, …)`.
//
// ⚠️ E cando non recoñece o erro devolve o texto CRÚ de Supabase, en
// inglés. É feo a mantenta: preferible un erro en inglés que se poida
// buscar que un «Erro descoñecido» que non di nada. `t()` remata en
// `|| key`, así que un texto que non é clave sae tal cal.
export function traducirErro(msg) {
  const m = (msg || '').toLowerCase();
  if (m.includes('invalid login')) return 'auth.erroCredenciais';
  if (m.includes('already registered')) return 'auth.erroXaRexistrado';
  if (m.includes('password') && m.includes('6')) return 'auth.erroCurto';
  if (m.includes('same as the old') || m.includes('should be different')) return 'auth.erroMesmoContrasinal';
  if (m.includes('email') && m.includes('valid')) return 'auth.erroEmail';
  if (m.includes('rate limit') || m.includes('too many')) return 'auth.erroDemasiados';
  if (m.includes('session') || m.includes('jwt')) return 'auth.erroSesion';
  if (m.includes('not confirmed')) return 'auth.erroConfirmar';
  if (m.includes('database error saving new user')) return 'auth.usuarioOcupado';
  return msg || 'auth.erroDescoñecido';
}
