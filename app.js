import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { PLAN_START, PLAN_WEEKS, EXAM_DATE, TOPICS } from './plan.js';

// ---------- Sabitler ----------
const SUBJECTS = ['Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji', 'Türkçe', 'Sosyal', 'Kitap', 'Deneme', 'Genel'];
const STUDY_SUBJECTS = ['Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji', 'Türkçe', 'Sosyal', 'Kitap', 'Deneme', 'Tekrar'];
const EXAM_SUBJECTS = {
  TYT: [['Türkçe', 40], ['Sosyal', 20], ['Matematik', 40], ['Fizik', 7], ['Kimya', 7], ['Biyoloji', 6]],
  AYT: [['Matematik', 40], ['Fizik', 14], ['Kimya', 13], ['Biyoloji', 13]],
};
const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const DAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const ROLE_NAMES = { student: 'Öğrenci', parent: 'Veli', coach: 'Koç' };

const ICONS = {
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  pencil: '<path d="M14.5 5.5l4 4L8 20H4v-4z"/><path d="M12.5 7.5l4 4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
};
function icon(name) {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  return t.content.firstChild;
}
const app = document.getElementById('app');
const configured = !!SUPABASE_URL && !SUPABASE_URL.startsWith('BURAYA') && !!SUPABASE_ANON_KEY && !SUPABASE_ANON_KEY.startsWith('BURAYA');
// E-postadaki bağlantıyla gelindiyse türünü, Supabase istemcisi adresi temizlemeden önce oku
const LINK = (() => {
  const p = new URLSearchParams((location.hash || '').replace(/^#/, '') + '&' + (location.search || '').replace(/^\?/, ''));
  return { recovery: p.get('type') === 'recovery', error: p.get('error_description') || p.get('error') || null, code: p.get('error_code') };
})();
const sb = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const S = {
  user: null, profile: null, family: null,
  tab: 'today', viewWeek: null, logDate: null,
  coachFamily: null, coachTab: 'summary', coachWeek: null, summaryWeek: null,
};
if (sb) sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') { LINK.recovery = true; if (S.user) setTimeout(renderNewPassword, 0); } });

// ---------- Yardımcılar ----------
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : String(kid));
  }
  return el;
}
function put(el, ...kids) { el.replaceChildren(...kids.flat(Infinity).filter(k => k != null && k !== false)); return el; }
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const mondayOf = d => addDays(d, -((d.getDay() + 6) % 7));
const thisWeek = () => iso(mondayOf(new Date()));
const shiftWeek = (ws, n) => iso(addDays(parseISO(ws), 7 * n));
const today = () => iso(new Date());
const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const hm = t => (t ? String(t).slice(0, 5) : '');
function weekNo(ws) { return Math.round((parseISO(ws) - parseISO(PLAN_START)) / (7 * 864e5)) + 1; }
function weekRange(ws) {
  const s = parseISO(ws), e = addDays(s, 6);
  const left = s.getMonth() === e.getMonth() ? `${s.getDate()}` : `${s.getDate()} ${MONTHS[s.getMonth()]}`;
  return `${left} – ${e.getDate()} ${MONTHS[e.getMonth()]}`;
}
function weekTitle(ws) {
  const n = weekNo(ws);
  return n >= 1 && n <= PLAN_WEEKS.length ? `${n}. hafta · ${weekRange(ws)}` : weekRange(ws);
}
function dayTitle(ds) { const d = parseISO(ds); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${DAYS[(d.getDay() + 6) % 7]}`; }
function shortDay(ds) { const d = parseISO(ds); return `${DAYS_SHORT[(d.getDay() + 6) % 7]} ${d.getDate()}`; }
function dayOptions(ws, selected) {
  const opts = [];
  for (let i = 0; i < 7; i++) {
    const ds = iso(addDays(parseISO(ws), i));
    opts.push(h('option', { value: ds, selected: ds === selected }, `${DAYS[i]} ${parseISO(ds).getDate()}`));
  }
  opts.push(h('option', { value: '', selected: !selected }, 'Haftalık (gün yok)'));
  return opts;
}
function minutesBetween(a, b) {
  if (!a || !b) return 0;
  const [ah, am] = hm(a).split(':').map(Number), [bh, bm] = hm(b).split(':').map(Number);
  let m = bh * 60 + bm - (ah * 60 + am);
  if (m < 0) m += 1440;
  return m;
}
function fmtDur(m) {
  if (!m) return '0 dk';
  const hrs = Math.floor(m / 60), mins = m % 60;
  return hrs ? (mins ? `${hrs} sa ${mins} dk` : `${hrs} sa`) : `${mins} dk`;
}
const fmtNet = n => (Math.round(n * 100) / 100).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
const firstName = n => (n || '').trim().split(/\s+/)[0] || '';
function daysToExam() { return Math.ceil((parseISO(EXAM_DATE) - parseISO(today())) / 864e5); }

function toast(text) {
  const t = document.getElementById('toast');
  t.textContent = text; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 3200);
}
function trErr(err) {
  const m = (err && (err.message || err.error_description)) || String(err);
  if (/Invalid login credentials/i.test(m)) return 'E-posta veya şifre hatalı.';
  if (/Email not confirmed/i.test(m)) return 'E-posta adresin henüz onaylanmadı. Gelen kutundaki bağlantıya tıkla.';
  if (/already registered/i.test(m)) return 'Bu e-posta ile zaten bir hesap var. Giriş yapmayı dene.';
  if (/Password should be/i.test(m)) return 'Şifre en az 6 karakter olmalı.';
  if (/logins are disabled|provider is disabled/i.test(m)) return 'E-postayla giriş şu an kapalı. Koçunuz Supabase ayarlarından açmalı.';
  if (/Signups not allowed/i.test(m)) return 'Yeni hesap açma şu an kapalı.';
  if (/rate limit/i.test(m)) return 'Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'İnternet bağlantısı yok gibi görünüyor.';
  return m;
}
const spinner = () => h('div', { class: 'center' }, h('div', { class: 'spinner' }));
async function run(fn, holder) {
  try { await fn(); }
  catch (err) { console.error(err); (holder || app).replaceChildren(h('div', { class: 'card err' }, 'Bir hata oluştu: ', trErr(err))); }
}
function must({ data, error }) { if (error) throw error; return data; }

// ---------- Veri ----------
const db = {
  tasks: (fid, ws) => sb.from('tasks').select('*').eq('family_id', fid).eq('week_start', ws)
    .order('due_date', { ascending: true, nullsFirst: false }).order('sort').order('created_at').then(must),
  todayTasksFor: (fids, ds) => sb.from('tasks').select('family_id, done').in('family_id', fids).eq('due_date', ds).then(must),
  sessionsFor: (fids, ds) => sb.from('study_sessions').select('family_id, start_time, end_time, questions, correct, wrong, blank').in('family_id', fids).eq('log_date', ds).then(must),
  sessions: (fid, from, to) => sb.from('study_sessions').select('*').eq('family_id', fid)
    .gte('log_date', from).lte('log_date', to).order('log_date').order('start_time').then(must),
  exams: (fid, limit = 30) => sb.from('exams').select('*').eq('family_id', fid)
    .order('exam_date', { ascending: false }).order('created_at', { ascending: false }).limit(limit).then(must),
  members: fid => sb.from('profiles').select('id, full_name, role').eq('family_id', fid).then(must),
  setDone: (id, done) => sb.rpc('set_task_done', { p_task: id, p_done: done }).then(must),
  note: (fid, ws) => sb.from('coach_notes').select('*').eq('family_id', fid).eq('week_start', ws).maybeSingle().then(must),
  allSessions: fid => sb.from('study_sessions').select('log_date, subject, topic, questions, pages, correct, wrong, blank').eq('family_id', fid).order('log_date').then(must),
  allTasks: fid => sb.from('tasks').select('due_date, title, done').eq('family_id', fid).then(must),
  recentSessionsFor: (fids, from) => sb.from('study_sessions').select('family_id, log_date').in('family_id', fids).gte('log_date', from).then(must),
  weekTasksFor: (fids, ws) => sb.from('tasks').select('family_id, due_date, done').in('family_id', fids).eq('week_start', ws).then(must),
  examsFor: fids => sb.from('exams').select('family_id, kind, exam_date, results').in('family_id', fids).order('exam_date', { ascending: false }).limit(200).then(must),
};

// ---------- Başlangıç ----------
async function boot() {
  if (!configured) return renderNotConfigured();
  const { data: { session } } = await sb.auth.getSession();
  S.user = session?.user || null;
  sb.auth.onAuthStateChange((_ev, sess) => {
    const id = sess?.user?.id || null;
    if (id !== (S.user?.id || null)) { S.user = sess?.user || null; setTimeout(route, 0); }
  });
  if (LINK.error) {
    history.replaceState(null, '', location.pathname);
    if (!S.user) {
      renderAuth(LINK.recovery ? 'reset' : 'login');
      const m = app.querySelector('.msg');
      if (m) {
        m.textContent = LINK.code === 'otp_expired'
          ? 'Bu bağlantı daha önce kullanılmış ya da süresi dolmuş. Yeni bir bağlantı iste.'
          : 'Bağlantı açılamadı: ' + LINK.error;
        m.className = 'msg err';
      }
      return;
    }
  }
  route();
}

async function route() {
  if (!S.user) return renderAuth('login');
  if (LINK.recovery) return renderNewPassword();
  put(app, spinner());
  await run(async () => {
    const prof = must(await sb.from('profiles').select('*').eq('id', S.user.id).maybeSingle());
    if (!prof) throw new Error('Profil bulunamadı. schema.sql dosyasının çalıştırıldığından emin ol.');
    S.profile = prof;
    if (prof.role === 'coach') return coachHome();
    if (!prof.family_id) return renderJoin();
    S.family = must(await sb.from('families').select('*').eq('id', prof.family_id).single());
    return prof.role === 'student' ? studentApp() : parentApp();
  });
}

async function signOut() {
  await sb.auth.signOut();
  Object.assign(S, { user: null, profile: null, family: null, coachFamily: null, tab: 'today', viewWeek: null, logDate: null, summaryWeek: null, coachWeek: null });
  renderAuth('login');
}

function shell(title, content, { nav = null, back = null, subtitle = null } = {}) {
  put(app, 
    h('header', { class: 'top' },
      back ? h('button', { class: 'link back', onclick: back }, '‹ Geri') : h('span', { class: 'top-spacer' }),
      h('div', { class: 'top-title' }, h('div', {}, title), subtitle ? h('small', {}, subtitle) : null),
      S.profile ? h('button', { class: 'avatar-btn', 'aria-label': 'Profil', title: 'Profil', onclick: openProfile }, initials(S.profile.full_name)) : h('button', { class: 'link', onclick: signOut }, 'Çıkış')),
    h('main', { class: 'content' + (nav ? ' with-nav' : '') }, content),
    nav);
}

function initials(name) {
  const p = (name || '').trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] || '') + (p.length > 1 ? p[p.length - 1][0] : '')).toLocaleUpperCase('tr-TR') || '?';
}

// ---------- Profil ----------
async function openProfile() {
  const body = h('div', {}, spinner());
  shell('Profil', body, { back: () => route() });
  await run(async () => {
    const role = S.profile.role;
    let famLine = null;
    if (role === 'coach') {
      const fams = must(await sb.from('families').select('id').eq('coach_id', S.user.id));
      famLine = `${fams.length} öğrenci`;
    } else if (S.profile.family_id) {
      const fam = S.family || must(await sb.from('families').select('name').eq('id', S.profile.family_id).maybeSingle());
      famLine = fam ? `${fam.name} ailesi` : null;
    }
    const sectionMsg = () => h('p', { class: 'msg' });
    const ok = (m, t) => { m.textContent = t; m.className = 'msg ok'; };
    const bad = (m, err) => { m.textContent = typeof err === 'string' ? err : trErr(err); m.className = 'msg err'; };

    // Ad soyad
    const nameIn = h('input', { type: 'text', required: true, maxlength: 80, value: S.profile.full_name || '', autocomplete: 'name' });
    const nameMsg = sectionMsg();
    const nameBtn = h('button', { class: 'primary', type: 'submit' }, 'Adı kaydet');
    const nameForm = h('form', {
      class: 'card form', onsubmit: async e => {
        e.preventDefault(); const v = nameIn.value.trim();
        if (!v) return bad(nameMsg, 'Ad soyad boş olamaz.');
        if (v === S.profile.full_name) return ok(nameMsg, 'Ad zaten bu şekilde kayıtlı.');
        nameBtn.disabled = true;
        try {
          must(await sb.from('profiles').update({ full_name: v }).eq('id', S.user.id));
          S.profile.full_name = v; toast('Adın güncellendi.'); openProfile();
        } catch (err) { bad(nameMsg, err); nameBtn.disabled = false; }
      },
    }, h('h3', {}, 'Kişisel bilgiler'), h('label', {}, h('span', {}, 'Ad Soyad'), nameIn), nameBtn, nameMsg);

    // E-posta
    const pending = S.user.new_email;
    const mailIn = h('input', { type: 'email', required: true, inputmode: 'email', autocomplete: 'email', placeholder: 'yeni@ornek.com' });
    const mailMsg = sectionMsg();
    const mailBtn = h('button', { class: 'primary', type: 'submit' }, 'E-postayı değiştir');
    const mailForm = h('form', {
      class: 'card form', onsubmit: async e => {
        e.preventDefault(); const v = mailIn.value.trim().toLowerCase();
        if (v === (S.user.email || '').toLowerCase()) return bad(mailMsg, 'Bu zaten kayıtlı e-posta adresin.');
        mailBtn.disabled = true;
        try {
          const data = must(await sb.auth.updateUser({ email: v }, { emailRedirectTo: location.origin + location.pathname }));
          if (data?.user) S.user = data.user;
          if (data?.user?.email?.toLowerCase() === v) { toast('E-posta adresin değişti.'); openProfile(); }
          else { ok(mailMsg, `${v} adresine bir onay bağlantısı gönderildi. Bağlantıya tıklayınca e-posta adresin değişir; o zamana kadar eski adresinle giriş yaparsın.`); mailBtn.disabled = false; mailIn.value = ''; }
        } catch (err) { bad(mailMsg, err); mailBtn.disabled = false; }
      },
    }, h('h3', {}, 'E-posta'),
    h('div', { class: 'kv' }, h('span', {}, 'Kayıtlı adres'), h('strong', {}, S.user.email || '—')),
    pending ? h('p', { class: 'hint task-link' }, `${pending} adresine onay bekleniyor.`) : null,
    h('label', {}, h('span', {}, 'Yeni e-posta adresi'), mailIn), mailBtn, mailMsg);

    // Şifre
    const curIn = h('input', { type: 'password', required: true, autocomplete: 'current-password' });
    const newIn = h('input', { type: 'password', required: true, minlength: 6, autocomplete: 'new-password' });
    const new2In = h('input', { type: 'password', required: true, minlength: 6, autocomplete: 'new-password' });
    const passMsg = sectionMsg();
    const passBtn = h('button', { class: 'primary', type: 'submit' }, 'Şifreyi değiştir');
    const passForm = h('form', {
      class: 'card form', onsubmit: async e => {
        e.preventDefault();
        if (newIn.value !== new2In.value) return bad(passMsg, 'Yeni şifreler aynı değil.');
        if (newIn.value === curIn.value) return bad(passMsg, 'Yeni şifre eskisiyle aynı olamaz.');
        passBtn.disabled = true;
        try {
          const chk = await sb.auth.signInWithPassword({ email: S.user.email, password: curIn.value });
          if (chk.error) throw new Error('Mevcut şifre yanlış.');
          must(await sb.auth.updateUser({ password: newIn.value }));
          curIn.value = newIn.value = new2In.value = '';
          ok(passMsg, 'Şifren değişti.'); toast('Şifren değişti.');
        } catch (err) { bad(passMsg, err); }
        passBtn.disabled = false;
      },
    }, h('h3', {}, 'Şifre'),
    h('label', {}, h('span', {}, 'Mevcut şifre'), curIn),
    h('label', {}, h('span', {}, 'Yeni şifre (en az 6 karakter)'), newIn),
    h('label', {}, h('span', {}, 'Yeni şifre (tekrar)'), new2In), passBtn, passMsg);

    put(body,
      h('div', { class: 'hero profile-hero' },
        h('div', { class: 'big-avatar' }, initials(S.profile.full_name)),
        h('div', { class: 'grow' }, h('h2', {}, S.profile.full_name || 'Adsız'), h('p', {}, S.user.email || ''),
          h('div', { class: 'chips' }, h('span', { class: 'chip' }, ROLE_NAMES[role] || role), famLine ? h('span', { class: 'chip' }, famLine) : null))),
      nameForm, mailForm, passForm,
      h('div', { class: 'card' },
        h('h3', {}, 'Hesap'),
        h('div', { class: 'kv' }, h('span', {}, 'Rol'), h('strong', {}, ROLE_NAMES[role] || role)),
        famLine ? h('div', { class: 'kv' }, h('span', {}, role === 'coach' ? 'Öğrenciler' : 'Aile'), h('strong', {}, famLine)) : null,
        h('div', { class: 'kv' }, h('span', {}, 'Üyelik tarihi'), h('strong', {}, S.user.created_at ? dayTitle(iso(new Date(S.user.created_at))) : '—')),
        h('p', { class: 'hint' }, 'Rolünü değiştirmek için koçuna başvur.'),
        h('button', { class: 'ghost block danger-ghost', onclick: () => { if (confirm('Çıkış yapılsın mı?')) signOut(); } }, 'Çıkış yap')));
  }, body);
}

function renderNotConfigured() {
  put(app, h('div', { class: 'auth-wrap' },
    h('div', { class: 'card' },
      h('h2', {}, 'Kurulum tamamlanmadı'),
      h('p', {}, 'config.js dosyasına Supabase proje adresini ve anon anahtarını yazman gerekiyor. Ayrıntılar KURULUM.md dosyasında.'))));
}

// ---------- Giriş / Kayıt ----------
function renderAuth(mode) {
  const msg = h('p', { class: 'msg' });
  const email = h('input', { type: 'email', autocomplete: 'email', required: true, inputmode: 'email' });
  const pass = h('input', { type: 'password', minlength: 6, required: true, autocomplete: mode === 'login' ? 'current-password' : 'new-password' });
  const name = h('input', { type: 'text', required: true, autocomplete: 'name' });
  const role = h('select', {},
    h('option', { value: 'student' }, 'Öğrenci'), h('option', { value: 'parent' }, 'Veli'), h('option', { value: 'coach' }, 'Koç / Öğretmen'));
  const btn = h('button', { class: 'primary', type: 'submit' }, mode === 'login' ? 'Giriş yap' : 'Hesap oluştur');

  const form = h('form', {
    class: 'card auth', onsubmit: async e => {
      e.preventDefault(); btn.disabled = true; msg.textContent = ''; msg.className = 'msg';
      try {
        if (mode === 'login') {
          must(await sb.auth.signInWithPassword({ email: email.value.trim(), password: pass.value }));
        } else if (mode === 'signup') {
          const data = must(await sb.auth.signUp({
            email: email.value.trim(), password: pass.value,
            options: { data: { full_name: name.value.trim(), role: role.value }, emailRedirectTo: location.origin + location.pathname },
          }));
          if (!data.session) {
            msg.textContent = 'Hesabın oluşturuldu. E-postana gelen onay bağlantısına tıkla, sonra buradan giriş yap.';
            msg.className = 'msg ok';
          }
        } else {
          must(await sb.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: location.origin + location.pathname }));
          msg.textContent = 'Şifre sıfırlama bağlantısı e-postana gönderildi.'; msg.className = 'msg ok';
        }
      } catch (err) { msg.textContent = trErr(err); msg.className = 'msg err'; }
      finally { btn.disabled = false; }
    },
  },
  h('h2', {}, mode === 'login' ? 'Giriş yap' : mode === 'signup' ? 'Yeni hesap' : 'Şifremi unuttum'),
  mode === 'signup' ? [h('label', {}, h('span', {}, 'Ad Soyad'), name), h('label', {}, h('span', {}, 'Ben bir'), role)] : null,
  h('label', {}, h('span', {}, 'E-posta'), email),
  mode !== 'reset' ? h('label', {}, h('span', {}, 'Şifre'), pass) : null,
  mode === 'reset' ? (btn.textContent = 'Bağlantı gönder', btn) : btn,
  msg,
  h('div', { class: 'auth-links' },
    mode !== 'login' ? h('button', { type: 'button', class: 'link', onclick: () => renderAuth('login') }, 'Giriş yap') : null,
    mode !== 'signup' ? h('button', { type: 'button', class: 'link', onclick: () => renderAuth('signup') }, 'Hesap oluştur') : null,
    mode === 'login' ? h('button', { type: 'button', class: 'link', onclick: () => renderAuth('reset') }, 'Şifremi unuttum') : null));

  put(app, h('div', { class: 'auth-wrap' },
    h('div', { class: 'brand' }, h('img', { src: 'icons/logo.svg', alt: '' }), h('h1', {}, 'YKS Takip'),
      h('p', {}, 'Haftalık plan, günlük çalışma ve deneme takibi')),
    form));
}

// Şifre sıfırlama bağlantısıyla gelindiyse yeni şifre iste
function renderNewPassword() {
  const pass = h('input', { type: 'password', minlength: 6, required: true, autocomplete: 'new-password' });
  const pass2 = h('input', { type: 'password', minlength: 6, required: true, autocomplete: 'new-password' });
  const msg = h('p', { class: 'msg' });
  const btn = h('button', { class: 'primary', type: 'submit' }, 'Şifreyi kaydet');
  put(app, h('div', { class: 'auth-wrap' },
    h('div', { class: 'brand' }, h('img', { src: 'icons/logo.svg', alt: '' }), h('h1', {}, 'YKS Takip'), h('p', {}, 'Yeni şifreni belirle')),
    h('form', {
      class: 'card auth', onsubmit: async e => {
        e.preventDefault(); msg.textContent = '';
        if (pass.value !== pass2.value) { msg.textContent = 'İki şifre aynı değil.'; msg.className = 'msg err'; return; }
        btn.disabled = true;
        try {
          must(await sb.auth.updateUser({ password: pass.value }));
          LINK.recovery = false;
          history.replaceState(null, '', location.pathname);
          toast('Şifren değişti.'); route();
        } catch (err) { msg.textContent = trErr(err); msg.className = 'msg err'; btn.disabled = false; }
      },
    },
    h('h2', {}, 'Yeni şifre'),
    h('label', {}, h('span', {}, 'Yeni şifre (en az 6 karakter)'), pass),
    h('label', {}, h('span', {}, 'Yeni şifre (tekrar)'), pass2),
    btn, msg)));
}

function renderJoin() {
  const code = h('input', { type: 'text', maxlength: 12, required: true, autocapitalize: 'characters', autocomplete: 'off', class: 'code-input' });
  const msg = h('p', { class: 'msg' });
  const btn = h('button', { class: 'primary', type: 'submit' }, 'Aileye katıl');
  shell('YKS Takip', h('form', {
    class: 'card', onsubmit: async e => {
      e.preventDefault(); btn.disabled = true; msg.textContent = '';
      try { must(await sb.rpc('join_family', { p_code: code.value })); toast('Aileye katıldın.'); route(); }
      catch (err) { msg.textContent = trErr(err); msg.className = 'msg err'; btn.disabled = false; }
    },
  },
  h('h2', {}, `Hoş geldin, ${firstName(S.profile.full_name)}`),
  h('p', {}, `Hesabın ${ROLE_NAMES[S.profile.role].toLowerCase()} olarak açıldı. Koçunun verdiği 6 haneli aile kodunu gir.`),
  h('label', {}, h('span', {}, 'Aile kodu'), code), btn, msg));
}

// ---------- Ortak parçalar ----------
function weekNav(ws, onChange) {
  return h('div', { class: 'week-nav' },
    h('button', { class: 'icon-btn', 'aria-label': 'Önceki hafta', onclick: () => onChange(shiftWeek(ws, -1)) }, '‹'),
    h('div', { class: 'week-nav-title' }, h('strong', {}, weekTitle(ws)),
      ws !== thisWeek() ? h('button', { class: 'link small', onclick: () => onChange(thisWeek()) }, 'Bu haftaya dön') : h('small', {}, 'Bu hafta')),
    h('button', { class: 'icon-btn', 'aria-label': 'Sonraki hafta', onclick: () => onChange(shiftWeek(ws, 1)) }, '›'));
}

function progress(tasks) {
  const bar = h('div', { class: 'bar' });
  const label = h('span', {});
  const el = h('div', { class: 'progress-wrap' }, h('div', { class: 'progress' }, bar), label);
  const update = () => {
    const done = tasks.filter(t => t.done).length, total = tasks.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    bar.style.width = pct + '%';
    label.textContent = total ? `${done}/${total} görev · %${pct}` : 'Görev yok';
  };
  update();
  return { el, update };
}

function groupTasks(tasks) {
  const map = new Map();
  for (const t of tasks) { if (!map.has(t.subject)) map.set(t.subject, []); map.get(t.subject).push(t); }
  return [...map.entries()].sort((a, b) => {
    const ia = SUBJECTS.indexOf(a[0]), ib = SUBJECTS.indexOf(b[0]);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
}

// opts: toggle(t, v) → Promise | null, onChange(), onDelete(t), onEdit(t)
function taskList(tasks, opts = {}) {
  if (!tasks.length) return h('p', { class: 'empty' }, opts.empty || 'Bu hafta için görev yok.');
  return h('div', { class: 'tasks' }, groupTasks(tasks).map(([subj, items]) =>
    h('section', { class: 'task-group' },
      h('h3', { class: 'subj subj-' + slug(subj) }, subj),
      items.map(t => taskRow(t, opts)))));
}
function slug(s) { return s.toLowerCase().replace('ü', 'u').replace('ç', 'c').replace('ö', 'o').replace('ş', 's').replace('ı', 'i'); }

function taskListByDay(tasks, opts = {}) {
  if (!tasks.length) return h('p', { class: 'empty' }, opts.empty || 'Bu hafta için görev yok.');
  const days = new Map();
  for (const t of tasks) { const k = t.due_date || ''; if (!days.has(k)) days.set(k, []); days.get(k).push(t); }
  const keys = [...days.keys()].sort((a, b) => (a === '' ? 1 : b === '' ? -1 : a < b ? -1 : 1));
  const td = today();
  return h('div', { class: 'days' }, keys.map(k => {
    const items = days.get(k);
    const done = items.filter(t => t.done).length;
    const open = opts.openAll || k === td || (k === '' && !opts.collapseWeekly);
    return h('details', { class: 'day-block' + (k === td ? ' is-today' : ''), open },
      h('summary', {},
        h('span', {}, k ? (k === td ? `Bugün · ${dayTitle(k)}` : dayTitle(k)) : 'Haftalık görevler'),
        h('small', {}, `${done}/${items.length}`)),
      taskList(items, opts));
  }));
}

function taskRow(t, { toggle, onChange, onDelete, onEdit, showDay, onMove, moveLabel }) {
  const cb = h('input', { type: 'checkbox', checked: t.done, disabled: !toggle });
  const row = h('div', { class: 'task' + (t.done ? ' done' : '') },
    h('label', { class: 'task-main' }, cb, h('span', { class: 'task-title' }, t.title,
      showDay && t.due_date ? h('small', { class: 'task-day' }, shortDay(t.due_date)) : null,
      t.target_questions || t.solved_questions ? h('small', { class: 'task-q' + (t.target_questions && t.solved_questions >= t.target_questions ? ' full' : '') },
        t.target_questions ? `${t.solved_questions || 0}/${t.target_questions} ${t.unit || 'soru'}` : `${t.solved_questions} ${t.unit || 'soru'}`) : null)),
    onMove && !t.done && t.due_date ? h('button', { class: 'move-btn', title: moveLabel, onclick: () => onMove(t) }, moveLabel) : null,
    onEdit ? h('button', { class: 'icon-btn small', title: 'Düzenle', 'aria-label': 'Düzenle', onclick: () => onEdit(t) }, '✎') : null,
    onDelete ? h('button', { class: 'icon-btn small danger', title: 'Sil', 'aria-label': 'Sil', onclick: () => onDelete(t) }, '×') : null);
  if (toggle) cb.addEventListener('change', async () => {
    const v = cb.checked;
    t.done = v; row.classList.toggle('done', v); onChange?.();
    try { await toggle(t, v); }
    catch (err) { t.done = !v; cb.checked = !v; row.classList.toggle('done', !v); onChange?.(); toast('Kaydedilemedi: ' + trErr(err)); }
  });
  return row;
}

function stat(label, value) { return h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, value), h('div', { class: 'stat-label' }, label)); }

function examTotals(e) {
  let d = 0, y = 0, b = 0;
  for (const r of Object.values(e.results || {})) { d += +r.d || 0; y += +r.y || 0; b += +r.b || 0; }
  return { d, y, b, net: d - y / 4 };
}

function examCard(e, onDelete) {
  const tot = examTotals(e);
  const rows = (EXAM_SUBJECTS[e.kind] || []).filter(([s]) => e.results?.[s]).map(([s]) => {
    const r = e.results[s];
    return h('tr', {}, h('td', {}, s), h('td', {}, r.d ?? 0), h('td', {}, r.y ?? 0), h('td', {}, r.b ?? 0),
      h('td', { class: 'num' }, fmtNet((+r.d || 0) - (+r.y || 0) / 4)));
  });
  return h('details', { class: 'exam' },
    h('summary', {},
      h('span', { class: 'pill ' + e.kind.toLowerCase() }, e.kind),
      h('span', { class: 'exam-name' }, e.name || 'Deneme', h('small', {}, dayTitle(e.exam_date) + (e.duration_min != null ? ` · ${fmtDur(e.duration_min)}` : ''))),
      h('strong', { class: 'exam-net' }, fmtNet(tot.net), h('small', {}, ' net'))),
    h('table', { class: 'grid' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Ders'), h('th', {}, 'D'), h('th', {}, 'Y'), h('th', {}, 'B'), h('th', { class: 'num' }, 'Net'))),
      h('tbody', {}, rows),
      h('tfoot', {}, h('tr', {}, h('td', {}, 'Toplam'), h('td', {}, tot.d), h('td', {}, tot.y), h('td', {}, tot.b), h('td', { class: 'num' }, fmtNet(tot.net))))),
    onDelete ? h('button', { class: 'link danger small', onclick: () => onDelete(e) }, 'Bu denemeyi sil') : null);
}

function sessionRow(s, onDelete) {
  const mins = minutesBetween(s.start_time, s.end_time);
  return h('div', { class: 'session' },
    h('div', { class: 'session-time' }, hm(s.start_time), h('small', {}, s.end_time ? hm(s.end_time) : '—')),
    h('div', { class: 'session-body' },
      h('strong', {}, s.subject, s.topic ? h('span', { class: 'session-topic' }, ' · ' + s.topic.replace(/^(TYT|AYT): /, '')) : null),
      h('small', {}, [s.end_time ? fmtDur(mins) : 'Bitiş girilmedi', s.questions ? `${s.questions} soru` : null, s.pages ? `${s.pages} sayfa` : null,
        s.correct != null || s.wrong != null || s.blank != null ? `${s.correct || 0}D ${s.wrong || 0}Y ${s.blank || 0}B` : null].filter(Boolean).join(' · ')),
      s.note ? h('p', { class: 'note' }, s.note) : null),
    onDelete ? h('button', { class: 'icon-btn small danger', 'aria-label': 'Sil', onclick: () => onDelete(s) }, '×') : null);
}

// ---------- Öğrenci ----------
function studentApp() {
  const tabs = [['today', 'Bugün', 'check'], ['weeks', 'Haftalar', 'calendar'], ['log', 'Günlük Kayıt', 'pencil']];
  const nav = h('nav', { class: 'tabs' }, tabs.map(([k, label, ic]) =>
    h('button', { class: S.tab === k ? 'active' : '', onclick: () => { S.tab = k; studentApp(); } },
      h('span', { class: 'tab-icon' }, icon(ic)), h('span', {}, label))));
  const body = h('div', {}, spinner());
  shell(`Merhaba, ${firstName(S.profile.full_name)}`, body, { nav, subtitle: S.family.name });
  const view = { today: studentToday, weeks: studentWeeks, log: studentLog }[S.tab] || studentToday;
  run(() => view(body), body);
}

function todaySummary(tasks, sessions, td) {
  const todays = tasks.filter(t => t.due_date === td);
  const carry = tasks.filter(t => t.due_date && t.due_date < td && !t.done);
  const weekly = tasks.filter(t => !t.due_date);
  const mins = sessions.reduce((a, s) => a + minutesBetween(s.start_time, s.end_time), 0);
  const q = sessions.reduce((a, s) => a + (s.questions || 0), 0);
  const starts = sessions.map(s => hm(s.start_time)).sort();
  const ends = sessions.filter(s => s.end_time).map(s => hm(s.end_time)).sort();
  return { todays, carry, weekly, mins, q, first: starts[0] || null, last: ends[ends.length - 1] || null };
}

async function studentToday(body) {
  const td = today(), ws = thisWeek();
  const [tasks, sessions, note, allS, allT] = await Promise.all([db.tasks(S.family.id, ws), db.sessions(S.family.id, td, td),
    db.note(S.family.id, ws), db.allSessions(S.family.id), db.allTasks(S.family.id)]);
  const t = todaySummary(tasks, sessions, td);
  const prog = progress(t.todays);
  const toggle = (task, v) => db.setDone(task.id, v);
  const left = daysToExam();
  const st = progressStats(allS, allT, []);
  const rerender = () => run(() => studentToday(body), body);
  const toToday = async task => { try { await moveTask(task, td); toast('Görev bugüne taşındı.'); rerender(); } catch (err) { toast(trErr(err)); } };
  const allToToday = async () => {
    try { for (const task of t.carry) await moveTask(task, td); toast(`${t.carry.length} görev bugüne taşındı.`); rerender(); } catch (err) { toast(trErr(err)); }
  };
  put(body,
    h('div', { class: 'hero' },
      h('div', {}, h('h2', {}, 'Bugünün görevleri'), h('p', {}, `${dayTitle(td)} · ${weekNo(ws)}. hafta`)),
      left > 0 ? h('div', { class: 'countdown' }, h('strong', {}, left), h('small', {}, "gün TYT'ye")) : null),
    noteCard(note),
    streakStrip(st),
    h('div', { class: 'card' }, prog.el,
      h('p', { class: 'hint today-line' }, sessions.length
        ? `Bugün ${fmtDur(t.mins)} çalıştın, ${t.q} soru çözdün.`
        : 'Derse başlayınca "Günlük Kayıt" sekmesinden saati kaydetmeyi unutma.')),
    h('div', { class: 'card' }, taskList(t.todays, { toggle, onChange: prog.update, empty: 'Bugün için görev yok. İyi dinlenmeler!' })),
    t.carry.length ? h('div', { class: 'card carry' },
      h('div', { class: 'carry-head' }, h('h3', {}, `Önceki günlerden kalan (${t.carry.length})`),
        t.carry.length > 1 ? h('button', { class: 'ghost small', onclick: allToToday }, 'Hepsini bugüne taşı') : null),
      taskList(t.carry, { toggle, showDay: true, onMove: toToday, moveLabel: 'Bugüne taşı' })) : null,
    t.weekly.length ? h('details', { class: 'card fold' },
      h('summary', {}, h('h3', {}, `Bu haftanın genel görevleri (${t.weekly.length})`)),
      taskList(t.weekly, { toggle })) : null);
}

async function studentWeeks(body) {
  if (!S.viewWeek) S.viewWeek = thisWeek();
  const ws = S.viewWeek;
  const [tasks, sessions, note, allS, allT, exams] = await Promise.all([db.tasks(S.family.id, ws), db.sessions(S.family.id, ws, iso(addDays(parseISO(ws), 6))),
    db.note(S.family.id, ws), db.allSessions(S.family.id), db.allTasks(S.family.id), db.exams(S.family.id, 60)]);
  const prog = progress(tasks);
  const ep = examProgress(exams);
  put(body,
    weekNav(ws, w => { S.viewWeek = w; put(body, spinner()); run(() => studentWeeks(body), body); }),
    noteCard(note),
    h('div', { class: 'card' }, prog.el),
    h('div', { class: 'card' }, taskListByDay(tasks, { empty: 'Bu hafta için henüz görev eklenmemiş.', openAll: ws !== thisWeek() })),
    h('p', { class: 'hint' }, 'Görevleri işaretlemek için "Bugün" veya "Günlük Kayıt" sekmesini kullan.'),
    analysisCard(ws, tasks, sessions),
    topicMapCard(topicStatsOf(allS)),
    ep ? h('div', { class: 'card' }, h('h3', {}, 'Deneme gelişimi'), ep) : null,
    badgesCard(progressStats(allS, allT, exams)));
}


async function studentLog(body) {
  if (!S.logDate) S.logDate = today();
  const date = S.logDate;
  const ws = iso(mondayOf(parseISO(date)));
  const [tasks, sessions, exams] = await Promise.all([
    db.tasks(S.family.id, ws), db.sessions(S.family.id, date, date), db.exams(S.family.id, 10)]);
  const rerender = () => run(() => studentLog(body), body);

  // Tarih seçimi
  const dateInput = h('input', { type: 'date', value: date, max: today(), onchange: e => { if (e.target.value) { S.logDate = e.target.value; rerender(); } } });
  const dateBar = h('div', { class: 'date-bar' },
    h('button', { class: 'icon-btn', 'aria-label': 'Önceki gün', onclick: () => { S.logDate = iso(addDays(parseISO(date), -1)); rerender(); } }, '‹'),
    h('div', { class: 'date-title' }, h('strong', {}, dayTitle(date)), dateInput),
    h('button', { class: 'icon-btn', 'aria-label': 'Sonraki gün', disabled: date >= today(), onclick: () => { S.logDate = iso(addDays(parseISO(date), 1)); rerender(); } }, '›'));

  // O günün görevleri (+ haftalık görevler)
  const dayTasks = tasks.filter(t => t.due_date === date);
  const weeklyTasks = tasks.filter(t => !t.due_date);
  const prog = progress(dayTasks);
  const toggle = (t, v) => db.setDone(t.id, v);
  const taskCard = h('details', { class: 'card fold', open: true },
    h('summary', {}, h('h3', {}, date === today() ? 'Bugünün görevleri' : `${dayTitle(date)} görevleri`), prog.el),
    taskList(dayTasks, { toggle, onChange: prog.update, empty: 'Bu gün için görev yok.' }),
    weeklyTasks.length ? h('details', { class: 'fold-inline' }, h('summary', {}, `Haftalık görevler (${weeklyTasks.length})`), taskList(weeklyTasks, { toggle })) : null);

  // Çalışma kaydı formu
  const subjSel = (val) => h('select', {}, STUDY_SUBJECTS.map(s => h('option', { value: s, selected: s === val }, s)));
  const fSubj = subjSel('Matematik');
  const fStart = h('input', { type: 'time', required: true });
  const fEnd = h('input', { type: 'time' });
  const fQ = h('input', { type: 'number', min: 0, max: 2000, inputmode: 'numeric', placeholder: '0' });
  const numIn = () => h('input', { type: 'number', min: 0, max: 2000, inputmode: 'numeric', placeholder: '0', class: 'dyb' });
  const fD = numIn(), fY = numIn(), fB = numIn();
  const fPages = h('input', { type: 'number', min: 0, max: 2000, inputmode: 'numeric', placeholder: '0' });
  const sumDYB = () => { if (fD.value !== '' || fY.value !== '' || fB.value !== '') fQ.value = (+fD.value || 0) + (+fY.value || 0) + (+fB.value || 0); };
  [fD, fY, fB].forEach(i => i.addEventListener('input', sumDYB));

  // Konu seçimi: bugünün görevleri, bu haftanın görevleri, diğer konular.
  // Bir görev seçilirse kayıt o göreve bağlanır ve çözülen sorular göreve eklenir.
  const fTopic = h('select', {});
  const taskInfo = h('p', { class: 'hint task-link' });
  const taskById = new Map(tasks.map(t => [t.id, t]));
  const taskLabel = t => {
    const prog = t.target_questions ? ` (${t.solved_questions || 0}/${t.target_questions} ${t.unit || 'soru'})` : '';
    return (t.done ? '✓ ' : '') + t.title + prog;
  };
  const fillTopics = () => {
    const subj = fSubj.value;
    const mine = tasks.filter(t => t.subject === subj);
    const dayT = mine.filter(t => t.due_date === date);
    const weekT = mine.filter(t => t.due_date !== date);
    const used = new Set(mine.map(t => t.title));
    const other = (TOPICS[subj] || []).filter(t => !used.has(t));
    put(fTopic,
      h('option', { value: '' }, 'Konu / görev seç (isteğe bağlı)'),
      dayT.length ? h('optgroup', { label: date === today() ? 'Bugünün konuları' : `${dayTitle(date)} konuları` }, dayT.map(t => h('option', { value: 'task:' + t.id }, taskLabel(t)))) : null,
      weekT.length ? h('optgroup', { label: 'Bu haftanın konuları' }, weekT.map(t => h('option', { value: 'task:' + t.id }, (t.due_date ? shortDay(t.due_date) + ' · ' : '') + taskLabel(t)))) : null,
      other.length ? h('optgroup', { label: 'Diğer konular' }, other.map(t => h('option', { value: 'topic:' + t }, t))) : null);
    showTaskInfo();
  };
  const selectedTask = () => fTopic.value.startsWith('task:') ? taskById.get(fTopic.value.slice(5)) : null;
  const showTaskInfo = () => {
    const t = selectedTask();
    if (!t) { taskInfo.textContent = ''; taskInfo.hidden = true; return; }
    taskInfo.hidden = false;
    const u = t.unit || 'soru';
    taskInfo.textContent = t.target_questions
      ? (t.done ? `Bu görev tamamlanmış. Girdiğin ${u} sayısı yine de göreve eklenir.`
        : u === 'sayfa'
          ? `Hedef en az ${t.target_questions} sayfa, şu ana kadar ${t.solved_questions || 0} sayfa okundu. Hedefe ulaşınca görev kendiliğinden tamamlanır.`
          : `Bu görev için ${t.target_questions} soru hedefi var, şu ana kadar ${t.solved_questions || 0} soru çözüldü. Hedefe ulaşınca görev kendiliğinden tamamlanır.`)
      : `Girdiğin ${u} sayısı bu göreve eklenir. Görevin hedefi olmadığı için tamamlandı işaretini sen koymalısın.`;
  };
  fSubj.addEventListener('change', fillTopics);
  fTopic.addEventListener('change', showTaskInfo);
  // Kitap okumada soru yerine sayfa sorulur
  const qBlock = h('div', {}), pBlock = h('label', {}, h('span', {}, 'Okunan sayfa'), fPages);
  const syncMode = () => { const kitap = fSubj.value === 'Kitap'; qBlock.hidden = kitap; pBlock.hidden = !kitap; };
  fSubj.addEventListener('change', syncMode);
  const fNote = h('input', { type: 'text', maxlength: 200, placeholder: 'İsteğe bağlı' });
  const fBtn = h('button', { class: 'primary', type: 'submit' }, 'Kaydet');
  const form = h('form', {
    class: 'card form', id: 'session-form', onsubmit: async e => {
      e.preventDefault();
      if (!fStart.value) return toast('Başlama saatini gir.');
      const t = selectedTask();
      const kitap = fSubj.value === 'Kitap';
      const q = kitap ? 0 : Math.max(0, parseInt(fQ.value, 10) || 0);
      const pg = kitap ? Math.max(0, parseInt(fPages.value, 10) || 0) : null;
      const amount = (t?.unit || 'soru') === 'sayfa' ? (pg || 0) : q;
      fBtn.disabled = true;
      try {
        must(await sb.from('study_sessions').insert({
          family_id: S.family.id, student_id: S.user.id, log_date: date, subject: fSubj.value,
          start_time: fStart.value, end_time: fEnd.value || null,
          questions: q, pages: pg, note: fNote.value.trim() || null,
          task_id: t ? t.id : null,
          topic: t ? t.title : (fTopic.value.startsWith('topic:') ? fTopic.value.slice(6) : null),
          correct: kitap || fD.value === '' ? null : Math.max(0, parseInt(fD.value, 10) || 0),
          wrong: kitap || fY.value === '' ? null : Math.max(0, parseInt(fY.value, 10) || 0),
          blank: kitap || fB.value === '' ? null : Math.max(0, parseInt(fB.value, 10) || 0),
        }));
        const total = (t?.solved_questions || 0) + amount;
        if (t && !t.done && t.target_questions && total >= t.target_questions) toast(`Kaydedildi. "${t.title}" görevi tamamlandı!`);
        else if (t && t.target_questions && !t.done) toast(`Kaydedildi. Görevde ${total}/${t.target_questions} ${t.unit || 'soru'}.`);
        else toast('Kaydedildi.');
        rerender();
      } catch (err) { toast('Kaydedilemedi: ' + trErr(err)); fBtn.disabled = false; }
    },
  },
  h('h3', {}, 'Çalışma kaydı ekle'),
  h('label', {}, h('span', {}, 'Ders'), fSubj),
  h('label', {}, h('span', {}, 'Konu'), fTopic),
  taskInfo,
  h('label', {}, h('span', {}, 'Başlama saati'), h('div', { class: 'with-btn' }, fStart, h('button', { type: 'button', class: 'ghost', onclick: () => { fStart.value = nowTime(); } }, 'Şimdi'))),
  h('label', {}, h('span', {}, 'Bitiş saati'), h('div', { class: 'with-btn' }, fEnd, h('button', { type: 'button', class: 'ghost', onclick: () => { fEnd.value = nowTime(); } }, 'Şimdi'))),
  put(qBlock, h('div', { class: 'q-row' },
    h('label', { class: 'q-total' }, h('span', {}, 'Çözülen soru'), fQ),
    h('label', {}, h('span', { class: 'c-ok' }, 'Doğru'), fD),
    h('label', {}, h('span', { class: 'c-bad' }, 'Yanlış'), fY),
    h('label', {}, h('span', {}, 'Boş'), fB)),
  h('p', { class: 'hint q-hint' }, 'Doğru, yanlış ve boşu girersen soru sayısı kendiliğinden toplanır.')),
  pBlock,
  h('label', {}, h('span', {}, 'Not'), fNote),
  fBtn);
  fillTopics();
  syncMode();

  // Günün kayıtları
  const totalMin = sessions.reduce((a, s) => a + minutesBetween(s.start_time, s.end_time), 0);
  const totalQ = sessions.reduce((a, s) => a + (s.questions || 0), 0);
  const delSession = async s => {
    if (!confirm(`${s.subject} ${hm(s.start_time)} kaydı silinsin mi?`)) return;
    try { must(await sb.from('study_sessions').delete().eq('id', s.id)); rerender(); } catch (err) { toast(trErr(err)); }
  };
  const dayCard = h('div', { class: 'card' },
    h('h3', {}, 'Günün kayıtları'),
    h('div', { class: 'stats' }, stat('Toplam süre', fmtDur(totalMin)), stat('Çözülen soru', totalQ),
      stat('İlk başlama', sessions[0] ? hm(sessions[0].start_time) : '—')),
    sessions.length ? h('div', { class: 'sessions' }, sessions.map(s => sessionRow(s, delSession))) : h('p', { class: 'empty' }, 'Bu gün için kayıt yok.'));

  // Deneme
  const examSection = examEditor(date, exams, rerender);

  put(body, dateBar, taskCard, form, dayCard, examSection);

}

function examEditor(date, exams, rerender) {
  const wrap = h('div', { class: 'card' });
  const list = h('div', { class: 'exams' });
  const delExam = async e => {
    if (!confirm('Bu deneme silinsin mi?')) return;
    try { must(await sb.from('exams').delete().eq('id', e.id)); rerender(); } catch (err) { toast(trErr(err)); }
  };
  list.append(...(exams.length ? exams.map(e => examCard(e, delExam)) : [h('p', { class: 'empty' }, 'Henüz deneme girilmedi.')]));

  const openBtn = h('button', { class: 'primary block', onclick: () => { openBtn.hidden = true; put(formHolder, buildForm('TYT')); } }, '+ Deneme sonucu ekle');
  const formHolder = h('div', {});

  function buildForm(kind) {
    const kindSel = h('select', { onchange: () => put(formHolder, buildForm(kindSel.value)) },
      h('option', { value: 'TYT', selected: kind === 'TYT' }, 'TYT'), h('option', { value: 'AYT', selected: kind === 'AYT' }, 'AYT (Sayısal)'));
    const nameIn = h('input', { type: 'text', maxlength: 60, placeholder: 'Örn. Yayınevi adı, 3. deneme' });
    const dateIn = h('input', { type: 'date', value: date, max: today() });
    const durH = h('input', { type: 'number', min: 0, max: 5, inputmode: 'numeric', placeholder: 'sa' });
    const durM = h('input', { type: 'number', min: 0, max: 59, inputmode: 'numeric', placeholder: 'dk' });
    const totalEl = h('strong', {}, '0');
    const rows = EXAM_SUBJECTS[kind].map(([subj, q]) => {
      const mk = () => h('input', { type: 'number', min: 0, max: q, inputmode: 'numeric', class: 'dyb' });
      const d = mk(), y = mk(), b = mk(); let bTouched = false;
      const netEl = h('td', { class: 'num' }, '0');
      const recalc = () => {
        const dv = +d.value || 0, yv = +y.value || 0;
        if (!bTouched && (d.value !== '' || y.value !== '')) b.value = Math.max(0, q - dv - yv);
        const over = dv + yv + (+b.value || 0) > q;
        [d, y, b].forEach(i => i.classList.toggle('bad', over));
        netEl.textContent = fmtNet(dv - yv / 4);
        totalEl.textContent = fmtNet(rows.reduce((a, r) => a + r.net(), 0));
      };
      d.addEventListener('input', recalc); y.addEventListener('input', recalc);
      b.addEventListener('input', () => { bTouched = b.value !== ''; recalc(); });
      return {
        subj, q, d, y, b,
        net: () => (+d.value || 0) - (+y.value || 0) / 4,
        valid: () => (+d.value || 0) + (+y.value || 0) + (+b.value || 0) <= q,
        filled: () => d.value !== '' || y.value !== '' || b.value !== '',
        tr: h('tr', {}, h('td', {}, subj, h('small', {}, ` /${q}`)), h('td', {}, d), h('td', {}, y), h('td', {}, b), netEl),
      };
    });
    const saveBtn = h('button', { class: 'primary', type: 'submit' }, 'Denemeyi kaydet');
    return h('form', {
      class: 'form exam-form', onsubmit: async e => {
        e.preventDefault();
        if (rows.some(r => !r.valid())) return toast('Bazı derslerde D+Y+B soru sayısını aşıyor.');
        if (!rows.some(r => r.filled())) return toast('En az bir dersin sonucunu gir.');
        const results = {};
        for (const r of rows) if (r.filled()) results[r.subj] = { d: +r.d.value || 0, y: +r.y.value || 0, b: +r.b.value || 0 };
        saveBtn.disabled = true;
        try {
          must(await sb.from('exams').insert({
            family_id: S.family.id, student_id: S.user.id, exam_date: dateIn.value || date,
            kind, name: nameIn.value.trim() || null, results,
            duration_min: durH.value === '' && durM.value === '' ? null : (parseInt(durH.value, 10) || 0) * 60 + (parseInt(durM.value, 10) || 0),
          }));
          toast('Deneme kaydedildi.'); rerender();
        } catch (err) { toast('Kaydedilemedi: ' + trErr(err)); saveBtn.disabled = false; }
      },
    },
    h('div', { class: 'two' }, h('label', {}, h('span', {}, 'Tür'), kindSel), h('label', {}, h('span', {}, 'Tarih'), dateIn)),
    h('label', {}, h('span', {}, 'Deneme adı'), nameIn),
    h('label', {}, h('span', {}, 'Bitirme süresi'),
      h('div', { class: 'dur-row' }, durH, h('span', {}, 'saat'), durM, h('span', {}, 'dakika'))),
    h('table', { class: 'grid entry' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Ders'), h('th', {}, 'Doğru'), h('th', {}, 'Yanlış'), h('th', {}, 'Boş'), h('th', { class: 'num' }, 'Net'))),
      h('tbody', {}, rows.map(r => r.tr))),
    h('p', { class: 'total-net' }, 'Toplam net: ', totalEl),
    h('p', { class: 'hint' }, 'Doğru ve yanlışı girince boş kendiliğinden hesaplanır. Net = doğru − yanlış ÷ 4.'),
    h('div', { class: 'row' },
      h('button', { type: 'button', class: 'ghost', onclick: () => { put(formHolder, ); openBtn.hidden = false; } }, 'Vazgeç'),
      saveBtn));
  }

  wrap.append(h('h3', {}, 'Denemeler'), openBtn, formHolder, list);
  return wrap;
}

// ---------- Analiz kutusu ----------
function barChart(values, { labels, max, fmt, highlight = -1, onPick }) {
  const W = 320, H = 168, L = 6, R = 6, T = 22, B = 30;
  const n = values.length, pw = W - L - R, ph = H - T - B;
  const step = pw / n, bw = Math.min(30, step * 0.56);
  const top = max || Math.max(1, ...values.filter(v => v != null));
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text != null) e.textContent = text; return e; };
  const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img' });
  svg.append(el('line', { x1: L, x2: W - R, y1: T, y2: T, class: 'grid' }));
  if (max || values.some(v => v > 0)) svg.append(el('text', { x: W - R, y: T - 6, 'text-anchor': 'end', class: 'axis' }, fmt(top)));
  svg.append(el('line', { x1: L, x2: W - R, y1: T + ph, y2: T + ph, class: 'base' }));
  const bars = [];
  values.forEach((v, i) => {
    const cx = L + step * i + step / 2;
    const g = el('g', { class: 'bar-g' + (i === highlight ? ' on' : '') });
    if (v == null) g.append(el('rect', { x: cx - bw / 2, y: T + ph - 2, width: bw, height: 2, rx: 1, class: 'bar-none' }));
    else {
      const hgt = Math.max(v > 0 ? 4 : 0, (v / top) * ph);
      // üstü yuvarlak, tabanı düz çubuk
      const x = cx - bw / 2, y = T + ph - hgt, r = Math.min(5, hgt / 2, bw / 2);
      g.append(el('path', { class: 'bar', d: `M${x},${T + ph} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${T + ph} Z` }));
    }
    g.append(el('text', { x: cx, y: H - 10, 'text-anchor': 'middle', class: 'xlab' }, labels[i]));
    g.append(el('rect', { x: L + step * i, y: 0, width: step, height: H, class: 'hit' }));
    g.addEventListener('click', () => pick(i));
    g.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pick(i); });
    bars.push(g); svg.append(g);
  });
  function pick(i) { bars.forEach((b, k) => b.classList.toggle('on', k === i)); onPick?.(i); }
  return svg;
}

function analysisCard(ws, tasks, sessions) {
  const td = today();
  const days = [...Array(7)].map((_, i) => iso(addDays(parseISO(ws), i)));
  const labels = DAYS_SHORT;
  const past = ds => ds <= td;
  const by = ds => sessions.filter(s => s.log_date === ds);
  const mins = days.map(ds => past(ds) ? by(ds).reduce((a, s) => a + minutesBetween(s.start_time, s.end_time), 0) : null);
  const qs = days.map(ds => past(ds) ? by(ds).reduce((a, s) => a + (s.questions || 0), 0) : null);
  const pct = days.map(ds => { const dt = tasks.filter(t => t.due_date === ds); return dt.length && past(ds) ? Math.round(100 * dt.filter(t => t.done).length / dt.length) : null; });
  const acc = days.map(ds => {
    const ss = by(ds).filter(s => s.correct != null || s.wrong != null || s.blank != null);
    const tot = ss.reduce((a, s) => a + (s.correct || 0) + (s.wrong || 0) + (s.blank || 0), 0);
    return tot ? Math.round(100 * ss.reduce((a, s) => a + (s.correct || 0), 0) / tot) : null;
  });
  const sum = a => a.reduce((x, v) => x + (v || 0), 0);
  const studied = mins.filter(v => v);
  const dybAll = sessions.filter(s => s.correct != null || s.wrong != null || s.blank != null);
  const dTot = dybAll.reduce((a, s) => a + (s.correct || 0), 0), aTot = dybAll.reduce((a, s) => a + (s.correct || 0) + (s.wrong || 0) + (s.blank || 0), 0);
  const pastTasks = tasks.filter(t => t.due_date && past(t.due_date));
  const hi = days.indexOf(td);
  const pages = [
    { title: 'Günlük çalışma süresi', big: fmtDur(sum(mins)), sub: studied.length ? `Çalışılan günlerde ortalama ${fmtDur(Math.round(sum(mins) / studied.length))}` : 'Bu hafta henüz çalışma kaydı yok',
      values: mins, fmt: v => fmtDur(v), axis: v => fmtDur(Math.round(v)) },
    { title: 'Tamamlanan görevler', big: pastTasks.length ? `%${Math.round(100 * pastTasks.filter(t => t.done).length / pastTasks.length)}` : '—', sub: 'Bugüne kadarki günlerin görevleri',
      values: pct, max: 100, fmt: v => `%${v}`, axis: v => `%${v}` },
    { title: 'Çözülen soru', big: `${sum(qs)} soru`, sub: qs.filter(v => v).length ? `Günlük ortalama ${Math.round(sum(qs) / qs.filter(v => v).length)} soru` : 'Bu hafta henüz soru girilmedi',
      values: qs, fmt: v => `${v} soru`, axis: v => `${Math.round(v)}` },
    { title: 'Doğru oranı', big: aTot ? `%${Math.round(100 * dTot / aTot)}` : '—', sub: aTot ? `${aTot} sorunun ${dTot} tanesi doğru` : 'Doğru/yanlış/boş girilen kayıt yok',
      values: acc, max: 100, fmt: v => `%${v}`, axis: v => `%${v}` },
  ];
  const track = h('div', { class: 'carousel' });
  const dots = h('div', { class: 'dots' });
  pages.forEach((pg, i) => {
    const readout = h('div', { class: 'readout' });
    const show = k => {
      const v = pg.values[k];
      put(readout, h('span', {}, `${DAYS[k]} ${parseISO(days[k]).getDate()} ${MONTHS[parseISO(days[k]).getMonth()].slice(0, 3)}`),
        h('strong', {}, v == null ? (days[k] > td ? 'Henüz gelmedi' : 'Veri yok') : pg.fmt(v)));
    };
    const chart = barChart(pg.values, { labels, max: pg.max, fmt: pg.axis, highlight: hi, onPick: show });
    show(hi >= 0 ? hi : 6);
    track.append(h('section', { class: 'a-page', 'aria-label': pg.title },
      h('div', { class: 'a-head' }, h('small', {}, `${i + 1}/${pages.length} · ${pg.title}`), h('div', { class: 'a-big' }, pg.big), h('p', { class: 'hint' }, pg.sub)),
      chart, readout));
    dots.append(h('button', { class: i === 0 ? 'on' : '', 'aria-label': pg.title, onclick: () => track.scrollTo({ left: track.clientWidth * i, behavior: 'smooth' }) }));
  });
  track.addEventListener('scroll', () => {
    const k = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === k));
  }, { passive: true });
  return h('div', { class: 'card analysis' }, h('h3', {}, 'Analiz'), track, dots,
    h('p', { class: 'hint center-text' }, 'Kaydırarak diğer grafiklere geç. Bir güne dokununca değeri görünür.'));
}

// ---------- Koçluk araçları: uyarılar, konu haritası, deneme gelişimi, seri ve rozetler, koç notu ----------
const KITAP_TITLE = '10 sayfa kitap okuma';
const PARAGRAF_TITLE = '20 paragraf sorusu';
const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5);
const examNet = r => (r ? (+r.d || 0) - (+r.y || 0) / 4 : null);

// Uyarılar (koç listesi ve özet için)
function computeAlerts({ sessions = [], weekTasks = [], exams = [], topicStats = null }) {
  const td = today(), out = [];
  const dates = sessions.map(s => s.log_date).sort();
  const last = dates[dates.length - 1];
  if (!last) out.push({ level: 'warn', text: 'Henüz çalışma kaydı yok' });
  else {
    const gap = daysBetween(last, td);
    if (gap >= 2) out.push({ level: gap >= 3 ? 'bad' : 'warn', text: `${gap} gündür çalışma kaydı yok` });
  }
  const past = weekTasks.filter(t => t.due_date && t.due_date < td);
  if (past.length >= 5) {
    const pct = Math.round(100 * past.filter(t => t.done).length / past.length);
    const left = past.filter(t => !t.done).length;
    if (pct < 50) out.push({ level: pct < 30 ? 'bad' : 'warn', text: `Bu hafta geçen günlerin görevlerinin %${pct}'i yapıldı · ${left} görev geride` });
  }
  for (const kind of ['TYT', 'AYT']) {
    const list = exams.filter(e => e.kind === kind).sort((a, b) => (a.exam_date < b.exam_date ? -1 : 1));
    for (const [subj] of EXAM_SUBJECTS[kind]) {
      const nets = list.map(e => examNet(e.results?.[subj])).filter(v => v != null);
      const l3 = nets.slice(-3);
      if (l3.length === 3 && l3[0] > l3[1] && l3[1] > l3[2]) out.push({ level: 'warn', text: `${kind} ${subj} netleri 3 denemedir düşüyor (${fmtNet(l3[0])} → ${fmtNet(l3[2])})` });
    }
  }
  if (topicStats) {
    const weak = topicStats.filter(t => t.total >= 20 && t.acc < 50);
    if (weak.length) out.push({ level: 'warn', text: `${weak.length} konuda doğru oranı %50'nin altında: ${weak.slice(0, 3).map(t => t.short).join(', ')}${weak.length > 3 ? '…' : ''}` });
  }
  return out;
}
function alertsCard(alerts) {
  if (!alerts.length) return h('div', { class: 'card alerts ok' }, h('div', { class: 'alert-row' }, h('span', { class: 'alert-ico good', 'aria-hidden': 'true' }, '✓'), h('span', {}, 'Her şey yolunda görünüyor.')));
  return h('div', { class: 'card alerts' }, h('h3', {}, 'Dikkat'),
    alerts.map(a => h('div', { class: 'alert-row' }, h('span', { class: 'alert-ico ' + a.level, 'aria-hidden': 'true' }, '!'),
      h('span', {}, h('span', { class: 'sr' }, a.level === 'bad' ? 'Önemli: ' : 'Uyarı: '), a.text))));
}
function alertChips(alerts) {
  if (!alerts.length) return null;
  return h('div', { class: 'alert-chips' }, alerts.slice(0, 2).map(a => h('span', { class: 'alert-chip ' + a.level }, '! ', a.text)),
    alerts.length > 2 ? h('span', { class: 'alert-chip more' }, `+${alerts.length - 2}`) : null);
}

