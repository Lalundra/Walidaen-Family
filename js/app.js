const DEFAULT_AVATAR = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#14090D"/><text x="50" y="59" font-family="sans-serif" font-size="36" font-weight="700" fill="#FDA4AF" text-anchor="middle">WM</text></svg>'
);

const DEFAULT_PHOTO = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#14090D"/><text x="400" y="310" font-family="sans-serif" font-size="40" font-weight="700" fill="#FDA4AF" text-anchor="middle">WALIDAEN ARCHIVE</text></svg>'
);

const REACTION_STORAGE_KEY = 'wm_photo_reactions_v1';
const MEMBER_SESSION_KEY = 'wm_member_session_v1';
const PUBLIC_CACHE_KEY = 'wm_public_cache_v1';
const PUBLIC_CACHE_TTL_MS = 60000;

window.appState = {
  session: null,       // Sesi Supabase Auth (Admin / Auth)
  memberSession: null, // Sesi Anggota terverifikasi RPC
  userRole: 'guest',   // 'guest' | 'member' | 'admin'
  data: {
    homeConfig: {
      badge: 'Private Circle Hub • Live Sync',
      title: 'WALIDAEN x MAJELUK FAMILY',
      tagline: 'Solid tanpa batas, seru tanpa drama. Satu circle, sejuta cerita — dari tongkrongan santai sampai jalan bareng masa depan.'
    },
    savingsTarget: 15000000,
    members: [],
    photos: [],
    savings: [],
    expenses: [],
    wishlist: [],
    reactions: {}
  }
};

const NAV_ITEMS = [
  { id: 'home', href: 'index.html', label: 'Beranda', icon: 'home' },
  { id: 'gallery', href: 'galeri.html', label: 'Galeri', icon: 'image' },
  { id: 'members', href: 'anggota.html', label: 'Anggota', icon: 'users' },
  { id: 'savings', href: 'tabungan.html', label: 'Tabungan', icon: 'wallet' },
  { id: 'admin', href: 'admin.html', label: 'Login', icon: 'shield-check' }
];

