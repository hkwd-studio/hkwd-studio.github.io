'use strict';
{
const URL_='https://cstlyjfswhpyhfdbdzld.supabase.co';
const KEY='sb_publishable_dsIaScVhsXr3nBBV1-dvgw_RyXjs5Wu'; // Public by design: the database only answers the signed-in owner
const $=id=>document.getElementById(id);
const STAT=['To do','Doing','Waiting','Done'];
const PAL=['#8a4fe0','#6f8a00','#c93d84','#2f6fdf','#0f8a5f','#d99a00','#c0661c','#1592ad','#c8372d','#5b6abf','#8b5e3c','#3c7d7d'];
const WAIT=/^(Ask|Get |Still awaited|Confirm with|Give |Send |\w+ to decide|Later:|Mid-January|Optional)|awaiting|once the checks/i;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pretty=s=>s.replace(/[-_]+/g,' ').replace(/^./,c=>c.toUpperCase());
const mix=(h,t)=>{const n=parseInt(h.slice(1),16);return '#'+[n>>16,n>>8&255,n&255].map(v=>Math.round(v+(255-v)*t).toString(16).padStart(2,'0')).join('')};
const lum=h=>{const n=parseInt(h.slice(1),16);return (0.299*(n>>16)+0.587*(n>>8&255)+0.114*(n&255))/255};
const fmt=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';

// ---- Session ----
const SK='pb-session';
let ses=null;
try{ses=JSON.parse(sessionStorage.getItem(SK)||localStorage.getItem(SK)||'null')}catch(e){}
const keepS=(s,keep)=>{ses=s&&{a:s.access_token,r:s.refresh_token,x:Date.now()+(s.expires_in-60)*1000,keep};
  sessionStorage.removeItem(SK);localStorage.removeItem(SK);
  if(ses)(keep?localStorage:sessionStorage).setItem(SK,JSON.stringify(ses))};
const auth=(grant,body)=>fetch(URL_+'/auth/v1/token?grant_type='+grant,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
let refreshing=null;
const token=async()=>{
  if(!ses)throw new Error('signed-out');
  if(Date.now()<ses.x)return ses.a;
  refreshing??=(async()=>{
    const r=await auth('refresh_token',{refresh_token:ses.r});
    if(r.status>=400&&r.status<500){keepS(null);throw new Error('signed-out')}
    if(!r.ok)throw new Error('Supabase is not responding');
    keepS(await r.json(),ses.keep);
  })().finally(()=>refreshing=null);
  await refreshing;return ses.a;
};
const api=async(path,opt={})=>{
  const t=await token();
  const r=await fetch(URL_+'/rest/v1/'+path,{...opt,headers:{apikey:KEY,Authorization:'Bearer '+t,'Content-Type':'application/json',...opt.headers}});
  if(r.status===401){keepS(null);throw new Error('signed-out')}
  if(!r.ok){const e=await r.json().catch(()=>({}));throw new Error(e.code==='P0001'?e.message:'Supabase refused the request ('+r.status+')')}
  return r;
};

// ---- Data ----
let P=[],cards=[],lanes=[],LC={},COL={},NAME={},on=null,view=/^#project/.test(location.hash)?'project':'status',q='',changes=0;
const saves=new Set(); // Saves still on their way; a refresh waits for them
const load=async()=>{
  const ps=await (await api('projects?select=project_key,display_name,brief_lanes,pending_items&order=project_key')).json();
  const latest=new Map();
  for(let o=0;;o+=1000){
    const rows=await (await api('board_log?select=project_key,item,to_status&order=id.desc&limit=1000&offset='+o)).json();
    for(const r of rows){const k=r.project_key+'|'+r.item;if(!latest.has(k))latest.set(k,r.to_status)}
    if(rows.length<1000)break;
  }
  P=ps;cards=[];lanes=[];LC={};COL={};NAME={};
  ps.forEach((p,pi)=>{
    const k=p.project_key,ls=p.brief_lanes||[],names=ls.map(l=>l.lane);
    COL[k]=PAL[pi%PAL.length];NAME[k]=p.display_name&&p.display_name!==k?p.display_name:pretty(k);
    names.forEach((n,i)=>LC[k+'|'+n]=mix(COL[k],names.length>1?0.2+0.45*i/(names.length-1):0.3));
    for(const l of ls)lanes.push({p:k,name:l.lane,state:l.state,status:l.status});
    for(const raw of p.pending_items||[]){
      let m=raw.match(/^\[([^\]]+)\]\s*\[(\d{4}-\d\d-\d\d)\]\s*([\s\S]*)$/),lane='',date='',text=raw;
      if(m){lane=m[1];date=m[2];text=m[3]}else if(m=raw.match(/^\[(\d{4}-\d\d-\d\d)\]\s*([\s\S]*)$/)){date=m[1];text=m[2]}
      lane=names.find(n=>n.toLowerCase()===lane.toLowerCase())||'';
      const hi=/^HIGH\b/.test(text);
      cards.push({id:k+'|'+raw,raw,p:k,lane,date,text,hi,s:latest.get(k+'|'+raw)||(!hi&&WAIT.test(text)?'Waiting':'To do')});
    }
  });
  const keys=P.map(p=>p.project_key);
  on=on?new Set(keys.filter(k=>on.has(k)||!on.all.includes(k))):new Set(keys);on.all=keys;
  $('chips').innerHTML=keys.map(k=>`<button class="chip" data-k="${esc(k)}" aria-pressed="${on.has(k)}" style="--p:${COL[k]}"><i></i>${esc(NAME[k])}</button>`).join('');
};

// ---- Drawing ----
const lname=l=>l?pretty(l):'Project-wide';
const lvars=(p,l)=>{const c=LC[p+'|'+l]||COL[p];return `--p:${COL[p]};--l:${c};--lt:${lum(c)>0.6?'#111':'#fff'}`};
const vis=c=>on.has(c.p)&&(!q||(c.text+' '+lname(c.lane)+' '+NAME[c.p]).toLowerCase().includes(q));
const card=c=>`<article class="card" draggable="true" data-id="${esc(c.id)}" style="${lvars(c.p,c.lane)}">
  <div class="meta"><span class="tag"><i></i>${esc(NAME[c.p])}</span><span class="pill">${esc(lname(c.lane))}</span>${c.hi?'<span class="hi">High</span>':''}<span>${fmt(c.date)}</span></div>
  <p class="txt">${esc(c.text)}</p>
  <div class="foot"><button class="more">More</button><select aria-label="Status">${STAT.map(s=>`<option${s===c.s?' selected':''}>${s}</option>`).join('')}</select></div>
</article>`;
const draw=()=>{
  $('v-status').setAttribute('aria-pressed',view==='status');$('v-project').setAttribute('aria-pressed',view==='project');
  const vc=cards.filter(vis);
  $('board').innerHTML=view==='status'
    ?STAT.map(s=>{const cs=vc.filter(c=>c.s===s);return `<section class="col" data-s="${s}"><h2>${s}<span>${cs.length}</span></h2>${cs.map(card).join('')||'<div class="empty">Drag a card here</div>'}</section>`}).join('')
    :P.map(p=>p.project_key).filter(k=>on.has(k)).map(k=>{
      const pl=lanes.filter(l=>l.p===k),cs=vc.filter(c=>c.p===k);
      const groups=[...pl.map(l=>l.name),''].map(n=>{const g=cs.filter(c=>c.lane===n),l=pl.find(x=>x.name===n);
        if(!g.length&&(!l||q))return '';
        return `<div class="lane" style="${lvars(k,n)}"><h3><span class="pill">${esc(lname(n))}</span>${l&&l.status!=='active'?`<em>${esc(l.status)}</em>`:''}</h3>${l?`<p>${esc(l.state)}</p>`:''}${g.map(card).join('')}</div>`}).join('');
      return `<section class="col pc" style="--p:${COL[k]}"><h2>${esc(NAME[k])}<span>${cs.length}</span></h2>${groups||'<div class="empty">No matching cards</div>'}</section>`}).join('');
  $('sub').innerHTML=`<b>${cards.filter(c=>c.s!=='Done').length} open</b> across ${P.length} projects and ${lanes.filter(l=>l.status==='active').length} active lanes`;
};
const show=signedIn=>{$('login').hidden=signedIn;$('app').hidden=!signedIn;
  if(!signedIn){$('dlg').close();P=[];cards=[];lanes=[];on=null;for(const i of ['board','chips','sub'])$(i).innerHTML=''}};
const fail=e=>{if(e.message==='signed-out'){show(false);$('lmsg').textContent='Please sign in.'}
  else $('msg').textContent=e.message};
const offline=(e,what)=>/failed to fetch|load failed|networkerror/i.test(e.message)?new Error('No connection. '+what):e;

// ---- Loading: the stamp shows when the board last loaded, and only moves on success ----
let loading=null,stamp='';
const setStamp=(text,ok)=>{$('stamp').textContent=text;$('stamp').classList.toggle('ok',ok)};
const start=()=>loading??=(async()=>{
  $('refresh').setAttribute('aria-busy','true');setStamp('Refreshing…',false);
  const shown=new Promise(r=>setTimeout(r,600)); // Long enough to see the icon spin
  try{
    let seen;
    do{seen=changes;await Promise.allSettled([...saves]);await load()}while(seen!==changes);
    if(!ses)throw new Error('signed-out');
    show(true);$('msg').textContent='';draw();await shown;
    stamp='Last refreshed '+new Date().toLocaleString('en-AU',{day:'2-digit',month:'2-digit',year:'numeric',hour:'numeric',minute:'2-digit'});
    setStamp(stamp,true);return true;
  }catch(e){if(e.message!=='signed-out')show(true);fail(offline(e,'The board was not refreshed.'));setStamp(stamp,false);return false}
  finally{$('refresh').setAttribute('aria-busy','false');loading=null}
})();

// ---- Moves: one row per move; the card goes back if the save fails ----
const move=async(id,to)=>{
  const c=cards.find(x=>x.id===id);if(!c||c.s===to)return;
  const from=c.s;c.s=to;$('msg').textContent='';draw();changes++;
  const save=api('board_log',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify({project_key:c.p,item:c.raw,from_status:from,to_status:to})});saves.add(save);
  try{await save}
  catch(e){c.s=from;if(e.message!=='signed-out')draw();fail(offline(e,'Your last change was not saved.'))}
  finally{saves.delete(save)}
};