// Konu başarı haritası
function topicStatsOf(sessions) {
  const map = new Map();
  for (const s of sessions) {
    if (!s.topic || (s.correct == null && s.wrong == null && s.blank == null)) continue;
    const k = s.subject + '|' + s.topic;
    const o = map.get(k) || { subject: s.subject, topic: s.topic, short: s.topic.replace(/^(TYT|AYT): /, ''), d: 0, y: 0, b: 0 };
    o.d += s.correct || 0; o.y += s.wrong || 0; o.b += s.blank || 0;
    map.set(k, o);
  }
  return [...map.values()].map(o => ({ ...o, total: o.d + o.y + o.b, acc: o.d + o.y + o.b ? Math.round(100 * o.d / (o.d + o.y + o.b)) : 0 }))
    .filter(o => o.total > 0);
}
const level = acc => (acc >= 75 ? ['good', 'Güçlü'] : acc >= 50 ? ['mid', 'Orta'] : ['bad', 'Zayıf']);
function topicMapCard(stats) {
  const card = h('div', { class: 'card topic-map' }, h('h3', {}, 'Konu başarı haritası'));
  if (!stats.length) {
    card.append(h('p', { class: 'empty' }, 'Konu ve doğru/yanlış/boş girilen kayıt yok. Çalışma kaydına konu ve D/Y/B girildikçe burası dolar.'));
    return card;
  }
  card.append(h('div', { class: 'legend' },
    [['good', 'Güçlü %75+'], ['mid', 'Orta %50–74'], ['bad', 'Zayıf %50 altı']].map(([c, t]) => h('span', {}, h('i', { class: 'dot ' + c }), t))));
  const bySubj = new Map();
  for (const t of stats) { if (!bySubj.has(t.subject)) bySubj.set(t.subject, []); bySubj.get(t.subject).push(t); }
  const subjects = [...bySubj.keys()].sort((a, b) => STUDY_SUBJECTS.indexOf(a) - STUDY_SUBJECTS.indexOf(b));
  subjects.forEach((subj, i) => {
    const rows = bySubj.get(subj).sort((a, b) => a.acc - b.acc);
    const tot = rows.reduce((a, r) => a + r.total, 0), dd = rows.reduce((a, r) => a + r.d, 0);
    card.append(h('details', { class: 'tm-subj', open: i < 3 },
      h('summary', {}, h('span', { class: 'subj subj-' + slug(subj) }, subj), h('small', {}, `${rows.length} konu · ${tot} soru · %${Math.round(100 * dd / tot)}`)),
      rows.map(r => {
        const [c, label] = level(r.acc);
        return h('div', { class: 'tm-row' },
          h('div', { class: 'tm-name' }, r.short, h('small', {}, `${r.total} soru · ${r.d}D ${r.y}Y ${r.b}B`)),
          h('div', { class: 'tm-bar' }, h('div', { class: 'tm-fill ' + c, style: `width:${Math.max(4, r.acc)}%` })),
          h('div', { class: 'tm-val' }, h('strong', {}, `%${r.acc}`), h('small', { class: 'tm-lbl ' + c }, label)));
      })));
  });
  return card;
}

