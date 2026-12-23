/* Supabase se connection + chhote helper (har page par sab se pehle chalta hai) */
(function () {
  const configured = !/YOUR-/.test(SUPABASE_URL + SUPABASE_ANON_KEY);

  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    // Session sirf is tab tak yaad rehti hai. Tab band = dobara sign in.
    // Hamesha logged-in rakhna ho to neeche wali 3 lines hata do.
    auth: { storage: window.sessionStorage },
  });

  let cache = null;

  window.VM = {
    sb,
    configured,
    userName: '',

    money(n) {
      return CURRENCY + ' ' + Number(n).toLocaleString('en-US');
    },

    async getProducts(force) {
      if (cache && !force) return cache;
      const { data, error } = await sb.from('products').select('*').order('id');
      if (error) throw error;
      cache = data || [];
      return cache;
    },

    stockLabel(p) {
      const stock = Number(p.stock) || 0;
      if (stock <= 0) return { text: 'SOLD OUT', cls: 'out' };
      if (stock <= 3) return { text: 'ONLY ' + stock + ' LEFT', cls: 'low' };
      return { text: 'IN STOCK: ' + stock, cls: 'in' };
    },

    esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => (
        { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
      ));
    },
  };
})();
