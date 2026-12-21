// Default SVG lokal (aman dari AdBlocker & tidak pernah glitch)
const DEFAULT_AVATAR = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#140B0E"/><text x="50" y="59" font-family="sans-serif" font-size="38" font-weight="bold" fill="#FB7185" text-anchor="middle">WM</text></svg>'
);

const DEFAULT_PHOTO = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#140B0E"/><text x="400" y="310" font-family="sans-serif" font-size="42" font-weight="bold" fill="#FB7185" text-anchor="middle">Foto Circle</text></svg>'
);

// State Global
window.appState = {
  session: null,
  userRole: 'guest', // 'guest' | 'member' | 'admin'
  data: {
    homeConfig: {
      badge: 'Official Circle Hub • Real-Time Sync',
      title: 'WALIDAEN x MAJELUK FAMILY',
      tagline: 'Solid tanpa batas, seru tanpa drama. Satu circle, sejuta cerita — dari tongkrongan santai sampai jalan bareng masa depan.'
    },
    savingsTarget: 15000000,
    members: [],
    photos: [],
    savings: [],
    expenses: [],
    wishlist: []
  }
};

const NAV_ITEMS = [
  { id: 'home', href: 'index.html', label: 'Beranda', icon: 'home' },
  { id: 'gallery', href: 'galeri.html', label: 'Galeri', icon: 'image' },
  { id: 'members', href: 'anggota.html', label: 'Anggota', icon: 'users' },
  { id: 'savings', href: 'tabungan.html', label: 'Tabungan', icon: 'wallet' },
  { id: 'admin', href: 'admin.html', label: 'Login', icon: 'shield-check' }
];

// Inject Ambient Glow + Header + Mobile Nav
function injectShell(activePage) {
  const header = document.getElementById('site-header');
  if (header) {
    header.innerHTML = `
      <div class="max-w-7xl mx-auto h-16 px-4 sm:px-5 rounded-2xl bg-[#12090C]/80 backdrop-blur-2xl border border-white/[0.08] shadow-[0_14px_40px_rgba(0,0,0,0.5)] flex items-center justify-between gap-3">
        <a href="index.html" class="flex items-center gap-3 text-left group shrink-0">
          <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FB7185] via-[#E11D48] to-[#DC2626] p-[1.5px] shadow-lg shadow-rose-600/25 group-hover:scale-105 transition-transform">
            <div class="w-full h-full rounded-[10.5px] bg-[#12090C] flex items-center justify-center">
              <span class="font-extrabold text-xs tracking-wider gradient-text">WM</span>
            </div>
          </div>
          <div class="hidden sm:block">
            <p class="font-bold text-sm tracking-tight text-stone-100 leading-none">
              WALIDAEN <span class="text-[#FB7185] font-semibold">×</span> MAJELUK
            </p>
            <p class="text-[11px] text-stone-400 mt-1 flex items-center gap-1.5">
              <span id="rt-dot" class="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"></span>
              Family Circle Hub
            </p>
          </div>
        </a>

        <nav class="hidden md:flex items-center gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/[0.06]">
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
                  ? 'bg-gradient-to-r from-[#E11D48] to-[#DC2626] text-white shadow-md shadow-rose-600/25'
                  : 'text-stone-400 hover:text-white hover:bg-white/[0.05]'
              }">
                <i data-lucide="${item.icon}" class="w-4 h-4"></i>
                <span>${label}</span>
              </a>`;
          }).join('')}
        </nav>

        <div class="flex items-center gap-2 shrink-0">
          ${appState.session ? `
            <span class="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
              appState.userRole === 'admin'
                ? 'bg-rose-600/25 text-rose-200 border border-rose-500/35'
                : 'bg-white/[0.06] text-stone-300 border border-white/[0.1]'
            }">${appState.userRole === 'admin' ? 'Admin' : 'Anggota'}</span>
            <button onclick="appLogout()" class="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-rose-600/25 border border-white/[0.1] text-xs font-semibold text-stone-200 flex items-center gap-1.5 transition-colors">
              <i data-lucide="log-out" class="w-3.5 h-3.5"></i> Keluar
            </button>
          ` : `
            <a href="admin.html" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#E11D48] to-[#DC2626] hover:brightness-110 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-rose-600/25 transition-all">
              <i data-lucide="log-in" class="w-3.5 h-3.5"></i> Login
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
        <a href="${item.href}" class="flex flex-col items-center gap-1 px-3 py-1 rounded-2xl transition-all ${
          active ? 'text-[#FB7185]' : 'text-stone-500'
        }">
          <div class="p-1.5 rounded-xl transition-colors ${active ? 'bg-rose-600/20 text-[#FB7185]' : ''}">
            <i data-lucide="${item.icon}" class="w-5 h-5"></i>
          </div>
          <span class="text-[10px] font-semibold">${label}</span>
        </a>`;
    }).join('');
  }

  if (window.lucide) lucide.createIcons();
}