// Deneme gelişimi: her ders için küçük çizgi grafik
function sparkline(vals, max) {
  const W = 132, H = 40, P = 4, NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'spark'); svg.setAttribute('aria-hidden', 'true');
  const pts = vals.map((v, i) => v == null ? null : [vals.length === 1 ? W / 2 : P + (i * (W - 2 * P)) / (vals.length - 1), H - P - (Math.max(0, v) / max) * (H - 2 * P)]);
  const base = document.createElementNS(NS, 'line');
  Object.entries({ x1: P, x2: W - P, y1: H - P, y2: H - P, class: 'sp-base' }).forEach(([k, v]) => base.setAttribute(k, v)); svg.append(base);
  const real = pts.filter(Boolean);
  if (real.length > 1) { const pl = document.createElementNS(NS, 'polyline'); pl.setAttribute('points', real.map(p => p.join(',')).join(' ')); pl.setAttribute('class', 'sp-line'); svg.append(pl); }
  real.forEach((p, i) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); c.setAttribute('r', i === real.length - 1 ? 3.5 : 2); c.setAttribute('class', i === real.length - 1 ? 'sp-last' : 'sp-dot'); svg.append(c); });
  return svg;
}
function examProgress(exams) {
  const wrap = h('div', { class: 'exam-prog' });
  for (const kind of ['TYT', 'AYT']) {
    const list = exams.filter(e => e.kind === kind).sort((a, b) => (a.exam_date < b.exam_date ? -1 : a.exam_date > b.exam_date ? 1 : 0)).slice(-10);
    if (!list.length) continue;
    wrap.append(h('div', { class: 'ep-head' }, h('span', { class: 'pill ' + kind.toLowerCase() }, kind), h('small', {}, `son ${list.length} deneme · ders ders net`)));
    wrap.append(h('div', { class: 'ep-grid' }, EXAM_SUBJECTS[kind].map(([subj, q]) => {
      const nets = list.map(e => examNet(e.results?.[subj]));
      const real = nets.filter(v => v != null);
      if (!real.length) return null;
      const lastV = real[real.length - 1], prevV = real.length > 1 ? real[real.length - 2] : null;
      const diff = prevV == null ? null : lastV - prevV;
      return h('div', { class: 'ep-card' },
        h('div', { class: 'ep-top' }, h('span', {}, subj), h('strong', {}, fmtNet(lastV))),
        sparkline(nets, q),
        h('small', { class: 'ep-diff ' + (diff == null ? '' : diff > 0 ? 'up' : diff < 0 ? 'down' : '') },
          diff == null ? `${q} sorudan` : diff === 0 ? 'Değişmedi' : `${diff > 0 ? '▲ +' : '▼ '}${fmtNet(diff)} önceki denemeye göre`));
    })));
  }
  return wrap.children.length ? wrap : null;
}

