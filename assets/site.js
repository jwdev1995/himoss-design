document.documentElement.classList.add('js');

// sticky header
const hd=document.getElementById('hd');
const onScroll=()=>hd.classList.toggle('is-stuck',scrollY>30);
addEventListener('scroll',onScroll,{passive:true});onScroll();

// mobile nav
const burger=document.getElementById('burger'),mnav=document.getElementById('mnav');
const setNav=o=>{mnav.classList.toggle('open',o);mnav.setAttribute('aria-hidden',!o);burger.setAttribute('aria-expanded',o);burger.setAttribute('aria-label',o?'메뉴 닫기':'메뉴 열기');document.body.style.overflow=o?'hidden':''};
burger.addEventListener('click',()=>setNav(!mnav.classList.contains('open')));
mnav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setNav(false)));
addEventListener('keydown',e=>{if(e.key==='Escape')setNav(false)});

// reveal
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12,rootMargin:'0px 0px -6% 0px'});
document.querySelectorAll('.rv').forEach(el=>io.observe(el));

// product filter
const tabs=document.querySelectorAll('.tabs button'),cards=document.querySelectorAll('#grid .card');
tabs.forEach(t=>t.addEventListener('click',()=>{
  tabs.forEach(x=>x.setAttribute('aria-pressed',x===t));
  const f=t.dataset.f;
  cards.forEach(c=>{c.classList.toggle('hide',f!=='all'&&c.dataset.c!==f);c.classList.add('in')});
}));

