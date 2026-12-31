'use strict';
// The permanent invite to the Gildcrest Discord. Empty = every Discord link stays hidden.
const DISCORD='https://discord.gg/hRUDwfk7T8';
// The Contribute page stays hidden until the addon version that has /gccontribute is out.
// Until then a private link opens it: only the link's SHA-256 is here, and the
// browser remembers it. This hides the page; it does not lock anything.
let CONTRIBUTE=false;const INVITED='26d93ea70b01183b0142ce16e17ea1552efebb9182b971c234570ea1b0e69c9a',KNOWS='gildcrest-invited';
try{if(localStorage.getItem(KNOWS)===INVITED)CONTRIBUTE=true}catch{}
const G=window.GC,main=document.getElementById('main');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const plain=s=>String(s).toLowerCase().replace(/[’‘]/g,"'");
const num=n=>n.toLocaleString('en-US');
const RATE=10; // fewer looted bodies than this: counts, no percentage
const count=(n,one,many)=>num(n)+' '+(n===1?one:many||one+'s');

/* ---- lookups built once ---- */
const push=(o,k,v)=>(o[k]??=[]).push(v);
const droppedBy={},soldBy={},shop={},wantedBy={},starts={},ends={},targetOf={},questDropOf={},bossOf={},zoneQuests={};
for(const [n,[k,it]] of Object.entries(G.mobs))for(const i in it)push(droppedBy,i,[n,it[i],k]);
for(const [i,t] of Object.entries(G.vendors))for(const n in t){push(soldBy,i,[n,t[n]]);push(shop,n,[i,t[n]])}
for(const [i,t] of Object.entries(G.questdrops))for(const n in t)push(questDropOf,n,[i,t[n]]);
for(const [q,e] of Object.entries(G.quests)){
 for(const [k,i] of e.s||[])if(k===1)push(starts,i,q);
 for(const [k,i] of e.e||[])if(k===1)push(ends,i,q);
 for(const [k,i] of e.o||[]){if(k===1)push(wantedBy,i,q);else if(k!==3)push(targetOf,i,q)}
 if(e.z)push(zoneQuests,e.z,q);
}
// Quest order: what comes right before and right after each quest.
const before={},after={};
{const tie=(a,b)=>{if(G.quests[a]&&G.quests[b]&&a!=b){(before[b]??=new Set).add(+a);(after[a]??=new Set).add(+b)}};
 for(const [q,e] of Object.entries(G.quests)){for(const a of e.p||[])tie(a,q);if(e.x)tie(q,e.x)}}
for(const [d,[,,b]] of Object.entries(G.dungeons))for(const [name,ids] of b)for(const i of ids)bossOf[i]=[d,name];

/* ---- names and links ---- */
const zone=m=>G.maps[m]?.[0]||'';
const link=(kind,id,name,cls='')=>`<a href="#/${kind}/${id}"${cls&&` class="${cls}"`}>${esc(name)}</a>`;
const item=i=>G.items[i]?link('item',i,G.items[i][0],'q'+G.items[i][1]):'an item';
const quest=q=>link('quest',q,G.quests[q].n);
const npcName=i=>G.npcs[i]?.[0]||'';
const at=p=>`${zone(p[0])} (${(p[1]/100).toFixed(1)}, ${(p[2]/100).toFixed(1)})`;
function npc(i){
 const n=G.npcs[i];if(!n)return'<span class="soft">Unknown creature</span>';
 return link('npc',i,n[0]||'Unnamed creature '+i);
}
function thing(k,i){
 if(k!==2)return npc(i);
 const o=G.objects[i];return esc(o?.[0]||'an object')+(o?.[1][0]?` <span class="soft">in ${esc(at(o[1][0]))}</span>`:'');
}
const who=(k,i)=>k===2?thing(k,i):npc(i)+(G.npcs[i]?.[1][0]?` <span class="soft">in ${esc(at(G.npcs[i][1][0]))}</span>`:'');
function money(c){const g=Math.floor(c/1e4),s=Math.floor(c%1e4/100),r=c%100;return[g&&g+'g',s&&s+'s',r&&r+'c'].filter(Boolean).join(' ')||'0c'}
function chance(h,k){
 if(k<RATE)return `<span class="soft" title="Too few looted for a percentage">${h} of ${k} looted</span>`;
 const p=h/k*100;return `<span class="odds"><span class="bar" style="width:${Math.max(2,p*.6)}px"></span>${p>=10?p.toFixed(0):p>=1?p.toFixed(1):p<.1?'under 0.1':p.toFixed(1)}%</span>`;
}

/* ---- pieces ---- */
function table(head,rows,step=60){
 if(!rows.length)return'<p class="soft">Nothing matches.</p>';
 const id='t'+table.n++;table.rows[id]=[rows,step,step];
 const th=head.map((h,n)=>`<th${h[0]==='>'?' class="n"':''}>${rows.length>2?`<button type="button" data-sort="${id}.${n}">${esc(h.replace('>',''))}</button>`:esc(h.replace('>',''))}</th>`).join('');
 return `<div class="scroll"><table id="${id}"><thead><tr>${th}</tr></thead><tbody>${rows.slice(0,step).map(row).join('')}</tbody></table></div>${rows.length>step?`<button data-more="${id}">Show more (${num(rows.length-step)} left)</button>`:''}`;
}
table.n=0;table.rows={};
// What a cell sorts by: money in copper, a chance as its share, a number, or its plain text.
const sortKey=x=>{
 const t=String(x&&x.n!==undefined?x.n:x).replace(/<[^>]*>/g,' ').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();let m;
 if(!t||/^Not (recorded|measured)/.test(t)||t==='Unknown creature')return null;
 if(/^(\d+g ?)?(\d+s ?)?(\d+c)?( for \d+)?$/.test(t)&&/\d[gsc]/.test(t)){m=k=>+(t.match(new RegExp('(\\d+)'+k))?.[1]||0);return(m('g')*1e4+m('s')*100+m('c'))/(+(t.match(/for (\d+)/)?.[1]||1))}
 if(m=t.match(/^(\d+) of (\d+) looted$/))return m[1]/m[2]*100-1e3; // too few to trust: after every percentage
 if(m=t.match(/^(under )?([\d.]+)%$/))return +m[2]-(m[1]?.01:0);
 return /^[\d,]+$/.test(t)?+t.replace(/,/g,''):t.toLowerCase();
};
function resort(b){
 const [id,n]=b.dataset.sort.split('.'),t=table.rows[id],th=b.parentElement,was=th.getAttribute('aria-sort');
 const keyed=t[0].map(r=>[r,sortKey((typeof r==='function'?r():r)[n])]),nums=keyed.some(k=>typeof k[1]==='number');
 const up=was?was!=='ascending':!nums; // numbers start with the highest
 keyed.sort((a,b)=>a[1]===null?b[1]===null?0:1:b[1]===null?-1:(typeof a[1]===typeof b[1]?a[1]<b[1]?-1:a[1]>b[1]?1:0:typeof a[1]==='number'?-1:1)*(up?1:-1));
 t[0]=keyed.map(k=>k[0]);
 for(const x of th.parentElement.children)x.removeAttribute('aria-sort');th.setAttribute('aria-sort',up?'ascending':'descending');
 document.querySelector('#'+id+' tbody').innerHTML=t[0].slice(0,t[1]).map(row).join('');
}
const row=r=>{const c=typeof r==='function'?r():r;return'<tr>'+c.map(x=>x&&x.n!==undefined?`<td class="n">${x.n}</td>`:`<td>${x}</td>`).join('')+'</tr>'};
const COLORS={start:['var(--start)','Starts here'],turn:['var(--turn)','Turn in here'],step:['var(--step)','Do it here'],spot:['var(--start)','Seen here']};
// Spots on a picture of the zone's map; a zone without a picture gets a plain grid. Pictures: tools/maps.py
const MAPART=new Set(G.mapart||[]);
function charts(sets){
 const by={};
 for(const [kind,pts] of sets)for(const p of pts)if(G.maps[p[0]])push(by,p[0],[kind,p]);
 const order=Object.entries(by).sort((a,b)=>b[1].length-a[1].length);
 return order.slice(0,3).map(([m,pts])=>{
  const art=MAPART.has(+m);let g=art?`<image href="img/maps/${m}.webp" width="150" height="100" preserveAspectRatio="none"/>`:'';for(let i=1;i<10;i++){g+=`<path d="M${i*15} 0V100M0 ${i*10}H150" stroke="${art?'#1a0d0a55':'#76584a'}" stroke-width="${i===5?.5:.25}"/>`;if(i%2===0)g+=`<text x="${i*15+1}" y="4.5">${i*10}</text><text x="1" y="${i*10-1}">${i*10}</text>`}
  const kinds=[...new Set(pts.map(p=>p[0]))],rank={step:0,spot:1,turn:2,start:3};
  pts.sort((a,b)=>rank[a[0]]-rank[b[0]]);
  const dots=pts.map(([k,p])=>`<circle cx="${p[1]*.015}" cy="${p[2]*.01}" r="${k==='step'||k==='spot'&&pts.length>6?1.5:k==='turn'?3.4:2.2}" fill="${COLORS[k][0]}" stroke="#150d0c" stroke-width=".6"><title>${COLORS[k][1]}: ${(p[1]/100).toFixed(1)}, ${(p[2]/100).toFixed(1)}</title></circle>`).join('');
  const label=kinds.map(k=>COLORS[k][1]+' at '+pts.filter(p=>p[0]===k).slice(0,3).map(([,p])=>(p[1]/100).toFixed(1)+', '+(p[2]/100).toFixed(1)).join('; ')).join('. ');
  return `<figure class="map${art?' art':''}"><figcaption>${link('zone',m,zone(m))}<span class="soft">coordinates, 0 to 100</span></figcaption><svg viewBox="0 0 150 100" role="img" aria-label="${esc(zone(m)+'. '+label)}">${g}${dots}</svg><div class="key">${kinds.map(k=>`<span><i style="background:${COLORS[k][0]}"></i>${COLORS[k][1]}</span>`).join('')}${art?'<span class="c">Map ©&nbsp;Blizzard Entertainment, Inc.</span>':''}</div></figure>`;
 }).join('')+(order.length>3?`<p class="soft">Also in ${order.slice(3).map(([m])=>esc(zone(m))).join(', ')}.</p>`:'');
}
const posOf=(k,i)=>(k===2?G.objects[i]?.[1]:G.npcs[i]?.[1])||[];

/* ---- quest lines ---- */
function layers(q,links){ // [[closest quests],[one step further],...]; a quest sits at its furthest step
 const depth={},walk=(i,d,path)=>{for(const n of links[i]||[]){if(path.has(n)||n==q||(depth[n]||0)>=d)continue;depth[n]=d;walk(n,d+1,new Set(path).add(n))}};
 walk(+q,1,new Set([+q]));
 const out=[];for(const n in depth)push(out,depth[n]-1,n);return out;
}
function questLine(q){
 const b=layers(q,before).reverse(),a=layers(q,after),n=[...b,...a].reduce((s,l)=>s+l.length,0);
 if(!n)return'';
 const mark=i=>quest(i)+(G.quests[i].l?` <span class="soft">level ${G.quests[i].l}</span>`:'');
 const step=l=>{
  const s=l.slice().sort(byLevel),rest=s.slice(4);
  return `<li>${s.length>1?`<span class="soft">${s.length} quests at this step</span><br>`:''}${s.slice(0,4).map(mark).join('<br>')}${rest.length?`<details><summary>${rest.length} more</summary>${rest.map(mark).join('<br>')}</details>`:''}</li>`;
 };
 return `<h2>Quest line</h2><p class="soft">${count(n+1,'quest')}, in order. You may not need every one: some are only for certain classes, races or factions.</p><ol class="line">${b.map(step).join('')}<li class="here" aria-current="step"><b>${esc(G.quests[q].n)}</b> <span class="soft">this quest</span></li>${a.map(step).join('')}</ol>`;
}

