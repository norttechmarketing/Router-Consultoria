import { useEffect, useRef, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronRight, Clipboard, Cpu, Keyboard, Laptop, MapPin, Menu, Monitor, Network, Phone, Printer, ScanLine, Search, ShoppingCart, Plus, Minus, Trash2, ShoppingBag, Wifi, Wrench, X } from 'lucide-react';
import catalogo from './catalogo.json';
import contato from './contato.json';

const videos = [
  'hf_20260622_083515_290e5a10-0b95-41af-a5e2-32b6389baa4d.mp4',
  'hf_20260622_092455_089c54f8-3b03-4966-9df1-e9746063d0ef.mp4',
  'hf_20260622_095810_ecea3dd2-fc5e-4e41-8696-4219290b6589.mp4',
  'hf_20260622_095750_32a52ce0-2005-45c9-9093-41f03fde9530.mp4',
  'hf_20260622_080203_fd7f4f85-3a86-4837-8192-85e7bfe68e75.mp4',
].map(file => 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/' + file);
const nav = [['home','Home'],['quem-somos','Quem somos'],['vendas','Vendas'],['automacao','Automação comercial'],['manutencao','Manutenção'],['localizacao','Localização'],['contato','Contato']];
const icons = { computer:Laptop, keyboard:Keyboard, scan:ScanLine, wifi:Wifi, printer:Printer, chip:Cpu };
const tel = 'tel:+55' + contato.telefone;
const mapUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(contato.endereco ? contato.endereco + ', ' + contato.cidade + ', CEP ' + contato.cep + ', Brasil' : 'Router Consultoria e Informática, ' + contato.cidade);
const wa = (message: string) => 'https://wa.me/' + contato.whatsapp + '?text=' + encodeURIComponent(message);
type Item = { nome: string; categoria: string; sub?: string; icone: string; descricao: string; foto?: string; linha?: boolean };
// Catálogo editável pelo painel /admin (Supabase). O catalogo.json é o conteúdo de reserva (pré-renderização e falha de rede).
const SB_URL = 'https://gyscanzrworqlaxdgskv.supabase.co';
const SB_KEY = 'sb_publishable_-u2kmG5ED5nXriNI-DQbLw_zqxssR6w';
async function loadCatalog(): Promise<{ items: Item[]; cats: string[]; subs: Record<string, string[]> } | null> {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 6000);
  try {
    const h = { apikey: SB_KEY };
    const get = (u: string) => fetch(`${SB_URL}/rest/v1/${u}`, { headers: h, signal: ctrl.signal })
    // categorias com subcategoria (parent_id); se a coluna ainda não existir, usa a lista simples
    let c = await get('rt_categories?select=id,name,parent_id&order=sort.asc,name.asc')
    if (!c.ok) c = await get('rt_categories?select=id,name&order=sort.asc,name.asc')
    let p = await get('rt_products?select=name,icon,description,image_url,category_id,kind&active=eq.true&order=sort.asc,created_at.asc')
    if (!p.ok) p = await get('rt_products?select=name,icon,description,image_url,category_id&active=eq.true&order=sort.asc,created_at.asc')
    if (!p.ok || !c.ok) return null;
    const rows = await p.json(); const all: { id: string; name: string; parent_id?: string | null }[] = await c.json()
    const byId = new Map(all.map(x => [x.id, x]))
    const cats = all.filter(x => !x.parent_id).map(x => x.name)
    const items: Item[] = rows.map((r: any) => { const k = byId.get(r.category_id); const pai = k?.parent_id ? byId.get(k.parent_id) : null
      return { nome: r.name, categoria: pai ? pai.name : k?.name || 'Outros', sub: pai ? k!.name : undefined, icone: r.icon || 'computer', descricao: r.description || '', foto: r.image_url || undefined, linha: r.kind === 'linha' } });
    (items as any).subs = Object.fromEntries(all.filter(x => !x.parent_id).map(t => [t.name, all.filter(x => x.parent_id === t.id).map(x => x.name)]))
    return { items, cats, subs: (items as any).subs };
  } catch { return null; } finally { clearTimeout(t); }
}
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function Brand() {
  return <a className="brand" href="#home" aria-label="Router, início"><span className="mark"><img src="./router.png" alt=""/></span><span><b>ROUTER</b><small>CONSULTORIA & INFORMÁTICA</small></span></a>;
}

