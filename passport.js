'use strict';
const find = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const sources = ['wechat','qr','red','direct','qa'];
const source = sources.includes(params.get('utm_source')) ? params.get('utm_source') : 'direct';
const previews = {
  A:'版本 A。一口茶香，片刻享受。探索茶饮的香气与口感，发现属于你的茶饮风味。',
  B:'版本 B。每一口茶，都喝得明白。探索茶饮的茶底与成分，发现属于你的茶饮风味。'
};
const menu = window.TEA_CATALOG;
const sensory = window.TEA_SENSORY;
const productFilms = {
  'tea-17': {
    title:'《问山》· 伯牙绝弦花香款',
    src:'https://file.digitaling.com/eImg/uvideos/2025/1121/1763709386884617.mp4',
    poster:'https://file.digitaling.com/eImg/cover/20251121/20251121151625_76236.jpg',
    source:'https://www.digitaling.com/projects/356698.html'
  },
  'tea-259': {
    title:'桂馥兰香 · 茶底焕新',
    src:'https://svideo.vjshi.com/2026-04-15/3980c8fde8e5487c85aac8d26437794a/146683-vjshi-hd.mp4',
    source:'https://www.vjshi.com/cases/detail/146683'
  },
  'tea-217': {
    title:'《万里木兰》· 新品概念片',
    src:'https://file.digitaling.com/eImg/uvideos/2024/0613/1718265251466290.mp4',
    poster:'https://file.digitaling.com/eImg/cover/20240613/20240613155415_19807.jpg',
    source:'https://www.digitaling.com/projects/303848.html'
  },
  'tea-215': {
    title:'醒时春山 · 一叶龙井，万山春醒',
    src:'https://file.digitaling.com/eImg/uvideos/2026/0409/1775724227675317.mp4',
    poster:'https://file.digitaling.com/eImg/cover/20260409/20260409164343_53494.png',
    source:'https://www.digitaling.com/projects/364923.html'
  },
  'tea-228': {
    title:'乾隆一号 · 新品宣传片',
    src:'https://svideo.vjshi.com/2026-08-31/77dd6db175b84f719b0508bc57402427/248090-vjshi-hd.mp4',
    source:'https://www.vjshi.com/cases/detail/248090'
  },
  'tea-260': {
    title:'一抹山月 · 茶可清心',
    src:'https://svideo.vjshi.com/2026-04-15/b3430b4e30f34374a0a79a1e0ae937ef/146676-vjshi-hd.mp4',
    source:'https://www.vjshi.com/cases/detail/146676'
  },
  'tea-308': {
    title:'青沫观音 · 兰香漫山',
    src:'https://svideo.vjshi.com/2026-11-05/526cd56b8b064fb095f1227d41ada90d/280691-vjshi-hd.mp4',
    source:'https://www.vjshi.com/cases/detail/280691'
  }
};
const productVideo = find('product-video');
const productFilmToggle = find('product-film-toggle');
const screens = ['choices','cover','finish','creative','catalog','detail'];
const focusFor = {choices:'choice-title',cover:'cover-title',finish:'finish-title',creative:'start',catalog:'catalog-heading',detail:'product-name'};
const stages = [find('welcome'),find('join'),find('start')];
const productFinishButtons = ['catalog-finish','detail-finish'].map(find).filter(Boolean);
let study = false;
let live = false;
let identity = '';
let variant = '';
let product = null;
let category = '';
let pending = false;
let lastTile = null;
const once = new Set();
let qaEvents = [];
try {
  const stored = JSON.parse(sessionStorage.getItem('tea-qa-log') || '[]');
  if (Array.isArray(stored)) qaEvents = stored;
} catch { /* Demo still works when storage is unavailable. */ }