/* ---- search ---- */
// "Level 13–18" where Blizzard gave a range, "Level 16+" where the game only says where it starts.
const levelOf=e=>!e[3]?'':'level '+(e[3][1]?e[3][0]+'–'+e[3][1]:e[3][0]+(e[3][0]<60?'+':''));
const CONTINENTS=['Eastern Kingdoms','Kalimdor'];
const INDEX=[];
for(const [i,e] of Object.entries(G.quests))INDEX.push([plain(e.n),'quest',i,e.n,'Quest'+(e.l?', level '+e.l:'')]);
for(const [i,e] of Object.entries(G.items))INDEX.push([plain(e[0]),'item',i,e[0],e[4]||e[5]||'Item']);
for(const [i,e] of Object.entries(G.npcs))if(e[0])INDEX.push([plain(e[0]),'npc',i,e[0],bossOf[i]?'Boss':e[1][0]?zone(e[1][0][0]):'Creature']);
for(const [i,e] of Object.entries(G.dungeons))INDEX.push([plain(e[0]),'dungeon',i,e[0],(e[1]?'Raid':'Dungeon')+(e[3]?', '+levelOf(e):'')]);
for(const [i,e] of Object.entries(G.maps))INDEX.push([plain(e[0]),'zone',i,e[0],'Zone']);
const WEIGHT={dungeon:0,zone:0,quest:1,item:1,npc:2};
function search(text){
 const t=plain(text).trim();if(t.length<2)return[];
 const words=t.split(/\s+/),out=[];
 for(const r of INDEX){
  if(!words.every(w=>r[0].includes(w)))continue;
  const s=r[0]===t?0:r[0].startsWith(t)?1:r[0].includes(' '+t)?2:3;out.push([s*10+WEIGHT[r[1]],r]);
 }
 return out.sort((a,b)=>a[0]-b[0]||a[1][0].length-b[1][0].length||(a[1][0]<b[1][0]?-1:1)).map(x=>x[1]);
}
const hitName=r=>`<span${r[1]==='item'?` class="q${G.items[r[2]][1]}"`:''}>${esc(r[3])}</span>`;
function wire(input,box){
 let on=-1;
 const close=()=>{box.hidden=true;on=-1};
 const draw=()=>{
  const all=search(input.value),r=all.slice(0,9);on=-1;
  if(input.value.trim().length<2)return close();
  box.innerHTML=r.map(h=>`<a href="#/${h[1]}/${h[2]}">${hitName(h)}<span class="kind">${esc(h[4])}</span></a>`).join('')+(all.length>9?`<a href="#/search/${encodeURIComponent(input.value.trim())}">All ${num(all.length)} results</a>`:'')||'<a href="#/about">Nothing found. Why something may be missing</a>';
  box.hidden=false;
 };
 input.addEventListener('input',draw);input.addEventListener('focus',()=>input.value&&draw());
 input.addEventListener('keydown',e=>{
  const a=[...box.querySelectorAll('a')];
  if(e.key==='Escape')close();
  else if(e.key==='Enter'){const go=on>=0&&!box.hidden?a[on].getAttribute('href'):'#/search/'+encodeURIComponent(input.value.trim());if(input.value.trim()){location.hash=go;input.blur()}}
  else if((e.key==='ArrowDown'||e.key==='ArrowUp')&&!box.hidden&&a.length){e.preventDefault();on=(on+(e.key==='ArrowDown'?1:-1)+a.length)%a.length;a.forEach((x,i)=>x.classList.toggle('on',i===on))}
 });
 box.addEventListener('click',()=>{close();input.value=''});
 document.addEventListener('click',e=>{if(!input.parentElement.contains(e.target))close()});
}

/* ---- pictures ---- */
const glyph=n=>`<span class="gl" style="--x:${n%4};--y:${n>>2}" aria-hidden="true"></span>`;
const SECTION={quests:13,items:8,gear:2,armory:7,npc:6,zones:14,addon:0,contribute:15,about:10,search:1};
const ART={
 fire:['#b5411d','#3d0f0c','M12 1c1 4 7 7 7 13a7 7 0 0 1-14 0c0-3 2-5 2-8 2 1 3 3 3 4 2-2 3-5 2-9zm0 12c-2 2-3 3-3 5a3 3 0 0 0 6 0c0-2-1-3-3-5z'],
 bone:['#5d5a86','#1b1730','M12 2a9 9 0 0 0-9 9c0 3 1 5 3 6v5h3v-3h2v3h2v-3h2v3h3v-5c2-1 3-3 3-6a9 9 0 0 0-9-9zM8.500 9a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5zm7 0a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z'],
 leaf:['#3f7a35','#12301a','M21 2C9 2 3 8 3 15c0 1 .3 3 1 4l-2 2 1.500 1.500L6 20c9 2 15-5 15-18zM7 18c2-5 6-8 10-11-4 5-6 8-10 11z'],
 water:['#1f7f8f','#0c2b40','M1 9c4-5 7-5 11-1s7 3 11-1v4c-5 5-8 5-12 1s-6-3-10 1zM1 17c4-5 7-5 11-1s7 3 11-1v4c-5 5-8 5-12 1s-6-3-10 1z'],
 sand:['#b98a2e','#4f2f10','M12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM11 0h2v5h-2zM11 19h2v5h-2zM0 11h5v2H0zM19 11h5v2h-5zM3 4.500 4.500 3 8 6.500 6.500 8zM16 17.500 17.500 16l3.500 3.500-1.500 1.500zM3 19.500 6.500 16 8 17.500 4.500 21zM16 6.500 19.500 3 21 4.500 17.500 8z'],
 rock:['#7a5a42','#2a1a14','M0 21 8 7l4 6 4-7 8 15zM8 11l-2 4 2-1 2 1zM16 10l-2 4 2-1 2 1z'],
 keep:['#6c3a4c','#241019','M5 22V11L3 9V3h3v2h3V3h2v2h2V3h2v2h3V3h3v6l-2 2v11h-5v-5a2 2 0 0 0-4 0v5z'],
 arcane:['#7a4bb0','#25123f','M12 0l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM4 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM20 14l1 3 3 1-3 1-1 3-1-3-3-1 3-1z']};
const MOOD={fire:[389,409,249,469,230,229],bone:[289,329,533,129,2999],leaf:[43,349,2981,309,3052],water:[48,2970,36,2994],sand:[209,509,531],rock:[70,90,2998,47,2974,3039,3065],arcane:[429,2959,109,3001]};
const moodOf={};for(const m in MOOD)for(const d of MOOD[m])moodOf[d]=m;
const art=d=>ART[moodOf[d]||'keep'];
const symbol=a=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${a[2]}"/></svg>`;
const tile=([i,d])=>{
 const a=art(i),n=d[2].map(b=>b[0]).filter(Boolean);
 return `<li><a class="tile" href="#/dungeon/${i}" style="--a:${a[0]};--b:${a[1]}">${symbol(a)}<b>${esc(d[0])}</b>${d[3]?`<em>${levelOf(d).replace('l','L')}</em>`:''}<span>${n.slice(0,2).map(esc).join(', ')}${n.length>2?` and ${n.length-2} more`:''}</span></a></li>`;
};
// Raids open in WoW Forever. The client lists the older ones too, but nobody can enter them yet.
const OPEN_RAIDS=['249','2981','3052'];
const closed=d=>G.dungeons[d][1]&&!OPEN_RAIDS.includes(String(d));
const tiles=a=>`<ul class="tiles">${a.map(tile).join('')}</ul>`;
/* ---- pages ---- */
const P={};
const list=a=>`<ul class="cols">${a.map(([l,n])=>`<li>${l}<span class="soft">${n}</span></li>`).join('')}</ul>`;
const byName=(a,b)=>a[1][0].localeCompare(b[1][0]);
const opt=(v,t,cur)=>`<option value="${esc(v)}"${String(v)===String(cur)?' selected':''}>${esc(t)}</option>`;
function browser(kind,title,intro,filters,find){
 const keep=browser.keep[kind]??={};
 const body=()=>{const r=find(keep);return `<p class="soft">${count(r.rows.length,kind)}</p>`+table(r.head,r.rows)};
 return [title,`<h1>${title}</h1><p class="soft">${intro}</p><div class="filters">${filters(keep)}</div><div id="out">${body()}</div>`,()=>{
  let t;main.querySelector('.filters').addEventListener('input',e=>{keep[e.target.name]=e.target.value;clearTimeout(t);t=setTimeout(()=>{main.querySelector('#out').innerHTML=body()},120)});
 }];
}
browser.keep={};
const LEVELS=['1-10','11-20','21-30','31-40','41-50','51-60'];
const level=(name,cur)=>`<label>Level<select name="${name}">${opt('','Any',cur)}${LEVELS.map(l=>opt(l,l.replace('-',' to '),cur)).join('')}</select></label>`;
const inside=(l,r)=>{if(!r)return true;const [a,b]=r.split('-');return l>=a&&l<=b};
const questRow=q=>()=>{const e=G.quests[q];return[quest(q),{n:e.l||''},{n:e.m||''},e.z?link('zone',e.z,zone(e.z)):'<span class="soft">Not recorded</span>']};
const QHEAD=['Quest','>Level','>Needs level','Zone'];
const byLevel=(a,b)=>(G.quests[a].l||99)-(G.quests[b].l||99)||G.quests[a].n.localeCompare(G.quests[b].n);
P.quests=l=>{if(LEVELS.includes(l))browser.keep.quest={l};return browser('quest','Quests','Where each quest starts, what it asks for and where to turn it in.',
 k=>`<label class="wide">Name<input name="t" type="search" value="${esc(k.t)}"></label>${level('l',k.l)}<label>Zone<select name="z">${opt('','Any',k.z)}${Object.entries(G.maps).filter(([m])=>zoneQuests[m]).sort(byName).map(([m,e])=>opt(m,e[0],k.z)).join('')}</select></label>`,
 k=>({head:QHEAD,rows:Object.keys(G.quests).filter(q=>{const e=G.quests[q];return(!k.t||plain(e.n).includes(plain(k.t).trim()))&&inside(e.l,k.l)&&(!k.z||e.z==k.z)}).sort(byLevel).map(questRow)}));};
