// ═══════════════════════════════════════════════════════════════════
// entrar-usuario · ImproApp
// ═══════════════════════════════════════════════════════════════════
// Entrar co NOME DE USUARIO en vez do correo.
//
// ⚠️ Por que no servidor e non na app: para entrar, Supabase pide o
// correo. Se a app puidese preguntar «cal é o correo de @fulano?»,
// calquera podería sacar o correo de calquera persoa. Aquí o correo
// búscase con permisos de servidor, úsase e NON se devolve nunca: só
// sae a sesión (ou un erro igual para «non existe» e «contrasinal mal»,
// para que tampouco se poida adiviñar que usuarios existen).
//
// Despregar sen verificación de JWT: chámase ANTES de ter sesión.
// ═══════════════════════════════════════════════════════════════════
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const resposta = (corpo: unknown, estado = 200) =>
  new Response(JSON.stringify(corpo), { status: estado, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return resposta({ erro: 'metodo' }, 405);

  let usuario = '', contrasinal = '';
  try {
    const b = await req.json();
    usuario = String(b?.usuario || '').trim().toLowerCase();
    contrasinal = String(b?.contrasinal || '');
  } catch { return resposta({ erro: 'credenciais' }, 400); }
  if (!/^[a-z0-9_.-]{3,24}$/.test(usuario) || contrasinal.length < 6) {
    return resposta({ erro: 'credenciais' }, 400);
  }

  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const { data: p } = await admin.from('perfis').select('email').eq('usuario', usuario).maybeSingle();
  if (!p?.email) return resposta({ erro: 'credenciais' }, 400);

  const publico = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { auth: { persistSession: false } });
  const { data, error } = await publico.auth.signInWithPassword({ email: p.email, password: contrasinal });
  if (error || !data?.session) {
    const m = (error?.message || '').toLowerCase();
    const erro = m.includes('not confirmed') ? 'confirmar' : (m.includes('rate') || m.includes('too many')) ? 'demasiados' : 'credenciais';
    return resposta({ erro }, 400);
  }
  return resposta({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
});