/* ===== CACHE PUBLIK (STALE-WHILE-REVALIDATE) ===== */
function loadPublicCache() {
  try {
    const raw = sessionStorage.getItem(PUBLIC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.ts || (Date.now() - parsed.ts) > PUBLIC_CACHE_TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
}

function savePublicCache() {
  try {
    sessionStorage.setItem(PUBLIC_CACHE_KEY, JSON.stringify({
      ts: Date.now(),
      homeConfig: appState.data.homeConfig,
      savingsTarget: appState.data.savingsTarget,
      members: appState.data.members,
      photos: appState.data.photos
    }));
  } catch {}
}

function clearPublicCache() {
  try {
    sessionStorage.removeItem(PUBLIC_CACHE_KEY);
  } catch {}
}

/* ===== SESI ANGGOTA (VERIFIKASI SUPABASE RPC) ===== */
function loadMemberSession() {
  try {
    const raw = sessionStorage.getItem(MEMBER_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveMemberSession(member) {
  try {
    if (member) {
      sessionStorage.setItem(MEMBER_SESSION_KEY, JSON.stringify({
        id: member.id,
        name: member.name,
        nickname: member.nickname,
        identifier: member.identifier || member.nickname || member.name,
        password: member.password || '',
        role: 'member',
        loggedAt: Date.now()
      }));
    } else {
      sessionStorage.removeItem(MEMBER_SESSION_KEY);
    }
  } catch {}
}

function hasAnySession() {
  return Boolean(appState.session || appState.memberSession);
}

async function loginMemberByName(identifier, password) {
  const cleanName = String(identifier || '').trim();
  if (!cleanName) return { ok: false, message: 'Masukkan nama panjang atau nama panggilan.' };
  if (!password) return { ok: false, message: 'Masukkan password anggota.' };

  const { data, error } = await sb.rpc('verify_member_portal', {
    p_identifier: cleanName,
    p_password: password
  });

  if (error) {
    return { ok: false, message: 'Gagal verifikasi ke Supabase: ' + error.message };
  }

  const matched = Array.isArray(data) ? data[0] : data;
  if (!matched || !matched.id) {
    return { ok: false, message: 'Nama/panggilan atau password anggota tidak cocok.' };
  }

  appState.memberSession = {
    id: matched.id,
    name: matched.name,
    nickname: matched.nickname,
    identifier: cleanName,
    password: password,
    role: 'member'
  };
  saveMemberSession(appState.memberSession);

  if (!appState.session) {
    appState.userRole = 'member';
  }
  return { ok: true, member: matched };
}

/* ===== REAKSI GALERI (SUPABASE + FALLBACK LOKAL) ===== */
function loadLocalReactions() {
  try {
    return JSON.parse(localStorage.getItem(REACTION_STORAGE_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveLocalReactions(map) {
  try {
    localStorage.setItem(REACTION_STORAGE_KEY, JSON.stringify(map));
  } catch {}
}

async function fetchReactions() {
  const localMap = loadLocalReactions();
  if (!appState.session) {
    appState.data.reactions = localMap;
    return;
  }
  try {
    const { data, error } = await sb
      .from('photo_reactions')
      .select('photo_id, is_favorite, is_pinned')
      .eq('user_id', appState.session.user.id);

    if (error) {
      appState.data.reactions = localMap;
      return;
    }

    const merged = { ...localMap };
    (data || []).forEach(r => {
      merged[r.photo_id] = {
        favorite: Boolean(r.is_favorite),
        pinned: Boolean(r.is_pinned)
      };
    });
    appState.data.reactions = merged;
  } catch {
    appState.data.reactions = localMap;
  }
}

async function togglePhotoReaction(photoId, kind) {
  if (!appState.data.reactions) appState.data.reactions = {};
  const current = appState.data.reactions[photoId] || { favorite: false, pinned: false };
  const next = {
    favorite: kind === 'favorite' ? !current.favorite : current.favorite,
    pinned: kind === 'pinned' ? !current.pinned : current.pinned
  };

  appState.data.reactions[photoId] = next;
  const localMap = loadLocalReactions();
  localMap[photoId] = next;
  saveLocalReactions(localMap);

  if (appState.session) {
    try {
      const { error } = await sb.from('photo_reactions').upsert([{
        photo_id: photoId,
        user_id: appState.session.user.id,
        is_favorite: next.favorite,
        is_pinned: next.pinned,
        updated_at: new Date().toISOString()
      }], { onConflict: 'photo_id,user_id' });

      if (error) {
        showToast('Tersimpan lokal (cek tabel/RLS photo_reactions).', 'error');
      }
    } catch {
      showToast('Tersimpan lokal.', 'error');
    }
  }

  if (typeof renderPage === 'function') renderPage();
  if (kind === 'favorite') {
    showToast(next.favorite ? 'Ditambahkan ke favorit.' : 'Dihapus dari favorit.');
  } else {
    showToast(next.pinned ? 'Momen di-pin di album.' : 'Pin dilepas.');
  }
}

/* ===== SHELL HEADER & NAVIGASI ===== */
function injectShell(activePage) {
  const isLoggedIn = hasAnySession();
  const header = document.getElementById('site-header');
  if (header) {
    header.innerHTML = `
      <div class="max-w-7xl mx-auto h-16 px-4 sm:px-6 rounded-2xl bg-[#0B0608]/95 border border-white/[0.1] shadow-[0_14px_40px_rgba(0,0,0,0.55)] flex items-center justify-between gap-3">
        <a href="index.html" class="flex items-center gap-3 text-left group shrink-0">
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FDA4AF] via-[#E11D48] to-[#881337] p-[1px] group-hover:scale-105 transition-transform">
            <div class="w-full h-full rounded-[11px] bg-[#0B0608] flex items-center justify-center">
              <span class="font-extrabold text-xs tracking-widest gradient-text">WM</span>
            </div>
          </div>
          <div class="hidden sm:block">
            <p class="font-bold text-sm tracking-tight text-white leading-none">
              WALIDAEN <span class="text-[#FDA4AF]">×</span> MAJELUK
            </p>
            <p class="text-[10px] uppercase tracking-[0.2em] text-stone-400 mt-1 flex items-center gap-1.5">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"></span>
              Live Circle
            </p>
          </div>
        </a>

        <nav class="hidden md:flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.07]">
          ${NAV_ITEMS.map(item => {
            const active = activePage === item.id;
            let label = item.label;
            if (item.id === 'admin') {
              if (appState.userRole === 'admin') label = 'Dashboard';
              else if (appState.userRole === 'member') label = 'Akun';
            }
            return `
              <a href="${item.href}" class="px-3.5 py-2 rounded-lg text-[13px] font-semibold transition-all flex items-center gap-2 ${
                active
                  ? 'bg-gradient-to-r from-[#E11D48] to-[#9F1239] text-white border border-rose-300/25'
                  : 'text-stone-400 hover:text-white hover:bg-white/[0.05]'
              }">
                <i data-lucide="${item.icon}" class="w-4 h-4"></i>
                <span>${label}</span>
              </a>`;
          }).join('')}
        </nav>

        <div class="flex items-center gap-2 shrink-0">
          ${isLoggedIn ? `
            <span class="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
              appState.userRole === 'admin'
                ? 'bg-rose-500/15 text-rose-200 border border-rose-400/35'
                : 'bg-white/[0.05] text-stone-300 border border-white/[0.1]'
            }">${appState.userRole === 'admin' ? 'Admin' : 'Anggota'}</span>
            <button onclick="appLogout()" class="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-rose-600/20 border border-white/[0.1] text-xs font-semibold text-stone-200 flex items-center gap-1.5 transition-colors">
              <i data-lucide="log-out" class="w-3.5 h-3.5"></i> Keluar
            </button>
          ` : `
            <a href="admin.html" class="px-4 py-2 rounded-xl bg-gradient-to-r from-white/[0.09] to-white/[0.03] hover:from-rose-500/25 hover:to-rose-900/25 border border-white/[0.16] text-white text-xs font-semibold flex items-center gap-1.5 transition-all">
              <i data-lucide="sparkles" class="w-3.5 h-3.5 text-[#FDA4AF]"></i> Masuk
            </a>
          `}
        </div>
      </div>
    `;
  }

  const mNav = document.getElementById('mobile-nav');
  if (mNav) {
    mNav.innerHTML = NAV_ITEMS.map(item => {
      const active = activePage === item.id;
      let label = item.label;
      if (item.id === 'admin') {
        if (appState.userRole === 'admin') label = 'Dash';
        else if (appState.userRole === 'member') label = 'Akun';
      }
      return `
        <a href="${item.href}" class="flex flex-col items-center gap-1 px-3 py-1 rounded-2xl transition-all ${active ? 'text-[#FDA4AF]' : 'text-stone-500'}">
          <div class="p-1.5 rounded-xl ${active ? 'bg-rose-500/15 text-[#FDA4AF]' : ''}">
            <i data-lucide="${item.icon}" class="w-5 h-5"></i>
          </div>
          <span class="text-[10px] font-semibold">${label}</span>
        </a>`;
    }).join('');
  }
  if (window.lucide) lucide.createIcons();
}

function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 flex flex-col gap-2 pointer-events-none';
    document.body.appendChild(container);
  }
  const el = document.createElement('div');
  const isErr = type === 'error';
  el.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-2xl border text-xs font-semibold animate-page ${
    isErr ? 'bg-red-950/95 border-red-500/40 text-red-100' : 'bg-[#140A0E]/95 border-rose-400/30 text-stone-100'
  }`;
  el.innerHTML = `<i data-lucide="${isErr ? 'alert-circle' : 'check-circle-2'}" class="w-4 h-4 ${isErr ? 'text-red-400' : 'text-[#FDA4AF]'} shrink-0"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(el);
  if (window.lucide) lucide.createIcons();
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 0.25s ease';
    setTimeout(() => el.remove(), 250);
  }, 2800);
}

function animateCounters() {
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = Number(el.getAttribute('data-count')) || 0;
    const isCurrency = el.getAttribute('data-currency') === 'true';
    const duration = 500;
    let start = null;
    function step(ts) {
      if (!start) start = ts;
      const p = Math.min((ts - start) / duration, 1);
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      const val = Math.floor(target * eased);
      el.textContent = isCurrency ? formatRupiah(val) : val.toLocaleString('id-ID');
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });
}

/* ===== REALTIME & INISIALISASI ===== */
let rtTimer = null;
function scheduleRefresh(activePage, onReady) {
  if (rtTimer) clearTimeout(rtTimer);
  rtTimer = setTimeout(async () => {
    clearPublicCache();
    await fetchAllData({ activePage, forcePublic: true });
    if (onReady) onReady();
  }, 250);
}

async function initApp(activePage, onReady) {
  appState.memberSession = loadMemberSession();
  appState.data.reactions = loadLocalReactions();

  // Render instan dari cache publik bila masih segar
  const cached = loadPublicCache();
  let renderedFromCache = false;
  if (cached) {
    appState.data.homeConfig = cached.homeConfig || appState.data.homeConfig;
    appState.data.savingsTarget = Number(cached.savingsTarget) || appState.data.savingsTarget;
    appState.data.members = Array.isArray(cached.members) ? cached.members : [];
    appState.data.photos = Array.isArray(cached.photos) ? cached.photos : [];
    appState.userRole = appState.memberSession ? 'member' : 'guest';
    injectShell(activePage);
    if (onReady) onReady();
    renderedFromCache = true;
  }

  try {
    const { data: { session } } = await sb.auth.getSession();
    appState.session = session;
    await loadUserRole();
    await fetchAllData({ activePage, forcePublic: !cached });
  } catch (err) {
    console.error('initApp error:', err);
  }

  injectShell(activePage);
  if (onReady) onReady();

  if (activePage === 'gallery') {
    fetchReactions().then(() => {
      if (typeof renderPage === 'function') renderPage();
    });
  } else if (renderedFromCache) {
    fetchReactions();
  }

  sb.channel('wm-rt-' + activePage)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'app_settings' }, () => scheduleRefresh(activePage, onReady))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, () => scheduleRefresh(activePage, onReady))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'photos' }, () => scheduleRefresh(activePage, onReady))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'savings_transactions' }, () => scheduleRefresh(activePage, onReady))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'wishlist_items' }, () => scheduleRefresh(activePage, onReady))
    .subscribe();
}