const QUALITY=['Poor','Common','Uncommon','Rare','Epic','Legendary'];
const from=i=>[droppedBy[i]&&'drops',G.questdrops[i]&&'quest drop',soldBy[i]&&'sold'].filter(Boolean).join(', ');
const itemRow=i=>()=>{const e=G.items[i];return[item(i),{n:e[2]||''},{n:e[3]||''},esc([e[4],e[5]].filter((x,n,a)=>x&&a.indexOf(x)===n).join(', ')),`<span class="soft">${from(i)}</span>`]};
const IHEAD=['Item','>Item level','>Needs level','Type','How to get it'];
const slots=[...new Set(Object.values(G.items).map(e=>e[4]).filter(Boolean))].sort();
P.items=()=>browser('item','Items','Who drops it, how often, and who sells it.',
 k=>`<label class="wide">Name<input name="t" type="search" value="${esc(k.t)}"></label>${level('l',k.l)}<label>Slot<select name="s">${opt('','Any',k.s)}${slots.map(s=>opt(s,s,k.s)).join('')}</select></label><label>Quality<select name="q">${opt('','Any',k.q)}${QUALITY.map((q,i)=>opt(i,q,k.q)).join('')}</select></label>`,
 k=>({head:IHEAD,rows:Object.keys(G.items).filter(i=>{const e=G.items[i];return(!k.t||plain(e[0]).includes(plain(k.t).trim()))&&inside(e[3]||0,k.l)&&(!k.s||e[4]===k.s)&&(!k.q||e[1]==k.q)}).sort((a,b)=>!!droppedBy[b]-!!droppedBy[a]||G.items[b][1]-G.items[a][1]||G.items[b][2]-G.items[a][2]||G.items[a][0].localeCompare(G.items[b][0])).map(itemRow)}));
// Wearable things with a recorded drop, each with its best source: enough looted bodies first, then the highest chance.
const ARMOR=['Cloth','Leather','Mail','Plate'],SHARED=['Back','Neck','Finger','Trinket'];
const GEAR=Object.keys(G.items).filter(i=>droppedBy[i]&&G.items[i][4]&&!['Bag','Shirt','Tabard'].includes(G.items[i][4])&&G.items[i][5]!=='Cosmetic');
const best=(i,boss)=>droppedBy[i].filter(d=>!boss||bossOf[d[0]]).sort((a,b)=>(b[2]>=RATE)-(a[2]>=RATE)||b[1]/b[2]-a[1]/a[2])[0];
const kinds=[...new Set(GEAR.map(i=>G.items[i][5]))].filter(t=>!ARMOR.includes(t)&&t!=='Miscellaneous').sort();
const gearSlots=[...new Set(GEAR.map(i=>G.items[i][4]))].sort();
const gearRow=(i,boss)=>()=>{
 const e=G.items[i],[n,c,k]=best(i,boss),more=droppedBy[i].filter(d=>!boss||bossOf[d[0]]).length-1;
 const place=bossOf[n]?link('dungeon',bossOf[n][0],G.dungeons[bossOf[n][0]][0]):G.npcs[n]?.[1][0]?link('zone',G.npcs[n][1][0][0],zone(G.npcs[n][1][0][0])):'<span class="soft">Not recorded</span>';
 return[item(i),{n:e[2]||''},{n:e[3]||''},esc([e[4],e[5]==='Miscellaneous'?'':e[5]].filter(Boolean).join(', ')),npc(n)+(more?` <span class="soft">and ${num(more)} more</span>`:''),place,chance(c,k)];
};
P.gear=t=>{const [l,a]=(t||'').split('.');if(+l)browser.keep.piece={l,...(ARMOR.includes(a)?{a}:{})};return browser('piece','Gear finder','Gear that drops for your level, with its best recorded source. Quest rewards and crafted gear are not in here.',
 k=>`<label>Your level<input name="l" type="number" min="1" max="60" inputmode="numeric" placeholder="Any" value="${esc(k.l)}"></label><label>Armor or weapon<select name="a">${opt('','Any',k.a)}<optgroup label="Armor">${ARMOR.map(t=>opt(t,t,k.a)).join('')}</optgroup><optgroup label="Weapons and off hand">${kinds.map(t=>opt(t,t,k.a)).join('')}</optgroup></select></label><label>Slot<select name="s">${opt('','Any',k.s)}${gearSlots.map(s=>opt(s,s,k.s)).join('')}</select></label><label>Quality<select name="q">${opt('','Any',k.q)}${opt(2,'Uncommon or better',k.q)}${opt(3,'Rare or better',k.q)}</select></label><label>Where<select name="w">${opt('','Anywhere',k.w)}${opt('d','Dungeon and raid bosses',k.w)}</select></label>`,
 k=>{
  const lv=+k.l||0,boss=k.w==='d';
  return{head:['Item','>Item level','>Needs level','Type','Best source','Where','Chance'],rows:GEAR.filter(i=>{const e=G.items[i],n=e[3]||0;
   return(!lv||n<=lv&&n>=lv-10)&&(!k.s||e[4]===k.s)&&(!k.q||e[1]>=k.q)&&(!k.a||e[5]===k.a&&!(ARMOR.includes(k.a)&&e[4]==='Back')||ARMOR.includes(k.a)&&SHARED.includes(e[4]))&&(!boss||best(i,true))}).sort((a,b)=>!!npcName(best(b,boss)[0])-!!npcName(best(a,boss)[0])||G.items[b][2]-G.items[a][2]||G.items[b][1]-G.items[a][1]||G.items[a][0].localeCompare(G.items[b][0])).map(i=>gearRow(i,boss))};
 });};