/* ───────── sub pages ───────── */
const O='https://himoss.co.kr';
const won=n=>n.toLocaleString('ko-KR');
const qs=new URLSearchParams(location.search);
const CATS={1:'DIY 원예키트/화병',2:'이끼/식물',3:'미니어처/도구',4:'기업전용'};
const P=(id,cat,tag,name,price,img,x={})=>({id,cat,tag,name,price,img:`${O}/uploaded/shop_good/${id}/${img}.jpg`,...x});
const PRODUCTS=[
  P(20,1,'DIY KIT',"테라리움 DIY 키트 — 시리즈 ‘소담’",28000,'0c97a1276bbeaa83783bf2fff77c0e100',{list:90000,best:1,dcat:5,
    more:['c911eb2c016e12d1289b9150756ce67f1','6dacc9838aaf6005ff4ed643ce24c8632','1f05d0e1253c51ece889d8f3bfbef43a3','f747c19e565c12206296ecadff5215c74'],
    opts:[['소담 Type A',0],['소담 Type B',6000],['소담 Type C',23000],['소담 Type D',42000]],
    desc:['5ada8fb5f2048fe1bb048be86b59785f9ef47d89','335462bc0fb1e306cde5629326dc195de73f32ca','2288615890739859fe0bd8594ef72ff79d812846','8e8f4b18df991373da9d49eadca20a96edea8893','c0b604f46e16de91e14afc194ddfda4577ed15e2','d71fd7c5a09681215d9538bbf3275cbfbcbfa205','a699029e7ee7a068f4130fe9b266ecfc52cb06fb','e639dc47310b96f36e48e6243a505fff9a25e99d','5ead7ce99711e29ed0c85b14172c5ca333e5ebd1','135d9b810282e475c4d2c033f01e1f9ac255c597','844fa89e706bea43cd48e32a5912c520dacc6036','2434c473072a9b4e19ad4096114a07519882d633','1afed76e2cf5945039e051cc042cdbe3ebaa632e','3e531685b5fd744297e57016cbca3b815470b64f','f3aa3b398e3b2170f0501028ffebea7588cb0f56','e457a3438fb57dd12fe4e3d466e94eaa5391405a','0d7c9ac3a6c5db918871f0038b4011c39bbf7d72']}),
  P(15,1,'DIY KIT',"테라리움 DIY 키트 ‘사철’",35000,'e194917c3ca4148d907c5667816e22650',{best:1,dcat:5}),
  P(13,1,'DIY KIT',"테라리움 DIY 키트 — 시리즈 ‘소원’",14000,'cd17d6453a16cec1dc6de4289ec1f7de0',{best:1,dcat:5}),
  P(16,2,'MOSS','[Hi, Moss] 큰꽃송이이끼',4500,'4c46895ee201c8d1df7be4e216910d350',{best:1,dcat:12}),
  P(14,2,'PLANT','[Hi, Moss] 피커스 푸밀라 미니마',1800,'1ca61b91ef8bb8fd60cf7bf30f2c770c0',{best:1,dcat:13}),
  P(58,2,'MOSS','[Hi, Moss] 스패그넘모스 물이끼',9800,'3e695ef7e377e6269243f7fb303113ed0'),
  P(57,2,'MOSS','[Hi, Moss] 넓은잎윤이끼',7200,'3ac65e4fb9bd5cf4951e23ccb11538830'),
  P(56,2,'MOSS','[Hi, Moss] 비단이끼',7900,'93b7fb81b08c097e6c8ff897f8eca9b80'),
  P(17,2,'MOSS','[Hi, Moss] 들덩굴초롱이끼',7000,'f79530368437a45a6eb9907c8892418b0',{best:1,dcat:12}),
  P(62,3,'MINIATURE','농사짓는 토끼 친구들 시리즈',1000,'22a51f80c57dce86808b9467fb7894e20'),
  P(61,3,'MINIATURE','통나무 위 동물 친구들 시리즈',1500,'276140f1c7e8c51b6621fe71f001baf00'),
  P(60,4,'WHOLESALE','[도매] 큰꽃송이이끼 / 기본 수량 100촉 / 3,500원',350000,'a137464336eb48b73867f3d251dd1c530'),
  P(59,4,'WHOLESALE','[도매] 비단이끼(판이끼) / 기본 수량 5판 / 79,000원',395000,'f7a2e4faf908380548e1afb9c5dc2b620'),
  P(23,4,'WHOLESALE','[도매] HG01-A / 72개 / 7,600원',601920,'c353c688c206636d1ccd4b71ee431b880'),
  P(24,4,'WHOLESALE','[도매] HG01-B / 36개 / 9,000원',356400,'f71ecb3d26ad86ffe25f169a7b34bd880'),
  P(25,4,'WHOLESALE','[도매] HG01-C / 24개 / 11,000원',290400,'e8b19adf638090942842faa9fb4fb43c0'),
  P(26,4,'WHOLESALE','[도매] HG01-D / 36개 / 8,500원',336600,'5f1462db8d8f0a75c35fbdf5f5805bea0'),
  P(27,4,'WHOLESALE','[도매] HG01-E / 24개 / 9,800원',258720,'831abef2a738f8b196147e783e2e61360'),
  P(28,4,'WHOLESALE','[도매] HG02-A / 48개 / 6,300원',332640,'0e5f64c1c5ab225858faa42d40f06b170'),
];
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const pct=p=>p.list?Math.round((1-p.price/p.list)*100):0;
const cardHTML=p=>`<article class="card"><a class="thumb" href="product.html?id=${p.id}"><img src="${p.img}" alt="${esc(p.name)}" loading="lazy"><span class="badge">${p.best?'<i>BEST</i>':''}${p.list?`<i class="sale">${pct(p)}% OFF</i>`:''}</span><span class="quick" aria-hidden="true"><svg><use href="#bag"/></svg></span></a><div class="info"><div><span class="cat">${p.tag}</span><h3>${esc(p.name)}</h3></div><div class="price">${p.list?`<span class="pct">${pct(p)}%</span>`:''}${won(p.price)}<small>원</small>${p.list?`<del>${won(p.list)}원</del>`:''}</div></div></article>`;
const toast=m=>{let t=document.querySelector('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.append(t)}t.textContent=m;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('on'),2600)};

// shop list
const shopGrid=document.getElementById('shopGrid');
if(shopGrid){
  let cat=+qs.get('cat')||0,kw='',sort='rec';
  const draw=()=>{
    let L=PRODUCTS.filter(p=>(!cat||p.cat===cat)&&p.name.toLowerCase().includes(kw));
    if(sort==='low')L=[...L].sort((a,b)=>a.price-b.price);
    if(sort==='high')L=[...L].sort((a,b)=>b.price-a.price);
    shopGrid.innerHTML=L.length?L.map(cardHTML).join(''):'<p class="empty"><svg><use href="#leaf"/></svg>조건에 맞는 제품이 없습니다.</p>';
    document.getElementById('shopCount').textContent=L.length;
    document.getElementById('shopCat').textContent=cat?CATS[cat]:'전체 제품';
    document.querySelectorAll('#shopTabs button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.cat===cat));
    document.getElementById('wholesale').hidden=cat!==4;
  };
  document.querySelectorAll('#shopTabs button').forEach(b=>b.addEventListener('click',()=>{cat=+b.dataset.cat;history.replaceState(null,'',cat?'?cat='+cat:location.pathname);draw()}));
  document.getElementById('shopKw').addEventListener('input',e=>{kw=e.target.value.trim().toLowerCase();draw()});
  document.getElementById('shopSort').addEventListener('change',e=>{sort=e.target.value;draw()});
  draw();
}

// product detail
const pd=document.getElementById('pd');
if(pd){
  const p=PRODUCTS.find(x=>x.id===+qs.get('id'))||PRODUCTS[0];
  const imgs=[p.img,...(p.more||[]).map(h=>`${O}/uploaded/shop_good/${p.id}/${h}.jpg`)];
  const origin=`${O}/shop.php?goPage=GoodDetail&cat_no=${p.dcat||p.cat}&idx=${p.id}`;
  document.title=document.title.replace(/^Product/,p.name);
  document.getElementById('pdCrumb').innerHTML=`<a href="shop.html?cat=${p.cat}">${CATS[p.cat]}</a>`;
  pd.innerHTML=`<div><div class="pd-main"><img id="pdImg" src="${imgs[0]}" alt="${esc(p.name)}"></div>${imgs.length>1?`<div class="pd-thumbs">${imgs.map((s,i)=>`<button aria-pressed="${!i}" aria-label="이미지 ${i+1}" data-s="${s}"><img src="${s}" alt=""></button>`).join('')}</div>`:''}</div>
  <div class="pd-info"><span class="cat">${p.tag}${p.best?' · BEST':''}</span><h1>${esc(p.name)}</h1>
  <div class="pd-price">${p.list?`<span class="pct">${pct(p)}%</span>`:''}<span>${won(p.price)}<small>원</small></span>${p.list?`<del>${won(p.list)}원</del>`:''}</div>
  <dl class="dl"><dt>배송비</dt><dd>1,000,000원 이상 구매 시 무료 · 기준 미달 시 상품별 배송비 적용</dd><dt>발송기간</dt><dd>주문, 결제 후 1~3일</dd></dl>
  <div class="opt">${p.opts?`<label for="pdOpt">옵션 선택</label><select class="sel" id="pdOpt">${p.opts.map(([n,a],i)=>`<option value="${a}">${n}${a?` (+${won(a)}원)`:''}</option>`).join('')}</select>`:''}
  <label>수량</label><div class="qty"><button type="button" id="qm" aria-label="수량 줄이기">−</button><output id="qv">1</output><button type="button" id="qp" aria-label="수량 늘리기">+</button></div></div>
  <div class="total"><span>총 상품금액</span><b><span id="pdTotal"></span><small>원</small></b></div>
  <div class="buy"><button type="button" class="btn ghost" id="pdCart">장바구니 담기</button><a class="btn solid" href="${origin}" target="_blank" rel="noopener">바로 구매하기 <svg><use href="#arr"/></svg></a></div>
  <p class="note">시안 화면입니다. 실제 구매는 현재 운영 중인 쇼핑몰 페이지로 연결됩니다.</p></div>`;
  let q=1;const tot=()=>{document.getElementById('qv').textContent=q;document.getElementById('pdTotal').textContent=won((p.price+(+(document.getElementById('pdOpt')||{}).value||0))*q)};
  document.getElementById('qm').onclick=()=>{q=Math.max(1,q-1);tot()};
  document.getElementById('qp').onclick=()=>{q++;tot()};
  document.getElementById('pdOpt')?.addEventListener('change',tot);
  document.getElementById('pdCart').onclick=()=>toast('시안 화면이라 장바구니에는 담기지 않습니다.');
  pd.querySelectorAll('.pd-thumbs button').forEach(b=>b.onclick=()=>{document.getElementById('pdImg').src=b.dataset.s;pd.querySelectorAll('.pd-thumbs button').forEach(x=>x.setAttribute('aria-pressed',x===b))});
  tot();
  document.getElementById('pdDesc').innerHTML=p.desc?p.desc.map(h=>`<img src="${O}/uploaded/webedit/2601/${h}.jpg" alt="${esc(p.name)} 상품설명" loading="lazy">`).join(''):`<img src="${p.img}" alt="${esc(p.name)}" style="border-radius:24px"><p class="note" style="text-align:center">상세 설명은 <a href="${origin}" target="_blank" rel="noopener" style="text-decoration:underline">현재 쇼핑몰 페이지</a>에서 확인할 수 있습니다.</p>`;
  const rel=PRODUCTS.filter(x=>x.cat===p.cat&&x.id!==p.id).slice(0,4);
  document.getElementById('pdRel').innerHTML=rel.map(cardHTML).join('');
  const tb=document.querySelectorAll('.tabsbar button');
  tb.forEach(b=>b.onclick=()=>{tb.forEach(x=>x.setAttribute('aria-selected',x===b));document.querySelectorAll('.tabpane').forEach(pn=>pn.hidden=pn.id!==b.dataset.t)});
}

// studio calendar
const cal=document.getElementById('cal');
if(cal){
  const now=new Date();let y=now.getFullYear(),m=now.getMonth();
  const draw=()=>{
    document.getElementById('calTitle').textContent=`${y}. ${String(m+1).padStart(2,'0')}`;
    const first=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate(),prev=new Date(y,m,0).getDate();
    let h='일월화수목금토'.split('').map(d=>`<div class="dow">${d}</div>`).join('');
    const cells=Math.ceil((first+days)/7)*7;
    for(let i=0;i<cells;i++){const d=i-first+1,out=d<1||d>days,n=d<1?prev+d:d>days?d-days:d;
      const today=!out&&y===now.getFullYear()&&m===now.getMonth()&&d===now.getDate();
      h+=`<div class="d${out?' out':''}${i%7===0?' sun':''}${today?' today':''}">${n}</div>`}
    cal.innerHTML=h};
  document.getElementById('calPrev').onclick=()=>{if(--m<0){m=11;y--}draw()};
  document.getElementById('calNext').onclick=()=>{if(++m>11){m=0;y++}draw()};
  draw();
}

// contact form (mock)
document.getElementById('inq')?.addEventListener('submit',e=>{e.preventDefault();toast('시안 화면이라 실제로 전송되지는 않습니다.')});
document.querySelectorAll('[data-mock]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();toast(a.dataset.mock)}));