async function loadUserRole() {
  if (appState.session) {
    const { data } = await sb.from('profiles').select('role').eq('id', appState.session.user.id).maybeSingle();
    appState.userRole = data && data.role === 'admin' ? 'admin' : 'member';
    return;
  }
  if (appState.memberSession) {
    appState.userRole = 'member';
    return;
  }
  appState.userRole = 'guest';
}

function applyPrivateData(txRows, wishRows) {
  appState.data.savings = txRows.filter(t => t.type === 'deposit').map(t => ({
    id: t.id, memberId: t.member_id, memberName: t.member_name,
    wishlistId: t.wishlist_id || null, amount: Number(t.amount) || 0, date: t.tx_date, note: t.note || ''
  }));
  appState.data.expenses = txRows.filter(t => t.type === 'expense').map(t => ({
    id: t.id, title: t.member_name || 'Pengeluaran',
    amount: Number(t.amount) || 0, date: t.tx_date, note: t.note || ''
  }));
  appState.data.wishlist = wishRows.map(w => ({
    id: w.id, name: w.name, estimatedPrice: Number(w.estimated_price) || 0,
    note: w.note || '', isPurchased: Boolean(w.is_purchased), purchasedDate: w.purchased_date || null
  }));
}

async function fetchAllData(opts = {}) {
  const activePage = opts.activePage || '';
  const needPrivate = (activePage === 'savings' || activePage === 'admin') && hasAnySession();
  const skipPublic = !opts.forcePublic && activePage === 'savings' && loadPublicCache();

  if (!skipPublic) {
    const [settingsRes, membersRes, photosRes] = await Promise.all([
      sb.from('app_settings').select('site_name, tagline, savings_target').eq('id', 1).maybeSingle(),
      sb.from('members').select('id, name, nickname, origin, role_in_circle, joined_date, bio, photo_url, instagram, tiktok, followers_count').order('created_at', { ascending: true }),
      sb.from('photos').select('id, image_url, album_name, caption, photo_date').order('photo_date', { ascending: false })
    ]);

    if (settingsRes.data) {
      const s = settingsRes.data;
      appState.data.homeConfig = {
        badge: 'Private Circle Hub • Live Sync',
        title: s.site_name || 'WALIDAEN x MAJELUK FAMILY',
        tagline: s.tagline || ''
      };
      appState.data.savingsTarget = Number(s.savings_target) || 15000000;
    }

    if (membersRes.data) {
      appState.data.members = membersRes.data.map(m => ({
        id: m.id, name: m.name, nickname: m.nickname, origin: m.origin || '-',
        role: m.role_in_circle || 'Anggota', joinDate: m.joined_date, bio: m.bio || '',
        avatar: m.photo_url && !m.photo_url.includes('placehold.co') ? m.photo_url : DEFAULT_AVATAR,
        igHandle: m.instagram || '',
        instagram: m.instagram ? (m.instagram.startsWith('http') ? m.instagram : `https://instagram.com/${m.instagram.replace('@', '')}`) : '#',
        ttHandle: m.tiktok || '',
        tiktok: m.tiktok ? (m.tiktok.startsWith('http') ? m.tiktok : `https://tiktok.com/@${m.tiktok.replace('@', '')}`) : '#',
        followers: Number(m.followers_count) || 0
      }));
    }

    if (photosRes.data) {
      appState.data.photos = photosRes.data.map(p => ({
        id: p.id,
        url: p.image_url && !p.image_url.includes('placehold.co') ? p.image_url : DEFAULT_PHOTO,
        album: p.album_name || 'Umum', caption: p.caption || '', date: p.photo_date
      }));
    }

    savePublicCache();
  }

  if (needPrivate) {
    if (appState.session) {
      const [txRes, wishRes] = await Promise.all([
        sb.from('savings_transactions').select('id, type, member_id, member_name, wishlist_id, amount, tx_date, note').order('tx_date', { ascending: false }),
        sb.from('wishlist_items').select('id, name, estimated_price, note, is_purchased, purchased_date').order('is_purchased', { ascending: true }).order('created_at', { ascending: false })
      ]);
      applyPrivateData(txRes.data || [], wishRes.data || []);
    } else if (appState.memberSession && appState.memberSession.password) {
      const { data, error } = await sb.rpc('get_member_portal_data', {
        p_identifier: appState.memberSession.identifier || appState.memberSession.nickname || appState.memberSession.name,
        p_password: appState.memberSession.password
      });
      if (!error && data && data.ok) {
        applyPrivateData(data.transactions || [], data.wishlist || []);
      } else {
        appState.data.savings = [];
        appState.data.expenses = [];
        appState.data.wishlist = [];
      }
    }
  } else if (!hasAnySession()) {
    appState.data.savings = [];
    appState.data.expenses = [];
    appState.data.wishlist = [];
  }
}

async function appLogout() {
  saveMemberSession(null);
  clearPublicCache();
  appState.memberSession = null;
  if (appState.session) {
    await sb.auth.signOut();
  }
  showToast('Berhasil logout.');
  setTimeout(() => { window.location.href = 'index.html'; }, 350);
}
