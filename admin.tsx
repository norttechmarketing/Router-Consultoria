import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient, type Session } from '@supabase/supabase-js';

// Painel do catálogo de Vendas da Router. Dados no Supabase (tabelas rt_*). Gravação só para administradores (RLS).
const sb = createClient('https://gyscanzrworqlaxdgskv.supabase.co', 'sb_publishable_-u2kmG5ED5nXriNI-DQbLw_zqxssR6w');
const ICONS: [string, string][] = [['computer', 'Computador / notebook'], ['keyboard', 'Teclado / periféricos'], ['scan', 'Leitor / PDV'], ['wifi', 'Rede / Wi-Fi'], ['printer', 'Impressora'], ['chip', 'Componente / chip']];

type Cat = { id: string; name: string; sort: number; parent_id?: string | null };
type Prod = { id?: string; name: string; category_id: string | null; icon: string; description: string; image_url: string | null; active: boolean; sort: number; kind?: string };

const css = `
*{box-sizing:border-box}body{margin:0;background:#050911;color:#e8edf6;font:15px/1.5 Inter,system-ui,sans-serif}
.w{max-width:1100px;margin:0 auto;padding:20px}
.top{position:sticky;top:0;z-index:5;background:#0b1220ee;backdrop-filter:blur(10px);border-bottom:1px solid #1c2840}
.top .w{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding-block:12px}
h1{font-size:18px;margin:0;flex:1;font-weight:800}h1 span{color:#4f8cff}
h2{font-size:16px;margin:28px 0 12px;color:#9fb3d1;text-transform:uppercase;letter-spacing:.08em}
.card{background:#0d1626;border:1px solid #1c2840;border-radius:14px;padding:16px;margin-bottom:10px}
label{display:block;font-size:12px;color:#9fb3d1;margin:10px 0 4px;text-transform:uppercase;letter-spacing:.05em}
input,textarea,select{width:100%;background:#070d18;border:1px solid #24324d;color:#fff;border-radius:9px;padding:10px 12px;font:inherit}
textarea{min-height:70px;resize:vertical}input:focus,textarea:focus,select:focus{outline:none;border-color:#4f8cff}
.b{background:#2f6bff;color:#fff;border:0;border-radius:999px;padding:10px 18px;font-weight:700;cursor:pointer}
.b:disabled{opacity:.5;cursor:default}.g{background:transparent;color:#c7d3e6;border:1px solid #2a3a59;border-radius:999px;padding:8px 14px;cursor:pointer}
.d{background:transparent;color:#ff8080;border:1px solid #5a2330;border-radius:999px;padding:7px 12px;cursor:pointer}
.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.grid{display:grid;grid-template-columns:1fr 1fr;gap:0 14px}
@media(max-width:700px){.grid{grid-template-columns:1fr}}
.prod{display:grid;grid-template-columns:96px 1fr;gap:14px}.thumb{width:96px;height:96px;border-radius:10px;background:#070d18;border:1px solid #1c2840;object-fit:contain;display:grid;place-items:center;color:#56688a;font-size:11px;text-align:center}
.msg{padding:10px 14px;border-radius:9px;margin:10px 0}.ok{background:#0f3d2a;color:#b7f5d4}.err{background:#4a1520;color:#ffd0d6}
.pill{font-size:11px;padding:2px 8px;border-radius:99px;background:#1c2840;color:#9fb3d1}.off{background:#4a1520;color:#ffd0d6}
.login{max-width:380px;margin:12vh auto;padding:0 20px}
`;