// ---- Adding: one database function appends the item; the board can't edit or delete tasks ----
const fillLanes=()=>{$('alane').innerHTML='<option value="">Project-wide</option>'+lanes.filter(l=>l.p===$('aproj').value&&!/^(done|killed)$/.test(l.status)).map(l=>`<option value="${esc(l.name)}">${esc(lname(l.name))}</option>`).join('')};
const openAdd=()=>{
  const keys=P.map(p=>p.project_key),was=$('aproj').value,lane=$('alane').value;
  $('aproj').innerHTML=keys.map(k=>`<option value="${esc(k)}">${esc(NAME[k])}</option>`).join('');
  $('aproj').value=on.size===1?[...on][0]:keys.includes(was)?was:keys.find(k=>on.has(k))||keys[0];
  fillLanes();if($('aproj').value===was&&[...$('alane').options].some(o=>o.value===lane))$('alane').value=lane;
  $('amsg').textContent='';$('dlg').showModal();$('atext').focus();
};
const add=async()=>{
  const p=$('aproj').value;$('asave').disabled=true;$('amsg').textContent='';
  try{
    const raw=await (await api('rpc/board_add_item',{method:'POST',body:JSON.stringify({p_project_key:p,p_text:$('atext').value,p_lane:$('alane').value||null,p_high:$('ahigh').checked,p_status:$('acol').value})})).json();
    changes++;$('addf').reset();$('dlg').close();
    on.add(p);q=$('q').value='';
    if(await start()){
      const el=[...document.querySelectorAll('.card')].find(x=>x.dataset.id===p+'|'+raw);
      if(el){el.classList.add('new');el.scrollIntoView({block:'nearest',inline:'nearest'});setTimeout(()=>el.classList.remove('new'),3000)}
    }else if(ses)$('msg').textContent='Card added, but the board could not reload. Click Refresh.';
  }catch(e){if(e.message==='signed-out')fail(e);else $('amsg').textContent=offline(e,'The card was not added.').message}
  finally{$('asave').disabled=false}
};

