'use strict';
// The permanent invite to the Gildcrest Discord. Empty = every Discord link stays hidden.
const DISCORD='https://discord.gg/hRUDwfk7T8';
// The Contribute page stays hidden until the addon version that has /gccontribute is out.
const CONTRIBUTE=false;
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
 const n=G.npcs[i];if(!n)return'someone whose name is not recorded';
 return link('npc',i,n[0]||'Unnamed creature '+i);
}
function thing(k,i){
 if(k!==2)return npc(i);
 const o=G.objects[i];return esc(o?.[0]||'an object')+(o?.[1][0]?` <span class="soft">in ${esc(at(o[1][0]))}</span>`:'');
}
const who=(k,i)=>k===2?thing(k,i):npc(i)+(G.npcs[i]?.[1][0]?` <span class="soft">in ${esc(at(G.npcs[i][1][0]))}</span>`:'');
function money(c){const g=Math.floor(c/1e4),s=Math.floor(c%1e4/100),r=c%100;return[g&&g+'g',s&&s+'s',r&&r+'c'].filter(Boolean).join(' ')||'0c'}
function chance(h,k){
 if(k<RATE)return `seen ${count(h,'time')} in ${k}`;
 const p=h/k*100;return `<span class="bar" style="width:${Math.max(2,p*.6)}px"></span>${p>=10?p.toFixed(0):p>=1?p.toFixed(1):p<.1?'under 0.1':p.toFixed(1)}%`;
}