function slugFile(n: string) { return n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40); }
async function toWebp(file: File): Promise<Blob> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 1000 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('Falha ao converter a foto'))), 'image/webp', 0.82));
}

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [email, setEmail] = useState(''); const [pass, setPass] = useState('');
  const [cats, setCats] = useState<Cat[]>([]); const [prods, setProds] = useState<Prod[]>([]);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [q, setQ] = useState(''); const [newCat, setNewCat] = useState(''); const [newParent, setNewParent] = useState('');
  const [edit, setEdit] = useState<Prod | null>(null);

  useEffect(() => {
    document.title = 'Painel · Router Vendas';
    sb.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => { if (!session) { setAdmin(null); return; }
    sb.rpc('rt_is_admin').then(({ data }) => { setAdmin(!!data); if (data) load(); });
  }, [session]);

  const flash = (ok: boolean, t: string) => { setMsg({ ok, t }); if (ok) setTimeout(() => setMsg(null), 3500); };
  async function load() {
    const [c, p] = await Promise.all([
      sb.from('rt_categories').select('id,name,sort,parent_id').order('sort').order('name'),
      sb.from('rt_products').select('id,name,category_id,icon,description,image_url,active,sort,kind').order('sort').order('created_at'),
    ]);
    if (c.error || p.error) return flash(false, 'Erro ao carregar: ' + (c.error || p.error)!.message);
    setCats(c.data as Cat[]); setProds(p.data as Prod[]);
  }

  async function login(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const { error } = await sb.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: pass });
    setBusy(false); if (error) flash(false, error.message === 'Invalid login credentials' ? 'E-mail ou senha incorretos.' : error.message);
  }

  // ---------- categorias ----------
  async function addCat() {
    const name = newCat.trim(); if (name.length < 2) return flash(false, 'Digite o nome da categoria.');
    setBusy(true); const { error } = await sb.from('rt_categories').insert({ name, sort: cats.length + 1, parent_id: newParent || null }); setBusy(false);
    if (error) return flash(false, /duplicate|unique/.test(error.message) ? 'Essa categoria já existe.' : error.message);
    setNewCat(''); flash(true, newParent ? 'Subcategoria criada.' : 'Categoria criada.'); load();
  }
  async function renameCat(c: Cat) {
    const name = prompt('Novo nome da categoria', c.name)?.trim(); if (!name || name === c.name) return;
    const { error } = await sb.from('rt_categories').update({ name }).eq('id', c.id);
    if (error) return flash(false, error.message); flash(true, 'Categoria renomeada.'); load();
  }
  async function moveCat(i: number, d: number) {
    // ordena entre irmãos (categorias principais entre si; subcategorias dentro da mesma categoria)
    const alvo = ordered[i]; const irmaos = ordered.filter(c => (c.parent_id || null) === (alvo.parent_id || null))
    const k = irmaos.indexOf(alvo), j = k + d; if (j < 0 || j >= irmaos.length) return; [irmaos[k], irmaos[j]] = [irmaos[j], irmaos[k]]
    await Promise.all(irmaos.map((c, n) => sb.from('rt_categories').update({ sort: n + 1 }).eq('id', c.id))); load()
  }
  async function delCat(c: Cat) {
    if (cats.some(x => x.parent_id === c.id)) return flash(false, `"${c.name}" tem subcategorias. Exclua ou mova as subcategorias primeiro.`);
    const n = prods.filter(p => p.category_id === c.id).length;
    if (!confirm(n ? `Excluir "${c.name}"? Os ${n} produto(s) dela ficam sem categoria ("Outros").` : `Excluir a categoria "${c.name}"?`)) return;
    const { error } = await sb.from('rt_categories').delete().eq('id', c.id);
    if (error) return flash(false, error.message); flash(true, 'Categoria excluída.'); load();
  }

  // ---------- produtos ----------
  async function saveProd() {
    if (!edit) return; const p = edit;
    if (p.name.trim().length < 2) return flash(false, 'Digite o nome do produto.');
    setBusy(true);
    const row = { name: p.name.trim(), category_id: p.category_id || null, icon: p.icon, description: p.description.trim(), image_url: p.image_url, active: p.active, kind: p.kind || 'produto', sort: p.sort, updated_at: new Date().toISOString() };
    const { error } = p.id ? await sb.from('rt_products').update(row).eq('id', p.id) : await sb.from('rt_products').insert({ ...row, sort: prods.length + 1 });
    setBusy(false);
    if (error) return flash(false, /duplicate|unique/.test(error.message) ? 'Já existe um produto com esse nome.' : error.message);
    setEdit(null); flash(true, p.id ? 'Produto salvo. Já aparece no site.' : 'Produto adicionado. Já aparece no site.'); load();
  }
  async function upload(file: File) {
    if (!edit) return; if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return flash(false, 'Use uma foto JPG, PNG ou WebP.');
    setBusy(true);
    try {
      const blob = await toWebp(file); const path = `produtos/${Date.now()}-${slugFile(edit.name || 'produto')}.webp`;
      const { error } = await sb.storage.from('rt-fotos').upload(path, blob, { contentType: 'image/webp', cacheControl: '31536000' });
      if (error) throw error;
      setEdit({ ...edit, image_url: sb.storage.from('rt-fotos').getPublicUrl(path).data.publicUrl });
    } catch (e: any) { flash(false, 'Falha no envio da foto: ' + (e?.message || e)); }
    setBusy(false);
  }
  async function toggle(p: Prod) {
    const { error } = await sb.from('rt_products').update({ active: !p.active }).eq('id', p.id!);
    if (error) return flash(false, error.message); load();
  }
  async function delProd(p: Prod) {
    if (!confirm(`Excluir o produto "${p.name}"?`)) return;
    const { error } = await sb.from('rt_products').delete().eq('id', p.id!);
    if (error) return flash(false, error.message); flash(true, 'Produto excluído.'); load();
  }
  async function moveProd(i: number, d: number) {
    const a = [...prods]; const j = i + d; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]];
    setProds(a); await Promise.all(a.map((p, k) => sb.from('rt_products').update({ sort: k + 1 }).eq('id', p.id!)));
  }

  // abre o editor e rola até ele (antes ele abria no topo da página, fora da vista)
  function abrir(p: Prod) { setEdit(p); setTimeout(() => document.getElementById('editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30); }
  const catName = (id: string | null) => cats.find(c => c.id === id)?.name || 'Outros';
  // categorias principais seguidas das suas subcategorias
  const tops = cats.filter(c => !c.parent_id), subsOf = (id: string) => cats.filter(c => c.parent_id === id)
  const ordered = [...tops.flatMap(t => [t, ...subsOf(t.id)]), ...cats.filter(c => c.parent_id && !cats.some(t => t.id === c.parent_id))]
  const catLabel = (id: string | null) => { const c = cats.find(x => x.id === id); if (!c) return 'Outros'; const p = cats.find(x => x.id === c.parent_id); return p ? `${p.name} › ${c.name}` : c.name }
  const list = useMemo(() => { const t = q.trim().toLowerCase(); return t ? prods.filter(p => (p.name + ' ' + p.description + ' ' + catLabel(p.category_id)).toLowerCase().includes(t)) : prods; }, [prods, q, cats]);

  if (!session) return <div className="login"><style>{css}</style>
    <h1 style={{ fontSize: 24 }}>Painel <span>Router</span></h1><p style={{ color: '#9fb3d1' }}>Catálogo de Vendas</p>
    {msg && <div className={'msg ' + (msg.ok ? 'ok' : 'err')}>{msg.t}</div>}
    <form onSubmit={login}><label>E-mail</label><input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} required />
      <label>Senha</label><input type="password" autoComplete="current-password" value={pass} onChange={e => setPass(e.target.value)} required />
      <div style={{ marginTop: 16 }}><button className="b" style={{ width: '100%' }} disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button></div></form>
    <p style={{ marginTop: 18 }}><a href="/" style={{ color: '#9fb3d1' }}>← Voltar ao site</a></p></div>;

  if (admin === false) return <div className="login"><style>{css}</style><div className="msg err">Esta conta não tem acesso ao painel.</div><button className="g" onClick={() => sb.auth.signOut()}>Sair</button></div>;
  if (admin === null) return <div className="login"><style>{css}</style>Carregando…</div>;

  return <><style>{css}</style>
    <div className="top"><div className="w"><h1>Painel <span>Router</span> · Vendas</h1>
      <a className="g" href="/#vendas" target="_blank" rel="noopener" style={{ textDecoration: 'none' }}>Ver no site</a>
      <button className="b" onClick={() => abrir({ name: '', category_id: cats[0]?.id || null, icon: 'computer', description: '', image_url: null, active: true, sort: 0, kind: 'produto' })}>+ Novo produto</button>
      <button className="g" onClick={() => sb.auth.signOut()}>Sair</button></div></div>
    <div className="w">
      {msg && <div className={'msg ' + (msg.ok ? 'ok' : 'err')}>{msg.t}</div>}

      {edit && <div id="editor" className="card" style={{ borderColor: '#2f6bff', scrollMarginTop: 80 }}>
        <h2 style={{ marginTop: 0 }}>{edit.id ? 'Editar produto' : 'Novo produto'}</h2>
        <div className="prod">
          <div>{edit.image_url ? <img className="thumb" src={edit.image_url} alt="" /> : <div className="thumb">Sem foto<br />(usa o ícone)</div>}
            <label style={{ marginTop: 8 }}>Foto</label><input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} />
            {edit.image_url && <button className="d" style={{ marginTop: 6 }} onClick={() => setEdit({ ...edit, image_url: null })}>Remover foto</button>}</div>
          <div>
            <div className="grid">
              <div><label>Nome</label><input value={edit.name} maxLength={120} onChange={e => setEdit({ ...edit, name: e.target.value })} /></div>
              <div><label>Categoria</label><select value={edit.category_id || ''} onChange={e => setEdit({ ...edit, category_id: e.target.value || null })}><option value="">Outros (sem categoria)</option>{tops.map(t => subsOf(t.id).length ? <optgroup key={t.id} label={t.name}><option value={t.id}>{t.name} (geral)</option>{subsOf(t.id).map(c => <option key={c.id} value={c.id}>{t.name} › {c.name}</option>)}</optgroup> : <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
              <div><label>Ícone (quando não há foto)</label><select value={edit.icon} onChange={e => setEdit({ ...edit, icon: e.target.value })}>{ICONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
              <div><label>Tipo</label><select value={edit.kind || 'produto'} onChange={e => setEdit({ ...edit, kind: e.target.value })}><option value="produto">Produto (vai para o carrinho)</option><option value="linha">Linha / vitrine da categoria (abre os produtos)</option></select></div>
              <div><label>Visível no site</label><select value={edit.active ? '1' : '0'} onChange={e => setEdit({ ...edit, active: e.target.value === '1' })}><option value="1">Sim</option><option value="0">Não (oculto)</option></select></div>
            </div>
            <label>Descrição</label><textarea maxLength={600} value={edit.description} onChange={e => setEdit({ ...edit, description: e.target.value })} />
            <div className="row" style={{ marginTop: 12, justifyContent: 'flex-end' }}><button className="g" onClick={() => setEdit(null)}>Cancelar</button><button className="b" disabled={busy} onClick={saveProd}>{busy ? 'Salvando…' : 'Salvar produto'}</button></div>
          </div>
        </div></div>}

      <h2>Categorias</h2>
      <div className="card">
        <div className="row"><input placeholder={newParent ? 'Nova subcategoria (ex.: Roteadores)' : 'Nova categoria (ex.: Celulares)'} value={newCat} maxLength={60} onChange={e => setNewCat(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addCat(); }} style={{ flex: 1, minWidth: 200 }} />
          <select value={newParent} onChange={e => setNewParent(e.target.value)} style={{ width: 'auto', minWidth: 210 }}><option value="">Categoria principal</option>{tops.map(t => <option key={t.id} value={t.id}>Subcategoria de {t.name}</option>)}</select>
          <button className="b" disabled={busy} onClick={addCat}>Adicionar</button></div>
        {ordered.map((c, i) => { const sub = !!c.parent_id; const irmaos = ordered.filter(x => (x.parent_id || null) === (c.parent_id || null)); const k = irmaos.indexOf(c)
          const n = prods.filter(p => p.category_id === c.id).length + (sub ? 0 : subsOf(c.id).reduce((a, s2) => a + prods.filter(p => p.category_id === s2.id).length, 0))
          return <div key={c.id} className="row" style={{ justifyContent: 'space-between', borderTop: '1px solid #1c2840', marginTop: 10, paddingTop: 10, paddingLeft: sub ? 28 : 0 }}>
          <strong style={{ fontWeight: sub ? 600 : 800, color: sub ? '#c6d3e8' : undefined }}>{sub ? '↳ ' : ''}{c.name} <span className="pill">{n} produto(s)</span></strong>
          <div className="row"><button className="g" onClick={() => moveCat(i, -1)} disabled={k === 0}>↑</button><button className="g" onClick={() => moveCat(i, 1)} disabled={k === irmaos.length - 1}>↓</button><button className="g" onClick={() => renameCat(c)}>Renomear</button><button className="d" onClick={() => delCat(c)}>Excluir</button></div></div> })}
      </div>

      <h2>Produtos ({prods.length})</h2>
      <input placeholder="Buscar produto" value={q} onChange={e => setQ(e.target.value)} style={{ marginBottom: 10 }} />
      {list.map(p => { const i = prods.indexOf(p); return <div key={p.id} className="card prod">
        {p.image_url ? <img className="thumb" src={p.image_url} alt="" loading="lazy" /> : <div className="thumb">{ICONS.find(x => x[0] === p.icon)?.[1] || 'Ícone'}</div>}
        <div><div className="row" style={{ justifyContent: 'space-between' }}><strong style={{ fontSize: 16 }}>{p.name}</strong><span className="row">{p.kind === 'linha' && <span className="pill">Linha</span>}<span className={'pill' + (p.active ? '' : ' off')}>{p.active ? catLabel(p.category_id) : 'Oculto'}</span></span></div>
          <p style={{ color: '#9fb3d1', margin: '4px 0 10px' }}>{p.description || '—'}</p>
          <div className="row"><button className="b" onClick={() => abrir({ ...p })}>Editar</button><button className="g" onClick={() => toggle(p)}>{p.active ? 'Ocultar' : 'Mostrar'}</button>
            {!q && <><button className="g" onClick={() => moveProd(i, -1)} disabled={i === 0}>↑</button><button className="g" onClick={() => moveProd(i, 1)} disabled={i === prods.length - 1}>↓</button></>}
            <button className="d" onClick={() => delProd(p)}>Excluir</button></div></div></div>; })}
      {!list.length && <p style={{ color: '#9fb3d1' }}>Nenhum produto encontrado.</p>}
    </div></>;
}

createRoot(document.getElementById('admin')!).render(<App />);