// ---- Events ----
$('login').addEventListener('submit',async e=>{
  e.preventDefault();$('go').disabled=true;$('lmsg').textContent='';
  try{
    const r=await auth('password',{email:$('email').value.trim(),password:$('pw').value});
    if(r.status===429)throw new Error('Too many tries. Wait a few minutes.');
    if(!r.ok)throw new Error(r.status<500?'Email or password not recognised.':'Supabase is not responding. Try again shortly.');
    keepS(await r.json(),$('keep').checked);$('pw').value='';await start();
  }catch(x){$('lmsg').textContent=x.message==='Failed to fetch'?'No connection.':x.message}
  finally{$('go').disabled=false}
});
$('out').addEventListener('click',async()=>{const t=ses?.a;keepS(null);show(false);$('addf').reset();stamp='';$('lmsg').textContent='Signed out.';
  if(t)try{await fetch(URL_+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+t}})}catch(e){}});
$('refresh').addEventListener('click',start);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ses&&!$('app').hidden&&!dragId)start()});
$('add').addEventListener('click',()=>{if(P.length)openAdd()});
$('aproj').addEventListener('change',fillLanes);
$('acancel').addEventListener('click',()=>{$('addf').reset();$('dlg').close()});
$('addf').addEventListener('submit',e=>{e.preventDefault();add()});
const board=$('board');let dragId=null;
board.addEventListener('change',e=>{if(e.target.matches('select'))move(e.target.closest('.card').dataset.id,e.target.value)});
board.addEventListener('click',e=>{if(e.target.matches('.more')){const a=e.target.closest('.card');a.classList.toggle('open');e.target.textContent=a.classList.contains('open')?'Less':'More'}});
const clear=()=>board.querySelectorAll('.over,.drag').forEach(x=>x.classList.remove('over','drag'));
board.addEventListener('dragstart',e=>{const a=e.target.closest?.('.card');if(!a)return;dragId=a.dataset.id;a.classList.add('drag');e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','card')});
board.addEventListener('dragend',()=>{dragId=null;clear()});
board.addEventListener('dragover',e=>{const col=e.target.closest('.col[data-s]');if(!col||dragId===null)return;e.preventDefault();board.querySelectorAll('.over').forEach(x=>x!==col&&x.classList.remove('over'));col.classList.add('over')});
board.addEventListener('drop',e=>{const col=e.target.closest('.col[data-s]');if(!col||dragId===null)return;e.preventDefault();const id=dragId;dragId=null;clear();move(id,col.dataset.s)});
$('chips').addEventListener('click',e=>{const b=e.target.closest('.chip');if(!b)return;const k=b.dataset.k;on.has(k)?on.delete(k):on.add(k);b.setAttribute('aria-pressed',on.has(k));draw()});
$('q').addEventListener('input',e=>{q=e.target.value.trim().toLowerCase();draw()});
for(const v of ['status','project'])$('v-'+v).addEventListener('click',()=>{view=v;history.replaceState(null,'','#'+v);draw()});
if(ses)start();else show(false);
}