// Seri ve rozetler
function streakOf(dateSet, td) {
  let cur = 0, d = parseISO(td);
  if (!dateSet.has(td)) d = addDays(d, -1);
  while (dateSet.has(iso(d))) { cur++; d = addDays(d, -1); }
  const sorted = [...dateSet].sort(); let best = 0, run = 0, prev = null;
  for (const x of sorted) { run = prev && daysBetween(prev, x) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = x; }
  return { cur, best };
}
function progressStats(sessions, allTasks, exams) {
  const td = today();
  const study = streakOf(new Set(sessions.map(s => s.log_date)), td);
  const reading = streakOf(new Set(allTasks.filter(t => t.done && t.title === KITAP_TITLE).map(t => t.due_date)), td);
  const parag = streakOf(new Set(allTasks.filter(t => t.done && t.title === PARAGRAF_TITLE).map(t => t.due_date)), td);
  const q = sessions.reduce((a, s) => a + (s.questions || 0), 0);
  const pages = sessions.reduce((a, s) => a + (s.pages || 0), 0);
  const byDay = new Map();
  for (const t of allTasks) if (t.due_date && t.due_date < td) { const o = byDay.get(t.due_date) || [0, 0]; o[0]++; if (t.done) o[1]++; byDay.set(t.due_date, o); }
  const perfect = [...byDay.values()].filter(([n, d]) => n >= 3 && n === d).length;
  return { study, reading, parag, q, pages, sessions: sessions.length, exams: exams.length, perfect };
}
function streakStrip(st) {
  const item = (label, s, unit) => h('div', { class: 'streak' + (s.cur ? ' on' : '') },
    h('strong', {}, s.cur), h('span', {}, label), h('small', {}, s.best > s.cur ? `en iyi ${s.best} ${unit}` : s.cur ? 'en iyi serin' : 'bugün başla'));
  return h('div', { class: 'streaks' }, item('gün çalışma serisi', st.study, 'gün'), item('gün kitap serisi', st.reading, 'gün'), item('gün paragraf serisi', st.parag, 'gün'));
}
function badgesCard(st) {
  const B = [
    ['İlk adım', 'İlk çalışma kaydı', st.sessions, 1],
    ['3 günlük seri', 'Üst üste 3 gün çalış', st.study.best, 3],
    ['Haftalık seri', 'Üst üste 7 gün çalış', st.study.best, 7],
    ['Ayın yıldızı', 'Üst üste 30 gün çalış', st.study.best, 30],
    ['500 soru', 'Toplam 500 soru çöz', st.q, 500],
    ['2.000 soru', 'Toplam 2.000 soru çöz', st.q, 2000],
    ['10.000 soru', 'Toplam 10.000 soru çöz', st.q, 10000],
    ['Kitap kurdu', '100 sayfa oku', st.pages, 100],
    ['Okuma ustası', '1.000 sayfa oku', st.pages, 1000],
    ['Kusursuz gün', 'Bir günün bütün görevlerini bitir', st.perfect, 1],
    ['İlk deneme', 'İlk denemeni gir', st.exams, 1],
    ['Deneme maratonu', '20 deneme gir', st.exams, 20],
  ];
  const earned = B.filter(b => b[2] >= b[3]).length;
  return h('div', { class: 'card badges' }, h('h3', {}, `Rozetler · ${earned}/${B.length}`),
    h('div', { class: 'badge-grid' }, B.map(([name, desc, val, need]) => {
      const got = val >= need;
      return h('div', { class: 'badge' + (got ? ' got' : '') },
        h('div', { class: 'badge-ico', 'aria-hidden': 'true' }, got ? '★' : '☆'),
        h('strong', {}, name), h('small', {}, got ? 'Kazanıldı' : `${desc} · ${Math.min(val, need).toLocaleString('tr-TR')}/${need.toLocaleString('tr-TR')}`));
    })));
}

