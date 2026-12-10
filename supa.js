/* Ligação do painel com o Supabase.
   Expõe window.claude.use('db' | 'assets') com a mesma interface que o painel já usa,
   e window.fileUrl(arquivo) para montar o endereço dos anexos. */
(function () {
  const cfg = window.PAINEL_CONFIG || {};
  const LIMITE_MB = Number(cfg.LIMITE_ARQUIVO_MB) || 50;
  window.LIMITE_ARQ = LIMITE_MB * 1024 * 1024;
  const BUCKET = 'arquivos';
  const configurado = !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY && !/COLE_AQUI/.test(cfg.SUPABASE_URL + cfg.SUPABASE_ANON_KEY));
  const sb = configurado && window.supabase ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  window.SB = sb;

  // Endereço de um anexo: arquivos migrados ficam no próprio site (pasta migracao/),
  // os novos ficam no Storage do Supabase.
  window.fileUrl = function (f, baixar) {
    if (!f) return '';
    if (f.local || (f.url && !/^https?:\/\//i.test(f.url))) return f.url;
    if (!sb) return f.url || '';
    const opt = baixar ? { download: f.nome || true } : undefined;
    return sb.storage.from(BUCKET).getPublicUrl(f.id, opt).data.publicUrl;
  };

  const caches = {}, ouvintes = {};
  function emitir(t) { setTimeout(() => emitirJa(t), 0); }
  function emitirJa(t) {
    const docs = [...caches[t]].map(([id, d]) => ({ id, data: () => d }));
    (ouvintes[t] || []).forEach(cb => { try { cb({ docs }); } catch (e) { console.error(e); } });
  }
  function collection(t) {
    caches[t] = caches[t] || new Map();
    const c = caches[t];
    return {
      onSnapshot(cb, err) {
        (ouvintes[t] = ouvintes[t] || []).push(cb);
        let timer = null;
        const carregar = async () => {
          const { data, error } = await sb.from(t).select('id,data');
          if (error) { if (err) err(error); return; }
          c.clear();
          for (const r of data) c.set(r.id, r.data || {});
          emitir(t);
        };
        carregar();
        sb.channel('rt-' + t)
          .on('postgres_changes', { event: '*', schema: 'public', table: t }, () => { clearTimeout(timer); timer = setTimeout(carregar, 300); })
          .subscribe();
        setInterval(carregar, 60000); // garantia caso o tempo real caia
        document.addEventListener('visibilitychange', () => { if (!document.hidden) carregar(); });
      },
      doc(id) {
        return {
          async set(d) {
            c.set(id, d); emitir(t);
            const { error } = await sb.from(t).upsert({ id, data: d });
            if (error) throw error;
            emitir(t);
          },
          async update(p) {
            const d = { ...(c.get(id) || {}), ...p };
            c.set(id, d); emitir(t);
            const { error } = await sb.from(t).upsert({ id, data: d });
            if (error) throw error;
            emitir(t);
          },
          async delete() {
            c.delete(id); emitir(t);
            const { error } = await sb.from(t).delete().eq('id', id);
            if (error) throw error;
            emitir(t);
          }
        };
      }
    };
  }

  const limpar = n => (n || 'arquivo').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.\-]+/g, '_').slice(-120);
  const assets = {
    async upload(f) {
      const path = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7) + '/' + limpar(f.name);
      const { error } = await sb.storage.from(BUCKET).upload(path, f, { contentType: f.type || 'application/octet-stream', upsert: false });
      if (error) throw error;
      return { id: path, url: sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl, contentType: f.type || '', sizeBytes: f.size };
    },
    async delete(id) {
      if (!id || id.startsWith('migracao/')) return;
      await sb.storage.from(BUCKET).remove([id]);
    }
  };

  window.claude = {
    use: async n => {
      if (!sb) return null;
      if (n === 'db') return { collection };
      if (n === 'assets') return assets;
      return null;
    }
  };
})();