// Toast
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
  el.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-2xl border backdrop-blur-xl text-xs font-semibold animate-page ${
    isErr ? 'bg-red-950/95 border-red-500/40 text-red-100' : 'bg-[#170C10]/95 border-rose-500/35 text-stone-100'
  }`;
  el.innerHTML = `<i data-lucide="${isErr ? 'alert-circle' : 'check-circle-2'}" class="w-4 h-4 ${isErr ? 'text-red-400' : 'text-[#FB7185]'} shrink-0"></i><span>${escapeHtml(message)}</span>`;
  container.appendChild(el);
  if (window.lucide) lucide.createIcons();
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    el.style.transition = 'all 0.3s ease';
    setTimeout(() => el.remove(), 300);
  }, 3000);
}

// Count-up Animation
function animateCounters() {
  document.querySelectorAll('[data-count]').forEach(el => {
    const target = Number(el.getAttribute('data-count')) || 0;
    const isCurrency = el.getAttribute('data-currency') === 'true';
    const duration = 900;
    let start = null;
    function step(ts) {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const val = Math.floor(target * eased);
      el.textContent = isCurrency ? formatRupiah(val) : val.toLocaleString('id-ID');
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });
}

// Auth & Data Loader
// Data terakhir disimpan di sessionStorage supaya pindah menu langsung tampil
const CACHE_KEY = 'wm-cache-v1';
const currentUid = () => (appState.session ? appState.session.user.id : null);
const snapshot = () => JSON.stringify({ uid: currentUid(), role: appState.userRole, data: appState.data });

function saveCache() {
  try { sessionStorage.setItem(CACHE_KEY, snapshot()); } catch (e) {}
}

function loadCache() {
  try {
    const c = JSON.parse(sessionStorage.getItem(CACHE_KEY));
    if (!c || c.uid !== currentUid()) return false;
    appState.userRole = c.role;
    appState.data = c.data;
    return true;
  } catch (e) {
    return false;
  }
}

async function initApp(activePage, onReady) {
  const { data: { session } } = await sb.auth.getSession();
  appState.session = session;
  if (session) appState.userRole = 'member';

  const cached = loadCache();
  injectShell(activePage); // header & menu langsung muncul

  let shown = null;
  const render = () => {
    shown = snapshot();
    if (onReady) onReady();
  };
  // Halaman admin berisi form, jadi ditunggu data terbaru supaya ketikan tidak tertimpa
  if (cached && activePage !== 'admin') {
    render();
  } else {
    const main = document.getElementById('app-content');
    if (main) main.innerHTML = '<p class="text-center py-20 text-sm text-stone-400">Memuat...</p>';
  }

  const refresh = async () => {
    const roleBefore = appState.userRole;
    await Promise.all([loadUserRole(), fetchAllData()]);
    saveCache();
    if (appState.userRole !== roleBefore) injectShell(activePage);
    if (snapshot() !== shown) render();
  };
  await refresh();

  // Realtime (perubahan beruntun digabung jadi satu kali ambil data)
  let timer;
  const queueRefresh = () => {
    clearTimeout(timer);
    timer = setTimeout(refresh, 300);
  };
  const channel = sb.channel('wm-rt-' + activePage);
  ['app_settings', 'members', 'photos', 'savings_transactions', 'wishlist_items'].forEach(table => {
    channel.on('postgres_changes', { event: '*', schema: 'public', table }, queueRefresh);
  });
  channel.subscribe();
}

async function loadUserRole() {
  if (!appState.session) {
    appState.userRole = 'guest';
    return;
  }
  const { data } = await sb.from('profiles').select('role').eq('id', appState.session.user.id).maybeSingle();
  appState.userRole = data && data.role === 'admin' ? 'admin' : 'member';
}

async function fetchAllData() {
  const loggedIn = Boolean(appState.session);
  const [settingsRes, membersRes, photosRes, txRes, wishRes] = await Promise.all([
    sb.from('app_settings').select('*').eq('id', 1).maybeSingle(),
    sb.from('members').select('*').order('created_at', { ascending: true }),
    sb.from('photos').select('*').order('photo_date', { ascending: false }),
    loggedIn ? sb.from('savings_transactions').select('*').order('tx_date', { ascending: false }) : null,
    loggedIn ? sb.from('wishlist_items').select('*').order('is_purchased', { ascending: true }).order('created_at', { ascending: false }) : null
  ]);

  if (settingsRes.data) {
    const s = settingsRes.data;
    appState.data.homeConfig = {
      badge: 'Official Circle Hub • Real-Time Sync',
      title: s.site_name || 'WALIDAEN x MAJELUK FAMILY',
      tagline: s.tagline || ''
    };
    appState.data.savingsTarget = Number(s.savings_target) || 15000000;
  }

  if (membersRes.data) {
    appState.data.members = membersRes.data.map(m => ({
      id: m.id,
      name: m.name,
      nickname: m.nickname,
      origin: m.origin || '-',
      role: m.role_in_circle || 'Anggota',
      joinDate: m.joined_date,
      bio: m.bio || '',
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
      album: p.album_name || 'Umum',
      caption: p.caption || '',
      date: p.photo_date
    }));
  }

  if (loggedIn) {
    if (txRes.data) {
      appState.data.savings = txRes.data.filter(t => t.type === 'deposit').map(t => ({
        id: t.id, memberId: t.member_id, memberName: t.member_name,
        wishlistId: t.wishlist_id || null,
        amount: Number(t.amount) || 0, date: t.tx_date, note: t.note || ''
      }));
      appState.data.expenses = txRes.data.filter(t => t.type === 'expense').map(t => ({
        id: t.id, title: t.member_name || 'Pengeluaran',
        amount: Number(t.amount) || 0, date: t.tx_date, note: t.note || ''
      }));
    }

    if (wishRes.data) {
      appState.data.wishlist = wishRes.data.map(w => ({
        id: w.id,
        name: w.name,
        estimatedPrice: Number(w.estimated_price) || 0,
        note: w.note || '',
        isPurchased: Boolean(w.is_purchased),
        purchasedDate: w.purchased_date || null
      }));
    }
  } else {
    appState.data.savings = [];
    appState.data.expenses = [];
    appState.data.wishlist = [];
  }
  saveCache();
}

async function appLogout() {
  await sb.auth.signOut();
  try { sessionStorage.removeItem(CACHE_KEY); } catch (e) {}
  showToast('Berhasil logout.');
  setTimeout(() => { window.location.href = 'index.html'; }, 400);
}