// Koç notu
function noteCard(note, { editable = false, fam = null, ws = null, onSaved = null } = {}) {
  if (!editable) {
    if (!note) return null;
    return h('div', { class: 'card coach-note' }, h('div', { class: 'cn-head' }, h('h3', {}, 'Koçunun notu'), h('small', {}, weekTitle(note.week_start))),
      h('p', { class: 'cn-body' }, note.body));
  }
  const ta = h('textarea', { rows: 3, maxlength: 2000, placeholder: 'Bu hafta için öğrenciye ve veliye bir not bırak…' });
  ta.value = note?.body || '';
  const msg = h('p', { class: 'msg' });
  const save = h('button', { class: 'primary', type: 'submit' }, note ? 'Notu güncelle' : 'Notu kaydet');
  return h('form', {
    class: 'card form coach-note edit', onsubmit: async e => {
      e.preventDefault(); save.disabled = true;
      try {
        const body = ta.value.trim();
        if (!body) { if (note) must(await sb.from('coach_notes').delete().eq('id', note.id)); toast('Not kaldırıldı.'); }
        else { must(await sb.from('coach_notes').upsert({ family_id: fam.id, week_start: ws, body, updated_at: new Date().toISOString() }, { onConflict: 'family_id,week_start' })); toast('Not kaydedildi. Öğrenci ve veli görecek.'); }
        onSaved?.();
      } catch (err) { msg.textContent = trErr(err); msg.className = 'msg err'; save.disabled = false; }
    },
  }, h('div', { class: 'cn-head' }, h('h3', {}, 'Haftanın koç notu'), h('small', {}, weekTitle(ws))), ta,
  h('p', { class: 'hint' }, 'Öğrencinin "Bugün" ekranında ve velinin özetinde görünür. Boş bırakıp kaydedersen not kalkar.'), save, msg);
}

