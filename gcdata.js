// Reads the text made by /gccontribute. The website and the mailbox both use
// this file, so they always agree on what is allowed.
var GCData=(function(){
 var MAX=70000;
 function whole(s,lo,hi){return /^\d{1,10}$/.test(s)&&+s>=lo&&+s<=hi}
 function spot(m,x,y){return whole(m,1,99999)&&whole(x,1,9999)&&whole(y,1,9999)}
 function npc(s){return whole(s,1,1999999)} function item(s){return whole(s,1,9999999)}
 var LINE={
  N:function(f){return f.length===7&&npc(f[1])&&spot(f[2],f[3],f[4])&&/^[AH]?$/.test(f[5])&&/^[\p{L}\p{M}\p{N} '’".!?:&()\/-]{0,60}$/u.test(f[6])},
  V:function(f){return f.length===3&&npc(f[1])&&f[2].length<2000&&f[2].split(';').every(function(c){var p=c.split(':');return p.length===4&&item(p[0])&&whole(p[1],0,9999999999)&&whole(p[2],1,10000)&&whole(p[3],0,3)})},
  Q:function(f){return f.length===7&&/^[at]$/.test(f[1])&&whole(f[2],1,1999999)&&spot(f[3],f[4],f[5])&&npc(f[6])},
  D:function(f){return f.length===5&&npc(f[1])&&item(f[2])&&whole(f[3],1,1000000)&&whole(f[4],0,+f[3])},
  G:function(f){return f.length===6&&/^[HMF]$/.test(f[1])&&spot(f[2],f[3],f[4])&&whole(f[5],0,9999999)}
 };
 function split(l){var f=l.split(',');if(f[0]==='N'&&f.length>7)f=f.slice(0,6).concat(f.slice(6).join(','));return f}
 function hash(lines){
  var h=5381,b=new TextEncoder().encode(lines.join('\n')+'\n');
  for(var i=0;i<b.length;i++)h=(h*33+b[i])%16777216;
  return h;
 }
 // {error} or {version,lang,id,part,parts,text,counts}. "text" is rebuilt from the checked lines only.
 function read(raw){
  if(typeof raw!=='string'||!raw.trim())return{error:'empty'};
  if(raw.length>MAX)return{error:'big'};
  var lines=raw.replace(/\r/g,'').trim().split('\n').map(function(l){return l.replace(/^\s+|\s+$/g,'')});
  var h=/^GILDCREST,1,(\d{1,3}(?:\.\d{1,3}){0,3}),([a-z]{2}[A-Z]{2}),([0-9a-f]{16}),(\d{1,3}),(\d{1,3})$/.exec(lines[0]);
  if(!h||+h[4]<1||+h[4]>+h[5])return{error:'notours'};
  var e=/^END,(\d{1,6}),(\d{1,8})$/.exec(lines[lines.length-1]),body=lines.slice(1,-1);
  if(!e||+e[1]!==body.length||!body.length||+e[2]!==hash(body))return{error:'cut'};
  var seen={N:{},V:{},Q:{},D:{},G:{}};
  for(var i=0;i<body.length;i++){
   var f=split(body[i]);
   if(!Object.prototype.hasOwnProperty.call(LINE,f[0])||!LINE[f[0]](f))return{error:'line',line:i+2};
   seen[f[0]][f[0]==='G'?f.slice(1,5).join():f[0]==='Q'||f[0]==='D'?f[1]+','+f[2]:f[1]]=1;
  }
  var n=function(k){return Object.keys(seen[k]).length};
  return{version:h[1],lang:h[2],id:h[3],part:+h[4],parts:+h[5],text:lines.join('\n'),counts:{npcs:n('N'),vendors:n('V'),quests:n('Q'),drops:n('D'),gather:n('G')}};
 }
 return{read:read,MAX:MAX};
})();