function Reveal({children, className=''}:{children:React.ReactNode; className?:string}) {
  const reduced = useReducedMotion();
  return <motion.div className={className} initial={false} whileInView={reduced ? undefined : {y:[13,0]}} viewport={{once:true,amount:.2}} transition={{duration:.65}}>{children}</motion.div>;
}

function Film({index}:{index:number}) {
  const ref=useRef<HTMLVideoElement>(null);
  const reduced=useReducedMotion();
  useEffect(() => {
    const video=ref.current;
    if(!video||reduced) return;
    const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting) video.play().catch(()=>{});else video.pause();});
    observer.observe(video);
    return ()=>{observer.disconnect();video.pause();};
  },[reduced]);
  return <div className={'film film-'+index} aria-hidden="true"><video ref={ref} src={videos[index]} muted playsInline loop preload="none"/></div>;
}

function Orbit(){
  const orbit = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const artwork = orbit.current;
    const hero = artwork?.closest('.hero');
    if (!artwork || !hero || reduced) return;

    const reset = () => {
      artwork.style.setProperty('--tilt-x', '0deg');
      artwork.style.setProperty('--tilt-y', '0deg');
    };
    const tilt = (event: Event) => {
      const pointer = event as PointerEvent;
      if (pointer.pointerType !== 'mouse') return;
      const bounds = hero.getBoundingClientRect();
      artwork.style.setProperty('--tilt-x', `${(0.5 - (pointer.clientY - bounds.top) / bounds.height) * 19}deg`);
      artwork.style.setProperty('--tilt-y', `${((pointer.clientX - bounds.left) / bounds.width - 0.5) * 24}deg`);
    };
    hero.addEventListener('pointermove', tilt, {passive:true});
    hero.addEventListener('pointerleave', reset);
    return () => {
      hero.removeEventListener('pointermove', tilt);
      hero.removeEventListener('pointerleave', reset);
      reset();
    };
  }, [reduced]);

  return <div ref={orbit} className="orbit-art" aria-hidden="true">
    <div className="orbit-ring ring-a"/><div className="orbit-ring ring-b"/><div className="orbit-ring ring-c"/>
    <div className="orbit-axis axis-x"/><div className="orbit-axis axis-y"/>
    <span className="orbit-node node-a"/><span className="orbit-node node-b"/><span className="orbit-node node-c"/>
    <div className="orbit-float">
      <div className="orbit-core"><img src="./router-esfera-luz-suave.png" alt="" fetchPriority="high"/></div>
    </div>
  </div>;
}

function SiteEffects(){
  const reduced=useReducedMotion();
  useEffect(()=>{
    const root=document.documentElement;
    let frame=0;
    const update=()=>{root.style.setProperty('--page-progress',String(window.scrollY/Math.max(1,root.scrollHeight-window.innerHeight)));document.querySelector('.top')?.classList.toggle('is-scrolled',window.scrollY>35);frame=0;};
    const scroll=()=>{if(!frame)frame=requestAnimationFrame(update);};
    window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('resize',scroll);update();
    const cards=Array.from(document.querySelectorAll<HTMLElement>('.service-grid>a,.product,.feature-grid article,.maintenance-list>div,.about-photo,.form'));
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}}),{threshold:.12});
    if(!reduced)cards.forEach((card,i)=>{card.classList.add('scroll-reveal');card.style.setProperty('--reveal-delay',`${i%4*65}ms`);observer.observe(card);});
    const point=(e:PointerEvent)=>{if(e.pointerType!=='mouse'||reduced)return;const card=(e.target as Element).closest<HTMLElement>('.feature-grid article,.service-grid>a,.product');if(!card)return;const r=card.getBoundingClientRect();card.style.setProperty('--pointer-x',`${e.clientX-r.left}px`);card.style.setProperty('--pointer-y',`${e.clientY-r.top}px`);};
    document.addEventListener('pointermove',point,{passive:true});
    return ()=>{window.removeEventListener('scroll',scroll);window.removeEventListener('resize',scroll);document.removeEventListener('pointermove',point);cancelAnimationFrame(frame);observer.disconnect();cards.forEach(c=>c.classList.remove('scroll-reveal'));};
  },[reduced]);
  return <div className="reading-progress" aria-hidden="true"/>;
}

