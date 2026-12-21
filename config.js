// Konfigurasi Supabase
const SUPABASE_URL = 'https://inmkugnnabkpoahuxfvo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlubWt1Z25uYWJrcG9haHV4ZnZvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4MzYxMzcsImV4cCI6MjExMzQxMjEzN30.JEodTRdSe-Lfuz5qn2Re8QoXbxwLmQbk04jWKs6JNOY';

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Helper Formatters
const formatRupiah = (num) => new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
}).format(Number(num) || 0);

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return isNaN(d) ? dateStr : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};

const formatCompact = (num) => {
  const n = Number(num) || 0;
  return n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'K' : String(n);
};

// Escape HTML aman dari konversi entity saat copy-paste
const escapeHtml = (str) => {
  return String(str || '')
    .replace(/&/g, '&' + 'amp;')
    .replace(/</g, '&' + 'lt;')
    .replace(/>/g, '&' + 'gt;')
    .replace(/"/g, '&' + 'quot;')
    .replace(/'/g, '&' + '#39;');
};