/* ---- pieces ---- */
function table(head,rows,step=60){
 if(!rows.length)return'<p class="soft">Nothing matches.</p>';
 const id='t'+table.n++;table.rows[id]=[rows,step,step];
 const th=head.map(h=>`<th${h[0]==='>'?' class="n"':''}>${esc(h.replace('>',''))}</th>`).join('');
 return `<div class="scroll"><table id="${id}"><thead><tr>${th}</tr></thead><tbody>${rows.slice(0,step).map(row).join('')}</tbody></table></div>${rows.length>step?`<button data-more="${id}">Show more (${num(rows.length-step)} left)</button>`:''}`;
}
table.n=0;table.rows={};
const row=r=>{const c=typeof r==='function'?r():r;return'<tr>'+c.map(x=>x&&x.n!==undefined?`<td class="n">${x.n}</td>`:`<td>${x}</td>`).join('')+'</tr>'};
const COLORS={start:['var(--start)','Starts here'],turn:['var(--turn)','Turn in here'],step:['var(--step)','Do it here'],spot:['var(--start)','Seen here']};
// Plain coordinate charts: no game artwork is used.
function charts(sets){
 const by={};
 for(const [kind,pts] of sets)for(const p of pts)if(G.maps[p[0]])push(by,p[0],[kind,p]);
 const order=Object.entries(by).sort((a,b)=>b[1].length-a[1].length);
 return order.slice(0,3).map(([m,pts])=>{
  let g='';for(let i=1;i<10;i++){g+=`<path d="M${i*15} 0V100M0 ${i*10}H150" stroke="#76584a" stroke-width="${i===5?.5:.25}"/>`;if(i%2===0)g+=`<text x="${i*15+1}" y="4.5">${i*10}</text><text x="1" y="${i*10-1}">${i*10}</text>`}
  const kinds=[...new Set(pts.map(p=>p[0]))],rank={step:0,spot:1,turn:2,start:3};
  pts.sort((a,b)=>rank[a[0]]-rank[b[0]]);
  const dots=pts.map(([k,p])=>`<circle cx="${p[1]*.015}" cy="${p[2]*.01}" r="${k==='step'||k==='spot'&&pts.length>6?1.5:k==='turn'?3.4:2.2}" fill="${COLORS[k][0]}" stroke="#150d0c" stroke-width=".6"><title>${COLORS[k][1]}: ${(p[1]/100).toFixed(1)}, ${(p[2]/100).toFixed(1)}</title></circle>`).join('');
  const label=kinds.map(k=>COLORS[k][1]+' at '+pts.filter(p=>p[0]===k).slice(0,3).map(([,p])=>(p[1]/100).toFixed(1)+', '+(p[2]/100).toFixed(1)).join('; ')).join('. ');
  return `<figure class="map"><figcaption>${link('zone',m,zone(m))}<span class="soft">coordinates, 0 to 100</span></figcaption><svg viewBox="0 0 150 100" role="img" aria-label="${esc(zone(m)+'. '+label)}">${g}${dots}</svg><div class="key">${kinds.map(k=>`<span><i style="background:${COLORS[k][0]}"></i>${COLORS[k][1]}</span>`).join('')}</div></figure>`;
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
const INDEX=[];
for(const [i,e] of Object.entries(G.quests))INDEX.push([plain(e.n),'quest',i,e.n,'Quest'+(e.l?', level '+e.l:'')]);
for(const [i,e] of Object.entries(G.items))INDEX.push([plain(e[0]),'item',i,e[0],e[4]||e[5]||'Item']);
for(const [i,e] of Object.entries(G.npcs))if(e[0])INDEX.push([plain(e[0]),'npc',i,e[0],bossOf[i]?'Boss':e[1][0]?zone(e[1][0][0]):'Creature']);
for(const [i,e] of Object.entries(G.dungeons))INDEX.push([plain(e[0]),'dungeon',i,e[0],e[1]?'Raid':'Dungeon']);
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
const SECTION={quests:13,items:8,gear:7,npc:6,zones:14,addon:0,contribute:15,about:10,search:1};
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
 return `<li><a class="tile" href="#/dungeon/${i}" style="--a:${a[0]};--b:${a[1]}">${symbol(a)}<b>${esc(d[0])}</b><span>${n.slice(0,2).map(esc).join(', ')}${n.length>2?` and ${n.length-2} more`:''}</span></a></li>`;
};
// Raids open in WoW Forever. The client lists the older ones too, but nobody can enter them yet.
const OPEN_RAIDS=['249','2981','3052'];
const closed=d=>G.dungeons[d][1]&&!OPEN_RAIDS.includes(String(d));
const tiles=a=>`<ul class="tiles">${a.map(tile).join('')}</ul>`;
// The best rare or epic from each boss with enough looted bodies to trust the chance.
const FINDS=[];
{const used={};
 for(const i of Object.keys(G.items).filter(i=>G.items[i][1]>=3&&droppedBy[i]).sort((a,b)=>G.items[b][2]-G.items[a][2])){
  const s=droppedBy[i].filter(([n,,k])=>k>=RATE&&bossOf[n]).sort((a,b)=>b[1]/b[2]-a[1]/a[2])[0];
  if(s&&!used[s[0]]){used[s[0]]=1;FINDS.push([i,...s])}
 }}

/* ---- pages ---- */
const P={};
const list=a=>`<ul class="cols">${a.map(([l,n])=>`<li>${l}<span class="soft">${n}</span></li>`).join('')}</ul>`;
const byName=(a,b)=>a[1][0].localeCompare(b[1][0]);
P['']=()=>{
 const d=Object.entries(G.dungeons).sort(byName);
 const z=Object.entries(G.maps).filter(([m])=>zoneQuests[m]).sort((a,b)=>zoneQuests[b[0]].length-zoneQuests[a[0]].length).slice(0,16).sort(byName);
 const band=LEVELS.map(l=>[l,Object.values(G.quests).filter(e=>inside(e.l||0,l)).length]),top=Math.max(...band.map(b=>b[1]));
 const door=(to,n,t,x)=>`<a href="#/${to}">${glyph(n)}<b>${t}</b><span>${x}</span></a>`;
 return ['',`<div class="home"><section class="hero full"><img class="pennant l" src="img/pennant.webp" alt="" width="110" height="440"><img class="pennant r" src="img/pennant.webp" alt="" width="110" height="440"><div class="words"><h1>Where does it drop? Who takes the quest?</h1><p>Quests, items and dungeons in WoW Forever, from what players have recorded in the game.</p><div class="find"><input id="big" type="search" placeholder="Try “Shadowfang Keep” or “Linen Cloth”" aria-label="Search quests, items, creatures, dungeons and zones" autocomplete="off" spellcheck="false"><div class="hits" id="bighits" hidden></div></div></div><img class="ring" src="img/ring.webp?v=7" width="640" height="640" alt="Gildcrest crest, a gold G over an anvil, inside a round gold and leather medallion"></section>
 <div class="doors">${door('quests',13,'Quests',num(Object.keys(G.quests).length)+' recorded')}${door('gear',7,'Gear finder','Drops for your level')}${door('items',8,'Items',num(Object.keys(G.items).length)+' recorded')}${door('dungeons',6,'Dungeons',d.length+' with raids')}${door('zones',14,'Zones',Object.keys(G.maps).length+' to explore')}</div>
 <h2>Dungeons and raids</h2><p class="soft">Every boss, and the loot players have recorded from it.</p>${tiles(d)}
 <h2>Quests for your level</h2><p class="soft">Pick your level range to see them all.</p><div class="levels">${band.map(([l,n])=>`<a href="#/quests/${l}">${num(n)} quests<i style="height:${Math.round(24+n/top*110)}px"></i><b>${l.replace('-',' to ')}</b></a>`).join('')}</div>
 ${FINDS.length?`<h2>Rare boss drops</h2><p class="soft">Real chances, from bodies players have looted.</p>${table(['Item','Boss','Where','Chance'],FINDS.slice(0,8).map(([i,n,c,k])=>()=>[item(i),npc(n),link('dungeon',bossOf[n][0],G.dungeons[bossOf[n][0]][0]),chance(c,k)]))}`:''}
 <h2>Quests by zone</h2>${list(z.map(([m,e])=>[link('zone',m,e[0]),count(zoneQuests[m].length,'quest')]))}<p><a href="#/zones">All zones</a></p>
 <section class="addon full"><h2>All of this inside the game</h2><p>Gildcrest is a WoW Forever addon that puts quest pins, drop rates and dungeon maps right on your screen.</p><a class="cta" href="#/addon">See what it does</a></section></div>`,
 ()=>wire(document.getElementById('big'),document.getElementById('bighits'))];
};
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
const questRow=q=>()=>{const e=G.quests[q];return[quest(q),{n:e.l||''},{n:e.m||''},e.z?link('zone',e.z,zone(e.z)):'<span class="soft">not recorded</span>']};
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
 const place=bossOf[n]?link('dungeon',bossOf[n][0],G.dungeons[bossOf[n][0]][0]):G.npcs[n]?.[1][0]?link('zone',G.npcs[n][1][0][0],zone(G.npcs[n][1][0][0])):'<span class="soft">not recorded</span>';
 return[item(i),{n:e[2]||''},{n:e[3]||''},esc([e[4],e[5]==='Miscellaneous'?'':e[5]].filter(Boolean).join(', ')),npc(n)+(more?` <span class="soft">and ${num(more)} more</span>`:''),place,chance(c,k)];
};
P.gear=()=>browser('piece','Gear finder','Gear that drops for your level, with its best recorded source. Quest rewards and crafted gear are not in here.',
 k=>`<label>Your level<input name="l" type="number" min="1" max="60" inputmode="numeric" placeholder="Any" value="${esc(k.l)}"></label><label>Armor or weapon<select name="a">${opt('','Any',k.a)}<optgroup label="Armor">${ARMOR.map(t=>opt(t,t,k.a)).join('')}</optgroup><optgroup label="Weapons and off hand">${kinds.map(t=>opt(t,t,k.a)).join('')}</optgroup></select></label><label>Slot<select name="s">${opt('','Any',k.s)}${gearSlots.map(s=>opt(s,s,k.s)).join('')}</select></label><label>Quality<select name="q">${opt('','Any',k.q)}${opt(2,'Uncommon or better',k.q)}${opt(3,'Rare or better',k.q)}</select></label><label>Where<select name="w">${opt('','Anywhere',k.w)}${opt('d','Dungeon and raid bosses',k.w)}</select></label>`,
 k=>{
  const lv=+k.l||0,boss=k.w==='d';
  return{head:['Item','>Item level','>Needs level','Type','Best source','Where','Chance'],rows:GEAR.filter(i=>{const e=G.items[i],n=e[3]||0;
   return(!lv||n<=lv&&n>=lv-10)&&(!k.s||e[4]===k.s)&&(!k.q||e[1]>=k.q)&&(!k.a||e[5]===k.a&&!(ARMOR.includes(k.a)&&e[4]==='Back')||ARMOR.includes(k.a)&&SHARED.includes(e[4]))&&(!boss||best(i,true))}).sort((a,b)=>G.items[b][2]-G.items[a][2]||G.items[b][1]-G.items[a][1]||G.items[a][0].localeCompare(G.items[b][0])).map(i=>gearRow(i,boss))};
 });
P.dungeons=()=>{
 const all=Object.entries(G.dungeons).sort(byName);
 return['Dungeons',`<h1>Dungeons and raids</h1><p class="soft">Bosses in order, with the loot players have recorded from each one.</p><h2>Dungeons</h2>${tiles(all.filter(d=>!d[1][1]))}<h2>Raids</h2>${tiles(all.filter(d=>d[1][1]&&!closed(d[0])))}<h2>Raids that aren’t open yet</h2><p class="soft">These are in the game’s files, but WoW Forever hasn’t opened them.</p>${tiles(all.filter(d=>closed(d[0])))}`];
};
P.zones=()=>{
 const by={};for(const e of Object.entries(G.maps))push(by,e[1][1],e);
 return['Zones',`<h1>Zones</h1>${Object.keys(by).sort().map(c=>`<h2>${esc(c)}</h2>${list(by[c].sort(byName).map(([m,e])=>[link('zone',m,e[0]),count((zoneQuests[m]||[]).length,'quest')]))}`).join('')}`];
};
P.zone=m=>{
 const e=G.maps[m];if(!e)return;
 const q=(zoneQuests[m]||[]).slice().sort(byLevel);
 const pts=q.flatMap(i=>[...(G.quests[i].s||[]).flatMap(([k,n])=>posOf(k,n)),...(G.quests[i].rs||[])]).filter(p=>p[0]==m);
 const sellers=Object.keys(shop).filter(n=>npcName(n)&&G.npcs[n][1][0]?.[0]==m).sort((a,b)=>npcName(a).localeCompare(npcName(b)));
 return[e[0],`<p class="crumb"><a href="#/zones">Zones</a> / ${esc(e[1])}</p><h1>${esc(e[0])}</h1><div class="split"><div><h2>Quests</h2>${q.length?table(QHEAD.slice(0,3),q.map(i=>()=>questRow(i)().slice(0,3))):'<p class="soft">No quests recorded here yet.</p>'}</div><aside>${charts([['start',pts]])}${sellers.length?`<h2>Vendors</h2><p>${sellers.map(npc).join(', ')}</p>`:''}</aside></div>`];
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
 <div class="split"><div><h2>Starts with</h2><p>${places(e.s,e.rs)}</p>${e.o?`<h2>What to do</h2><ul class="steps">${e.o.map(step).join('')}</ul>`:''}<h2>Turn in to</h2><p>${places(e.e,e.re)}</p>
 ${questLine(q)}
 ${wiki?'<p class="note">Players have not recorded every spot for this quest. Some come from Warcraft Wiki and may be slightly off.</p>':''}</div><aside>${map||'<p class="note">No spots recorded for this quest yet.</p>'}</aside></div>`];
};
P.item=i=>{
 const e=G.items[i];if(!e)return;
 const d=(droppedBy[i]||[]).slice().sort((a,b)=>(b[2]>=RATE)-(a[2]>=RATE)||b[1]/b[2]-a[1]/a[2]);
 const qd=Object.entries(G.questdrops[i]||{}).sort((a,b)=>(b[1]?b[1][0]/b[1][1]:0)-(a[1]?a[1][0]/a[1][1]:0)||!!npcName(b[0])-!!npcName(a[0]));
 const v=(soldBy[i]||[]).slice().sort((a,b)=>!!b[1]-!!a[1]||!!npcName(b[0])-!!npcName(a[0])||npcName(a[0]).localeCompare(npcName(b[0])));
 const obj=(G.questobjects[i]||[]).flatMap(o=>posOf(2,o));
 const place=n=>bossOf[n]?link('dungeon',bossOf[n][0],G.dungeons[bossOf[n][0]][0]):G.npcs[n]?.[1][0]?link('zone',G.npcs[n][1][0][0],zone(G.npcs[n][1][0][0])):'<span class="soft">not recorded</span>';
 const vendor=n=>npcName(n)?npc(n):`<a href="#/npc/${n}">Vendor ${n}</a>`;
 let h='';
 if(d.length)h+=`<h2>Dropped by</h2>${table(['Creature','Where','Chance','>Bodies looted'],d.map(([n,c,k])=>()=>[npc(n),place(n),chance(c,k),{n:num(k)}]),25)}`;
 if(qd.length)h+=`<h2>Quest drop from</h2>${table(['Creature','Where','Chance'],qd.map(([n,r])=>()=>[npc(n),place(n),r?chance(r[0],r[1]):'<span class="soft">not measured</span>']),25)}`;
 if(v.length)h+=`<h2>Sold by</h2>${table(['Vendor','Where','>Price'],v.map(([n,p])=>()=>[vendor(n),G.npcs[n]?.[1][0]?esc(at(G.npcs[n][1][0])):'<span class="soft">not recorded</span>',{n:p?money(p[0])+(p[1]>1?' for '+p[1]:''):''}]),25)}`;
 if(wantedBy[i])h+=`<h2>Needed for</h2><p>${wantedBy[i].map(quest).join('<br>')}</p>`;
 return[e[0],`<p class="crumb"><a href="#/items">Items</a></p><h1 class="q${e[1]}">${esc(e[0])}</h1><ul class="facts"><li><b>${QUALITY[e[1]]||''}</b></li>${[e[4],e[5]].filter((x,n,a)=>x&&a.indexOf(x)===n).map(x=>`<li><b>${esc(x)}</b></li>`).join('')}${e[2]?`<li>Item level <b>${e[2]}</b></li>`:''}${e[3]?`<li>Needs level <b>${e[3]}</b></li>`:''}${e[6]?`<li>Sells to vendors for <b>${money(e[6])}</b></li>`:''}<li>Item ID <b>${i}</b></li></ul>${obj.length?`<div class="split"><div>${h}</div><aside>${charts([['spot',obj]])}</aside></div>`:h||'<p class="note">No source recorded yet.</p>'}`];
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
 if(qi.length)h+=`<h2>Quest drops</h2>${table(['Item','Chance'],qi.map(([i,r])=>()=>[item(i),r?chance(r[0],r[1]):'<span class="soft">not measured</span>']))}`;
 if(l.length)h+=`<h2>Drops</h2><p class="soft">From ${count(G.mobs[n][0],'body','bodies')} players looted.</p>${table(['Item','Type','Chance'],l,40)}`;
 if(s.length)h+=`<h2>Sells</h2>${table(['Item','Type','>Price'],s.slice().sort((a,b)=>G.items[a[0]][0].localeCompare(G.items[b[0]][0])).map(([i,p])=>()=>[item(i),esc(G.items[i][4]||G.items[i][5]),{n:p?money(p[0])+(p[1]>1?' for '+p[1]:''):''}]),40)}`;
 const map=charts([['spot',e[1]]]);
 return[e[0]||'Unnamed creature',`<p class="crumb">${b?link('dungeon',b[0],G.dungeons[b[0]][0]):e[1][0]?link('zone',e[1][0][0],zone(e[1][0][0])):'Creature'}</p><h1>${esc(e[0]||'Unnamed creature '+n)}</h1>${e[0]?'':'<p class="note">Players have recorded this creature, but its name is not in the data yet.</p>'}<ul class="facts">${b?'<li><b>Boss</b></li>':''}<li>Creature ID <b>${n}</b></li></ul><div class="split"><div>${h||'<p class="soft">Nothing else recorded yet.</p>'}</div><aside>${map||(b?'':'<p class="note">No position recorded yet.</p>')}</aside></div>`];
};
P.dungeon=d=>{
 const e=G.dungeons[d];if(!e)return;
 const body=e[2].map(([name,ids])=>{
  const got=ids.filter(i=>G.mobs[i]);
  const rows=got.flatMap(i=>Object.keys(G.mobs[i][1]).length?loot(i):[]);
  return `<section class="boss"><h2>${ids[0]?link('npc',ids[0],name||'Boss whose name is not recorded'):esc(name)}</h2>${rows.length?`<p class="soft">From ${count(got.reduce((a,i)=>a+G.mobs[i][0],0),'body','bodies')} looted.</p>${table(['Item','Type','Chance'],rows,8)}`:'<p class="soft">No loot recorded yet.</p>'}</section>`;
 }).join('');
 return[e[0],`<p class="crumb"><a href="#/dungeons">Dungeons</a></p><h1>${esc(e[0])}</h1><p class="soft">${e[1]?'Raid':'Dungeon'}, ${count(e[2].length,'boss','bosses')}${e[1]&&!closed(d)&&e[2].length>1?' recorded so far':''}</p>${closed(d)?`<p>This raid isn’t open in WoW Forever yet, so nobody has recorded its loot.</p><ul class="steps">${e[2].map(b=>`<li>${esc(b[0])}</li>`).join('')}</ul>`:body}`];
};
P.search=t=>{
 const r=search(t||'');
 return['Search',`<h1>Results for “${esc(t)}”</h1>${r.length?`<p class="soft">${count(r.length,'result')}</p>`+table(['Name','What it is'],r.map(h=>()=>[`<a href="#/${h[1]}/${h[2]}">${hitName(h)}</a>`,esc({quest:'',item:'Item: ',npc:'',dungeon:'',zone:''}[h[1]]+h[4])])):'<p>Nothing found. Check the spelling, or try one word of the name.</p><p><a href="#/about">Why something may be missing</a></p>'}`];
};
P.addon=()=>{
 let notes='',open=false;const shut=()=>{if(open){notes+='</ul>';open=false}};
 for(const l of G.meta.notes){if(!l)continue;if(l.startsWith('- ')){if(!open){notes+='<ul class="steps">';open=true}notes+=`<li>${esc(l.slice(2))}</li>`}else{shut();notes+=`<h3>${esc(l)}</h3>`}}shut();
 const F=[['Questing','Map and minimap pins for your quests, a Duty List with drop rates and turn-ins, and an arrow to your next step.'],['Dungeons and groups','Inside maps with floors, bosses that tick off as they fall, and a group finder that reads chat.'],['Combat','A one-button rotation with a priority list for every spec, a damage meter, a threat meter on nameplates, and tools for all nine classes.'],['Gear and gold','Green arrows on better gear, a Gear Finder, an Auction Center with price history, and vendor restocking.'],['Professions','Leveling guides ranked by cost per skill point.'],['The interface itself','Matching unit frames, action bars, bags, chat, character sheet and shop windows.']];
 return['The addon',`<h1>Gildcrest UI</h1><p>A complete interface for WoW Forever that needs no other addons. The newest version is ${esc(G.meta.version)}.</p><p><a class="cta" href="https://www.curseforge.com/wow/addons/gildcrest-ui" rel="noopener">Get it on CurseForge</a>${DISCORD?` <a class="cta discord" href="${DISCORD}" rel="noopener">Join the Discord</a></p><p class="soft">Ask questions, report bugs and look things up with <code>/quest</code>, <code>/item</code> and <code>/boss</code>.`:''}</p>
 <div class="perks">${F.map(([a,b])=>`<section class="card"><h3>${a}</h3><p>${b}</p></section>`).join('')}</div>
 <h2>Getting started</h2><ol class="steps"><li>Install Gildcrest UI and restart the game.</li><li>Type <code>/gc</code> or click the Gildcrest button on the minimap.</li><li>Type <code>/gc help</code> for every command.</li></ol>
 <h2>What’s new in ${esc(G.meta.version)}</h2>${notes}`];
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
 <aside class="card"><h3>What’s in the text</h3><ul class="steps"><li>Where NPCs stand, and what vendors sell</li><li>Where quests were taken and handed in</li><li>How often quest items dropped</li><li>The addon version and your game’s language</li><li>A random number, so a newer copy can replace your older one</li></ul>
 <h3>What isn’t</h3><p>Your character, account or realm name, gold and chat. You can read all of it before you send it.</p>
 <h3>What happens next</h3><p>Nothing appears by itself. A report is used once several players agree on it and we have checked it.</p></aside></div>
 <p class="note">By sending, you agree that we may share these facts under <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener">CC BY-SA 4.0</a>, like the rest of this site.</p>`,()=>{
 const box=document.getElementById('give'),says=document.getElementById('givesays'),send=document.getElementById('givesend');let d=null,done={};
 const tell=(html,bad)=>{says.className=html?'note'+(bad?' bad':''):'';says.innerHTML=html};
 const list=c=>[c.npcs&&count(c.npcs,'NPC'),c.vendors&&count(c.vendors,'vendor'),c.quests&&count(c.quests,'quest spot'),c.drops&&count(c.drops,'drop count')].filter(Boolean).join(', ');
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
P.about=()=>{
 const l=(u,t)=>`<a href="${u}" rel="noopener">${t}</a>`,sa=l('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0'),by=l('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0');
 return['Sources and licenses',`<h1>Sources and licenses</h1><p>Last rebuilt ${esc(G.meta.built)}. The site does not update by itself.</p>
 <h2>Why something may be missing</h2><p>WoW Forever is still being mapped by its players. A quest, drop or vendor shows up here once someone has recorded it.${CONTRIBUTE?' <a href="#/contribute">You can help</a>.':''} Some quests have only a name so far, and a few of those may not be in the game yet.${G.meta.unnamedQuests?` Another ${num(G.meta.unnamedQuests)} are known only by number and are left out.`:''} ${num(G.meta.unfinished)} unfinished developer quests are left out.</p>
 <h2>How to read drop chances</h2><p>A chance is the number of bodies that held the item, out of the bodies players looted. The more bodies, the closer it is to the truth. With fewer than ${RATE}, you see the count instead. The maps are plain coordinate grids, the same 0 to 100 numbers as in the game.</p>
 <h2>Where the data comes from</h2><ul class="steps">
 <li>${l('https://efficient.games','Efficient Games')} (EG Link): quest and creature names, positions, quest givers, quest objectives, vendors and boss fights. ${by}. Changed here: selected, rounded and combined with the sources below. <a href="licenses/eg-link.txt">License</a></li>
 <li>${l('https://github.com/valcheffnet/DropTables','Forever Drop Tables')} contributors: drop counts. ${sa}. It includes Blackthornes Farmer (MIT), EG Link and ${l('https://everloot.app','Everloot')} data. Changed here: counts turned into chances. <a href="licenses/drop-tables.txt">Full notice</a></li>
 <li>${l('https://github.com/danielalanbates/wow-completionist-data','wow-completionist-data')}, adapted from ${l('https://warcraft.wiki.gg','Warcraft Wiki')} by its contributors: some spots, a few names and quest order. ${sa}. Changed here: selected and combined. <a href="licenses/quest-data.txt">License</a></li>
 <li>Gildcrest’s own recordings: some spots, vendor prices and quest drops.</li>${CONTRIBUTE?`
 <li>Players who sent in their own recordings on the <a href="#/contribute">Contribute</a> page. ${sa}.</li>`:''}
 <li>Item, zone and dungeon names come from the WoW Forever game client, through ${l('https://wago.tools','wago.tools')}. They belong to Blizzard Entertainment.</li></ul>
 <p>The combined data on this site is shared under ${sa}. The heading font is Cinzel Decorative by Natanael Gama (<a href="licenses/cinzel-ofl.txt">Open Font License</a>).</p>
 <h2>Your privacy</h2><p>This site sets no cookies, has no ads and does not track you.</p>${CONTRIBUTE?`
 <p>If you use the <a href="#/contribute">Contribute</a> page, we keep the text you send, the day it arrived and a scrambled form of its random number. To stop spam, the mailbox (run on Cloudflare) also keeps a scrambled code made from your internet address, and deletes it within a few days. We never store the address itself.</p>`:''}`];
};

if(CONTRIBUTE)for(const e of document.querySelectorAll('[data-contribute]'))e.hidden=false;else delete P.contribute;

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
  b.append(w);b.insertAdjacentHTML('beforeend',`<div class="medal">${page==='dungeon'&&G.dungeons[arg]?symbol(art(arg)):glyph(SECTION[tab]??(tab==='dungeons'?6:1))}</div>`);main.prepend(b);
 }
 for(const a of document.querySelectorAll('nav a'))a.getAttribute('href')==='#/'+tab?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
 document.getElementById('find').hidden=page==='';scrollTo(0,0);
}
main.addEventListener('click',e=>{
 const id=e.target.dataset?.more;if(!id)return;
 const t=table.rows[id],next=t[0].slice(t[1],t[1]+t[2]);t[1]+=t[2];
 document.querySelector('#'+id+' tbody').insertAdjacentHTML('beforeend',next.map(row).join(''));
 if(t[1]>=t[0].length)e.target.remove();else e.target.textContent=`Show more (${num(t[0].length-t[1])} left)`;
});
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();main.focus()});
if(DISCORD){for(const a of document.querySelectorAll('[data-discord]')){a.href=DISCORD;a.hidden=false}document.querySelector('[data-discord-row]').hidden=false}
wire(document.getElementById('q'),document.getElementById('hits'));
addEventListener('hashchange',()=>{show();main.focus({preventScroll:true})});show();
