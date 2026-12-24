const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const safe=u=>/^https?:\/\//i.test(u)?esc(u):'#',date=d=>d?new Date(d).toLocaleString([], {dateStyle:'medium',timeStyle:'short'}):'No date';
const size=n=>n>1048576?(n/1048576).toFixed(1)+' MB':Math.ceil(n/1024)+' KB';
// Add manual posts here: {title, body, type:'Maintenance'|'Feature'|'Fix'|'Announcement', date:'YYYY-MM-DD'}
const ANNOUNCEMENTS=[];
let cfg={name:'',motion:true,layout:'comfortable',refresh:30,mute:[],theme:store.get('cfg',{}).theme||'light'};
let tasks=store.get('tasks',[]),servers=store.get('servers',[]),notes=store.get('notes',[]),seen=store.get('seen',null);
let D={repos:[],rel:[],com:[],error:'',loading:true},q='',sort='updated',filter='All';
const PAGES={home:'house',projects:'folder-git-2',servers:'server',tasks:'square-kanban',notifications:'bell',updates:'megaphone',downloads:'download',activity:'activity',about:'info'};
const STATES=['To Do','In Progress','Completed','On Hold'],CATS=['Commits','Releases','Projects','Servers','Tasks','Announcements','System'];
const save=()=>{store.set('tasks',tasks);store.set('servers',servers);store.set('notes',notes);store.set('cfg',cfg)};
const icons=()=>window.lucide?.createIcons();
function badge(){$('#badge').textContent=notes.filter(n=>!n.read).length||''}
function notify(cat,text){if(cfg.mute.includes(cat))return;notes.unshift({id:Date.now()+Math.random(),cat,text,t:Date.now(),read:false});notes=notes.slice(0,100);save();badge()}
function apply(){document.documentElement.dataset.theme=cfg.theme;document.documentElement.classList.toggle('still',!cfg.motion);document.body.classList.toggle('compact',cfg.layout==='compact')}
const status=r=>r.archived?'Archived':Date.now()-new Date(r.pushed_at)<7776e6?'Active':'Quiet';
const releasesAll=()=>D.rel;
async function load(force){
  const ttl=cfg.refresh*6e4;gh.warn='';
  try{
    D.repos=await gh(`/users/${USER}/repos?per_page=100&sort=pushed`,ttl,force);D.error='';
    const top=D.repos.slice(0,10);
    const rel=await Promise.allSettled(top.map(async r=>(await gh(`/repos/${USER}/${r.name}/releases?per_page=10`,ttl,force)).map(x=>({...x,repo:r.name}))));
    const com=await Promise.allSettled(top.slice(0,3).map(async r=>(await gh(`/repos/${USER}/${r.name}/commits?per_page=8`,ttl,force)).map(x=>({...x,repo:r.name}))));
    const flat=a=>a.flatMap(x=>x.value||[]);
    D.rel=flat(rel).sort((a,b)=>new Date(b.published_at)-new Date(a.published_at));
    D.com=flat(com).sort((a,b)=>new Date(b.commit.author.date)-new Date(a.commit.author.date));
    const items=[...D.com.map(c=>['c'+c.sha,'Commits',`${c.repo}: ${c.commit.message.split('\n')[0]}`]),...D.rel.map(r=>['r'+r.id,'Releases',`${r.repo} released ${r.tag_name}`]),...D.repos.map(r=>['p'+r.id+r.pushed_at,'Projects',`${r.name} was updated`]),...ANNOUNCEMENTS.map(a=>['a'+a.title+a.date,'Announcements',a.title])];
    if(seen){items.filter(i=>!seen.includes(i[0])).forEach(i=>notify(i[1],i[2]))}else notify('System','GitHub connected. New changes will appear here after each check.');
    seen=[...new Set([...items.map(i=>i[0]),...(seen||[])])].slice(0,600);store.set('seen',seen);
  }catch(e){D.error=e.message}
  D.loading=false;D.at=Date.now();render();
}
async function check(){
  for(const s of servers){
    let st='Unknown',up='';
    if(s.endpoint){try{
      const r=await fetch(s.endpoint,{cache:'no-store',signal:AbortSignal.timeout(8000)});
      const j=await r.json().catch(()=>({}));
      const v=String(j.status||'').toLowerCase();
      st={online:'Online',ok:'Online',offline:'Offline',starting:'Starting',maintenance:'Maintenance'}[v]||(r.ok?(v?'Unknown':'Online'):'Offline');up=j.uptime||'';
    }catch{}} // network or CORS failure: cannot tell, stays Unknown
    if(s.status&&s.status!==st)notify('Servers',`${s.name} is now ${st}`);
    Object.assign(s,{status:st,uptime:up,checked:Date.now()});
  }
  save();if(['home','servers'].includes(route()[0]))render(true);
}
const empty=t=>`<div class="card"><p>${t}</p></div>`;
const list=(a,f,none)=>a.length?a.map(f).join(''):empty(none);
const commit=c=>`<div class="card"><a href="${safe(c.html_url)}" target="_blank" rel="noopener">${esc(c.commit.message.split('\n')[0])}</a><p>${esc(c.repo)}, ${date(c.commit.author.date)}</p></div>`;
const dl=(u,t,m)=>`<div class="row"><a class="btn" href="${safe(u)}">Download</a><span>${esc(t)} <small>${esc(m)}</small></span></div>`;
const release=r=>`<div class="card"><h3>${esc(r.repo)} ${esc(r.tag_name)}</h3><p>Published ${date(r.published_at)}</p>${r.assets.map(a=>dl(a.browser_download_url,a.name,size(a.size)+', '+date(a.created_at))).join('')||'<p>No files have been attached to this release.</p>'}${dl(r.zipball_url,'Source code (ZIP)',r.tag_name)}</div>`;
// Small safe Markdown subset: input is escaped first.
const md=s=>esc(s).replace(/```([\s\S]*?)```/g,'<pre>$1</pre>').replace(/^#{1,6} (.*)$/gm,'<b>$1</b>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/^[-*] /gm,'• ').replace(/\n/g,'<br>');
function cards(){
  let a=D.repos.filter(r=>(r.name+' '+r.description).toLowerCase().includes(q.toLowerCase())&&(filter==='All'||r.language===filter||status(r)===filter));
  a.sort((x,y)=>sort==='name'?x.name.localeCompare(y.name):sort==='stars'?y.stargazers_count-x.stargazers_count:new Date(y.pushed_at)-new Date(x.pushed_at));
  return list(a,r=>`<article class="card"><h3>${esc(r.name)}</h3><p>${esc(r.description||'No description')}</p><div class="row"><span class="tag">${esc(r.language||'No language')}</span><span class="tag dot ${status(r)}">${status(r)}</span><span>★ ${r.stargazers_count}, forks ${r.forks_count}</span></div><p>Updated ${date(r.pushed_at)}, branch ${esc(r.default_branch)}</p><div class="row"><a class="btn" href="#project/${esc(r.name)}">View details</a><a href="${safe(r.html_url)}" target="_blank" rel="noopener">GitHub</a></div></article>`,D.loading?'Loading repositories…':'No repositories match.');
}
const note=n=>`<div class="card"><div class="row"><span class="tag">${n.cat}</span><b class="grow">${esc(n.text)}</b>${n.read?'':`<button data-act="read" data-id="${n.id}">Mark read</button>`}</div><p>${date(n.t)}</p></div>`;
const task=t=>`<div class="card" draggable="true" data-id="${t.id}"><b>${esc(t.title)}</b><div class="row"><span class="tag">${t.priority}</span>${t.project?`<span class="tag">${esc(t.project)}</span>`:''}</div><p>${t.due?'Due '+esc(t.due):'No deadline'}</p><button data-act="task" data-id="${t.id}">Edit</button> <button data-act="del" data-kind="task" data-id="${t.id}">Delete</button></div>`;
const board=()=>STATES.map(s=>`<section class="col" data-state="${s}"><b>${s}</b>${tasks.filter(t=>t.status===s&&(t.title+t.project).toLowerCase().includes(q.toLowerCase())&&(filter==='All'||filter===s)).map(task).join('')}</section>`).join('');
const opts=(a,v)=>a.map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('');
const V={
home(){const c=s=>servers.filter(x=>(x.status||'Unknown')===s).length,n=v=>D.loading||(D.error&&!D.repos.length)?'–':v;
return `<div class="hero"><canvas data-art="bouquet" role="img" aria-label="Rotating 3D bouquet made of characters. Tap to scatter or gather."></canvas><h1>Welcome back to WIA.</h1><p>${cfg.name?esc(cfg.name)+', o':'O'}ne space. Every project. Full control.</p><p>${tasks.filter(t=>t.status==='In Progress').length} tasks in progress.</p></div><div class="grid stats">${[['Public repositories',n(D.repos.length)],['Active in 90 days',n(D.repos.filter(r=>status(r)==='Active').length)],['Servers online',servers.length?c('Online'):'Not connected'],['Releases, 10 latest repos',n(D.rel.length)],['Unread updates',notes.filter(x=>!x.read).length],['Recent commits loaded',n(D.com.length)]].map(x=>`<div class="card">${x[0]}<b>${x[1]}</b></div>`).join('')}</div><h2>Server status</h2><div class="row">${['Online','Offline','Starting','Maintenance','Unknown'].map(s=>`<span class="tag dot ${s}">${s} ${c(s)}</span>`).join('')}</div><h2>Latest commits</h2><div class="grid">${list(D.com.slice(0,6),commit,'No commits loaded.')}</div><h2>Latest releases</h2><div class="grid">${list(D.rel.slice(0,3),release,'No releases published in the scanned repositories.')}</div>`},
projects(){return `<h1>Projects</h1><div class="row"><input id="q" placeholder="Search projects" value="${esc(q)}"><select id="filter">${opts(['All','Active','Quiet','Archived',...new Set(D.repos.map(r=>r.language).filter(Boolean))],filter)}</select><select id="sort">${opts(['updated','name','stars'],sort)}</select></div><div class="grid" id="results">${cards()}</div>`},
project(name){const r=D.repos.find(x=>x.name===name);if(!r)return empty(D.loading?'Loading…':'Project not found.');const t=tasks.filter(x=>x.project===name),done=t.filter(x=>x.status==='Completed').length,rel=D.rel.filter(x=>x.repo===name);
return `<a href="#projects">Back to projects</a><h1>${esc(r.name)}</h1><p>${esc(r.description||'No description')}</p><div class="row"><span class="tag">${esc(r.language||'No language')}</span>${(r.topics||[]).map(x=>`<span class="tag">${esc(x)}</span>`).join('')}<a class="btn" target="_blank" rel="noopener" href="${safe(r.html_url)}">Open on GitHub</a></div><p>★ ${r.stargazers_count}, forks ${r.forks_count}, branch ${esc(r.default_branch)}, updated ${date(r.pushed_at)}</p><img loading="lazy" alt="GitHub preview of ${esc(name)}" src="https://opengraph.githubassets.com/1/${USER}/${esc(name)}"><h2>Development progress</h2>${t.length?`<progress value="${done}" max="${t.length}"></progress><p>${done} of ${t.length} linked tasks completed</p>`:empty('Link tasks to this project to track progress.')}<h2>Latest commits</h2><div id="pc" class="grid">Loading…</div><h2>Files</h2><div id="pf" class="card">Loading…</div><h2>Documentation</h2><div id="pd" class="card">Loading…</div><h2>Changelog and downloads</h2><div class="grid">${list(rel,release,'No releases found for this project.')}</div>${dl(r.html_url+'/archive/refs/heads/'+r.default_branch+'.zip','Current source code (ZIP)',r.default_branch)}`},
servers(){return `<h1>Servers</h1><div class="row"><button data-act="server">Add server</button><button data-act="check">Check now</button></div><p>Settings stay in this browser. Never put passwords or keys in an endpoint URL.</p><div class="grid">${list(servers,s=>`<div class="card"><h3>${esc(s.name)}</h3><p>${esc(s.desc)}</p><span class="tag dot ${s.status||'Unknown'}">${s.status||'Unknown'}</span><p>Host: ${esc(s.host||'Not set')}<br>Service: ${esc(s.type||'Not set')}<br>Uptime: ${esc(s.uptime||'Not reported')}<br>Last check: ${s.checked?date(s.checked):'Never'}${s.endpoint?'':'<br>Not connected'}</p>${s.link?`<a href="${safe(s.link)}" target="_blank" rel="noopener">Open dashboard</a> `:''}<button data-act="server" data-id="${s.id}">Edit</button> <button data-act="del" data-kind="server" data-id="${s.id}">Delete</button></div>`,'No servers yet. Add one to start monitoring.')}</div>`},
tasks(){return `<h1>Tasks</h1><div class="row"><button data-act="task">New task</button><input id="q" placeholder="Search tasks" value="${esc(q)}"><select id="filter">${opts(['All',...STATES],filter)}</select></div><div class="board" id="results">${board()}</div>`},
notifications(){return `<h1>Notifications</h1><div class="row"><select id="filter">${opts(['All',...CATS],filter)}</select><button data-act="readall">Mark all as read</button><button data-act="clear">Clear all</button></div><p>GitHub is checked every ${cfg.refresh} minutes while this page is open. It is not a live feed.</p><div class="grid">${list(notes.filter(n=>filter==='All'||n.cat===filter),note,'No notifications.')}</div>`},
updates(){const a=[...ANNOUNCEMENTS.map(x=>({...x,t:x.date})),...D.rel.map(r=>({title:r.repo+' '+r.tag_name,body:r.body||'No release notes.',type:'Release',t:r.published_at}))].sort((x,y)=>new Date(y.t)-new Date(x.t));return `<h1>Updates</h1><div class="line">${list(a,x=>`<div class="card"><span class="tag">${esc(x.type)}</span><h3>${esc(x.title)}</h3><p>${date(x.t)}</p><div>${md(x.body)}</div></div>`,'No releases or announcements yet.')}</div>`},
downloads(){return `<h1>Downloads</h1><p>Releases from the 10 most recently pushed repositories. Each project page also offers its current source.</p><div class="grid">${list([...D.rel].sort((a,b)=>a.repo.localeCompare(b.repo)||new Date(b.published_at)-new Date(a.published_at)),release,'No files have been published yet.')}</div>`},
activity(){return `<h1>Activity</h1><p>Recent commits from the 3 most recently pushed repositories.</p><div class="line">${list(D.com,commit,'No activity loaded.')}</div>`},
about(){return `<div class="hero"><h1>WIA — Project Hub</h1><p>One space. Every project. Full control.</p><a class="btn" href="https://github.com/${USER}" target="_blank" rel="noopener">github.com/${USER}</a></div>`},
};
const route=()=>{const[p,a]=location.hash.slice(1).split('/');return V[p]?[p,a]:['home']};
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}));
function render(quiet){
  const[p,a]=route(),v=$('#view'),warn=D.error||gh.warn;
  v.classList.toggle('quiet',!!quiet);v.innerHTML=deco(p==='project'?'projects':p)+(warn?`<div class="card" role="alert">${esc(warn)}</div>`:'')+V[p](a);
  if(!quiet)v.querySelectorAll('.card:not(form)').forEach((e,i)=>{e.classList.add('reveal');e.style.transitionDelay=Math.min(i,8)*40+'ms';io.observe(e)});
  const on=$(`#nav [href="#${p==='project'?'projects':p}"]`);document.querySelectorAll('#nav a').forEach(x=>x.classList.toggle('on',x===on));
  badge();icons();layout();pill();art.mount();if(p==='project'&&D.repos.some(r=>r.name===a))detail(a);
}
async function detail(n){
  const base=`/repos/${USER}/${n}`,ttl=cfg.refresh*6e4;
  const fill=async(id,fn)=>{let h;try{h=await fn()}catch(e){h=empty(esc(e.message.includes('404')?'Nothing published yet.':e.message))}if(route()[1]===n&&$(id)){$(id).innerHTML=h;paginate()}};
  fill('#pc',async()=>list((await gh(base+'/commits?per_page=8',ttl)).map(c=>({...c,repo:n})),commit,'This repository has no commits.'));
  fill('#pf',async()=>list(await gh(base+'/contents',ttl),f=>`<div><a target="_blank" rel="noopener" href="${safe(f.html_url)}">${esc(f.name)}${f.type==='dir'?'/':''}</a> ${f.type==='file'?size(f.size):''}</div>`,'No files.'));
  fill('#pd',async()=>{const d=await gh(base+'/readme',ttl);return md(new TextDecoder().decode(Uint8Array.from(atob(d.content.replace(/\n/g,'')),c=>c.charCodeAt(0))))});
}
function form(kind,id){
  const x=(kind==='task'?tasks:servers).find(i=>i.id==id)||{},f=(k,l,t='text',r='')=>`<label>${l}<input name="${k}" type="${t}" value="${esc(x[k])}" ${r}></label>`,s=(k,l,a)=>`<label>${l}<select name="${k}">${opts(a,x[k]||(k==='priority'?'Medium':a[0]))}</select></label>`;
  $('#modal').innerHTML=`<form id="edit" data-kind="${kind}" data-id="${x.id||''}">${kind==='task'?f('title','Title','text','required')+s('status','Status',STATES)+s('priority','Priority',['Low','Medium','High'])+f('due','Deadline','date')+s('project','Project',['',...D.repos.map(r=>r.name)]):f('name','Server name','text','required')+f('desc','Description')+f('host','Host (public label only)')+f('type','Service type')+f('endpoint','Health check URL','url')+f('link','Dashboard URL','url')}<div class="row"><button>Save</button><button type="button" data-act="close">Cancel</button></div></form>`;$('#modal').showModal();
}
addEventListener('click',e=>{
  if(!e.target.closest('#drop,[data-act=bell]'))$('#drop').hidden=true;
  const tab=e.target.closest('[data-tab]'),pg=e.target.closest('[data-page]');
  if(tab){show(+tab.dataset.tab);$('#view').scrollTop=0}
  if(pg){pageAt[location.hash+pg.dataset.k]=+pg.dataset.page;paginate();$('#view').scrollTop=0}
  const b=e.target.closest('[data-act]');if(!b)return;const{act,id,kind}=b.dataset;
  
  if(act==='sync')load(true);if(act==='theme'){cfg.theme=cfg.theme==='dark'?'light':'dark';save();apply()}if(act==='check')check();
  if(act==='bell'){const d=$('#drop');d.hidden=!d.hidden;d.innerHTML=list(notes.slice(0,5),note,'No notifications.')+'<a href="#notifications">See all notifications</a>';return}
  if(act==='task'||act==='server')form(act,id);
  if(act==='close')$('#modal').close();
  if(act==='read'){notes.find(n=>n.id==id).read=true;save();$('#drop').hidden=true;render(true)}
  if(act==='readall'){notes.forEach(n=>n.read=true);save();render(true)}
  if(act==='clear'||act==='del'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to confirm';return}
    (act==='del'?[b.closest('.card')]:[...$('#view').querySelectorAll('.card')]).forEach(c=>c.classList.add('gone'));
    setTimeout(()=>{if(act==='clear')notes=[];else if(kind==='task')tasks=tasks.filter(t=>t.id!=id);else servers=servers.filter(s=>s.id!=id);save();render(true)},250)}
});
addEventListener('submit',e=>{
  e.preventDefault();const f=e.target,d=new FormData(f),o=Object.fromEntries(d);
  const{kind,id}=f.dataset,a=kind==='task'?tasks:servers,old=a.find(x=>x.id==id);
  if(kind==='task'&&(old?old.status!==o.status:true))notify('Tasks',o.status==='Completed'?'Completed: '+o.title:(old?'Moved: ':'New task: ')+o.title);
  old?Object.assign(old,o):a.push({...o,id:Date.now()});save();$('#modal').close();render(true);if(kind==='server')check();
});
addEventListener('input',e=>{const{id,value}=e.target;if(id==='q')q=value;else if(id==='filter')filter=value;else if(id==='sort')sort=value;else return;
  delete pageAt[location.hash+0];if(route()[0]==='notifications')render(true);else $('#results').innerHTML=route()[0]==='tasks'?board():cards();paginate();icons()});