/* ---- front page: a plan for your level, something new each day, and a quiz ---- */
const ME={l:20,a:''};
try{const m=JSON.parse(localStorage.getItem('gildcrest-me'));if(m?.l>=1&&m.l<=60)ME.l=m.l|0;if(ARMOR.includes(m?.a))ME.a=m.a}catch{}
const keepMe=()=>{try{localStorage.setItem('gildcrest-me',JSON.stringify(ME))}catch{}};
const pick=(a,n)=>a.length?a[n%a.length]:undefined;
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const today=()=>{const d=new Date;return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)};
const openBoss=n=>bossOf[n]&&!closed(bossOf[n][0]);
const inDungeon=n=>link('dungeon',bossOf[n][0],G.dungeons[bossOf[n][0]][0]);
const enough=i=>droppedBy[i].filter(([n,c,k])=>k>=RATE&&c/k>=.01&&(!bossOf[n]||openBoss(n))).sort((a,b)=>b[1]/b[2]-a[1]/a[2])[0];
const percent=(c,k)=>{const p=c/k*100;return(p>=10?p.toFixed(0):p.toFixed(1))+'%'};
const STORIES=Object.keys(G.quests).filter(q=>after[q]&&!before[q]&&G.quests[q].l&&G.quests[q].z);
const storySize={};const chapters=q=>storySize[q]??=layers(q,after).length+1;
const lines=a=>`<ul class="picks">${a.map(([l,n])=>`<li><span>${l}</span><span class="soft">${n}</span></li>`).join('')}</ul>`;
const plan=()=>{
 const l=ME.l,near=q=>{const e=G.quests[q];return e.l>=l-3&&e.l<=l+2&&(e.m||0)<=l};
 const zones=Object.entries(zoneQuests).filter(([m])=>G.maps[m]).map(([m,a])=>[m,a.filter(near).length]).filter(z=>z[1]>2).sort((a,b)=>b[1]-a[1]).slice(0,4);
 const inn=Object.entries(G.dungeons).filter(([d,e])=>e[3]?.[0]&&!closed(d)&&(!e[1]||l===60));
 let runs=inn.filter(([,e])=>e[3][0]<=l&&l<=(e[3][1]||e[3][0]+7)).sort((a,b)=>b[1][1]-a[1][1]||b[1][3][0]-a[1][3][0]).slice(0,4);
 const soon=!runs.length;if(soon)runs=inn.filter(([,e])=>e[3][0]>l).sort((a,b)=>a[1][3][0]-b[1][3][0]).slice(0,2);
 const used={},gear=[];
 for(const i of GEAR.filter(i=>{const e=G.items[i];return e[3]<=l&&e[3]>=Math.max(1,l-6)&&e[1]>=2&&(!ME.a||e[5]===ME.a&&e[4]!=='Back'||SHARED.includes(e[4]))}).sort((a,b)=>G.items[b][1]-G.items[a][1]||G.items[b][2]-G.items[a][2])){
  const s=!used[G.items[i][4]]&&enough(i);if(s&&s[1]/s[2]>=.05&&npcName(s[0])){used[G.items[i][4]]=1;gear.push([i,s]);if(gear.length===4)break}
 }
 const tales=STORIES.filter(q=>{const e=G.quests[q];return e.l>=l-3&&e.l<=l+1&&(e.m||0)<=l}).filter(q=>chapters(q)>2).sort((a,b)=>chapters(b)-chapters(a)||a-b).filter((q,n,all)=>all.findIndex(x=>G.quests[x].n===G.quests[q].n)===n).slice(0,4);
 const band=LEVELS.find(r=>inside(l,r));
 const card=(n,t,x,b,to,m)=>`<section class="card">${glyph(n)}<h3>${t}</h3><p class="soft">${x}</p>${b}<p class="more"><a href="#/${to}">${m}</a></p></section>`;
 const none=t=>`<p>${t}</p>`;
 return card(14,'Where to quest',l<=10?'Most quests for you. Your race decides which one you start in.':'Zones with the most quests you can do now.',zones.length?lines(zones.map(([m,n])=>[link('zone',m,zone(m)),count(n,'quest')])):none('No quests recorded for this level yet.'),'quests/'+band,`All quests for ${band.replace('-',' to ')}`)
 +card(6,l===60?'Dungeons and raids to run':'Dungeons to run',soon?'Nothing fits yet. These come first.':'They fit your level right now.',lines(runs.map(([d,e])=>[link('dungeon',d,e[0]),(e[1]?'raid, ':'')+levelOf(e)])),'dungeons','All dungeons and raids')
 +card(7,'Gear worth hunting',ME.a?`${ME.a} and jewelry you can wear now.`:'Pick what you wear above to narrow this down.',gear.length?lines(gear.map(([i,[n,c,k]])=>[`${item(i)} <span class="from">${npc(n)}</span>`,percent(c,k)])):none(l<10?'Quest rewards and vendors do the job for now. Worthwhile drops start around level 10.':'Nothing with a trustworthy drop chance at this level yet.'),'gear/'+l+(ME.a?'.'+ME.a:''),'More gear for level '+l)
 +card(13,'A story to follow','Long quest lines you can begin now.',tales.length?lines(tales.map(q=>[quest(q),chapters(q)+' steps'])):none('No long quest line starts at this level.'),tales.length?'quest/'+tales[0]:'quests/'+band,tales.length?'Open the longest one':'Browse quests');
};
const daily=()=>{
 const d=today(),fights=Object.keys(bossOf).filter(n=>openBoss(n)&&npcName(n)&&G.mobs[n]&&G.mobs[n][0]>=RATE).sort((a,b)=>a-b),b=pick(fights,d*37);
 const loot=b?Object.entries(G.mobs[b][1]).filter(([i])=>G.items[i]&&G.items[i][1]>=2&&G.items[i][4]).sort((x,y)=>G.items[y[0]][1]-G.items[x[0]][1]||y[1]-x[1]).slice(0,3):[];
 const rare=GEAR.map(i=>[i,droppedBy[i].filter(([n,c,k])=>k>=100&&c/k<=.01&&(!bossOf[n]||openBoss(n))).sort((x,y)=>y[2]-x[2])[0]]).filter(([i,s])=>s&&G.items[i][1]>=3&&npcName(s[0])).sort((x,y)=>x[0]-y[0]),far=[0,1,2].map(n=>pick(rare,d*53+n*Math.ceil(rare.length/3)));
 const date=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
 return `<h2>Today’s picks</h2><p class="soft">${date}. New ones tomorrow.</p><div class="today">`
 +(b?`<section class="card"><p class="tag">Boss of the day</p><h3>${npc(b)}</h3><p>Waits in ${inDungeon(b)}. Players have looted it ${count(G.mobs[b][0],'time')}.</p>${lines(loot.map(([i,c])=>[item(i),percent(c,G.mobs[b][0])]))}</section>`:'')
 +(rare.length>3?`<section class="card"><p class="tag">Long shots of the day</p><h3>One in a hundred, or worse</h3><p>Real finds that almost nobody has seen.</p>${lines(far.map(([i,[n,c,k]])=>[`${item(i)} <span class="from">${npc(n)}</span>`,`${num(c)} in ${num(k)}`]))}</section>`:'')+'</div>';
};
const QUIZ={streak:0};
const ask=()=>{
 QUIZ.pool??=GEAR.filter(i=>G.items[i][1]>=3).map(i=>[i,droppedBy[i].filter(([n,c,k])=>openBoss(n)&&npcName(n)&&k>=RATE&&c/k>=.05).sort((a,b)=>b[1]/b[2]-a[1]/a[2])[0]]).filter(x=>x[1]);
 QUIZ.bosses??=Object.keys(bossOf).filter(n=>openBoss(n)&&npcName(n));
 const [i,s]=QUIZ.pool[Math.random()*QUIZ.pool.length|0],drops=new Set(droppedBy[i].map(d=>npcName(d[0]))),wrong=[];
 for(const n of shuffle(QUIZ.bosses.slice())){const t=npcName(n);if(!drops.has(t)&&!wrong.some(w=>npcName(w)===t))wrong.push(n);if(wrong.length===3)break}
 Object.assign(QUIZ,{i,s,all:shuffle([s[0],...wrong]),done:false});
 const e=G.items[i];
 return `<p class="tag">Who drops it?</p><h3 class="q${e[1]}">${esc(e[0])}</h3><p class="soft">${esc([QUALITY[e[1]],e[5]==='Miscellaneous'?'':e[5],e[4]].filter(Boolean).join(', '))}${e[3]?', needs level '+e[3]:''}</p><div class="answers">${QUIZ.all.map(n=>`<button type="button" data-guess="${n}">${esc(npcName(n))}<span>${esc(G.dungeons[bossOf[n][0]][0])}</span></button>`).join('')}</div><p id="verdict" role="status"></p>`;
};
const guess=n=>{
 if(QUIZ.done)return;QUIZ.done=true;const [b,c,k]=QUIZ.s,ok=n===b;QUIZ.streak=ok?QUIZ.streak+1:0;
 for(const x of document.querySelectorAll('[data-guess]')){x.disabled=true;x.classList.add(x.dataset.guess===b?'right':x.dataset.guess===n?'wrong':'rest')}
 document.getElementById('verdict').innerHTML=`${ok?'Correct!':'Not this time. It was '+npc(b)+'.'} ${item(QUIZ.i)} drops ${percent(c,k)} of the time.${QUIZ.streak>1?` <b>${QUIZ.streak} in a row.</b>`:''} <button type="button" data-next>Next item</button>`;
};
P['']=()=>{
 const bodies=Object.values(G.mobs).reduce((s,m)=>s+m[0],0),built=new Date(G.meta.built+'T12:00').toLocaleDateString('en-US',{month:'long',day:'numeric'});
 return ['',`<div class="home"><section class="hero full"><img class="pennant l" src="img/pennant.webp" alt="" width="110" height="440"><img class="pennant r" src="img/pennant.webp" alt="" width="110" height="440"><div class="words"><h1>What’s next for you?</h1><p>Set your level and get a plan: where to quest, what to run and which gear to hunt in WoW Forever.</p>
 <div class="setme"><label class="wide">Your level<input id="slide" type="range" min="1" max="60" value="${ME.l}"></label><label>You wear<select id="wear">${opt('','Anything',ME.a)}${ARMOR.map(a=>opt(a,a,ME.a)).join('')}</select></label></div>
 <div class="find"><input id="big" type="search" placeholder="Or look something up: “Linen Cloth”" aria-label="Search quests, items, creatures, dungeons and zones" autocomplete="off" spellcheck="false"><div class="hits" id="bighits" hidden></div></div></div>
 <div class="dial"><img class="ring" src="img/ring.webp?v=7" width="640" height="640" alt=""><div class="face"><span>Level</span><output id="lv" for="slide">${ME.l}</output><div><button type="button" data-step="-1" aria-label="One level lower">−</button><button type="button" data-step="1" aria-label="One level higher">+</button></div></div></div></section>
 <h2 id="plantitle">Your plan at level ${ME.l}</h2><p class="soft">Level it up as you go. This browser remembers your choice.</p><div class="plan" id="plan">${plan()}</div>
 ${daily()}
 <h2>Loot quiz</h2><p class="soft">Rare and epic gear, real drop chances. How long can you keep it going?</p><section class="card quiz" id="quiz">${ask()}</section>
 <p class="proof">Built from <b>${num(bodies)}</b> looted bodies recorded by players. Last updated ${built}.</p>
 <section class="addon full"><h2>Take the plan into the game</h2><p>The Gildcrest addon puts quest pins, drop rates and dungeon maps right on your screen, so you never have to alt-tab.</p><a class="cta" href="#/addon">See what it does</a></section></div>`,
 ()=>{
  wire(document.getElementById('big'),document.getElementById('bighits'));
  const slide=document.getElementById('slide'),wear=document.getElementById('wear');
  const redo=()=>{keepMe();slide.value=ME.l;document.getElementById('lv').textContent=ME.l;document.getElementById('plantitle').textContent='Your plan at level '+ME.l;document.getElementById('plan').innerHTML=plan()};
  slide.addEventListener('input',()=>{ME.l=+slide.value;redo()});
  wear.addEventListener('change',()=>{ME.a=wear.value;redo()});
  for(const b of document.querySelectorAll('[data-step]'))b.addEventListener('click',()=>{ME.l=Math.min(60,Math.max(1,ME.l+ +b.dataset.step));redo()});
  document.getElementById('quiz').addEventListener('click',e=>{
   const g=e.target.closest('[data-guess]');if(g)guess(g.dataset.guess);
   else if(e.target.closest('[data-next]')){const q=document.getElementById('quiz');q.innerHTML=ask();q.querySelector('button').focus({preventScroll:true})}
  });
 }];
};
P.dungeons=()=>{
 const low=d=>d[1][3]?d[1][3][0]:99,all=Object.entries(G.dungeons).sort((a,b)=>low(a)-low(b)||byName(a,b));
 const part=(t,a,h)=>a.length?`<h${h}>${t}</h${h}>${tiles(a)}`:'';
 const lands=CONTINENTS.map((c,n)=>{const own=all.filter(d=>d[1][4]===n&&!closed(d[0]));return `<h2>${c}</h2>${part('Dungeons',own.filter(d=>!d[1][1]),3)}${part('Raids',own.filter(d=>d[1][1]),3)}`}).join('');
 return['Dungeons',`<h1>Dungeons and raids</h1><p class="soft">Bosses in order, with the loot players have recorded from each one.</p><p class="soft">A range like 13–18 comes from Blizzard. A plus, like 16+, is the level the game’s files start that dungeon at.</p>${lands}<h2>Raids that aren’t open yet</h2><p class="soft">These are in the game’s files, but WoW Forever hasn’t opened them.</p>${CONTINENTS.map((c,n)=>part(c,all.filter(d=>closed(d[0])&&d[1][4]===n),3)).join('')}`];
};
// The narrowest range of levels that holds 60% of a zone's quests. Too wide to help (cities): no range.
const zoneLevels=m=>{
 const l=(zoneQuests[m]||[]).map(q=>G.quests[q].l).filter(Boolean).sort((a,b)=>a-b),n=Math.ceil(l.length*.6);if(l.length<8)return null;
 let r=[l[0],l[n-1]];for(let i=1;i+n<=l.length;i++)if(l[i+n-1]-l[i]<r[1]-r[0])r=[l[i],l[i+n-1]];
 return r[1]-r[0]>20?null:r;
};
P.zones=()=>{
 const by={};for(const e of Object.entries(G.maps))push(by,e[1][1],e);
 const card=([m,e])=>{const l=zoneLevels(m);return `<li><a class="place" href="#/zone/${m}"><b>${esc(e[0])}</b><span>${l?`Mostly level ${l[0]===l[1]?l[0]:l[0]+'–'+l[1]}`:(zoneQuests[m]||[]).length<8?'Few quests recorded':'Many levels'}</span><em>${count((zoneQuests[m]||[]).length,'quest')}</em></a></li>`};
 const low=m=>zoneLevels(m)?.[0]??99;
 return['Zones',`<h1>Zones</h1><p class="soft">Lowest levels first. The levels are where most of a zone’s recorded quests fall.</p>${Object.keys(by).sort().map(c=>`<h2>${esc(c)}</h2><ul class="places">${by[c].sort((a,b)=>low(a[0])-low(b[0])||byName(a,b)).map(card).join('')}</ul>`).join('')}`];
};
P.zone=m=>{
 const e=G.maps[m];if(!e)return;
 const q=(zoneQuests[m]||[]).slice().sort(byLevel);
 const pts=q.flatMap(i=>[...(G.quests[i].s||[]).flatMap(([k,n])=>posOf(k,n)),...(G.quests[i].rs||[])]).filter(p=>p[0]==m);
 const sellers=Object.keys(shop).filter(n=>npcName(n)&&G.npcs[n][1][0]?.[0]==m).sort((a,b)=>npcName(a).localeCompare(npcName(b)));
 const lv=zoneLevels(m);return[e[0],`<p class="crumb"><a href="#/zones">Zones</a> / ${esc(e[1])}</p><h1>${esc(e[0])}</h1><ul class="facts"><li><b>${count(q.length,'quest')}</b></li>${lv?`<li>Mostly level <b>${lv[0]===lv[1]?lv[0]:lv.join('–')}</b></li>`:''}${sellers.length?`<li><b>${count(sellers.length,'vendor')}</b></li>`:''}</ul><div class="split"><div><h2>Quests</h2>${q.length?table(QHEAD.slice(0,3),q.map(i=>()=>questRow(i)().slice(0,3))):'<p class="soft">No quests recorded here yet.</p>'}</div><aside>${charts([['start',pts]])}${sellers.length?`<h2>Vendors</h2><p>${sellers.map(npc).join(', ')}</p>`:''}</aside></div>`];
};
P.quest=q=>{
 const e=G.quests[q];if(!e)return;
 const step=([k,i,n])=>{
  const times=n>1?n+' × ':'';
  if(k===1){
   const t=Object.entries(G.questdrops[i]||{}).sort((a,b)=>(b[1]?b[1][0]/b[1][1]:0)-(a[1]?a[1][0]/a[1][1]:0)||!!npcName(b[0])-!!npcName(a[0]));
   const o=(G.questobjects[i]||[]).filter(x=>G.objects[x]?.[1].length);
   const d=t.slice(0,6).map(([c,r])=>npc(c)+(r?` <span class="soft">(${r[1]>=RATE?(r[0]/r[1]*100).toFixed(0)+'%':'seen '+r[0]+' in '+r[1]})</span>`:'')).join(', ');
   return `<li>Collect ${times}${item(i)}${d?`<br><span class="soft">From</span> ${d}${t.length>6?` <span class="soft">and ${t.length-6} more</span>`:''}`:''}${o.length?`<br><span class="soft">Picked up at ${esc(at(G.objects[o[0]][1][0]))}${o.length>1||G.objects[o[0]][1].length>1?' and other spots':''}</span>`:''}</li>`;
  }
  return `<li>${k===2?'Defeat':k===3?'Use':'Talk to'} ${times}${k===3?thing(2,i):npc(i)}</li>`;
 };
 const places=(own,ref)=>own?own.map(([k,i])=>who(k,i)).join('<br>'):ref?ref.map(p=>`${p[3]?esc(p[3])+' ':''}<span class="soft">in ${esc(at(p))}</span>`).join('<br>'):'<span class="soft">Not recorded yet</span>';
 const pts=(own,ref)=>own?own.flatMap(([k,i])=>posOf(k,i).slice(0,3)):ref||[];
 let todo=e.g||[];
 if(!todo.length)todo=(e.o||[]).flatMap(([k,i])=>k===1?[...Object.keys(G.questdrops[i]||{}).slice(0,6).flatMap(n=>posOf(1,n).slice(0,8)),...(G.questobjects[i]||[]).flatMap(o=>posOf(2,o).slice(0,8))]:posOf(k===3?2:1,i));
 const map=charts([['step',todo],['turn',pts(e.e,e.re)],['start',pts(e.s,e.rs)]]);
 const wiki=!e.s&&e.rs||!e.e&&e.re;
 return[e.n,`<p class="crumb"><a href="#/quests">Quests</a>${e.z?' / '+link('zone',e.z,zone(e.z)):''}</p><h1>${esc(e.n)}</h1><ul class="facts">${e.l?`<li>Level <b>${e.l}</b></li>`:''}${e.m?`<li>From level <b>${e.m}</b></li>`:''}<li>Quest ID <b>${q}</b></li></ul>
 <div class="split"><div><div class="ends"><section class="card start"><h2>Starts with</h2><p>${places(e.s,e.rs)}</p></section><section class="card turn"><h2>Turn in to</h2><p>${places(e.e,e.re)}</p></section></div>${e.o?`<h2>What to do</h2><ul class="steps">${e.o.map(step).join('')}</ul>`:''}
 ${questLine(q)}
 ${wiki?'<p class="note">Players have not recorded every spot for this quest. Some come from Warcraft Wiki and may be slightly off.</p>':''}</div><aside>${map||'<p class="note">No spots recorded for this quest yet.</p>'}</aside></div>`];
};
P.item=i=>{
 const e=G.items[i];if(!e)return;
 const d=(droppedBy[i]||[]).slice().sort((a,b)=>(b[2]>=RATE)-(a[2]>=RATE)||b[1]/b[2]-a[1]/a[2]);
 const qd=Object.entries(G.questdrops[i]||{}).sort((a,b)=>(b[1]?b[1][0]/b[1][1]:0)-(a[1]?a[1][0]/a[1][1]:0)||!!npcName(b[0])-!!npcName(a[0]));
 const v=(soldBy[i]||[]).slice().sort((a,b)=>!!b[1]-!!a[1]||!!npcName(b[0])-!!npcName(a[0])||npcName(a[0]).localeCompare(npcName(b[0])));
 const obj=(G.questobjects[i]||[]).flatMap(o=>posOf(2,o));
 const place=n=>bossOf[n]?link('dungeon',bossOf[n][0],G.dungeons[bossOf[n][0]][0]):G.npcs[n]?.[1][0]?link('zone',G.npcs[n][1][0][0],zone(G.npcs[n][1][0][0])):'<span class="soft">Not recorded</span>';
 const vendor=n=>npcName(n)?npc(n):`<a href="#/npc/${n}">Vendor ${n}</a>`;
 let h='';
 if(d.length)h+=`<h2>Dropped by</h2>${table(['Creature','Where','Chance','>Bodies looted'],d.map(([n,c,k])=>()=>[npc(n),place(n),chance(c,k),{n:num(k)}]),25)}`;
 if(qd.length)h+=`<h2>Quest drop from</h2>${table(['Creature','Where','Chance'],qd.map(([n,r])=>()=>[npc(n),place(n),r?chance(r[0],r[1]):'<span class="soft">Not measured</span>']),25)}`;
 if(v.length)h+=`<h2>Sold by</h2>${table(['Vendor','Where','>Price'],v.map(([n,p])=>()=>[vendor(n),G.npcs[n]?.[1][0]?esc(at(G.npcs[n][1][0])):'<span class="soft">Not recorded</span>',{n:p?money(p[0])+(p[1]>1?' for '+p[1]:''):''}]),25)}`;
 h+=setNote(i);
 if(wantedBy[i])h+=`<h2>Needed for</h2><p>${wantedBy[i].map(quest).join('<br>')}</p>`;
 return[e[0],`<p class="crumb"><a href="#/items">Items</a></p><h1 class="q${e[1]}">${esc(e[0])}</h1><ul class="facts"><li><b>${QUALITY[e[1]]||''}</b></li>${[e[4],e[5]].filter((x,n,a)=>x&&a.indexOf(x)===n).map(x=>`<li><b>${esc(x)}</b></li>`).join('')}${e[2]?`<li>Item level <b>${e[2]}</b></li>`:''}${e[3]?`<li>Needs level <b>${e[3]}</b></li>`:''}${e[6]?`<li>Sells to vendors for <b>${money(e[6])}</b></li>`:''}<li>Item ID <b>${i}</b></li>${view3d(i)?`<li>${view3d(i)}</li>`:''}${SLOTS.some((_,s)=>fits(s,i))?`<li><a href="#/armory/add-${i}">Add to Armory</a></li>`:''}</ul>${obj.length||pictured(i)?`<div class="split"><div>${h}</div><aside>${pictured(i)?`<figure class="map worn">${stage([i],e[0]+' on a '+LOOK.n,pictured(i)===2)}<figcaption class="soft">On a ${esc(LOOK.n)}${pictured(i)===2?', from behind':''}. Screenshot ©&nbsp;Blizzard Entertainment, Inc.</figcaption></figure>`:''}${charts([['spot',obj]])}</aside></div>`:h||'<p class="note">No source recorded yet.</p>'}`];
};
function loot(n){
 const m=G.mobs[n];if(!m)return[];
 return Object.entries(m[1]).sort((a,b)=>(G.items[b[0]][1]>1)-(G.items[a[0]][1]>1)||b[1]-a[1]||G.items[b[0]][1]-G.items[a[0]][1]).map(([i,h])=>()=>[item(i),esc(G.items[i][4]||G.items[i][5]),chance(h,m[0])]);
}
P.npc=n=>{
 const e=G.npcs[n];if(!e)return;
 const l=loot(n),b=bossOf[n],s=shop[n]||[],qi=questDropOf[n]||[];
 let h='';
 const qs=(t,a)=>a?`<h2>${t}</h2><p>${[...new Set(a)].sort(byLevel).map(quest).join('<br>')}</p>`:'';
 h+=qs('Starts quests',starts[n])+qs('Takes quests',ends[n])+qs('Needed for',targetOf[n]);
 if(qi.length)h+=`<h2>Quest drops</h2>${table(['Item','Chance'],qi.map(([i,r])=>()=>[item(i),r?chance(r[0],r[1]):'<span class="soft">Not measured</span>']))}`;
 if(l.length)h+=`<h2>Drops</h2><p class="soft">From ${count(G.mobs[n][0],'body','bodies')} players looted.</p>${table(['Item','Type','Chance'],l,40)}`;
 if(s.length)h+=`<h2>Sells</h2>${table(['Item','Type','>Price'],s.slice().sort((a,b)=>G.items[a[0]][0].localeCompare(G.items[b[0]][0])).map(([i,p])=>()=>[item(i),esc(G.items[i][4]||G.items[i][5]),{n:p?money(p[0])+(p[1]>1?' for '+p[1]:''):''}]),40)}`;
 const map=charts([['spot',e[1]]]);
 return[e[0]||'Unnamed creature',`<p class="crumb">${b?'<a href="#/dungeons">Dungeons</a> / '+link('dungeon',b[0],G.dungeons[b[0]][0]):e[1][0]?'<a href="#/zones">Zones</a> / '+link('zone',e[1][0][0],zone(e[1][0][0])):'Creature'}</p><h1>${esc(e[0]||'Unnamed creature '+n)}</h1>${e[0]?'':'<p class="note">Players have recorded this creature, but its name is not in the data yet.</p>'}<ul class="facts">${b?'<li><b>Boss</b></li>':''}<li>Creature ID <b>${n}</b></li></ul>${map?`<div class="split"><div>${h||'<p class="note">Nothing else recorded yet.</p>'}</div><aside>${map}</aside></div>`:(h||'<p class="note">Nothing else recorded yet.</p>')+(b?'':'<p class="note gap">Nobody has recorded where this creature stands yet.</p>')}`];
};
P.dungeon=d=>{
 const e=G.dungeons[d];if(!e)return;
 const body=e[2].map(([name,ids],n)=>{
  const got=ids.filter(i=>G.mobs[i]);
  const rows=got.flatMap(i=>Object.keys(G.mobs[i][1]).length?loot(i):[]);
  return `<section class="boss" id="boss${n}"><h2>${ids[0]?link('npc',ids[0],name||'Unnamed boss'):esc(name)}</h2>${rows.length?`<p class="soft">From ${count(got.reduce((a,i)=>a+G.mobs[i][0],0),'body','bodies')} looted.</p>${table(['Item','Type','Chance'],rows,8)}`:'<p class="soft">No loot recorded yet.</p>'}</section>`;
 }).join('');
 return[e[0],`<p class="crumb"><a href="#/dungeons">Dungeons</a></p><h1>${esc(e[0])}</h1><p class="soft">${e[1]?'Raid':'Dungeon'} in ${e[4]?'':'the '}${CONTINENTS[e[4]]}${e[3]?', '+levelOf(e):''}, ${count(e[2].length,'boss','bosses')}</p>${closed(d)?`<p>This raid isn’t open in WoW Forever yet, so nobody has recorded its loot.</p><ul class="steps">${e[2].map(b=>`<li>${esc(b[0])}</li>`).join('')}</ul>`:(e[2].length>2?`<nav class="jump" aria-label="Bosses">${e[2].map((b,n)=>`<a href="#boss${n}" data-jump="boss${n}">${esc(b[0]||'Unnamed boss')}</a>`).join('')}</nav>`:'')+body}`];
};
P.search=t=>{
 const r=search(t||'');
 return['Search',`<h1>Results for “${esc(t)}”</h1>${r.length?`<p class="soft">${count(r.length,'result')}</p>`+table(['Name','What it is'],r.map(h=>()=>[`<a href="#/${h[1]}/${h[2]}">${hitName(h)}</a>`,esc({quest:'',item:'Item: ',npc:'',dungeon:'',zone:''}[h[1]]+h[4])])):'<p>Nothing found. Check the spelling, or try one word of the name.</p><p><a href="#/about">Why something may be missing</a></p>'}`];
};
P.addon=()=>{
 let notes='',open=false;const shut=()=>{if(open){notes+='</ul>';open=false}};
 for(const l of G.meta.notes){if(!l)continue;if(l.startsWith('- ')){if(!open){notes+='<ul class="steps">';open=true}notes+=`<li>${esc(l.slice(2))}</li>`}else{shut();notes+=`${notes?'</section>':''}<section><h3>${esc(l)}</h3>`}}shut();if(notes)notes+='</section>';
 const F=[['Questing','Map and minimap pins for your quests, a Duty List with drop rates and turn-ins, and an arrow to your next step.'],['Dungeons and groups','Inside maps with floors, bosses that tick off as they fall, and a group finder that reads chat.'],['Combat','A one-button rotation with a priority list for every spec, a damage meter, a threat meter on nameplates, and tools for all nine classes.'],['Gear and gold','Green arrows on better gear, a Gear Finder, an Auction Center with price history, and vendor restocking.'],['Professions','Leveling guides ranked by cost per skill point.'],['The interface itself','Matching unit frames, action bars, bags, chat, character sheet and shop windows.']];
 return['The addon',`<h1>Gildcrest UI</h1><p class="soft">A complete interface for WoW Forever that needs no other addons.</p><ul class="facts"><li>Newest version <b>${esc(G.meta.version)}</b></li><li><b>Free</b> on CurseForge</li></ul><div class="get"><p><a class="cta" href="https://www.curseforge.com/wow/addons/gildcrest-ui" rel="noopener">Get it on CurseForge</a>${DISCORD?` <a class="cta discord" href="${DISCORD}" rel="noopener">Join the Discord</a></p><p class="soft">Ask questions, report bugs and look things up with <code>/quest</code>, <code>/item</code> and <code>/boss</code>.`:''} Something not working? <a href="#/bug">Report a bug</a>.</p></div>
 <div class="perks">${F.map(([a,b],k)=>`<section class="card">${glyph([13,6,2,7,15,0][k])}<h3>${a}</h3><p>${b}</p></section>`).join('')}</div>
 <h2>Getting started</h2><ol class="begin"><li><span>Install Gildcrest UI and restart the game.</span></li><li><span>Type <code>/gc</code> or click the Gildcrest button on the minimap.</span></li><li><span>Type <code>/gc help</code> for every command.</span></li></ol>
 <h2>What’s new in ${esc(G.meta.version)}</h2><div class="notes">${notes}</div>`];
};
// Where contributions are sent. Empty = the page explains itself but can't send yet.
// The same address must be in connect-src in index.html.
const MAILBOX='https://mailbox.gildcrest.workers.dev';
const WHY={empty:'',big:'That is too long to be one part. Copy one part at a time.',notours:'This isn’t text from <code>/gccontribute</code>. Copy the whole box, starting at the word GILDCREST.',cut:'Some of the text is missing or changed. In the game, press <b>SELECT ALL</b>, copy it again and paste it here.'};
const FAILED={busy:'That’s the most we can take for today. Please try again tomorrow.',full:'The mailbox is full right now. Please try again in a few days.'};
P.contribute=()=>['Contribute',`<h1>Help fill in the map</h1><p class="soft">Send what your characters have found, and it can become part of this site and the addon.</p>
 <div class="give"><section><h2>1. Copy it in the game</h2><p>With the newest Gildcrest UI, type <code>/gccontribute</code>. The text is already selected, so press <b>Ctrl+C</b>.</p>
 <h2>2. Paste it here</h2><label for="give">Text from the game</label><textarea id="give" rows="8" spellcheck="false" autocomplete="off" placeholder="GILDCREST,1,…"></textarea>
 <div id="givesays" role="status"></div><button id="givesend" disabled>Send</button></section>
 <aside class="card"><h3>What’s in the text</h3><ul class="steps"><li>Where NPCs stand, and what vendors sell</li><li>Where quests were taken and handed in</li><li>How often quest items dropped</li><li>Where you found herbs, ore and fish</li><li>The addon version and your game’s language</li><li>A random number, so a newer copy can replace your older one</li></ul>
 <h3>What isn’t</h3><p>Your character, account or realm name, gold and chat. You can read all of it before you send it.</p>
 <h3>What happens next</h3><p>Nothing appears by itself. A report is used once several players agree on it and we have checked it.</p></aside></div>
 <p class="note">By sending, you agree that we may share these facts under <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener">CC BY-SA 4.0</a>, like the rest of this site.</p>`,()=>{
 const box=document.getElementById('give'),says=document.getElementById('givesays'),send=document.getElementById('givesend');let d=null,done={};
 const tell=(html,bad)=>{says.className=html?'note'+(bad?' bad':''):'';says.innerHTML=html};
 const list=c=>[c.npcs&&count(c.npcs,'NPC'),c.vendors&&count(c.vendors,'vendor'),c.quests&&count(c.quests,'quest spot'),c.drops&&count(c.drops,'drop count'),c.gather&&count(c.gather,'gathering spot')].filter(Boolean).join(', ');
 box.oninput=()=>{
  d=GCData.read(box.value);send.disabled=!!d.error||!MAILBOX;
  if(d.error)return tell(d.error==='line'?`Line ${d.line} doesn’t look right. Copy the text from the game again.`:WHY[d.error],true);
  tell(`<b>Looks good.</b> ${list(d.counts)}${d.parts>1?` (part ${d.part} of ${d.parts})`:''}.${MAILBOX?'':' Sending isn’t open yet. Please come back soon.'}`);
 };
 send.onclick=async()=>{
  const sent=d;send.disabled=true;tell('Sending…');
  try{
   const r=await fetch(MAILBOX+'/send',{method:'POST',headers:{'content-type':'text/plain'},body:sent.text,credentials:'omit',referrerPolicy:'no-referrer'}),a=await r.json();
   if(!r.ok)throw a.error;
   if(done.id!==sent.id||done.parts!==sent.parts)done={id:sent.id,parts:sent.parts,got:{}};
   done.got[sent.part]=1;box.value='';d=null;
   const left=[];for(let i=1;i<=sent.parts;i++)if(!done.got[i])left.push(i);
   tell(`<b>Thank you!</b> We received ${list(sent.counts)}.${left.length?` Still to send: part ${left.join(', ')}. In the game, press <b>NEXT PART</b>.`:' Come back when you have found more; the new copy replaces this one.'}`);
  }catch(e){send.disabled=false;tell(FAILED[e]||'It didn’t go through. Check your connection and press Send again; your text is still here.',true)}
 };
}];
const BUGSVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.6 5.2 6.9 3.5l1.1-1.1 2 2a5.6 5.6 0 0 1 4 0l2-2 1.1 1.1-1.7 1.7A5 5 0 0 1 16.9 8H7.100a5 5 0 0 1 1.500-2.800zM7 9.500h4.200v11.400A6 6 0 0 1 7 17.300l-2.700 2-.9-1.200L6.400 16v-2H3v-1.500h3.400v-1.600L3.600 8.700l.9-1.200zm5.800 0H17l2.500-2 .9 1.200-2.800 2.200v1.600H21V14h-3.400v2l3 2.100-.9 1.200-2.700-2a6 6 0 0 1-4.200 3.600z"/></svg>';
const BUGKEPT='gildcrest-bug'; // a half-written report, kept in this tab only
P.bug=()=>['Report a bug',`<h1>Report a bug</h1><p class="soft">Tell us what went wrong and it goes straight to the people who make Gildcrest.</p>
 <form class="give bug" id="bug"><section>
 <label for="b-area">Where is the problem?</label><select id="b-area"><option value="addon">The addon, in the game</option><option value="website">This website</option><option value="discord">The Discord server or its bot</option></select>
 <label for="b-what">What went wrong? <b>(needed)</b></label><textarea id="b-what" rows="5" maxlength="1500" minlength="10" required placeholder="What did you see, and what did you expect?"></textarea>
 <label for="b-steps">How can we make it happen?</label><textarea id="b-steps" rows="4" maxlength="1500" placeholder="1. Open the bank&#10;2. Click SORT&#10;3. …"></textarea>
 <div id="b-game"><label for="b-version">Gildcrest version</label><input id="b-version" maxlength="40" autocomplete="off" placeholder="For example ${esc(G.meta.version)}">
 <label for="b-error">Error text</label><textarea id="b-error" class="code" rows="4" maxlength="3000" spellcheck="false" placeholder="Type /gcerrors in the game, copy the error and paste it here"></textarea></div>
 <label for="b-contact">Your Discord name, if we may ask you about it</label><input id="b-contact" maxlength="60" autocomplete="off" spellcheck="false">
 <div id="givesays" role="status"></div><button>Send report</button></section>
 <aside class="card"><h3>A good report says</h3><ul class="steps"><li>What you clicked or typed just before</li><li>Your class and level, if it’s about combat or gear</li><li>Whether it happens every time</li></ul>
 <h3>Who reads it</h3><p>Only the Gildcrest team. It isn’t shown on this site.</p><h3>Leave out</h3><p>Passwords, your email address and your BattleTag. We never need them.</p>
 ${DISCORD?`<h3>Have a screenshot?</h3><p>This form can’t take pictures. Post it with <code>/bug-report</code> on <a href="${DISCORD}" rel="noopener">our Discord</a> instead.</p>`:''}</aside></form>`,()=>{
 const F=['area','what','steps','version','error','contact'],at=k=>document.getElementById('b-'+k),form=document.getElementById('bug'),says=document.getElementById('givesays'),send=form.querySelector('button');
 const tell=(html,bad)=>{says.className=html?'note'+(bad?' bad':''):'';says.innerHTML=html},game=()=>{document.getElementById('b-game').hidden=at('area').value!=='addon'};
 try{const o=JSON.parse(sessionStorage.getItem(BUGKEPT)||'{}');for(const k of F)if(typeof o[k]==='string'&&o[k])at(k).value=o[k]}catch{}
 game();
 form.oninput=()=>{game();try{sessionStorage.setItem(BUGKEPT,JSON.stringify(Object.fromEntries(F.map(k=>[k,at(k).value]))))}catch{}};
 form.onsubmit=async e=>{
  e.preventDefault();const o=Object.fromEntries(F.map(k=>[k,at(k).value.trim()]));
  if(o.area!=='addon')o.version=o.error='';
  if(o.what.length<10){at('what').focus();return tell('Please tell us a little more about what went wrong.',true)}
  send.disabled=true;tell('Sending…');
  try{
   const r=await fetch(MAILBOX+'/bug',{method:'POST',headers:{'content-type':'text/plain'},body:JSON.stringify(o),credentials:'omit',referrerPolicy:'no-referrer'}),a=await r.json();
   if(!r.ok)throw a.error;
   try{sessionStorage.removeItem(BUGKEPT)}catch{}
   for(const k of['what','steps','error'])at(k).value='';
   tell(`<b>Thank you!</b> Your report is number ${Number(a.id)}. Found something else? You can send another.`);
  }catch(e){tell({busy:'That’s the most reports we can take today. Please try again tomorrow, or tell us on Discord.',full:'The mailbox is full right now. Please tell us on Discord.'}[e]||'It didn’t go through. Check your connection and press Send report again; your text is still here.',true)}
  send.disabled=false;
 };
}];
P.about=()=>{
 const l=(u,t)=>`<a href="${u}" rel="noopener">${t}</a>`,sa=l('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0'),by=l('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0');
 return['Sources and licenses',`<h1>Sources and licenses</h1><p class="soft">Where everything here comes from, and what we do with it. Data last updated ${new Date(G.meta.built+'T12:00').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'})}.</p>
<div class="doc"> <h2>Why something may be missing</h2><p>WoW Forever is still being mapped by its players. A quest, drop or vendor shows up here once someone has recorded it.${CONTRIBUTE?' <a href="#/contribute">You can help</a>.':''} Some quests have only a name so far, and a few of those may not be in the game yet.${G.meta.unnamedQuests?` Another ${num(G.meta.unnamedQuests)} are known only by number and are left out.`:''} ${num(G.meta.unfinished)} unfinished developer quests are left out.</p>
 <h2>How to read drop chances</h2><p>A chance is the number of bodies that held the item, out of the bodies players looted. The more bodies, the closer it is to the truth. With fewer than ${RATE}, you see the count instead. The numbers along a map’s edges are the same 0 to 100 coordinates as in the game.</p>
 <h2>Where the data comes from</h2><ul class="steps">
 <li>${l('https://efficient.games','Efficient Games')} (EG Link): quest and creature names, positions, quest givers, quest objectives, vendors and boss fights. ${by}. Changed here: selected, rounded and combined with the sources below. <a href="licenses/eg-link.txt">License</a></li>
 <li>${l('https://github.com/valcheffnet/DropTables','Forever Drop Tables')} contributors: drop counts. ${sa}. It includes Blackthornes Farmer (MIT), EG Link and ${l('https://everloot.app','Everloot')} data. Changed here: counts turned into chances. <a href="licenses/drop-tables.txt">Full notice</a></li>
 <li>${l('https://github.com/danielalanbates/wow-completionist-data','wow-completionist-data')}, adapted from ${l('https://warcraft.wiki.gg','Warcraft Wiki')} by its contributors: some spots, a few names and quest order. ${sa}. Changed here: selected and combined. <a href="licenses/quest-data.txt">License</a></li>
 <li>Gildcrest’s own recordings: some spots, vendor prices and quest drops.</li>${CONTRIBUTE?`
 <li>Players who sent in their own recordings on the <a href="#/contribute">Contribute</a> page. ${sa}.</li>`:''}
 <li>Level ranges of the new dungeons: ${l('https://worldofwarcraft.blizzard.com/en-us/news/24301455','Blizzard’s announcement')}.</li>
 <li>Item, zone and dungeon names, and the other dungeon levels, come from the WoW Forever game client, through ${l('https://wago.tools','wago.tools')}. They belong to Blizzard Entertainment.</li>
 <li>The WoW Forever logo in the menu is a trademark of Blizzard Entertainment, Inc. It is only there as a link to Blizzard’s website.</li>${LOOK?`
 <li>The pictures of gear on a character are in-game screenshots taken for this site. ${COPY} They are not covered by the license below.</li>`:''}${MAPART.size?`
 <li>The zone maps are in-game screenshots taken for this site. ${COPY} They are not covered by the license below.</li>`:''}</ul>
 <p>The combined data on this site is shared under ${sa}. The heading font is Cinzel Decorative by Natanael Gama (<a href="licenses/cinzel-ofl.txt">Open Font License</a>).</p>
 <h2>Your privacy</h2><p>This site sets no cookies, has no ads and does not track you. The level and armor you pick on the front page are saved in your own browser and never sent to us.</p>
 <p>If you <a href="#/bug">report a bug</a>, we keep what you typed and the day it arrived, for up to 180 days. It goes to the Gildcrest team, also in a private channel on our Discord.</p>${CONTRIBUTE?`
 <p>If you use the <a href="#/contribute">Contribute</a> page, we keep the text you send, the day it arrived and a scrambled form of its random number.</p>`:''}
 <p>To stop spam, the mailbox (run on Cloudflare) also keeps a scrambled code made from your internet address, and deletes it within a few days. We never store the address itself.</p></div>`];
};

