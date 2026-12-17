'use strict'
const $ = id => document.getElementById(id)
const icon = name => '<svg class="icon" aria-hidden="true"><use href="#'+name+'"/></svg>'
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const memory = new Map()
let persistent = true
function save(k,v) {
  memory.set(k,v)
  try { localStorage.setItem('duel:'+k,v) } catch { persistent=false }
}
function read(k) {
  if(memory.has(k)) return memory.get(k)
  try { return localStorage.getItem('duel:'+k) } catch { persistent=false;return null }
}
let lang=read('lang') || (navigator.language.startsWith('pt')?'pt':'en')
let theme=read('theme') || (matchMedia('(prefers-color-scheme:light)').matches?'light':'dark')
let data,translations,t,members
const app=$('app')
function applyTheme(){
  document.documentElement.dataset.theme=theme
  $('theme').innerHTML=icon(theme==='light'?'moon':'sun')
  document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--nav').trim()
}
applyTheme()
$('theme').onclick=()=>{theme=theme==='light'?'dark':'light'; save('theme',theme);applyTheme()}
let stars='', trees=''
for(let i=0;i<83;i++)stars+='<circle cx="'+(i*379%1440)+'" cy="'+(i*i*23%145)+'" r="'+(.5+i%3*.35)+'" opacity=".55"/>'
for(let x=0;x<1440;x+=9){
  const side=Math.abs(x-720)/720
  const y=247-109*side**3-24*Math.abs(Math.sin(x*21))
  trees+='<use href="#fir" transform="translate('+x+' '+y+') scale('+(0.6+side*.8)+')" opacity=".83"/>'
}
$('stars').innerHTML=stars
$('trees').innerHTML=trees
const fold=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const hash=name=>'#'+encodeURIComponent(name)
function showDirectory(invalid){
  app.className=''
  app.innerHTML=`<section class="panel"><h2>${t.find}</h2><p>${invalid?t.missing:t.intro}</p>
  <label class="search">${icon('search')}<input type="search" id="query" aria-label="${t.search}" placeholder="${t.search}" autocomplete="off" spellcheck="false" autocapitalize="off"></label>
  <div class="line"><span>${esc(data.clan)} · ${t.members}</span><span id="total" aria-live="polite"></span></div>
  <div class="roster" id="list"></div></section>`
  const q=$('query')
  function filter(){
    const matches=members.filter(n=>fold(n).includes(fold(q.value)))
    $('total').textContent=matches.length+' / '+members.length
    $('list').innerHTML=matches.map(n=>`<a class="member" href="${hash(n)}"><span>${esc(n)}</span>${icon('arrow')}</a>`).join('')||'<p>'+t.empty+'</p>'
    q.onkeydown=e=>{if(e.key==='Enter'&&matches.length===1)location.hash=hash(matches[0])}
  }
  q.oninput=filter; filter()
}
function showMember(name){
  const {targets,fallback:backups}=data.players[name]
  const fallback=[...new Set(backups)].filter(n=>!targets.includes(n))
  const key=JSON.stringify([data.updated,data.clan,data.opponent,name])
  const lines=(names,backup)=>names.map((n,i)=>`<li class="row"><span class="number">${backup?'•':i+1}</span>${esc(n)}</li>`).join('')
  save('member',name)
  app.className='detail'
  app.innerHTML=`<section class="panel">
    <div class="between"><a class="back" href="#/">${icon('arrow')}${t.back}</a><button class="share" id="copy">${icon('share')}<span aria-live="polite">${t.share}</span></button></div>
    <h2>${esc(name)}</h2>
    <div class="steps">
      <div class="step">${icon('sun')}<div><small>${t.first}</small><b>${t.early}</b></div></div>
      <div class="step">${icon('moon')}<div><small>${t.second}</small><b>${t.later}</b></div></div>
    </div>
    <h3>${t.targets}</h3><p>${t.order}</p>
    <ol id="primary">${lines(targets,false)}</ol>
    ${fallback.length?`<details id="backups"><summary>${t.backup} (${fallback.length}) ${icon('arrow')}</summary>
      <p>${t.backupIntro}</p><ol>${lines(fallback,true)}</ol></details>`:''}
    <p class="note">${icon('cycle')}<span>${fallback.length?t.expand+' '+t.wait:t.only}</span></p>
    <div class="counter"><div><b id="label"></b><small>${persistent?t.local:t.private}</small></div>
    <div class="tools"><button id="less" aria-label="${t.less}">−</button><b id="used" aria-live="polite"></b><button id="more" aria-label="${t.more}">+</button></div></div>
  </section>`
  let count=Number(read(key))||0
  function set(delta){
    count=Math.max(0,Math.min(5,count+delta))
    if(delta)save(key,String(count))
    $('used').textContent=count+' / 5';$('less').disabled=count===0;$('more').disabled=count===5
    $('label').textContent=count===5?t.complete:t.count
  }
  set(0)
  $('less').onclick=()=>set(-1);$('more').onclick=()=>set(1)
  $('copy').onclick=async e=>{
    const span=e.currentTarget.querySelector('span')
    const url=new URL(location.href);url.search='';url.hash=hash(name)
    try{await navigator.clipboard.writeText(url.href);span.textContent=t.copied;setTimeout(()=>span.textContent=t.share,1800)}
    catch{window.prompt(t.copy,url.href)}
  }
}
function render(){
  t=translations[lang]
  document.documentElement.lang=lang==='pt'?'pt-BR':'en'
  for(const l of ['en','pt'])$(l).setAttribute('aria-pressed',String(l===lang))
  $('theme').setAttribute('aria-label',t.switch)
  $('brand').textContent=t.brand;$('kicker').textContent=t.kicker
  $('ours').textContent=data.clan;$('theirs').textContent=data.opponent
  $('date').textContent=t.date+' · '+new Date(data.updated+'T12:00:00').toLocaleDateString(document.documentElement.lang,{month:'short',year:'numeric',day:'numeric'})
  $('footer').textContent=t.footer
  let selected=''
  try{selected=decodeURIComponent(location.hash.slice(1))}catch{selected='?'}
  const name=members.find(n=>n===selected)
  document.title=(name?name+' · ':'')+t.brand+' · '+data.clan+' vs '+data.opponent
  if(name)showMember(name)
  else showDirectory(selected!==''&&selected!=='/')
}
async function start(){
  try{
    [data,translations]=await Promise.all(['assignments.json','translations.json'].map(async file=>{
      const r=await fetch('./'+file,{cache:'no-store'})
      if(!r.ok)throw Error(r.status);return r.json()
    }))
    members=Object.keys(data.players).sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}))
    for(const l of ['en','pt'])$(l).onclick=()=>{
      const query=$('query')?.value,opened=$('backups')?.open
      lang=l;save('lang',l);render()
      if(query){$('query').value=query;$('query').oninput()}
      if(opened)$('backups').open=true
    }
    if(!location.hash&&members.includes(read('member'))) history.replaceState(null,'',hash(read('member')))
    render()
    window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0)})
  }catch(err){
    console.error(err)
    app.innerHTML='<section class="panel"><p role="alert">'+(lang==='pt'?'Erro ao carregar os alvos.':'Unable to load assignments.')+'</p><button id="retry" class="back">'+(lang==='pt'?'Tentar de novo':'Refresh')+'</button></section>'
    $('retry').onclick=()=>location.reload()
  }
}
start()