function saveDemoEvents() {
  try { sessionStorage.setItem('tea-qa-log',JSON.stringify(qaEvents)); } catch { /* In-memory export remains available. */ }
}
function notice(message) {
  find('status').textContent = message;
  find('status').hidden = !message;
}
function show(target, focus = true) {
  for (const id of screens) find(id).hidden = id !== target;
  if (target !== 'detail') clearProductFilm();
  const film = find('sensory-film');
  if (target === 'catalog' && variant === 'A') {
    if (!film.getAttribute('src')) {
      film.poster = film.dataset.poster;
      film.src = film.dataset.src;
    }
    film.muted = true;
    film.play().catch(() => {});
  } else if (!film.paused) {
    film.pause();
  }
  if (target === 'cover') {
    find('welcome').hidden = false;
    find('consent').hidden = true;
  }
  window.scrollTo(0,0);
  if (focus) find(focusFor[target]).focus({preventScroll:true});
}
async function submit(path, data) {
  return fetch('./api/'+path, {
    method:'POST', headers:{'Content-Type':'application/json'},
    credentials:'same-origin', body:JSON.stringify(data), keepalive:true
  });
}
async function track(event, item = '', value = '') {
  if (!identity || once.has(event)) return true;
  if (live) {
    try {
      const response = await submit('event',{pid:identity,event,product:item,value});
      if (!response.ok) throw new Error('not recorded');
    } catch {
      notice('本次互动尚未确认记录，请重试。');
      return false;
    }
  } else {
    qaEvents.push({dataset:'QA_ONLY',pid:identity,variant,source,event,product:item,value,time_utc:new Date().toISOString()});
    saveDemoEvents();
  }
  once.add(event);
  return true;
}
async function guarded(action) {
  if (pending) return;
  pending = true;
  for (const button of stages) button.disabled = true;
  try { await action(); }
  finally {
    pending = false;
    for (const button of stages) button.disabled = false;
  }
}
async function revealVariant() {
  const image = find('variant-photo');
  image.src = 'images/version-'+variant.toLowerCase()+'.png';
  image.alt = previews[variant];
  show('creative',false);
  try { await image.decode(); } catch {
    notice('探索卡片图片加载失败，请返回封面后重试。');
    return;
  }
  await track('message_view');
}
function newDemoId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
}
function enterCatalog() {
  const isSensory = variant === 'A';
  find('catalog').dataset.experience = isSensory ? 'sensory' : 'information';
  find('sensory-hero').hidden = !isSensory;
  find('catalog-source').hidden = isSensory;
  find('catalog-heading').textContent = isSensory ? '选一杯喜欢的风味' : '选一杯，看看里面有什么';
  find('catalog-kicker').textContent = isSensory ? 'EXPLORE THE FLAVOUR' : 'CHAGEE TEA COLLECTION';
  find('catalog-intro').textContent = isSensory ? '看看杯里的香气与口感，选一款开始。' : '选择一款茶饮，查看产品资料。';
  find('catalog-search').placeholder = isSensory ? '搜索茶饮名称或风味' : '输入产品名称';
  category = '';
  find('catalog-search').value = '';
  renderCatalog();
  find('catalog-back').textContent = live ? '‹ 返回探索卡片' : '‹ 返回 A/B 选择';
  for (const button of productFinishButtons) button.hidden = live;
  show('catalog');
}
async function chooseVersion(selected) {
  await guarded(async () => {
    identity = newDemoId();
    live = false;
    variant = selected;
    once.clear();
    find('feedback').reset();
    find('feedback').hidden = false;
    find('thanks').hidden = true;
    notice('');
    await track('message_view');
    await track('cta_click');
    enterCatalog();
  });
}
async function setup() {
  if (params.get('mode') === 'qa' && ['A','B'].includes(params.get('variant'))) {
    await chooseVersion(params.get('variant'));
    return;
  }
  if (params.get('mode') !== 'study' || location.protocol === 'file:') return;
  show('cover',false);
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),4000);
  find('welcome').disabled = true;
  try {
    const response = await fetch('./api/config',{signal:controller.signal});
    if (response.ok) {
      const config = await response.json();
      study = Boolean(config.study || config.qa);
      if (study) find('export').hidden = true;
      if (config.qa) notice('技术验证环境，记录不计入活动结果。');
    }
  } catch { /* Show the self-selecting homepage if study mode is unavailable. */ }
  finally {
    clearTimeout(timeout);
    find('welcome').disabled = false;
    if (!study) {
      notice('课堂采集模式尚未开启，可点「开始探索」浏览。');
    }
  }
}
for (const option of document.querySelectorAll('[data-variant]')) {
  option.onclick = () => chooseVersion(option.dataset.variant);
}
find('welcome').onclick = () => {
  if (!study) show('choices');
  else if (variant && live) show('creative');
  else {
    find('welcome').hidden = true;
    find('consent').hidden = false;
    find('join').focus();
  }
};
find('join').onclick = async () => {
  await guarded(async () => {
    try {
      const result = await submit('enrol',{source});
      if (result.status === 409) {
        notice('本轮研究名额已满，仍可选择「仅浏览」。');
        return;
      }
      if (!result.ok) throw new Error('not joined');
      ({pid:identity,variant} = await result.json());
      live = true;
      notice('');
      await revealVariant();
    } catch {
      notice('暂时无法加入课堂试点，请重试或选择「仅浏览」。');
    }
  });
  if (variant) find('start').focus({preventScroll:true});
};
find('browse').onclick = async () => {
  study = false;
  show('choices');
};
find('start').onclick = async () => {
  await guarded(async () => {
    if (!await track('message_view') || !await track('cta_click')) return;
    enterCatalog();
  });
};
const nameSearch = value => value.toLocaleLowerCase().replace(/[·\s]/g,'');
function renderFilters() {
  const filters = [{name:'全部',value:''},...menu.categories.map(name=>({name,value:name}))];
  find('category-tabs').replaceChildren(...filters.map(({name,value}) => {
    const item = document.createElement('button');
    item.type = 'button';
    item.textContent = name;
    item.setAttribute('aria-pressed',String(category === value));
    item.onclick = () => {
      category = value;
      for (const sibling of find('category-tabs').children) sibling.setAttribute('aria-pressed',String(sibling === item));
      renderCatalog();
    };
    return item;
  }));
}
function sensoryPhoto(item, loading, alt) {
  const [width,height,left,right] = sensory[item.id].frame;
  const crop = right-left;
  const stage = document.createElement('div');
  stage.className = 'sensory-stage';
  const cropWindow = document.createElement('span');
  cropWindow.className = 'sensory-crop';
  cropWindow.style.setProperty('--cup-ratio',crop / height);
  const image = new Image(width,height);
  image.src = item.image;
  image.loading = loading;
  image.alt = alt;
  image.style.width = (100 * width / crop)+'%';
  image.style.left = (-100 * left / crop)+'%';
  cropWindow.append(image);
  stage.append(cropWindow);
  return stage;
}
function renderCatalog() {
  const isSensory = variant === 'A';
  const q = nameSearch(find('catalog-search').value.trim());
  const results = menu.products.filter(item => (!category || item.category === category)
    && nameSearch(item.name+' '+item.english+(isSensory ? ' '+sensory[item.id].aroma+' '+sensory[item.id].mouth : '')).includes(q));
  if (isSensory) {
    results.sort((first, second) => Number(Object.hasOwn(productFilms, second.id)) - Number(Object.hasOwn(productFilms, first.id)));
  }
  find('result-count').textContent = results.length+' 款茶饮';
  find('no-results').hidden = results.length !== 0;
  find('category-tabs').querySelectorAll('button').forEach(button =>
    button.setAttribute('aria-pressed',String((button.textContent === '全部' ? '' : button.textContent) === category)));
  const tiles = results.map((item,i) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'product-tile';
    const loading = i < 6 ? 'eager' : 'lazy';
    const name = document.createElement('span');
    name.textContent = item.name;
    if (isSensory) {
      name.className = 'sensory-tile-name';
      const description = document.createElement('span');
      description.className = 'sensory-tile-note';
      description.textContent = sensory[item.id].aroma+' · '+sensory[item.id].mouth;
      button.append(sensoryPhoto(item,loading,''),name,description);
    } else {
      const media = document.createElement('span');
      media.className = 'product-tile-media';
      const image = new Image(320,320);
      image.src = item.image;
      image.loading = loading;
      image.alt = '';
      media.append(image);
      button.append(media,name);
    }
    button.onclick = () => openDetail(item,button);
    li.append(button);
    return li;
  });
  find('product-list').replaceChildren(...tiles);
}
function renderFacts(item) {
  const panel = find('details-data');
  panel.replaceChildren();
  if (item.spec) {
    const p = document.createElement('p');
    p.className = 'source-note';
    p.textContent = '官方默认规格 · '+item.spec;
    panel.append(p);
  }
  if (item.metrics.length) {
    const list = document.createElement('dl');
    list.className = 'facts';
    for (const [name,value,unit] of item.metrics) {
      const box = document.createElement('div');
      const term = document.createElement('dt');
      const measure = document.createElement('dd');
      const suffix = document.createElement('small');
      term.textContent = name;
      measure.textContent = value+' ';
      suffix.textContent = unit;
      measure.append(suffix);
      box.append(term,measure);
      list.append(box);
    }
    panel.append(list);
  }
  find('verify-note').textContent = '采集于 '+menu.date+'。请在官方页面核对门店品项与当前规格。';
}
function renderSensory(item) {
  const {tagline,aroma,mouth,moment,copy} = sensory[item.id];
  const panel = find('details-data');
  const title = document.createElement('p');
  title.className = 'sensory-tagline';
  title.textContent = tagline;
  const lead = document.createElement('p');
  lead.className = 'sensory-detail-copy';
  lead.textContent = copy;
  const notes = document.createElement('dl');
  notes.className = 'sensory-notes';
  for (const [name,value] of [['香气',aroma],['口感',mouth],['适合的时刻',moment]]) {
    const entry = document.createElement('div');
    const term = document.createElement('dt');
    const note = document.createElement('dd');
    term.textContent = name;
    note.textContent = value;
    entry.append(term,note);
    notes.append(entry);
  }
  panel.replaceChildren(title,lead,notes);
  find('sensory-photo').replaceChildren(sensoryPhoto(item,'eager',item.name+'产品照片'));
}
function clearProductFilm() {
  productVideo.hidden = true;
  find('product-film-credit').hidden = true;
  if (productVideo.hasAttribute('src')) {
    productVideo.pause();
    productVideo.removeAttribute('src');
    productVideo.removeAttribute('poster');
    productVideo.load();
  }
}
function showProductFilm(item) {
  const film = productFilms[item.id];
  if (!film) return;
  find('product-film-title').textContent = film.title;
  find('product-film-source').href = film.source;
  find('product-film-note').hidden = true;
  find('product-film-credit').hidden = false;
  productFilmToggle.hidden = false;
  productFilmToggle.textContent = '看产品照片';
  find('sensory-photo').hidden = true;
  productVideo.poster = film.poster || item.image;
  productVideo.muted = true;
  productVideo.hidden = false;
  productVideo.src = film.src;
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    productVideo.play().catch(() => {});
  }
}
productFilmToggle.onclick = () => {
  const showVideo = productVideo.hidden;
  productVideo.hidden = !showVideo;
  find('sensory-photo').hidden = showVideo;
  productFilmToggle.textContent = showVideo ? '看产品照片' : '看宣传片';
  if (showVideo) productVideo.play().catch(() => {});
  else productVideo.pause();
};
productVideo.onerror = () => {
  if (!productVideo.hasAttribute('src')) return;
  productVideo.hidden = true;
  find('sensory-photo').hidden = false;
  productFilmToggle.hidden = true;
  const note = find('product-film-note');
  note.textContent = '影片暂时无法加载，可以前往来源页观看。';
  note.hidden = false;
};
const brewProcess = find('brew-process');
find('brew-replay').onclick = () => {
  for (const animation of brewProcess.getAnimations({subtree:true})) {
    animation.currentTime = 0;
    animation.play();
  }
};
function updateBrewProcess(item, isSensory) {
  brewProcess.hidden = isSensory || item.category !== '原叶鲜奶茶';
  if (brewProcess.hidden) return;
  const isBoya = item.id === 'tea-17';
  brewProcess.dataset.recipe = isBoya ? 'boya' : 'illustration';
  find('brew-drawing').setAttribute('viewBox',isBoya ? '0 0 436 174' : '0 0 290 174');
  find('brew-kicker').textContent = isBoya ? '伯牙绝弦 · 品牌公开配比' : '原叶鲜奶茶 · 制作示意';
  find('brew-ratios').hidden = !isBoya;
  find('brew-steps').hidden = isBoya;
  find('brew-source').hidden = !isBoya;
  find('brew-note').textContent = isBoya
    ? '比例为品牌 2025 年公开的约数。加料顺序为示意，风味糖浆可按喜好选择。'
    : '原叶鲜奶茶制作示意。该款原料用量暂未核实。';
}
async function openDetail(item,tile) {
  await guarded(async () => {
    if (!await track('product_detail_view',item.id)) return;
    notice('');
    product = item;
    lastTile = tile;
    find('product-name').textContent = item.name;
    find('product-en').textContent = item.english;
    find('product-category').textContent = item.category;
    const isSensory = variant === 'A';
    find('detail').dataset.experience = isSensory ? 'sensory' : 'information';
    for (const id of ['product-photo','product-en','verify-note','official','copy-name','copy-status']) find(id).hidden = isSensory;
    find('sensory-photo').hidden = !isSensory;
    if (isSensory) {
      find('product-photo').removeAttribute('src');
      renderSensory(item);
    } else {
      find('sensory-photo').replaceChildren();
      find('product-photo').src = item.image;
      find('product-photo').alt = item.name+'产品照片';
      renderFacts(item);
      find('official').href = menu.source;
    }
    find('reference').hidden = isSensory || item.name !== '伯牙绝弦';
    find('reference').open = false;
    find('feedback-panel').hidden = isSensory || !identity;
    find('copy-status').textContent = '';
    updateBrewProcess(item,isSensory);
    show('detail');
    if (isSensory) showProductFilm(item);
  });
}
find('official').onclick = () => { track('official_link_click',product?.id || ''); };
find('copy-name').onclick = async () => {
  if (!product) return;
  try {
    await navigator.clipboard.writeText(product.name);
    find('copy-status').textContent = '已复制。可在官方计算器粘贴搜索。';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(find('product-name'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    find('copy-status').textContent = '已选中产品名，可用设备的复制功能。';
  }
};
find('feedback').onsubmit = async event => {
  event.preventDefault();
  if (!await track('trust_response','',new FormData(event.currentTarget).get('trust'))) return;
  find('feedback').hidden = true;
  find('thanks').hidden = false;
};
find('brand-home').onclick = () => show('cover');
find('catalog-back').onclick = () => show(live ? 'creative' : 'choices');
const preferenceButtons = {A:find('prefer-a'),B:find('prefer-b')};
const confirmPreference = find('confirm-preference');
let preference = qaEvents.find(row => row.dataset === 'QA_ONLY' && row.event === 'version_preference');
let selectedPreference = preference?.value || '';
function renderPreference() {
  for (const [version,button] of Object.entries(preferenceButtons)) {
    button.setAttribute('aria-pressed',String(selectedPreference === version));
  }
  const submitted = Boolean(selectedPreference && selectedPreference === preference?.value);
  confirmPreference.disabled = !selectedPreference || submitted;
  confirmPreference.textContent = submitted ? '已提交' : '确认提交';
  find('finish-confirmation').textContent = submitted ? '已提交 '+preference.value+' 版。谢谢你的反馈。' : '';
}
function finishExploration() {
  notice('');
  renderPreference();
  show('finish');
}
find('finish-exploration').onclick = finishExploration;
for (const button of productFinishButtons) button.onclick = finishExploration;
for (const [version,button] of Object.entries(preferenceButtons)) {
  button.onclick = () => {
    selectedPreference = version;
    renderPreference();
  };
}
confirmPreference.onclick = () => {
  if (!selectedPreference || selectedPreference === preference?.value) return;
  if (!preference) {
    preference = {dataset:'QA_ONLY',pid:identity || newDemoId(),variant:'',source,event:'version_preference',product:''};
    qaEvents.push(preference);
  }
  preference.value = selectedPreference;
  preference.time_utc = new Date().toISOString();
  saveDemoEvents();
  renderPreference();
};
for (const button of document.querySelectorAll('[data-back]')) {
  button.onclick = () => {
    show(button.dataset.back);
    if (button.dataset.back === 'catalog' && lastTile?.isConnected) lastTile.focus();
  };
}
find('catalog-search').oninput = renderCatalog;
find('export').onclick = () => {
  const link = document.createElement('a');
  const fields = ['dataset','pid','variant','source','event','product','value','time_utc'];
  const rows = [fields.join(','),...qaEvents.map(row => fields.map(k=>row[k]).join(','))];
  link.href = URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));
  link.download = 'QA_ONLY-events.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
};
renderFilters();
setup();