const givePage=P.contribute,giving=()=>{P.contribute=givePage;for(const e of document.querySelectorAll('[data-contribute]'))e.hidden=false};
if(CONTRIBUTE)giving();else delete P.contribute;
// #/contribute/<code>: open the page for whoever has the private link.
async function invite(){
 const c=/^#\/contribute\/([0-9a-f]{20})$/.exec(location.hash)?.[1];if(!c)return;
 const d=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(c)));
 if(Array.from(d,b=>b.toString(16).padStart(2,'0')).join('')!==INVITED)return;
 try{localStorage.setItem(KNOWS,INVITED)}catch{}
 CONTRIBUTE=true;giving();history.replaceState(null,'','#/contribute');show();
}

/* ---- pictures of gear on a character, made by tools/photos.py ---- */
const LOOKS=G.looks||{},BODY=Object.keys(LOOKS)[0],LOOK=LOOKS[BODY];
const pic=(k,cls='',css='')=>{const a=LOOK.i[k];return `<img${cls&&` class="${cls}"`} src="look/${BODY}/${k}.webp" alt="" style="left:${a[0]}%;top:${a[1]}%;width:${a[2]}%;height:${a[3]}%${css}">`};
// ids from the body outwards; a helmet's own cut-out hides the hair under it.
const stage=(ids,label,back)=>{const cut=!back&&ids.find(i=>LOOK.i[i][4]);return `<div class="look" role="img" aria-label="${esc(label)}">${pic(back?'b0':'0','',cut?`;mask-image:url(look/${BODY}/e${cut}.webp)`:'')}${ids.map(i=>pic(back?'b'+i:i)).join('')}</div>`};
const COPY='World of Warcraft® ©2004 Blizzard Entertainment, Inc. All rights reserved. World of Warcraft, Warcraft and Blizzard Entertainment are trademarks or registered trademarks of Blizzard Entertainment, Inc. in the U.S. and/or other countries.';
const pictured=i=>LOOK&&(LOOK.i[i]?1:LOOK.i['b'+i]?2:0);