export function App(){
  const [menu,setMenu]=useState(false);
  const [category,setCategory]=useState('Todas');
  const [query,setQuery]=useState('');
  const [subject,setSubject]=useState('Vendas');
  const [detail,setDetail]=useState('');
  const [name,setName]=useState('');
  const [copied,setCopied]=useState(false);
  const [prepared,setPrepared]=useState('');
  const [cart,setCart]=useState<Record<string,number>>({});
  const [cartReady,setCartReady]=useState(false);
  const [cartNote,setCartNote]=useState('');
  const [cartNotice,setCartNotice]=useState('');
  const [catalog,setCatalog]=useState<Item[]>(catalogo as Item[]);
  const [catOrder,setCatOrder]=useState<string[]>([]);
  const [subOrder,setSubOrder]=useState<Record<string,string[]>>({});
  const [sub,setSub]=useState('Todas');
  useEffect(()=>{loadCatalog().then(r=>{if(r&&r.items.length){setCatalog(r.items);setCatOrder(r.cats);setSubOrder(r.subs||{});}});},[]);
  useEffect(()=>{
    try {
      const saved=JSON.parse(localStorage.getItem('router-cart-v1')||'{}');
      if(saved && typeof saved==='object' && !Array.isArray(saved)) {
        setCart(Object.fromEntries(Object.entries(saved).filter(([k,v])=>typeof k==='string'&&Number.isInteger(v)&&(v as number)>0).map(([k,v])=>[k,Math.min(999,v as number)])));
      }
    } catch { /* O catálogo continua disponível se o armazenamento estiver bloqueado. */ }
    setCartReady(true);
  },[]);
  useEffect(()=>{if(cartReady)try{localStorage.setItem('router-cart-v1',JSON.stringify(cart));}catch{}},[cart,cartReady]);
  const cartItems=catalog.filter(item=>cart[item.nome]>0);
  const cartCount=cartItems.reduce((total,item)=>total+cart[item.nome],0);
  function quantity(product:string,amount:number){
    setCart(current=>{const next={...current};if(amount<=0)delete next[product];else next[product]=Math.min(999,amount);return next;});
  }
  function addProduct(product:string){
    setCart(current=>({...current,[product]:Math.min(999,(current[product]||0)+1)}));
    setCartNotice(product+' adicionado ao carrinho.');
  }
  const cartMessage='Olá, estava no site da Router e adicionei esses produtos no carrinho:\n\n'+cartItems.map(item=>'- '+cart[item.nome]+' x '+item.nome).join('\n')+(cartNote.trim()?'\n\nObservações: '+cartNote.trim():'')+'\n\nGostaria de consultar modelos, valores e disponibilidade.';
  const menuButton=useRef<HTMLButtonElement>(null);
  const usedCats=new Set(catalog.map(item=>item.categoria));
  const categories=['Todas',...[...catOrder.filter(c=>usedCats.has(c)),...[...usedCats].filter(c=>!catOrder.includes(c))]];
  const usedSubs=new Set(catalog.filter(i=>i.categoria===category&&i.sub).map(i=>i.sub as string));
  const subs=category==='Todas'?[]:[...(subOrder[category]||[]).filter(x=>usedSubs.has(x)),...[...usedSubs].filter(x=>!(subOrder[category]||[]).includes(x))];
  const q=normalize(query.trim());
  const match=(item:Item)=>(category==='Todas'||item.categoria===category)&&(sub==='Todas'||item.sub===sub)&&normalize(item.nome+' '+item.descricao+' '+item.categoria+' '+(item.sub||'')).includes(q);
  const produtosDa=(cat:string)=>catalog.filter(i=>!i.linha&&i.categoria===cat);
  const catsComLinha=new Set(catalog.filter(i=>i.linha).map(i=>i.categoria));
  // Vitrine: em "Todas" sem busca mostra as linhas (que abrem os produtos) e os produtos de categorias sem linha.
  // Com categoria escolhida ou busca, mostra os produtos; a linha só aparece se a categoria ainda não tem produtos.
  const items=(category==='Todas'&&!q)
    ? catalog.filter(i=>i.linha||!catsComLinha.has(i.categoria))
    : catalog.filter(i=>match(i)&&(!i.linha||produtosDa(i.categoria).filter(match).length===0||(!!q&&normalize(i.nome).includes(q))));
  function abrirLinha(item:Item){setCategory(item.categoria);setSub('Todas');setQuery('');requestAnimationFrame(()=>document.getElementById('vendas')?.scrollIntoView({behavior:'smooth',block:'start'}));}
  function request(area:string, text=''){
    setSubject(area);setDetail(text);setPrepared('');setCopied(false);
  }
  useEffect(()=>{
    if(!menu)return;
    const close=(event:KeyboardEvent)=>{if(event.key==='Escape'){setMenu(false);menuButton.current?.focus();}};
    window.addEventListener('keydown',close);
    return ()=>window.removeEventListener('keydown',close);
  },[menu]);
  return <>
    <SiteEffects/>
    <a className="skip" href="#conteudo">Pular para o conteúdo</a>
    <header className="top"><div className="wrap top-in"><Brand/><nav className="desktop-nav" aria-label="Navegação principal">{nav.slice(1,6).map(([id,label])=><a key={id} href={'#'+id}>{label}</a>)}</nav><div className="top-actions"><a className="cart-shortcut" href="#carrinho" aria-label={`Ver carrinho, ${cartCount} itens`}><ShoppingCart size={20}/><span>{cartCount}</span></a><a className="btn small" href="#contato">Fale com a Router <ArrowUpRight size={15}/></a><button ref={menuButton} className="menu-toggle" aria-controls="site-menu" aria-expanded={menu} aria-label={menu?'Fechar menu':'Abrir menu'} onClick={()=>setMenu(!menu)}>{menu?<X size={22}/>:<Menu size={22}/>}</button></div></div>
    {menu&&<nav id="site-menu" className="mobile-nav" aria-label="Menu do site">{nav.map(([id,label])=><a key={id} href={'#'+id} onClick={()=>setMenu(false)}>{label}<ChevronRight size={16}/></a>)}</nav>}</header>
    <main id="conteudo">
      <section id="home" className="hero hero-refined">
        <div className="dot-grid" aria-hidden="true"/>
        <div className="wrap hero-inner">
          <div className="hero-copy">
            <p className="hero-kicker"><span className="live-dot"/> PEDERNEIRAS, SP <span className="divider"/> DESDE 2007</p>
            <h1>Tecnologia para<br/><span className="gradient-text">o varejo.</span></h1>
            <p className="hero-description">Equipamentos, sistemas de gestão, servidores e redes. Tecnologia com suporte próximo para o pequeno varejo funcionar melhor.</p>
            <div className="actions">
              <a className="btn" href="#contato">Converse com a Router <ArrowUpRight size={17}/></a>
              <a className="btn ghost" href="#servicos">Conheça as soluções <ArrowDown size={16}/></a>
            </div>
          </div>
          <div className="hero-visual">
            <Orbit/>
            <a href="#quem-somos" className="anniversary"><span>2007–2027</span> Rumo aos 20 anos <ArrowDown size={13}/></a>
          </div>
        </div>
      </section>
      <div className="service-strip"><div className="wrap strip"><a href="#vendas"><ShoppingBag size={19}/> Vendas <ArrowUpRight size={15}/></a><a href="#automacao"><Network size={19}/> Automação comercial <ArrowUpRight size={15}/></a><a href="#manutencao"><Wrench size={19}/> Manutenção <ArrowUpRight size={15}/></a></div></div>
      <section className="about scene" id="quem-somos">
        <div className="wrap about-body">
          <Reveal>
            <p className="eyebrow">Quem somos</p>
            <h2>Seu negócio tem<br/>com quem contar.</h2>
            <p className="lede">Desde 2007, a Router ajuda o pequeno varejo a escolher equipamentos, implantar sistemas e servidores, estruturar redes e resolver problemas de informática no dia a dia.</p>
            <p>Trabalhamos com transparência e honestidade, da primeira orientação ao suporte técnico. Unimos equipamentos, sistemas e infraestrutura para simplificar a rotina da sua empresa, com atendimento próximo e soluções alinhadas à realidade de cada negócio.</p>
          </Reveal>
          <figure className="about-photo">
            <img src="./router-fachada.webp" alt="Fachada da Router Informática em Pederneiras, com loja e atendimento presencial" loading="lazy"/>
            <figcaption>Router Informática · Pederneiras, SP</figcaption>
          </figure>
        </div>
      </section>
      <section className="section services scene" id="servicos"><Film index={2}/><div className="wrap"><Reveal className="section-title"><p className="eyebrow">Soluções</p><h2>Da escolha do equipamento<br/>ao suporte diário.</h2></Reveal><div className="service-grid">
        <a href="#vendas"><ShoppingBag/><h3>Vendas</h3><p>Informática, eletrônicos e suprimentos para o seu negócio.</p><span>Ver catálogo <ArrowUpRight size={16}/></span></a>
        <a href="#automacao"><Network/><h3>Automação comercial</h3><p>Gestão, frente de caixa, food e emissão de documentos fiscais.</p><span>Conhecer sistemas <ArrowUpRight size={16}/></span></a>
        <a href="#manutencao"><Wrench/><h3>Manutenção</h3><p>Diagnóstico e suporte para PCs, notebooks, games e redes.</p><span>Conhecer o suporte <ArrowUpRight size={16}/></span></a>
      </div></div></section>
      <section className="section catalog" id="vendas"><div className="wrap"><Reveal className="split-title"><div><p className="eyebrow">Vendas</p><h2>Equipe o seu negócio.</h2></div><p>Escolha os itens, adicione ao carrinho e envie sua lista pelo WhatsApp. A Router confirma modelos, valores e disponibilidade com você.</p></Reveal>
      <div className="catalog-tools"><div className="filters" role="group" aria-label="Categorias">{categories.map(item=><button key={item} aria-pressed={item===category} onClick={()=>{setCategory(item);setSub('Todas');}}>{item}</button>)}</div>{subs.length>0&&<div className="filters subfilters" role="group" aria-label={'Subcategorias de '+category}>{['Todas',...subs].map(x=><button key={x} aria-pressed={x===sub} onClick={()=>setSub(x)}>{x==='Todas'?'Todos em '+category:x}</button>)}</div>}<label className="search"><Search size={17}/><input aria-label="Buscar no catálogo" placeholder="Buscar no catálogo" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
      <div className="product-grid">{items.map(item=>{const Icon=icons[item.icone as keyof typeof icons]||Laptop;return <article className="product" key={item.nome}><div className="product-art">{item.foto?<img src={item.foto} alt={item.nome} loading="lazy" decoding="async" style={{width:'100%',height:'100%',objectFit:'contain'}}/>:<Icon size={60} strokeWidth={1.15}/>}</div><div className="product-copy"><p className="eyebrow">{item.categoria}{item.sub?' · '+item.sub:''}</p><h3>{item.nome}</h3><p>{item.descricao}</p>{item.linha&&produtosDa(item.categoria).length>0?<button className="add-to-cart" onClick={()=>abrirLinha(item)}>Ver produtos ({produtosDa(item.categoria).length}) <ArrowRight size={16}/></button>:<button className="add-to-cart" onClick={()=>addProduct(item.nome)}><Plus size={16}/> Adicionar ao carrinho{cart[item.nome]>0&&<span>({cart[item.nome]})</span>}</button>}</div></article>;})}</div>
      {!items.length&&<div className="empty"><p>Nenhum produto encontrado.</p><button onClick={()=>{setCategory('Todas');setSub('Todas');setQuery('');}}>Limpar filtros</button></div>}
      <section id="carrinho" className="quote-cart" aria-labelledby="cart-title">
        <div className="cart-heading"><div><p className="eyebrow">SUA LISTA DE INTERESSE</p><h3 id="cart-title"><ShoppingCart size={24}/> Seu carrinho <span>({cartCount})</span></h3></div>{cartCount>0&&<button className="clear-cart" onClick={()=>{setCart({});setCartNotice('Carrinho esvaziado.');}}>Esvaziar carrinho</button>}</div>
        {cartItems.length===0?<p className="cart-empty">Seu carrinho está vazio. Adicione os itens do catálogo para solicitar um orçamento.</p>:<>
        <ul className="cart-list">{cartItems.map(item=><li key={item.nome}><div><strong>{item.nome}</strong><small>{item.categoria}</small></div><div className="cart-controls"><button aria-label={'Diminuir quantidade de '+item.nome} onClick={()=>quantity(item.nome,cart[item.nome]-1)}><Minus size={16}/></button><label><span className="sr-only">{'Quantidade de '+item.nome}</span><input type="number" min="1" max="999" value={cart[item.nome]} onChange={e=>{const value=Number(e.target.value);if(Number.isInteger(value)&&value>=1)quantity(item.nome,value);}}/></label><button aria-label={'Aumentar quantidade de '+item.nome} disabled={cart[item.nome]>=999} onClick={()=>quantity(item.nome,cart[item.nome]+1)}><Plus size={16}/></button><button className="cart-remove" aria-label={'Remover '+item.nome} onClick={()=>quantity(item.nome,0)}><Trash2 size={18}/></button></div></li>)}</ul>
        <label className="cart-note">Observações (opcional)<textarea rows={3} maxLength={1000} value={cartNote} onChange={e=>setCartNote(e.target.value)} placeholder="Informe modelos, especificações ou outras necessidades."/></label>
        <div className="cart-checkout"><p>Sem pagamento pelo site. Valores e disponibilidade serão confirmados pela equipe no WhatsApp.</p><a className="btn" href={wa(cartMessage)} target="_blank" rel="noopener noreferrer">Enviar carrinho pelo WhatsApp <ArrowUpRight size={18}/></a></div>
        </>}
      </section><p className="cart-status" role="status" aria-live="polite">{cartNotice}{cartCount>0&&<> <a href="#carrinho">Ver carrinho ({cartCount})</a></>}</p></div></section>
      <section className="section automation scene" id="automacao"><Film index={3}/><div className="wrap"><Reveal className="split-title"><div><p className="eyebrow">Automação comercial</p><h2>Sistemas para<br/>vender e gerir.</h2></div><p>Da implantação ao treinamento, ajudamos sua equipe a usar o sistema que faz sentido para sua operação.</p></Reveal><div className="feature-grid">
      {[
        ['Vendas e frente de caixa','Organize o atendimento no balcão, os pedidos e o registro das vendas, com movimentação de estoque e caixa.',ScanLine],
        ['Estoque e compras','Acompanhe produtos, entradas e saídas e organize as compras para a reposição de mercadorias.',ShoppingBag],
        ['Gestão financeira','Controle contas a pagar e receber e acompanhe as informações financeiras da operação.',Monitor],
        ['Documentos fiscais','Emissão de NF-e e NFC-e, com apoio na configuração e alinhamento com a contabilidade.',Printer],
        ['Mesas, comandas e delivery','Recursos para organizar consumo, pedidos, atendimento e entregas em negócios de alimentação.',Clipboard],
        ['Ordens de serviço e agenda','Organize orçamentos, atendimentos, equipes e o histórico dos serviços prestados.',Wrench],
        ['Clientes e relacionamento','Mantenha cadastros e históricos e consulte opções de promoções, fidelidade e comunicação com clientes.',Phone],
        ['Relatórios e indicadores','Acompanhe vendas, estoque e resultados para entender a rotina e apoiar suas decisões.',Cpu],
      ].map(([title,copy,Icon])=>{const Feature=Icon as typeof Monitor;return <article key={String(title)}><Feature size={23}/><h3>{String(title)}</h3><p>{String(copy)}</p></article>;})}</div>
      <p className="systems-note">A Router ajuda a escolher, implantar e usar a solução adequada ao seu negócio. Os recursos e integrações variam conforme o sistema e os módulos contratados.</p>
      <div className="system-segments"><span>Varejo</span><span>Alimentação</span><span>Prestação de serviços</span></div>
      <a className="btn" href="#contato" onClick={()=>request('Automação comercial')}>Conversar sobre automação <ArrowUpRight size={16}/></a></div></section>
      <section className="section maintenance" id="manutencao"><div className="wrap maintenance-grid"><Reveal><p className="eyebrow">Manutenção</p><h2>Seu equipamento<br/>de volta à rotina.</h2><p className="lede">Conte o que está acontecendo com seu equipamento. A Router orienta sobre o diagnóstico e os próximos passos.</p><a className="btn" href="#contato" onClick={()=>request('Manutenção')}>Solicitar atendimento <ArrowUpRight size={17}/></a></Reveal><div className="maintenance-list">{[['PCs e notebooks','Diagnóstico, manutenção e atualização de hardware.',Laptop],['Games','Avaliação de problemas em equipamentos de jogos.',Cpu],['Servidores e redes','Implantação e configuração de servidores, equipamentos e redes para sua empresa.',Wifi]].map(([title,copy,Icon])=>{const Device=Icon as typeof Laptop;return <div key={String(title)}><Device size={25}/><div><h3>{String(title)}</h3><p>{String(copy)}</p></div></div>;})}</div></div></section>
      <section className="section contact-zone scene" id="contato"><Film index={4}/><div className="wrap contact-grid"><div><p className="eyebrow">Contato</p><h2>Como podemos<br/>ajudar?</h2><p className="lede">Conte o que o seu negócio precisa e fale com a equipe da Router.</p><a className="contact-link" href={tel}><Phone size={17}/>{contato.telefoneExibicao}<ArrowUpRight size={16}/></a>
      <div id="localizacao" className="location"><p className="eyebrow">Localização</p><h3><MapPin size={19}/> {contato.cidade}</h3>{contato.endereco?<address>{contato.endereco}<br/>{contato.cidade}<br/>CEP: {contato.cep}</address>:<p>Confirme o endereço de atendimento com a equipe antes da visita.</p>}<a href={mapUrl} target="_blank" rel="noopener noreferrer">Buscar no Google Maps <ArrowUpRight size={15}/></a></div></div>
      <form className="form" onSubmit={e=>{e.preventDefault();const message='Olá, Router! Meu nome é '+name.trim()+'. Preciso de ajuda com '+subject.toLowerCase()+'.\n\n'+detail.trim();setPrepared(message);setCopied(false);}}>
        <h3>Prepare sua solicitação</h3>
        <label>Seu nome<input required value={name} onChange={e=>{setName(e.target.value);setPrepared('');}} maxLength={100} placeholder="Como podemos chamar você?"/></label>
        <label>Assunto<select value={subject} onChange={e=>{setSubject(e.target.value);setPrepared('');}}>{['Vendas','Automação comercial','Manutenção','Outro assunto'].map(s=><option key={s}>{s}</option>)}</select></label>
        <label>O que você precisa?<textarea required rows={4} value={detail} onChange={e=>{setDetail(e.target.value);setPrepared('');}} maxLength={900} placeholder="Descreva o produto, o serviço ou a situação."/></label>
        <button className="btn" type="submit">Preparar solicitação <ArrowRight size={17}/></button>
        {prepared&&<div className="prepared" aria-live="polite"><p>Sua mensagem está pronta.</p><textarea aria-label="Mensagem preparada" readOnly rows={4} value={prepared}/>{contato.whatsapp?<a className="btn" href={wa(prepared)} target="_blank" rel="noopener noreferrer">Abrir WhatsApp <ArrowUpRight size={16}/></a>:<button type="button" className="btn ghost" onClick={async()=>{try{await navigator.clipboard.writeText(prepared);setCopied(true);}catch{setCopied(false);}}}>{copied?<Check size={16}/>:<Clipboard size={16}/>} {copied?'Mensagem copiada':'Copiar mensagem'}</button>}</div>}
      </form></div></section>
    </main>
    <footer className="router-footer"><div className="wrap footer"><Brand/><p>Desde 2007, tecnologia e atendimento<br/>para o seu negócio seguir em frente.</p><a className="footer-top" href="#home">Voltar ao topo <ArrowUpRight size={16}/></a></div><div className="wrap footer-credits"><p>Router Consultoria & Informática © 2026 - Todos os direitos reservados.</p><p className="credit-line">Desenvolvido com <svg className="credit-heart" viewBox="0 0 24 24" role="img" aria-label="amor"><path fill="currentColor" d="M12 21S3 15.3 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6.3-9 12-9 12Z"/></svg> por: <a href="https://www.nyltech.com.br" target="_blank" rel="noopener noreferrer">Nyltech Dev.</a></p><small>Especialistas em criação de sites e tráfego pago. :)</small></div></footer>
  </>;
}

if (typeof document !== 'undefined') {
  const root = document.getElementById('root')!;
  if (root.hasChildNodes()) hydrateRoot(root, <App/>);
  else createRoot(root).render(<App/>);
}