// Görev taşıma
async function moveTask(t, ds) {
  must(await sb.rpc('move_task', { p_task: t.id, p_date: ds }));
}

// ---------- Özet (veli ve koç) ----------
async function summaryView(body, fam, { detailed = false } = {}) {
  if (!S.summaryWeek) S.summaryWeek = thisWeek();
  const ws = S.summaryWeek, we = shiftWeek(ws, 1);
  const weEnd = iso(addDays(parseISO(we), -1));
  const td = today(), tw = thisWeek();
  const [tasks, sessions, exams, members, curTasks, todaySessions, note, allS, allT] = await Promise.all([
    db.tasks(fam.id, ws), db.sessions(fam.id, ws, weEnd), db.exams(fam.id, 60), db.members(fam.id),
    ws === tw ? null : db.tasks(fam.id, tw), db.sessions(fam.id, td, td), db.note(fam.id, tw), db.allSessions(fam.id), db.allTasks(fam.id)]);
  const tStats = topicStatsOf(allS);
  const alerts = computeAlerts({ sessions: allS, weekTasks: curTasks || tasks, exams, topicStats: tStats });
  const stt = progressStats(allS, allT, exams);
  const ep = examProgress(exams);
  const T = todaySummary(curTasks || tasks, todaySessions, td);
  const tDone = T.todays.filter(t => t.done).length;
  const todayCard = h('div', { class: 'card today-card' },
    h('div', { class: 'today-head' },
      h('div', {}, h('h3', {}, 'Bugün'), h('small', {}, dayTitle(td))),
      h('div', { class: 'today-count' + (T.todays.length && tDone === T.todays.length ? ' all' : '') },
        h('strong', {}, T.todays.length ? `${tDone}/${T.todays.length}` : '—'), h('small', {}, 'görev tamamlandı'))),
    progress(T.todays).el,
    h('div', { class: 'stats' },
      stat('Çalışma', fmtDur(T.mins)), stat('Soru', T.q),
      stat('Başlama – bitiş', T.first ? `${T.first} – ${T.last || '…'}` : '—')),
    taskList(T.todays, { empty: 'Bugün için görev yok.' }),
    T.carry.length ? h('details', { class: 'fold-inline' }, h('summary', {}, `Önceki günlerden kalan ${T.carry.length} görev`), taskList(T.carry, { showDay: true })) : null);
  const student = members.find(m => m.role === 'student');
  const done = tasks.filter(t => t.done).length;
  const totalMin = sessions.reduce((a, s) => a + minutesBetween(s.start_time, s.end_time), 0);
  const totalQ = sessions.reduce((a, s) => a + (s.questions || 0), 0);
  const rerender = () => run(() => summaryView(body, fam, { detailed }), body);

  // Gün gün
  const dayRows = [];
  for (let i = 0; i < 7; i++) {
    const ds = iso(addDays(parseISO(ws), i));
    const ss = sessions.filter(s => s.log_date === ds);
    const mins = ss.reduce((a, s) => a + minutesBetween(s.start_time, s.end_time), 0);
    const q = ss.reduce((a, s) => a + (s.questions || 0), 0);
    const starts = ss.map(s => hm(s.start_time)).sort();
    const ends = ss.filter(s => s.end_time).map(s => hm(s.end_time)).sort();
    const future = ds > today();
    const dt = tasks.filter(t => t.due_date === ds);
    const dtDone = dt.filter(t => t.done).length;
    const taskTxt = dt.length ? `${dtDone}/${dt.length} görev` : '';
    const dayTaskList = dt.length ? h('div', { class: 'day-tasks' }, taskList(dt)) : null;
    dayRows.push(h('details', { class: 'day' + (ss.length || dt.length ? '' : ' empty-day') },
      h('summary', {},
        h('span', { class: 'day-name' }, DAYS[i], h('small', {}, `${parseISO(ds).getDate()} ${MONTHS[parseISO(ds).getMonth()]}${taskTxt ? ' · ' + taskTxt : ''}`)),
        ss.length
          ? h('span', { class: 'day-info' }, `${starts[0]} – ${ends.length ? ends[ends.length - 1] : '…'}`, h('small', {}, `${fmtDur(mins)} · ${q} soru`))
          : h('span', { class: 'day-info muted' }, future ? '' : 'Kayıt yok')),
      h('div', { class: 'day-body' },
        dt.length ? h('h4', {}, `Görevler · ${dtDone}/${dt.length}`) : null, dayTaskList,
        ss.length ? h('h4', {}, 'Dersler') : null,
        ss.length ? h('div', { class: 'sessions' }, ss.map(s => sessionRow(s))) : null,
        !dt.length && !ss.length ? h('p', { class: 'empty' }, 'Bu gün için görev ya da kayıt yok.') : null)));
  }

  // Net gelişimi (son denemeler)
  const trend = (kind) => {
    const list = exams.filter(e => e.kind === kind).slice(0, 8).reverse();
    if (list.length < 2) return null;
    const nets = list.map(e => examTotals(e).net);
    const max = Math.max(...nets, 1);
    return h('div', { class: 'trend' }, h('small', {}, `${kind} son ${list.length} deneme`),
      h('div', { class: 'bars' }, list.map((e, i) => h('div', { class: 'bar-col', title: `${dayTitle(e.exam_date)}: ${fmtNet(nets[i])} net` },
        h('span', { class: 'bar-val' }, fmtNet(nets[i])),
        h('div', { class: 'bar-fill ' + kind.toLowerCase(), style: `height:${Math.max(6, (nets[i] / max) * 100)}%` })))));
  };

  put(body, 
    h('div', { class: 'hero' }, h('div', {}, h('h2', {}, student ? student.full_name : 'Öğrenci henüz katılmadı'),
      h('p', {}, student ? 'Günlük ve haftalık özet' : `Aile kodu: ${fam.invite_code}`))),
    S.profile.role === 'coach' || alerts.length ? alertsCard(alerts) : null,
    noteCard(note, S.profile.role === 'coach' ? { editable: true, fam, ws: tw, onSaved: rerender } : {}),
    todayCard,
    streakStrip(stt),
    h('h3', { class: 'section-title' }, 'Haftalık özet'),
    weekNav(ws, w => { S.summaryWeek = w; put(body, spinner()); rerender(); }),
    h('div', { class: 'stats big' },
      stat('Görev', tasks.length ? `${done}/${tasks.length}` : '—'),
      stat('Çalışma', fmtDur(totalMin)),
      stat('Soru', totalQ)),
    h('div', { class: 'card' }, h('h3', {}, 'Gün gün çalışma'), h('p', { class: 'hint' }, 'Güne dokununca o günün görevlerini ve derslerini görürsün.'), dayRows),
    analysisCard(ws, tasks, sessions),
    h('div', { class: 'card' },
      h('h3', {}, 'Denemeler'),
      trend('TYT'), trend('AYT'), ep,
      exams.length ? h('details', { class: 'fold-inline' }, h('summary', {}, `Bütün denemeler (${exams.length})`), h('div', { class: 'exams' }, exams.map(e => examCard(e)))) : h('p', { class: 'empty' }, 'Henüz deneme girilmedi.')),
    topicMapCard(tStats),
    badgesCard(stt));
}