/* ---- armory: a set of gear on a character sheet; the picks live in the link ---- */
const HAND=['One-hand','Main hand','Two-hand'];
const SLOTS=[['Head',['Head']],['Neck',['Neck']],['Shoulders',['Shoulder']],['Back',['Back']],['Chest',['Chest']],['Wrists',['Wrist']],['Hands',['Hands']],
 ['Waist',['Waist']],['Legs',['Legs']],['Feet',['Feet']],['Ring 1',['Finger']],['Ring 2',['Finger']],['Trinket 1',['Trinket']],['Trinket 2',['Trinket']],
 ['Main hand',HAND],['Off hand',['Off hand','Held in off hand','One-hand']],['Ranged',['Ranged','Thrown','Relic']]];
const MAIN=14,OFF=15;
const wearable=i=>G.items[i]&&G.items[i][5]!=='Cosmetic';
const fits=(s,i)=>wearable(i)&&SLOTS[s]?.[1].includes(G.items[i][4]);
const seen3d=i=>wearable(i)&&G.items[i][4]&&!['Neck','Finger','Trinket','Relic','Ammo','Bag'].includes(G.items[i][4]);
const view3d=i=>seen3d(i)?`<a href="https://www.wowhead.com/forever/item=${i}" target="_blank" rel="noopener noreferrer">View in 3D<span class="sr"> on Wowhead, opens a new tab</span></a>`:'';
let build={};
const twoHand=()=>build[MAIN]&&G.items[build[MAIN]][4]==='Two-hand';
function wear(s,i){
 build[s]=String(i);
 if(s===MAIN&&twoHand())delete build[OFF];
 if(s===OFF&&twoHand())delete build[MAIN];
}
const buildLink=()=>'#/armory'+(Object.keys(build).length?'/'+Object.entries(build).map(([s,i])=>s+'.'+i).join('-'):'');
function readBuild(t){
 if(!t)return;
 const add=/^add-(\d+)$/.exec(t);
 if(add){const ok=SLOTS.map((_,s)=>s).filter(s=>fits(s,add[1]));if(ok.length&&!Object.values(build).includes(add[1]))wear(ok.find(s=>!build[s]&&!(s===OFF&&twoHand()))??ok[0],add[1]);return}
 build={};
 for(const p of t.split('-')){const m=/^(\d+)\.(\d+)$/.exec(p);if(m&&fits(+m[1],m[2]))wear(+m[1],m[2])}
}
// class sets: [class, tier, name, spec, pieces]
const setOf={};for(const t of G.tiers)for(const i of t[4])setOf[i]=t;
const HOW={'Tier 0.5':'Upgraded from Tier 0 by a quest line','Tier 1':'Traded for with raid tokens'};
const className=c=>c[0]+c.slice(1).toLowerCase();
const setLink=t=>'#/armory/'+t[4].map(i=>[SLOTS.findIndex((_,s)=>fits(s,i)),i]).sort((a,b)=>a[0]-b[0]).map(p=>p.join('.')).join('-');
const setNote=i=>{const t=setOf[i];return t?`<h2>Part of a set</h2><p><a href="${setLink(t)}">${esc(t[2])}</a>: ${className(t[0])} ${t[1]}${t[3]?`, ${esc(t[3])}`:''}.${HOW[t[1]]?` ${HOW[t[1]]}.`:''}</p><p>${t[4].map(item).join('<br>')}</p>`:''};
const setList=()=>`<h2>Tier sets</h2><p class="soft">Pick a set to put it on.</p><div class="tiers">${[...new Set(G.tiers.map(t=>t[0]))].sort().map(c=>`<section><h3>${className(c)}</h3><ul>${G.tiers.filter(t=>t[0]===c).map(t=>`<li><a href="${setLink(t)}">${esc(t[2])}</a> <span class="soft">${t[1]}${t[3]?', '+esc(t[3]):''}</span></li>`).join('')}</ul></section>`).join('')}</div>`;
const source=i=>{
 if(droppedBy[i]){const [n,c,k]=best(i),b=bossOf[n];return npc(n)+(b?` <span class="soft">in</span> ${link('dungeon',b[0],G.dungeons[b[0]][0])}`:'')+` <span class="soft">${k<RATE?`seen ${count(c,'time')} in ${count(k,'kill')}`:(c/k*100<.1?'under 0.1':(c/k*100).toFixed(c/k<.1?1:0))+'%'}</span>`}
 if(soldBy[i]){const v=soldBy[i].find(x=>npcName(x[0]));return v?'<span class="soft">Sold by</span> '+npc(v[0]):'<span class="soft">Sold by a vendor</span>'}
 return`<span class="soft">${HOW[setOf[i]?.[1]]||'Source not recorded'}</span>`;
};
function slotCard(s){
 const i=build[s],n=SLOTS[s][0];
 if(s===OFF&&twoHand())return `<div class="slot off"><span class="where">${n}</span><span class="soft">Taken by your two-hand weapon</span></div>`;
 if(!i)return `<div class="slot"><button data-slot="${s}"><span class="where">${n}</span><span class="soft">Choose an item</span></button></div>`;
 const e=G.items[i];
 return `<div class="slot on" style="--q:var(--q${e[1]})"><button data-slot="${s}" aria-label="${esc(n+': '+e[0]+'. Change')}"><span class="where">${n}${e[2]?` <span>item level ${e[2]}</span>`:''}</span><b class="q${e[1]}">${esc(e[0])}</b></button><p>${source(i)}</p><p class="acts">${link('item',i,'Details')}${view3d(i)}<button data-off="${s}" aria-label="Remove ${esc(e[0])}">Remove</button></p></div>`;
}
// Our own drawing of a figure. Each part takes the quality color of the piece worn there.
const PARTS=[[3,'M66 74 100 66l34 8 22 176-56 14-56-14z'],[8,'M78 172h44l5 98h-22l-5-66-5 66H73z'],[9,'M72 262h24v34H60c0-9 6-13 12-15zM104 262h24v19c6 2 12 6 12 15h-36z'],[4,'M74 72h52l4 40-8 50H78l-8-50z'],[7,'M76 156h48l3 20H73z'],[5,'M50 128h16l-2 34H48zM134 128h16l2 34h-16z'],[6,'M46 160h18l-1 22c-5 7-13 7-17 0zM136 160h18l1 22c-4 7-12 7-17 0z'],[2,'M44 92c0-16 12-24 30-22l2 26c-8 8-24 10-32 6zM156 92c0-16-12-24-30-22l-2 26c8 8 24 10 32 6z'],[0,'M82 44c0-34 36-34 36 0v12l-8 12h-20l-8-12z']];
// Slots from the skin outwards.
const WEARING=[8,9,4,5,6,7,2,0,MAIN,OFF,16];
// One picture per hand: a bow, or a second one-hander, can't share it.
const hides=s=>s===16?build[MAIN]||build[OFF]:s===OFF&&build[MAIN]&&!['Off hand','Held in off hand'].includes(G.items[build[OFF]][4]);
const figure=()=>{
 const seen=LOOK?WEARING.filter(s=>build[s]&&LOOK.i[build[s]]&&!hides(s)):[];
 if(LOOK&&(seen.length||!Object.keys(build).length))return stage(seen.map(s=>build[s]),LOOK.n+(seen.length?' wearing '+seen.map(s=>G.items[build[s]][0]).join(', '):''));
 const c=s=>build[s]?`var(--q${G.items[build[s]][1]})`:'#4a332b';
 const part=(s,d)=>`<path d="${d}" fill="${c(s)}"/><path d="${d}" fill="${s===3?'#0007':'url(#lit)'}"/>`,w=(s,d)=>build[s]?part(s,d):'';
 return `<svg viewBox="0 0 200 310" aria-hidden="true"><defs><linearGradient id="lit" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient></defs><ellipse cx="100" cy="298" rx="66" ry="9" fill="#0006"/><path d="M50 100h16l-2 32H50zM134 100h16v32h-14z" fill="#3a2721"/><g stroke="#170c0a" stroke-width="2.500" stroke-linejoin="round">${PARTS.map(([s,d])=>part(s,d)).join('')}<path d="M90 42h20v6h-7v14h-6V48h-7z" fill="#170c0a" stroke="none"/>${w(MAIN,twoHand()?'M24 20l8-14 8 14v148h10v8H40v40h-8v-40H18v-8h6z':'M36 72l6-12 6 12v92h8v7h-9v20h-9v-20h-9v-7h7z')}${w(OFF,'M140 138c10 0 18-3 24-9 6 6 14 9 24 9 0 30-8 48-24 58-16-10-24-28-24-58z')}</g></svg>`;
};
const lookNote=()=>{
 const worn=Object.entries(build).filter(([s,i])=>seen3d(i)),no=worn.filter(([s,i])=>!(LOOK&&LOOK.i[i])||hides(+s));
 if(!LOOK||worn.length&&no.length===worn.length)return'The figure shows item quality, not the real look. Use View in 3D for that.';
 return `Shown on a ${esc(LOOK.n)}. Screenshots © Blizzard Entertainment, Inc.${no.length?` Not shown: ${esc(no.map(([s])=>SLOTS[s][0].toLowerCase()).join(', '))}.`:''}`;
};
const sheet=()=>{
 const w=Object.values(build),lv=w.map(i=>G.items[i][2]).filter(Boolean),need=Math.max(0,...w.map(i=>G.items[i][3]||0)),all=SLOTS.length-(twoHand()?1:0);
 const col=(a,b)=>SLOTS.slice(a,b).map((_,n)=>slotCard(a+n)).join('');
 return `<div class="doll"><div class="col">${col(0,7)}</div><div class="mid">${figure()}<p class="avg"><b>${lv.length?Math.round(lv.reduce((a,b)=>a+b,0)/lv.length):'–'}</b>average item level</p><p class="soft">${w.length} of ${all} slots filled${need?`<br>Needs level ${need}`:''}</p><p class="soft small">${lookNote()}</p><button id="share"${w.length?'':' disabled'}>Copy link</button><button id="bare" class="quiet"${w.length?'':' disabled'}>Clear all</button><p id="shared" class="soft small" role="status"></p></div><div class="col">${col(7,14)}</div><div class="arms">${col(14,17)}</div></div>`;
};
P.armory=t=>{
 readBuild(t);
 return['Armory',`<h1>Armory</h1><p class="soft">Pick a piece for each slot, see where it comes from, and share the whole set with one link.</p><div id="sheet">${sheet()}</div>${setList()}<dialog id="pick" aria-labelledby="picktitle"><form method="dialog"><h2 id="picktitle"></h2><button class="quiet">Close</button></form><div class="filters"></div><div id="choices"></div></dialog>`,()=>{
  const at=main.querySelector('#sheet'),box=main.querySelector('#pick'),f=box.querySelector('.filters'),out=box.querySelector('#choices'),k=browser.keep.armory??={};
  let slot=0,shown=40;
  const save=()=>history.replaceState(null,'',buildLink());
  const redraw=s=>{save();at.innerHTML=sheet();at.querySelector(`[data-slot="${s}"]`)?.focus()};
  const list=()=>{
   const lv=+k.l||0,t=plain(k.t||'').trim();
   const r=Object.keys(G.items).filter(i=>{const e=G.items[i];return fits(slot,i)&&(!t||plain(e[0]).includes(t))&&(!lv||(e[3]||0)<=lv)&&(!k.a||!ARMOR.includes(e[5])||SHARED.includes(e[4])||e[5]===k.a)&&(!k.q||e[1]>=k.q)&&(!k.w||droppedBy[i]||soldBy[i])}).sort((a,b)=>G.items[b][2]-G.items[a][2]||G.items[b][1]-G.items[a][1]||G.items[a][0].localeCompare(G.items[b][0]));
   out.innerHTML=`<p class="soft">${count(r.length,'item')}</p>`+r.slice(0,shown).map(i=>{const e=G.items[i];return `<button class="pickrow" data-wear="${i}"><b class="q${e[1]}">${esc(e[0])}</b><span>${esc([...new Set([e[4],e[5]])].filter(x=>x&&x!=='Miscellaneous').join(', '))}</span><span>Item level ${e[2]||'–'}${e[3]?`, needs ${e[3]}`:''}</span></button>`}).join('')+(r.length>shown?`<button data-morepicks>Show more (${num(r.length-shown)} left)</button>`:'');
  };
  save();
  at.addEventListener('click',e=>{
   const b=e.target.closest('button');if(!b)return;
   if(b.dataset.slot){
    slot=+b.dataset.slot;shown=40;k.t='';
    const armor=SLOTS[slot][1].some(x=>['Head','Shoulder','Chest','Wrist','Hands','Waist','Legs','Feet'].includes(x));
    box.querySelector('#picktitle').textContent='Choose: '+SLOTS[slot][0];
    f.innerHTML=`<label class="wide">Name<input name="t" type="search"></label><label>Your level<input name="l" type="number" min="1" max="60" inputmode="numeric" placeholder="Any" value="${esc(k.l)}"></label>${armor?`<label>Armor<select name="a">${opt('','Any',k.a)}${ARMOR.map(x=>opt(x,x,k.a)).join('')}</select></label>`:''}<label>Quality<select name="q">${opt('','Any',k.q)}${opt(2,'Uncommon or better',k.q)}${opt(3,'Rare or better',k.q)}${opt(4,'Epic or better',k.q)}</select></label><label>Source<select name="w">${opt('','Any',k.w)}${opt('y','Recorded only',k.w)}</select></label>`;
    list();box.showModal();out.scrollTop=0;
   }else if(b.dataset.off){delete build[b.dataset.off];redraw(b.dataset.off)}
   else if(b.id==='bare'){build={};redraw(0)}
   else if(b.id==='share'){
    const says=at.querySelector('#shared'),hand=()=>{says.innerHTML=`Copy this: <input readonly aria-label="Link to this set" value="${esc(location.href)}">`;says.querySelector('input').select()};
    navigator.clipboard?navigator.clipboard.writeText(location.href).then(()=>{says.textContent='Link copied. Paste it anywhere.'},hand):hand();
   }
  });
  let wait;f.addEventListener('input',e=>{k[e.target.name]=e.target.value;shown=40;clearTimeout(wait);wait=setTimeout(list,120)});
  box.addEventListener('click',e=>{
   if(e.target===box)return box.close();
   const b=e.target.closest('[data-wear],[data-morepicks]');if(!b)return;
   if(b.dataset.wear){wear(slot,b.dataset.wear);box.close();redraw(slot)}else{const n=shown;shown+=40;list();out.querySelectorAll('.pickrow')[n]?.focus()}
  });
 }];
};

