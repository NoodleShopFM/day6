'use strict'
const $ = id => document.getElementById(id)
const icon = name => '<svg class="icon" aria-hidden="true"><use href="#'+name+'"/></svg>'
const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const memory = new Map()
function save(k,v) {
  memory.set(k,v)
  try { localStorage.setItem('duel:'+k,v) } catch {  }
}
function read(k) {
  if(memory.has(k)) return memory.get(k)
  try { return localStorage.getItem('duel:'+k) } catch { return null }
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
  save('member',name)
  app.className='detail'
  const {targets}=data.players[name]
  const lines=targets.map((n,i)=>`<li class="row"><span class="number">${i+1}</span>${esc(n)}</li>`).join('')
  app.innerHTML=`<section class="panel">
    <div class="between"><a class="back" href="#/">${icon('arrow')}${t.back}</a><button class="share" id="copy">${icon('share')}<span aria-live="polite">${t.share}</span></button></div>
    <h2>${esc(name)}</h2>
    <p class="reminder">${t.reminder}</p>
    <h3>${t.targets}</h3><p>${t.order}</p>
    <ol id="primary">${lines}</ol>
    <p class="note">${icon('cycle')}<span>${t.only}</span></p>
  </section>`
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
  if(!members.length){
    $('date').textContent=''
    $('footer').textContent=''
    document.title=t.brand+' · '+data.clan
    const title=lang==='pt'?'Novos alvos em breve':'Updated targets coming soon'
    const note=lang==='pt'?'A lista anterior foi removida. Aguarde os novos alvos antes de atacar.':'The previous lists have been cleared. Please wait for the new targets before attacking.'
    app.innerHTML='<section class="panel" role="status"><h2>'+title+'</h2><p>'+note+'</p></section>'
    return
  }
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
    [data,translations]=await Promise.all(['assignments.json?v=5','translations.json?v=4'].map(async file=>{
      const r=await fetch('./'+file,{cache:'no-store'})
      if(!r.ok)throw Error(r.status);return r.json()
    }))
    members=Object.keys(data.players).sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'}))
    for(const l of ['en','pt'])$(l).onclick=()=>{
      const query=$('query')?.value
      lang=l;save('lang',l);render()
      if(query){$('query').value=query;$('query').oninput()}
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