function parentApp() {
  const body = h('div', {}, spinner());
  shell('YKS Takip', body, { subtitle: `Veli · ${S.family.name}` });
  run(() => summaryView(body, S.family), body);
}

// ---------- Koç ----------
async function coachHome() {
  if (S.coachFamily) return coachStudent(S.coachFamily);
  const body = h('div', {}, spinner());
  shell('Öğrencilerim', body, { subtitle: S.profile.full_name });
  await run(async () => {
    const fams = must(await sb.from('families').select('*').eq('coach_id', S.user.id).order('created_at'));
    const ids = fams.map(f => f.id), td = today();
    const [tt, ts, rs, wt, ex] = ids.length ? await Promise.all([db.todayTasksFor(ids, td), db.sessionsFor(ids, td),
      db.recentSessionsFor(ids, iso(addDays(parseISO(td), -30))), db.weekTasksFor(ids, thisWeek()), db.examsFor(ids)]) : [[], [], [], [], []];
    const alertsOf = f => computeAlerts({ sessions: rs.filter(x => x.family_id === f.id), weekTasks: wt.filter(x => x.family_id === f.id), exams: ex.filter(x => x.family_id === f.id) });
    const status = f => {
      const mine = tt.filter(t => t.family_id === f.id), d = mine.filter(t => t.done).length;
      const ss = ts.filter(s => s.family_id === f.id);
      const mins = ss.reduce((a, s) => a + minutesBetween(s.start_time, s.end_time), 0);
      const pct = mine.length ? Math.round((d / mine.length) * 100) : 0;
      return h('div', { class: 'mini' },
        h('div', { class: 'progress small' }, h('div', { class: 'bar', style: `width:${pct}%` })),
        h('small', {}, mine.length ? `Bugün ${d}/${mine.length} görev` : 'Bugün görev yok', ss.length ? ` · ${fmtDur(mins)}` : ''));
    };
    const nameIn = h('input', { type: 'text', required: true, maxlength: 60, placeholder: 'Örn. Ali Yılmaz' });
    const addBtn = h('button', { class: 'primary', type: 'submit' }, 'Öğrenci ekle');
    const addForm = h('form', {
      class: 'card form', onsubmit: async e => {
        e.preventDefault(); addBtn.disabled = true;
        try {
          const fam = must(await sb.from('families').insert({ name: nameIn.value.trim(), coach_id: S.user.id }).select().single());
          toast(`Aile kodu: ${fam.invite_code}`);
          S.coachFamily = fam; S.coachTab = 'family'; coachStudent(fam);
        } catch (err) { toast(trErr(err)); addBtn.disabled = false; }
      },
    }, h('h3', {}, 'Yeni öğrenci'), h('p', { class: 'hint' }, 'Her öğrenci için bir aile oluşur. Öğrenci ve velisi aynı kodla katılır.'),
    h('label', {}, h('span', {}, 'Öğrencinin adı'), nameIn), addBtn);

    put(body, 
      fams.length ? h('div', { class: 'card list' }, fams.map(f => h('button', {
        class: 'list-item', onclick: () => { S.coachFamily = f; S.coachTab = 'summary'; S.summaryWeek = null; S.coachWeek = null; coachStudent(f); },
      }, h('div', { class: 'grow' }, h('strong', {}, f.name), status(f), alertChips(alertsOf(f))), h('span', { class: 'chev' }, '›'))))
        : h('div', { class: 'card' }, h('p', {}, 'Henüz öğrenci eklemedin. Aşağıdan ilk öğrencini ekle.')),
      addForm);
  }, body);
}