addEventListener('dragstart',e=>{const c=e.target.closest?.('[draggable]');if(c?.dataset.id)e.dataTransfer.setData('text/plain',c.dataset.id)});
addEventListener('dragover',e=>{if(e.target.closest?.('.col'))e.preventDefault()});
addEventListener('drop',e=>{const c=e.target.closest?.('.col');if(!c)return;e.preventDefault();const t=tasks.find(t=>t.id==e.dataTransfer.getData('text/plain'));if(!t||t.status===c.dataset.state)return;t.status=c.dataset.state;save();notify('Tasks',`${t.title} moved to ${t.status}`);render(true)});
let nav=0;addEventListener('hashchange',()=>{const n=++nav;q='';filter='All';$('#view').classList.add('out');art.leave();setTimeout(()=>{if(n!==nav)return;render();$('#view').classList.remove('out');$('#view').scrollTop=0;document.body.classList.remove('mini')},cfg.motion?220:0)});
let timer;function schedule(){clearInterval(timer);timer=setInterval(()=>load(),cfg.refresh*6e4)}
const tabAt={},pageAt={};
function show(i){tabAt[location.hash]=i;$('#view').querySelectorAll('.tabs button').forEach((b,n)=>b.classList.toggle('on',n===i));$('#view').querySelectorAll(':scope>section').forEach((s,n)=>s.hidden=n!==i)}
// Each h2 block becomes a tab, so a view fits one screen
function layout(){
  const v=$('#view');
  if(v.querySelector(':scope>h2')){
    const names=['Overview'],panels=[document.createElement('section')];
    [...v.children].forEach(e=>{if(e.matches('[role=alert],.keep'))return;if(e.tagName==='H2'){names.push(e.textContent);panels.push(document.createElement('section'));e.remove()}else panels.at(-1).append(e)});
    const bar=document.createElement('div');bar.className='tabs';bar.innerHTML=names.map((n,i)=>`<button data-tab="${i}">${esc(n)}</button>`).join('');
    v.append(bar,...panels);show(tabAt[location.hash]||0);
  }
  paginate();
}
function paginate(){
  const per=innerWidth<761?3:6;
  $('#view').querySelectorAll('.grid:not(.stats),.line').forEach((g,i)=>{
    if(g.nextElementSibling?.matches('.pager'))g.nextElementSibling.remove();
    const max=Math.ceil(g.children.length/per),at=Math.max(0,Math.min(pageAt[location.hash+i]||0,max-1));
    [...g.children].forEach((c,n)=>c.hidden=Math.floor(n/per)!==at);
    if(max>1)g.insertAdjacentHTML('afterend',`<div class="pager row"><button data-page="${at-1}" data-k="${i}" ${at?'':'disabled'}>Previous</button><span>${at+1} / ${max}</span><button data-page="${at+1}" data-k="${i}" ${at<max-1?'':'disabled'}>Next</button></div>`);
  });
}
// The indicator stretches across both items, then contracts onto the new one
function pill(){
  const a=$('#nav a.on'),p=$('#pill');if(!a)return;
  const to=[a.offsetLeft,a.offsetTop,a.offsetWidth,a.offsetHeight],from=p.r||to;p.r=to;
  const set=([x,y,w,h])=>Object.assign(p.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
  const x=Math.min(from[0],to[0]),y=Math.min(from[1],to[1]);
  set([x,y,Math.max(from[0]+from[2],to[0]+to[2])-x,Math.max(from[1]+from[3],to[1]+to[3])-y]);setTimeout(()=>set(p.r),200);
  $('#side').scrollTo({left:a.offsetLeft-innerWidth/2+a.offsetWidth/2,behavior:'smooth'});
}
$('#view').addEventListener('scroll',()=>{const y=$('#view').scrollTop,m=document.body.classList.contains('mini');if(m?y<8:y>40){document.body.classList.toggle('mini',!m);setTimeout(pill,270)}},{passive:true});
addEventListener('resize',()=>{pill();paginate()});
// SVG vine on every view, plus a different piece of character art per section
const ART={projects:'rose',servers:'globe',tasks:'butterfly',notifications:'lily',updates:'sunny',downloads:'tulip',activity:'heart',about:'bouquet'};
function deco(p){
  const leaves=[40,110,180,250].map((x,k)=>{const d=k%2?1:-1;return`<path class="leaf" pathLength="1" d="M${x} 10q6 ${12*d} 18 ${8*d}q-6 ${-12*d} -18 ${-8*d}z"/>`}).join('');
  return `<div class="keep" aria-hidden="true">${ART[p]?`<div class="emblem"><canvas data-art="${ART[p]}"></canvas><svg viewBox="0 0 120 120"><circle class="ring" cx="60" cy="60" r="55"/></svg></div>`:''}<svg class="vine" viewBox="0 0 300 20"><path pathLength="1" d="M0 10Q25 0 50 10T100 10T150 10T200 10T250 10T300 10"/>${leaves}</svg></div>`;
}
document.body.insertAdjacentHTML('beforeend',`<div id="petals" aria-hidden="true">${Array.from({length:18},(_,i)=>`<span style="left:${i*37%100}%;animation-delay:-${i*2.3}s;animation-duration:${14+i%5*3}s">${"$-:;'_"[i%6]}</span>`).join('')}</div><canvas class="fly" data-art="butterfly" aria-hidden="true"></canvas><canvas class="fly two" data-art="butterfly" data-p="3" aria-hidden="true"></canvas>`);
$('#nav').insertAdjacentHTML('beforeend',Object.entries(PAGES).map(([p,i])=>`<a href="#${p}"><i data-lucide="${i}"></i><span class="lbl">${p[0].toUpperCase()+p.slice(1)}</span></a>`).join(''));
const tick=()=>$('#clock').textContent=date(Date.now());tick();setInterval(tick,30000);
apply();render();load();check();schedule();setInterval(check,60000);