/* ---- router ---- */
function show(){
 const [page='',...rest]=location.hash.replace(/^#\/?/,'').split('/');
 let arg=rest.join('/');try{arg=decodeURIComponent(arg)}catch{}
 table.rows={};table.n=0;
 const r=Object.hasOwn(P,page)&&P[page](arg)||['Not found','<h1>That page isn’t here</h1><p>It may not be recorded yet. <a href="#/">Search from the front page</a></p>'];
 document.title=(r[0]?r[0]+' · ':'')+'Gildcrest';main.innerHTML=r[1];r[2]?.();
 const tab={quest:'quests',item:'items',dungeon:'dungeons',zone:'zones'}[page]||page;
 if(page){ // the title and its facts sit on a crimson banner with the section's medallion
  const b=document.createElement('div'),w=document.createElement('div');b.className='banner full';
  while(main.firstElementChild?.matches('.crumb,h1,p.soft,.facts'))w.append(main.firstElementChild);
  b.append(w);b.insertAdjacentHTML('beforeend',`<div class="medal">${page==='dungeon'&&G.dungeons[arg]?symbol(art(arg)):tab==='bug'?BUGSVG:tab==='addon'?'<img class="crest" src="img/gildcrest.png" alt="">':glyph(SECTION[tab]??(tab==='dungeons'?6:1))}</div>`);main.prepend(b);
 }
 for(const a of document.querySelectorAll('nav a'))a.getAttribute('href')==='#/'+tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
 document.getElementById('find').hidden=page==='';scrollTo(0,0);
}
main.addEventListener('click',e=>{
 const by=e.target.closest?.('[data-sort]');if(by)return resort(by);
 const jump=e.target.closest?.('[data-jump]');if(jump){e.preventDefault();const to=document.getElementById(jump.dataset.jump);to.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});to.querySelector('h2 a')?.focus({preventScroll:true});return}
 const id=e.target.dataset?.more;if(!id)return;
 const t=table.rows[id],next=t[0].slice(t[1],t[1]+t[2]);t[1]+=t[2];
 document.querySelector('#'+id+' tbody').insertAdjacentHTML('beforeend',next.map(row).join(''));
 if(t[1]>=t[0].length)e.target.remove();else e.target.textContent=`Show more (${num(t[0].length-t[1])} left)`;
});
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();main.focus()});
if(DISCORD){for(const a of document.querySelectorAll('[data-discord]')){a.href=DISCORD;a.hidden=false}document.querySelector('[data-discord-row]').hidden=false}
wire(document.getElementById('q'),document.getElementById('hits'));
const menu=document.getElementById('menu'),head=document.querySelector('header');
menu.addEventListener('click',()=>menu.setAttribute('aria-expanded',head.classList.toggle('open')));
addEventListener('hashchange',invite);addEventListener('hashchange',()=>{head.classList.remove('open');menu.setAttribute('aria-expanded','false');show();main.focus({preventScroll:true})});show();invite();