function coachStudent(fam) {
  const tabs = [['summary', 'Özet', 'chart'], ['tasks', 'Görevler', 'check'], ['family', 'Aile', 'home']];
  const nav = h('nav', { class: 'tabs' }, tabs.map(([k, label, ic]) =>
    h('button', { class: S.coachTab === k ? 'active' : '', onclick: () => { S.coachTab = k; coachStudent(fam); } },
      h('span', { class: 'tab-icon' }, icon(ic)), h('span', {}, label))));
  const body = h('div', {}, spinner());
  shell(fam.name, body, { nav, back: () => { S.coachFamily = null; coachHome(); }, subtitle: 'Koç paneli' });
  const view = { summary: b => summaryView(b, fam, { detailed: true }), tasks: b => coachTasks(b, fam), family: b => coachFamilyTab(b, fam) }[S.coachTab];
  run(() => view(body), body);
}

async function coachTasks(body, fam) {
  if (!S.coachWeek) S.coachWeek = thisWeek();
  const ws = S.coachWeek;
  const [tasks, note] = await Promise.all([db.tasks(fam.id, ws), db.note(fam.id, ws)]);
  const rerender = () => run(() => coachTasks(body, fam), body);
  const onMove = async t => { try { await moveTask(t, iso(addDays(parseISO(t.due_date), 1))); toast('Görev ertesi güne taşındı.'); rerender(); } catch (err) { toast(trErr(err)); } };
  const prog = progress(tasks);
  const defDay = ws === thisWeek() ? today() : ws;

  const subj = h('select', {}, SUBJECTS.map(s => h('option', { value: s }, s)));
  const day = h('select', {}, dayOptions(ws, defDay));
  const title = h('input', { type: 'text', required: true, maxlength: 140, placeholder: 'Örn. TYT: Üslü sayılar' });
  const target = h('input', { type: 'number', min: 1, max: 2000, inputmode: 'numeric', placeholder: 'Örn. 50' });
  const unitSel = h('select', {}, h('option', { value: 'soru' }, 'soru'), h('option', { value: 'sayfa' }, 'sayfa'));
  subj.addEventListener('change', () => { unitSel.value = subj.value === 'Kitap' ? 'sayfa' : 'soru'; });
  const addBtn = h('button', { class: 'primary', type: 'submit' }, 'Ekle');
  const addForm = h('form', {
    class: 'card form', onsubmit: async e => {
      e.preventDefault(); addBtn.disabled = true;
      try {
        must(await sb.from('tasks').insert({ family_id: fam.id, week_start: ws, due_date: day.value || null, subject: subj.value, title: title.value.trim(), sort: 1000 + tasks.length, target_questions: parseInt(target.value, 10) > 0 ? parseInt(target.value, 10) : null, unit: unitSel.value }));
        toast('Görev eklendi.'); rerender();
      } catch (err) { toast(trErr(err)); addBtn.disabled = false; }
    },
  }, h('h3', {}, 'Görev ekle'),
  h('div', { class: 'two' }, h('label', {}, h('span', {}, 'Gün'), day), h('label', {}, h('span', {}, 'Ders'), subj)),
  h('label', {}, h('span', {}, 'Görev'), title),
  h('div', { class: 'two' }, h('label', {}, h('span', {}, 'Hedef (isteğe bağlı)'), target), h('label', {}, h('span', {}, 'Birim'), unitSel)),
  h('p', { class: 'hint q-hint' }, 'Hedef girilirse öğrencinin bu göreve girdiği soru ya da sayfalar toplanır, hedefe ulaşınca görev kendiliğinden tamamlanır.'),
  addBtn);

  const onDelete = async t => {
    if (!confirm(`"${t.title}" silinsin mi?`)) return;
    try { must(await sb.from('tasks').delete().eq('id', t.id)); rerender(); } catch (err) { toast(trErr(err)); }
  };
  const onEdit = t => {
    const tIn = h('input', { type: 'text', value: t.title, maxlength: 140, required: true });
    const dSel = h('select', {}, dayOptions(ws, t.due_date));
    const sSel = h('select', {}, SUBJECTS.map(s => h('option', { value: s, selected: s === t.subject }, s)));
    const gIn = h('input', { type: 'number', min: 1, max: 2000, inputmode: 'numeric', placeholder: 'Yok', value: t.target_questions || '' });
    const uSel = h('select', {}, ['soru', 'sayfa'].map(u => h('option', { value: u, selected: (t.unit || 'soru') === u }, u)));
    const dlg = h('dialog', { class: 'sheet' });
    const close = () => { dlg.close(); dlg.remove(); };
    put(dlg, h('form', {
      class: 'form', onsubmit: async e => {
        e.preventDefault();
        try {
          must(await sb.from('tasks').update({ title: tIn.value.trim(), due_date: dSel.value || null, subject: sSel.value, target_questions: parseInt(gIn.value, 10) > 0 ? parseInt(gIn.value, 10) : null, unit: uSel.value }).eq('id', t.id));
          close(); rerender();
        } catch (err) { toast(trErr(err)); }
      },
    }, h('h3', {}, 'Görevi düzenle'),
    h('label', {}, h('span', {}, 'Görev'), tIn),
    h('div', { class: 'two' }, h('label', {}, h('span', {}, 'Gün'), dSel), h('label', {}, h('span', {}, 'Ders'), sSel)),
    h('div', { class: 'two' },
      h('label', {}, h('span', {}, `Hedef${t.solved_questions ? ` (şu an ${t.solved_questions})` : ''}`), gIn),
      h('label', {}, h('span', {}, 'Birim'), uSel)),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'ghost', onclick: close }, 'Vazgeç'), h('button', { type: 'submit', class: 'primary' }, 'Kaydet'))));
    document.body.append(dlg);
    dlg.showModal();
  };

  const planBtn = h('button', { class: 'ghost block', onclick: () => loadPlan(fam, planBtn, rerender) }, 'Hazır YKS planını yükle (26 hafta)');

  put(body,
    weekNav(ws, w => { S.coachWeek = w; put(body, spinner()); rerender(); }),
    h('div', { class: 'card' }, prog.el),
    addForm,
    noteCard(note, { editable: true, fam, ws, onSaved: rerender }),
    h('div', { class: 'card' }, taskListByDay(tasks, { toggle: (t, v) => db.setDone(t.id, v), onChange: prog.update, onDelete, onEdit, onMove, moveLabel: 'Yarına', openAll: true })),
    h('div', { class: 'card' }, h('h3', {}, 'Hazır plan'),
      h('p', { class: 'hint' }, '21 Aralık 2026 – 18 Haziran 2027 arası mezun öğrenci planındaki bütün görevleri günlere dağıtılmış olarak ekler. Görevi olan haftalara dokunulmaz.'),
      planBtn));
}

async function loadPlan(fam, btn, done) {
  if (!confirm('Hazır plan bu öğrenciye yüklensin mi? Zaten görevi olan haftalar atlanır.')) return;
  btn.disabled = true; btn.textContent = 'Yükleniyor…';
  try {
    const existing = must(await sb.from('tasks').select('week_start').eq('family_id', fam.id));
    const has = new Set(existing.map(r => r.week_start));
    const rows = [];
    let weeks = 0;
    for (const w of PLAN_WEEKS) {
      if (has.has(w.week_start)) continue;
      weeks++;
      w.tasks.forEach((t, i) => rows.push({ family_id: fam.id, week_start: w.week_start, due_date: t.due_date, subject: t.subject, title: t.title, sort: i, target_questions: t.target_questions ?? null, unit: t.unit || 'soru' }));
    }
    for (let i = 0; i < rows.length; i += 200) must(await sb.from('tasks').insert(rows.slice(i, i + 200)));
    toast(weeks ? `${weeks} haftaya ${rows.length} görev eklendi.` : 'Bütün haftalarda zaten görev var.');
    done();
  } catch (err) { toast('Yüklenemedi: ' + trErr(err)); btn.disabled = false; btn.textContent = 'Hazır YKS planını yükle (26 hafta)'; }
}

async function coachFamilyTab(body, fam) {
  const members = await db.members(fam.id);
  const copy = async () => {
    try { await navigator.clipboard.writeText(fam.invite_code); toast('Kod kopyalandı.'); } catch { toast(fam.invite_code); }
  };
  const share = navigator.share ? () => navigator.share({ title: 'YKS Takip', text: `YKS Takip uygulamasına katılmak için aile kodu: ${fam.invite_code}`, url: location.origin + location.pathname }).catch(() => {}) : null;
  const order = { student: 0, parent: 1 };
  put(body, 
    h('div', { class: 'card code-card' },
      h('small', {}, 'Aile kodu'), h('div', { class: 'big-code' }, fam.invite_code),
      h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: copy }, 'Kopyala'), share ? h('button', { class: 'primary', onclick: share }, 'Paylaş') : null),
      h('p', { class: 'hint' }, 'Öğrenci ve veli siteyi açar, kendi rolüyle hesap oluşturur ve bu kodu girer.')),
    h('div', { class: 'card' }, h('h3', {}, 'Üyeler'),
      members.length
        ? h('ul', { class: 'simple' }, members.sort((a, b) => (order[a.role] ?? 9) - (order[b.role] ?? 9))
          .map(m => h('li', {}, h('span', { class: 'tag' }, ROLE_NAMES[m.role] || m.role), m.full_name || '(adsız)')))
        : h('p', { class: 'empty' }, 'Henüz kimse katılmadı.')));
}

boot().catch(err => put(app, h('div', { class: 'card err' }, 'Uygulama başlatılamadı: ', trErr(err))));
