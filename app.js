import * as L from './logic.js?v=21';
import {DB,init,api} from './store.js?v=21';
import {seedClubs,seedMeta} from './seed.js?v=21';

const FIREBASE={apiKey:"AIzaSyC6LSMa62K2QOfQNqyJaK4n9uU8_ZbcvUA",authDomain:"wadosensei.firebaseapp.com",projectId:"wadosensei",storageBucket:"wadosensei.firebasestorage.app",messagingSenderId:"613268049409",appId:"1:613268049409:web:cbb2bd7de5f88e1bbcba00"};
const DEMO=new URLSearchParams(location.search).has('demo');
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-4);
const copy=o=>JSON.parse(JSON.stringify(o));
const {today,fmtD,eur,mShort,mLabel,DOW,DOWL,seasonLabel,nameOf}=L;
const pref=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('ws_'+k)||'null');localStorage.setItem('ws_'+k,JSON.stringify(v))}catch(e){return null}};
const QS=new URLSearchParams(location.search);const SS=(()=>{try{return JSON.parse(sessionStorage.getItem('ws_ui')||'null')}catch(e){return null}})();const QT=QS.get('tab')==='hoje'?'aulas':QS.get('tab');const UI={tab:['aulas','atletas','testes','contas','mais'].includes(QT)?QT:(SS?.tab||'aulas'),club:QT?pref('club'):(SS?.club||null),season:pref('season')||{},aul:{m:null,t:'',scroll:true},ath:{f:'ins',q:''},con:{v:null,m:null,qa:null,qv:'quotas'},pre:{t:null},sheetLive:null,draft:null,sw:{mode:'ind',t0:0,run:false,ath:null}};

/* ---------- acesso a dados ---------- */
const CL=()=>DB.clubs[UI.club];
const CD=()=>CL().doc;
const META=()=>DB.meta||seedMeta();
function K(){const eps=Object.keys(CD().epocas||{}).sort();let k=UI.season[UI.club];if(!k||!eps.includes(k)){const c=L.seasonOf(today());k=eps.includes(c)?c:eps[eps.length-1]}return k}
let _ctx=null;
const ctx=()=>_ctx||(_ctx=(()=>{const c=CL();return{athletes:c.athletes,sessions:c.sessions,payments:c.payments,receitas:c.receitas,fees:c.fees,events:c.events,ledger:c.ledger,awards:c.awards,tests:c.tests,mp:L.monthPres(c.sessions)}})());
const put=(col,id,data)=>{api().put(UI.club,col,id,data);_ctx=null};
const del=(col,id)=>{api().del(UI.club,col,id);_ctx=null};
const saveClub=doc=>api().put(UI.club,null,null,doc);
const turma=id=>(CD().turmas||[]).find(t=>t.id===id)||{id,nome:id,pre:id};
const curMonth=k=>{const ms=CD().epocas?.[k]?.meses||[];const t=today().slice(0,7);if(ms.includes(t))return t;const p=ms.filter(m=>m<=t);return p.length?p[p.length-1]:ms[0]||t};
const athsIn=(k,t,m)=>Object.values(ctx().athletes).filter(a=>{const e=L.enr(a,k);return e&&(!t||e.turma===t)&&(!m||L.activeIn(a,k,m))}).sort((a,b)=>nameOf(a).localeCompare(nameOf(b)));
const N=id=>nameOf(ctx().athletes[id]);

function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toast._t);toast._t=setTimeout(()=>el.classList.remove('show'),2000)}
function dl(name,text,type){const b=new Blob([text],{type});const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
function sendMsg(ath,text){const link=L.msgLink(ath?.tel,ath?.canal,text);if(link){window.open(link,'_blank');return}
  if(navigator.clipboard)navigator.clipboard.writeText(text).then(()=>toast('Sem telemóvel na ficha — mensagem copiada'),()=>prompt('Copia a mensagem',text));else prompt('Copia a mensagem',text)}

/* ---------- arranque ---------- */
function onData(){_ctx=null;if(UI.club&&DB.clubsLoaded&&!DB.clubs[UI.club]?.doc)UI.club=null;
  render();refreshSheet();if(QS.get('repo')&&CL()?.doc&&!UI.repoDone){UI.repoDone=true;repoDraft(null,false)}}
function refreshSheet(){if(!UI.sheetLive||$('#sheet').classList.contains('hidden'))return;const ae=document.activeElement;
  if(ae&&$('#sheetBody').contains(ae)&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)){UI.deferSheet=true;return}UI.deferSheet=false;const b=$('#sheetBody'),sc=b.scrollTop;UI.sheetLive();b.scrollTop=sc}
document.addEventListener('focusout',()=>setTimeout(()=>{if(UI.deferSheet)refreshSheet()},60));
init(FIREBASE,onData,DEMO).catch(e=>{$('#view').innerHTML=`<div class="card banner"><b>Não foi possível carregar a app</b><p class="sm">${esc(e.message)}</p><p class="sm">Na primeira utilização precisas de internet.</p></div>`});
if('serviceWorker' in navigator&&!DEMO)navigator.serviceWorker.register('sw.js').catch(()=>{});
addEventListener('online',()=>render());addEventListener('offline',()=>render());

/* ---------- render principal ---------- */
const TABS=[['aulas','Início','<rect x="3" y="3" width="8" height="10" rx="2"/><rect x="3" y="16" width="8" height="5" rx="2"/><rect x="13" y="11" width="8" height="10" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/>'],
  ['atletas','Atletas','<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 8M22 21v-1a6 6 0 0 0-4-5.6"/>'],
  ['testes','Testes','<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>'],
  ['mais','Mais','<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>']];
const MAIS_SUB=['premios','secretaria','lotacao','contas','config','geral','dados','horarios','mensagens','quotas'];const SEC_SUB=['lotacao','contas','geral','horarios','config','quotas'];
function render(){
  const hdr=$('#hdr'),nav=$('#tabs'),view=$('#view');
  if(!DB.authReady){hdr.innerHTML='<h1>Wado Sensei</h1>';nav.innerHTML='';view.innerHTML='<div class="empty">A carregar…</div>';return}
  if(!DB.user){hdr.innerHTML='<h1>Wado Sensei</h1>';nav.innerHTML='';view.innerHTML=`<div class="login"><img src="icon-192.png" alt="" width="96" height="96"><h2>Wado Sensei</h2><p class="muted">Gestão dos clubes de karaté</p><button class="btn" data-a="login">Entrar com Google</button></div>`;return}
  if(!DB.metaLoaded||!DB.clubsLoaded){hdr.innerHTML='<h1>Wado Sensei</h1>';nav.innerHTML='';view.innerHTML=`<div class="empty">A carregar dados…${DB.error?'<br><br>'+esc(DB.error):''}</div>`;return}
  const clubs=Object.values(DB.clubs).filter(c=>c.doc);
  if(!clubs.length){hdr.innerHTML='<h1>Wado Sensei</h1>';nav.innerHTML='';view.innerHTML=V.welcome();return}
  const sync=!navigator.onLine?'<span class="sync off" title="Sem rede — grava quando voltar">offline</span>':DB.pending?'<span class="sync">a gravar…</span>':'';
  if(!UI.club||!CL()?.doc){try{sessionStorage.removeItem('ws_ui')}catch(e){}hdr.innerHTML=`<h1>Wado Sensei</h1>${sync}`;nav.innerHTML='';view.innerHTML=V.picker(clubs);return}
  try{sessionStorage.setItem('ws_ui',JSON.stringify({club:UI.club,tab:UI.tab}))}catch(e){}
  const k=K();
  hdr.innerHTML=`<button class="hb" data-a="toPicker" aria-label="Voltar aos clubes">‹</button><h1 class="hn">${esc(CD().nome)}</h1>${sync}
    <select data-c="season" aria-label="Época">${Object.keys(CD().epocas||{}).sort().map(s=>`<option value="${s}" ${s===k?'selected':''}>${seasonLabel(s)}</option>`).join('')}</select>`;
  const on=MAIS_SUB.includes(UI.tab)?'mais':UI.tab==='mes'?'aulas':UI.tab==='aniv'?'atletas':UI.tab;
  nav.innerHTML=TABS.map(([t,l,ic])=>`<button data-a="tab" data-t="${t}" class="${on===t?'on':''}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ic}</svg>${l}</button>`).join('');
  view.innerHTML=(DB.error?`<div class="card banner sm">${esc(DB.error)} <button class="btn sm ghost" data-a="clrErr">OK</button></div>`:'')+(V[UI.tab]||V.aulas)();
  if(UI.tab==='mes'&&UI.aul.scroll){UI.aul.scroll=false;const el=$('#hojeAnchor');if(el){const y=el.getBoundingClientRect().top+window.scrollY-($('#hdr').offsetHeight||60)-8;setTimeout(()=>window.scrollTo(0,Math.max(0,y)),0)}}
}
// a lista do mês ocupa o espaço que sobra no ecrã, acima da barra de baixo
const V={};
const empty=t=>`<div class="empty">${t}</div>`;
const back=t=>`<h2 class="ptitle">${t}</h2>`;
const headAct=(t,act,lab)=>`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:2px 0 12px"><h2 class="ptitle" style="margin:0">${t}</h2><button class="btn sm ghost" data-a="${act}">⚙ ${lab}</button></div>`;

V.welcome=()=>`<div class="card"><h2>Bem-vindo, Sensei</h2><p>Ainda não há clubes nesta conta. Posso criar já os dois clubes com tudo o que definimos: horários, turmas, valores e descontos.</p><p class="sm">Depois importa os atletas e o histórico de 25/26 em <b>Mais → Dados e backup → Importar backup</b>, com o ficheiro <b>cart-2025-26.json</b> (guardado só contigo, nunca no GitHub).</p>
  <button class="btn block" data-a="seedAll">Criar Cart Wado Karaté + Flexgym</button><button class="btn ghost block" data-a="newClub">Começar com um clube vazio</button>
  <p class="muted sm" style="margin-top:12px">Sessão: ${esc(DB.user.email)} · <a href="#" data-a="logout">sair</a></p></div>`;
V.picker=clubs=>{const all=clubs.flatMap(c=>tasksOf(c.doc.id).todo.map(t=>({t,c})));
  return `<div class="picker">${clubs.sort((a,b)=>a.doc.nome.localeCompare(b.doc.nome,'pt')).map(c=>`<button class="pcard" data-a="pickClub" data-id="${c.doc.id}">${esc(c.doc.nome.toUpperCase())}</button>`).join('')}
  <button class="padd" data-a="newClub" aria-label="Novo clube">+</button>
  ${all.length?`<div class="ptasks"><div class="pth">A FAZER</div>${all.map(({t,c})=>`<div class="ptk"><span>•</span><span class="grow">${esc(t.txt)}${t.data?' '+tDate(t.data):''}</span><span class="muted sm">${esc(clubShort(c.doc))}</span></div>`).join('')}</div>`:''}<p class="muted sm" style="text-align:center;margin-top:24px">${esc(DB.user.email)}${DB.mode==='demo'?' (demo)':''} · <a href="#" data-a="logout">Sair</a></p></div>`};
/* ---------- A FAZER (tarefas por clube) ---------- */
const clubShort=d=>d.curto||String(d.nome||'').split(' ')[0];
function tasksOf(cid){const all=Object.values(DB.clubs[cid]?.tasks||{});return{todo:all.filter(t=>!t.done).sort((a,b)=>(a.ord??0)-(b.ord??0)),done:all.filter(t=>t.done).sort((a,b)=>(b.doneAt||'')<(a.doneAt||'')?-1:1)}}
function purgeTasks(){const lim=L.addDays(today(),-7);tasksOf(UI.club).done.filter(t=>(t.doneAt||'')<lim).forEach(t=>del('tasks',t.id))}
function bdCard(){const k=K(),t=today(),m=t.slice(0,7);const bds=athsIn(k,'',curMonth(k)).filter(a=>a.nasc&&a.nasc.slice(5,7)===m.slice(5,7)).sort((a,b)=>a.nasc.slice(8)<b.nasc.slice(8)?-1:1);if(!bds.length)return'';
  return `<div class="card bdc"><div class="ch"><h3>🎂 Aniversários de ${esc(L.MESES[+m.slice(5,7)-1])}</h3><span class="muted sm">${bds.length}</span></div>${bds.map((a,i)=>{const d=m+'-'+a.nasc.slice(8);const past=d<t,hoje=d===t;return `<div class="bdr" style="display:flex;gap:10px;align-items:baseline;padding:6px 0;${i?'border-top:1px solid var(--line);':''}${past?'opacity:.5;':''}${hoje?'font-weight:700;':''}"><span style="flex:1;min-width:0">${esc(nameOf(a))}</span><span class="muted sm" style="white-space:nowrap;text-align:right">${hoje?'<b>hoje</b>':DOW[L.wdOf(d)]+' '+a.nasc.slice(8)+'/'+m.slice(5,7)} · faz ${L.ageAt(a.nasc,d)}</span></div>`}).join('')}</div>`}
function tasksCard(){const{todo,done}=tasksOf(UI.club);
  return `<div class="card tasks"><div class="ch"><h3>A fazer</h3><span class="muted sm">${todo.length||''}</span></div>
   <div class="row gap tnew"><input id="tNew" placeholder="Nova tarefa…" enterkeyhint="done" autocomplete="off"><button class="btn" data-a="tAdd" aria-label="Acrescentar">+</button></div>
   ${todo.length?`<div class="tlist">${todo.map((t,i)=>`<div class="tk" data-drow="tasks" data-idx="${i}" data-id="${t.id}"><button class="tck" data-a="tDone" data-id="${t.id}" aria-label="Marcar como feita"></button><div class="grow ttx" data-a="tEdit" data-id="${t.id}"><div>${esc(t.txt)}</div>${t.notas||t.data?`<div class="tsub">${tDate(t.data)}${t.notas?`<span class="tnt">${esc(t.notas.split('\n')[0])}</span>`:''}</div>`:''}</div><span class="grip" aria-label="Arrastar">⋮⋮</span></div>`).join('')}</div>`:''}
   ${done.length?`<details class="tdone"${UI.tdOpen?' open':''}><summary><span class="grow">Concluídas (${done.length})</span><button class="lnk" data-a="tClear">Limpar</button></summary>${done.map(t=>`<div class="tk done"><button class="tck on" data-a="tUndo" data-id="${t.id}" aria-label="Voltar a pôr por fazer">✓</button><div class="grow ttx">${esc(t.txt)}</div></div>`).join('')}</details>`:''}</div>`}
function tPut(t){put('tasks',t.id,t)}
function tDate(d){if(!d)return'';const dd=L.dayDiff(today(),d);const txt=dd===0?'hoje':dd===1?'amanhã':dd===-1?'ontem':(dd>1&&dd<7)?DOW[L.wdOf(d)]:`${DOW[L.wdOf(d)]} ${fmtD(d).slice(0,5)}`;return `<span class="tdt${dd<0?' late':dd===0?' now':''}">${txt}</span>`}
function tEditSheet(id){const t=CL().tasks?.[id];if(!t)return;const qd=[['Hoje',today()],['Amanhã',L.addDays(today(),1)],['Próx. semana',L.addDays(today(),7)]];
  openSheet(shH('Tarefa')+`<div class="card"><input id="tTxt" value="${esc(t.txt)}" placeholder="Título" style="font-weight:600">
  <textarea id="tNotas" rows="3" placeholder="Notas" style="margin-top:8px">${esc(t.notas||'')}</textarea>
  <div class="muted sm" style="margin:10px 0 4px">Data</div><div class="row gap"><input type="date" id="tData" value="${t.data||''}" class="grow"><button class="btn sm ghost" data-a="tDt" data-v="">Sem data</button></div>
  <div class="row gap" style="margin-top:6px;flex-wrap:wrap">${qd.map(([l,v])=>`<button class="btn sm ghost" data-a="tDt" data-v="${v}">${l}</button>`).join('')}</div>
  <div class="row gap" style="margin-top:10px"><button class="btn ghost" data-a="tDel" data-id="${id}" style="color:var(--bad)">Apagar</button><span class="grow"></span><button class="btn" data-a="tSave" data-id="${id}">Guardar</button></div></div>`);setTimeout(()=>$('#tTxt')?.focus(),50)}
let UNDO=null;function showUndo(txt,fn){UNDO=fn;let el=$('#undo');if(!el){el=document.createElement('div');el.id='undo';document.body.appendChild(el)}
  el.innerHTML=`<span>${esc(txt)}</span><button data-a="undo">Anular</button>`;el.classList.add('show');clearTimeout(showUndo._t);showUndo._t=setTimeout(()=>{el.classList.remove('show');UNDO=null},5000)}

/* ---------- AULAS (inclui o antigo Hoje) ---------- */
function sessionsOn(d){return L.sessionsBetween(CD(),CL().sessions,d,d)}
function trocaOut(s){return s.trocas||{}}
function trocaIn(s){return s.vem||{}}
function expectedList(s){const k=L.seasonOf(s.data),wd=L.wdOf(s.data),m=s.data.slice(0,7);const out=trocaOut(s),inn=trocaIn(s);
  const base=athsIn(k,s.turma,m).filter(a=>(L.enr(a,k).dias||[]).includes(wd)&&!out[a.id]);const extra=Object.keys(inn).map(id=>ctx().athletes[id]).filter(a=>a&&!base.includes(a));return[...base,...extra]}
function sessCounts(s){const exp=expectedList(s).length;const P=Object.values(s.pres||{}).filter(v=>v==='P').length;return{exp,P}}
const slotOf=s=>L.slotsOn(CD(),s.data).find(x=>x.t===s.turma);
const origOf=s=>s.hOrig||(()=>{const x=slotOf(s);return x?{ini:x.ini||'',fim:x.fim||''}:null})();
const isAlt=s=>{if(s.tipo&&s.tipo!=='normal')return false;const o=origOf(s);return !!(o&&(o.ini!==(s.ini||'')||o.fim!==(s.fim||'')))};
const ferOf=s=>s.fer||L.semAulas(CD(),s.data)||'';
function chipOf(s){const t=today();if(s.estado==='feriado')return `<span class="tag t-mut">${esc(s.motivo||'Feriado')}</span>`;if(ferOf(s)&&s.estado!=='cancelada'&&s.estado!=='feriado')return `<span class="tag t-blue">${esc(ferOf(s))} · com aula${isAlt(s)?' · horário diferente':''}</span>`;if(isAlt(s)&&s.estado!=='cancelada')return `<span class="tag t-blue">Horário diferente (era ${esc(origOf(s).ini)})</span>`;if(s.estado==='cancelada'){const r=L.reposedBy(CL().sessions,s.id);return `<span class="tag t-bad">Cancelada${r?' · reposta '+fmtD(r.data).slice(0,5):' · por repor'}</span>`}
  if(s.virtual)return s.data<t?'<span class="tag t-warn">Por registar</span>':'';
  const lab=s.tipo==='reposicao'?'Reposição':s.tipo==='extra'?'Extra':'';
  if(s.estado!=='dada')return lab?`<span class="tag t-blue">${lab}</span>`:'';return lab?`<span class="tag t-blue">${lab}</span>`:''}
function sessRow(s,showDate,extraCls){const c=sessCounts(s);const t=turma(s.turma);const past=s.data<today();
  const info=s.estado==='feriado'?'':s.estado==='cancelada'?esc(s.motivo||''):`${c.P} presentes${s.tipo==='normal'?' de '+c.exp:''}`;
  return `<div class="li ${past?'past':''} ${extraCls||''}" data-a="openSess" data-id="${s.id}"><div class="grow"><div class="nm">${showDate?`${DOW[L.wdOf(s.data)]} ${fmtD(s.data).slice(0,5)} · `:''}<span class="tn">${esc(t.nome)}</span> <span class="muted sm">${esc(s.ini||'')}${s.fim?'–'+esc(s.fim):''}</span></div>
    <div class="muted sm">${s.plano?`<b class="code">${esc(s.plano)}</b> · `:''}${info} ${chipOf(s)}</div></div><button class="btn sm ghost" data-a="alterSess" data-id="${s.id}">Alterar</button></div>`}
function evRow(e,compact){const t=today();const dd=L.dayDiff(t,e.data);return `<div class="li ev" data-a="editEv" data-id="${e.id}"><div class="grow"><div class="nm">${DOW[L.wdOf(e.data)]} ${fmtD(e.data).slice(0,5)} · ${esc(e.nome)}</div><div class="muted sm">${esc(e.local||'')}${compact?(dd===0?' · hoje':dd===1?' · amanhã':` · daqui a ${dd} dias`):((e.horario||'').trim()?' · '+esc(e.horario.trim().split('\n')[0]):'')}</div></div><span class="tag t-warn">Evento</span></div>`}
function alertRows(){const cd=CD(),k=K(),t=today(),cx=ctx(),M=META();const al=[];const m=curMonth(k);const ins=athsIn(k,'',m);
  const pend=L.pendingCancelled(CL().sessions);
  if(pend.length)al.push(`<div class="srow"><div class="grow"><b>${pend.length} aula${pend.length>1?'s':''} cancelada${pend.length>1?'s':''} sem reposição</b><div class="muted sm">${pend.map(s=>`${turma(s.turma).nome} ${fmtD(s.data).slice(0,5)}`).join(' · ')}</div></div><button class="btn sm" data-a="alterSess" data-id="${pend[0].id}">Repor</button></div>`);
  const bd=L.upcomingBirthdays(ins,t,7);
  if(bd.length)al.push(`<div class="srow"><div class="grow"><b>🎂 Aniversários</b>${bd.map(x=>`<div class="row gap" style="margin-top:6px"><span class="grow sm">${x.i===0?'<b>Hoje</b>':x.i===1?'Amanhã':DOW[L.wdOf(x.d)]+' '+fmtD(x.d).slice(0,5)} · ${esc(nameOf(x.a))} faz ${x.age}</span>${x.i<=1?`<button class="btn sm ghost" data-a="parab" data-id="${x.a.id}">Parabéns</button>`:''}</div>`).join('')}</div></div>`);
  if(cd.modelo==='gestao'){const due=L.dueList(cd,cx,k,m);const ids=[...new Set(due.map(x=>x.id))];
    if(ids.length)al.push(`<div class="srow"><div class="grow"><b>Mensalidades em falta · ${eur(due.reduce((a,x)=>a+x.v,0))}</b><div class="muted sm">${ids.slice(0,6).map(N).join(', ')}${ids.length>6?'…':''}</div></div><button class="btn sm ghost" data-a="goDeve">Ver</button></div>`)}
  else{const pm=L.addMonths(t.slice(0,7),-1);if((cd.epocas?.[k]?.meses||[]).includes(pm)&&!cx.receitas[pm])al.push(`<div class="srow"><div class="grow"><b>Remuneração de ${L.MESES[+pm.slice(5)-1].toLowerCase()} por registar</b><div class="muted sm">Previsto ${eur(L.profMonth(cd,cx,k,pm).prev)}</div></div><button class="btn sm ghost" data-a="goContas" data-v="rem">Registar</button></div>`)}
  const ms=L.moneySummary(M,cx,t);if(ms.falta||ms.mao)al.push(`<div class="srow"><div class="grow"><b>Quotas e taxas</b><div class="muted sm">Por cobrar ${eur(ms.falta)} · Em mão (para entregar) ${eur(ms.mao)}</div></div><button class="btn sm ghost" data-a="goContas" data-v="quotas">Ver</button></div>`);
  const Y=t.slice(0,4);if(+t.slice(5,7)<=3&&ins.length&&!Object.values(cx.fees).some(f=>f.ano===Y))al.push(`<div class="srow"><div class="grow"><b>Quotas de ${Y} ainda não geradas</b><div class="muted sm">Federação, associação e seguro para os atletas inscritos.</div></div><button class="btn sm" data-a="genQuotas" data-y="${Y}">Gerar</button></div>`);
  for(const p of prizesDue())al.push(`<div class="srow"><div class="grow"><b>🏅 ${esc(p.label)} por entregar</b><div class="muted sm">${esc(p.turma)} · ${esc(p.nomes)}</div></div><button class="btn sm ghost" data-a="goPremios" data-t="${p.t}">Ver</button></div>`);
  const st=L.attStats(cd,cx,L.seasonRange(k).from,L.seasonRange(k).to,+cd.cfg?.pesoJ||0.2);
  const low=ins.filter(a=>{const x=st[a.id];if(!x)return false;const r=x.hist.slice(-6);return r.length>=4&&r.filter(z=>z[1]!=='F').length/r.length<.5});
  if(low.length)al.push(`<div class="srow"><div class="grow"><b>Assiduidade baixa nas últimas aulas</b><div class="muted sm">${low.map(nameOf).join(', ')}</div></div></div>`);
  if(!ins.length)al.push(`<div class="srow"><div class="grow"><b>Época ${seasonLabel(k)} sem atletas inscritos</b><div class="muted sm">Inscreve quem continua e adiciona os novos.</div></div><button class="btn sm" data-a="goInscrever">Inscrever</button></div>`);
  return al}
function renderAlerts(){const al=alertRows();openSheet(shH('Alertas')+`<div class="card">${al.length?al.join(''):'<div class="muted sm">Tudo em dia.</div>'}</div>`)}
V.aulas=()=>{const cd=CD(),t=today(),cx=ctx();
  let d=t,ss=sessionsOn(t).filter(s=>s.estado!=='feriado');if(!ss.length){for(let i=1;i<15&&!ss.length;i++){d=L.addDays(t,i);ss=sessionsOn(d).filter(s=>s.estado!=='feriado')}}
  const nextEv=Object.values(cx.events).filter(e=>e.data>=t&&e.data<=L.addDays(t,45)).sort((a,b)=>a.data<b.data?-1:1).slice(0,3);
  const al=alertRows().length;
  return `<div class="topcard"><div class="ch"><h3>${d===t?'Aulas de hoje':'Próximas aulas'}</h3><span class="muted sm">${DOWL[L.wdOf(d)]} ${fmtD(d)}</span></div>
    ${ss.length?`<div class="list">${ss.map(s=>sessRow(s)).join('')}</div>`:empty('Sem aulas nos próximos dias.')}
    ${nextEv.length?`<div class="list">${nextEv.map(e=>evRow(e,true)).join('')}</div>`:''}</div>
   ${bdCard()}   <div class="row gap"><button class="btn grow" data-a="goMes">Aulas do mês</button><button class="btn ghost" data-a="addMenu">+ Adicionar</button><button class="btn ${al?'alert':'ghost'}" data-a="showAlerts">${al} Alerta${al===1?'':'s'}</button></div>${(purgeTasks(),tasksCard())}`};
V.mes=()=>{const cd=CD(),k=K(),t=today(),cx=ctx(),ep=cd.epocas[k]||{};
  const months=[];if(ep.inicio){let m=ep.inicio.slice(0,7);const end=(ep.fim||L.addDays(ep.inicio,330)).slice(0,7);while(m<=end){months.push(m);m=L.addMonths(m,1)}}
  if(!UI.aul.m||!months.includes(UI.aul.m))UI.aul.m=months.includes(t.slice(0,7))?t.slice(0,7):months[months.length-1];const m=UI.aul.m;
  let h=`<h2 class="ptitle">Aulas do mês</h2><div class="row gap"><select data-c="aulM" class="grow msel">${months.map(x=>`<option value="${x}" ${x===m?'selected':''}>${mLabel(x)}</option>`).join('')}</select></div>
   <div class="row gap" style="margin-top:8px"><button class="btn grow" data-a="addMenu">+ Adicionar</button><button class="btn ghost grow" data-a="planMes">🖨 Plano do mês</button></div>
   <div class="chips"><button class="chip ${!UI.aul.t?'on':''}" data-a="aulT" data-t="">Todas</button>${cd.turmas.map(x=>`<button class="chip ${UI.aul.t===x.id?'on':''}" data-a="aulT" data-t="${x.id}">${esc(x.nome)}</button>`).join('')}</div>`;
  const last=L.addDays(L.addMonths(m,1)+'-01',-1);let ms=L.sessionsBetween(cd,CL().sessions,m+'-01',last);if(UI.aul.t)ms=ms.filter(s=>s.turma===UI.aul.t);
  const evs=Object.values(cx.events).filter(e=>e.data>=m+'-01'&&e.data<=last);
  if(!ms.length&&!evs.length)return h+empty('Sem aulas neste mês.');
  const given=ms.filter(L.isGiven).length,canc=ms.filter(s=>s.estado==='cancelada').length,por=ms.filter(s=>s.virtual&&s.estado!=='feriado'&&s.data<t).length;
  const items=[...ms.map(s=>({d:s.data,k:(s.ini||'')+'0',s})),...evs.map(e=>({d:e.data,k:'zz',e}))].sort((a,b)=>a.d!==b.d?(a.d<b.d?-1:1):(a.k<b.k?-1:1));
  let anch=false;const rows=items.map(x=>{let pre='';if(!anch&&x.d>=t){anch=true;pre='<div id="hojeAnchor"></div>'}return pre+(x.s?sessRow(x.s,true):evRow(x.e))});
  h+=`<p class="muted sm">${given} dadas · ${canc} canceladas${por?` · <b style="color:var(--warn)">${por} por registar</b>`:''}${evs.length?` · ${evs.length} evento(s)`:''}</p><div class="list">${rows.join('')}</div>`;return h};
function renderAdd(){openSheet(shH('Adicionar')+`<div class="list">
  <div class="li" data-a="addPick" data-v="repo"><span style="font-size:22px">🔁</span><div class="grow"><div class="nm">Reposição</div><div class="muted sm">Repõe uma aula cancelada</div></div><span class="muted">›</span></div>
  <div class="li" data-a="addPick" data-v="extra"><span style="font-size:22px">➕</span><div class="grow"><div class="nm">Aula extra</div><div class="muted sm">Aula fora do horário, sem repor nenhuma</div></div><span class="muted">›</span></div>
  <div class="li" data-a="addPick" data-v="ev"><span style="font-size:22px">📅</span><div class="grow"><div class="nm">Evento</div><div class="muted sm">Estágio, jornada técnica, exame, prova, cintos</div></div><span class="muted">›</span></div>
  <div class="li" data-a="openPausas"><span style="font-size:22px">⏸️</span><div class="grow"><div class="nm">Feriados e pausas</div><div class="muted sm">Férias e interrupções sem aulas · feriado municipal</div></div><span class="muted">›</span></div></div>`)}

function getSessById(id){const st=CL().sessions[id];if(st)return{...copy(st),id,virtual:false};const d=id.split('_')[0];const v=sessionsOn(d).find(s=>s.id===id);return v?copy(v):null}
function putSess(s){const d={...s};delete d.virtual;put('sessions',d.id,d)}
document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.dataset&&'ot' in d.dataset&&UI.sess)UI.sess.othOpen=d.open},true);
function openSess(id){const v=getSessById(id);if(!v)return;UI.sess={id,v,aw:null,tr:null};UI.sheetLive=renderSess;renderSess()}
function getSess(){return getSessById(UI.sess.id)||copy(UI.sess.v)}
function saveSess(s){putSess({...s,id:UI.sess.id})}
function renderSess(){const s=getSess(),cd=CD(),k=L.seasonOf(s.data),t=turma(s.turma),wd=L.wdOf(s.data),m=s.data.slice(0,7),M=META();
  const rep=s.tipo!=='normal';const graus=M.graus||[];
  let h=shH(`<span class="tbig">${esc(t.nome)}</span>`)+`<div class="sline"><span>${DOWL[wd]} ${fmtD(s.data)} · ${esc(s.ini||'')}${s.fim?'–'+esc(s.fim):''}${rep?` · <b>${s.tipo==='reposicao'?'Reposição':'Aula extra'}</b>`:''}</span>
    ${s.estado==='cancelada'?'':s.plano?`<b class="code">${esc(s.plano)}</b>`:`<button class="btn sm ghost" data-a="sessSug">Gerar código</button>`}</div>`;
  if(rep&&s.repoe?.length)h+=`<p class="muted sm">Repõe: ${s.repoe.map(id=>{const x=CL().sessions[id];return x?`${turma(x.turma).nome} de ${fmtD(x.data)}`:id}).join(', ')}</p>`;
  if(s.estado==='cancelada'){const r=L.reposedBy(CL().sessions,s.id);
    h+=`<div class="card banner"><b>Aula cancelada</b>${s.motivo?' · '+esc(s.motivo):''}<div class="sm" style="margin-top:6px">${r?`Reposta em <b>${DOW[L.wdOf(r.data)]} ${fmtD(r.data)}</b> (${esc(r.ini||'')})`:'Ainda sem reposição.'}</div><button class="btn block" data-a="alterSess" data-id="${s.id}">Alterar</button></div>`;openSheet(h);return}
  const pres=s.pres||{};const out=trocaOut(s),inn=trocaIn(s);const all=athsIn(k,s.turma,m);
  const extra=Object.keys(pres).filter(id=>!all.find(a=>a.id===id)&&ctx().athletes[id]).map(id=>ctx().athletes[id]);
  const gi=a=>graus.indexOf(a.grau);const srt=arr=>arr.sort((x,y)=>gi(y)-gi(x)||nameOf(x).localeCompare(nameOf(y)));
  let exp,others;if(rep){exp=srt([...all,...extra]);others=[]}else{exp=srt([...expectedList(s),...extra.filter(a=>!inn[a.id])].filter((a,i,arr)=>arr.indexOf(a)===i));const gone=all.filter(a=>out[a.id]);const oth=srt(all.filter(a=>!exp.includes(a)&&!out[a.id]));const moved=oth.filter(a=>pres[a.id]);others=oth.filter(a=>!pres[a.id]);exp=[...exp,...moved,...gone]}
  const guest=new Set([...extra.filter(a=>!inn[a.id]),...(rep?[]:all.filter(a=>pres[a.id]&&!expectedList(s).includes(a)&&!out[a.id]&&!inn[a.id]))].map(a=>a.id));
  const P=Object.values(pres).filter(v=>v==='P').length;
  h+=`<div class="ch" style="margin-top:12px"><h3>Presenças · ${P}</h3>${rep?'':'<button class="btn sm ghost" data-a="allP">Todos P</button>'}</div>`;
  const awS=Object.values(ctx().awards||{}).filter(x=>x.sess===s.id);const types=M.awardTypes||[];
  const row=a=>{const v=pres[a.id]||'';const mine=awS.filter(x=>x.ath===a.id);const pts=mine.reduce((q,x)=>q+(+x.pts||0),0);const op=UI.sess.aw===a.id,trOp=UI.sess.tr===a.id;
    const awr=op?`<div class="awrow">${types.map(x=>`<button class="chip" data-a="sessAwAdd" data-id="${a.id}" data-t="${x.id}">${esc(x.nome)} +${x.pts}</button>`).join('')}${mine.map(x=>`<button class="chip on" data-a="sessAwDel" data-id="${x.id}">${esc(x.nome)} +${x.pts} ✕</button>`).join('')}</div>`:'';
    let trr='';if(trOp){const opts=L.sessionsBetween(cd,CL().sessions,L.addDays(s.data,-7),L.addDays(s.data,14)).filter(z=>z.turma===s.turma&&z.id!==s.id&&z.estado!=='cancelada'&&z.estado!=='feriado'&&z.data>=L.addDays(today(),-7));
      trr=`<div class="awrow"><span class="sm muted" style="width:100%">Vem antes noutro dia:</span>${opts.map(z=>`<button class="chip" data-a="trocaSet" data-id="${a.id}" data-to="${z.id}">${DOW[L.wdOf(z.data)]} ${fmtD(z.data).slice(0,5)}</button>`).join('')||'<span class="sm muted">Sem aulas próximas desta turma.</span>'}</div>`}
    const outTo=out[a.id];const inFrom=inn[a.id];
    const mid=outTo?`<span class="tag t-blue">→ ${(()=>{const z=getSessById(outTo);return z?DOW[L.wdOf(z.data)]+' '+fmtD(z.data).slice(0,5):'outro dia'})()}</span>`:`<div class="pfj">${(rep?['P']:['P','F','J']).map(x=>`<button class="m ${x} ${v===x?'on':''}" data-a="mark" data-id="${a.id}" data-s="${x}">${x}</button>`).join('')}</div>`;
    const gst=guest.has(a.id);return `<div class="li"${gst?' style="box-shadow:inset 3px 0 0 #EF9F27"':''}><div class="grow"><div class="nm nm2"${gst?' style="color:#EF9F27"':''}>${esc(nameOf(a))}${pts?` <span class="tag t-blue">+${pts}</span>`:''}</div><div class="muted sm">${esc(a.grau||'')}${inFrom?`${a.grau?' · ':''}<b>troca de ${(()=>{const z=getSessById(inFrom);return z?DOW[L.wdOf(z.data)]+' '+fmtD(z.data).slice(0,5):''})()}</b>`:''}</div></div>
      ${rep?'':`<button class="star ${trOp||outTo?'on':''}" data-a="${outTo?'trocaDel':'sessTr'}" data-id="${a.id}" aria-label="Troca de dia" title="Troca de dia">⇄</button>`}<button class="star ${op?'on':''}" data-a="sessAw" data-id="${a.id}" aria-label="Prémio">★</button>${mid}</div>${awr}${trr}`};
  h+=exp.length?`<div class="list">${exp.map(row).join('')}</div>`:empty('Ninguém inscrito nesta turma.');
  if(others.length)h+=`<details data-ot${UI.sess.othOpen?' open':''}><summary>Outros da turma (${others.length})</summary><div class="list">${others.map(row).join('')}</div></details>`;
  h+=`<p class="muted sm">${rep?'Na reposição só se registam presenças — quem não vem não leva falta.':'P presente · F falta · J justificada. ⇄ troca de dia · ★ pontos extra.'}${guest.size?' <span style="color:#EF9F27">●</span> laranja: não costuma treinar neste dia/turma.':''}</p>`;
  h+=`<label>Nota rápida</label><input value="${esc(s.nota||'')}" data-c="sessF" data-k="nota" placeholder="ex.: muito agitados, trocar o jogo">`;
  if(!s.virtual)h+=`<button class="btn danger block" data-a="sessDel">${rep?'Apagar esta aula':'Limpar registo desta aula'}</button>`;
  openSheet(h)}

/* Alterar aula: cancelar/adiar com reposição, ou mudar data/hora de uma reposição */
function alterDraft(id){const s=getSessById(id);if(!s)return;const r=L.reposedBy(CL().sessions,s.id);const sat=(()=>{let d=L.addDays(s.data,1);for(let i=0;i<7;i++){if(L.wdOf(d)===6)return d;d=L.addDays(d,1)}return d})();
  UI.draft={kind:'alter',id,s,motivo:s.motivo||'',repo:s.estado==='cancelada'&&!r,rdata:sat,rini:'10:00',rfim:'11:00',ndata:s.data,nini:s.ini||'',nfim:s.fim||''};UI.sheetLive=null;renderAlter()}
function renderAlter(){const d=UI.draft,s=d.s;const t=turma(s.turma);const r=L.reposedBy(CL().sessions,s.id);
  let h=shH('Alterar aula')+`<div class="muted" style="margin:-6px 0 10px"><b>${esc(t.nome)}</b> · ${DOWL[L.wdOf(s.data)]} ${fmtD(s.data)} · ${esc(s.ini||'')}</div>`;
  if(s.estado==='feriado'&&s.semAula){h+=`<div class="card"><h3>Sem aula · ${esc(s.motivo||'')}</h3><p class="muted sm" style="margin-top:0">Dia marcado sem aula e sem reposição.</p><button class="btn block" data-a="alterSemUndo">Afinal há aula neste dia</button></div>`;openSheet(h);return}
  if(s.estado==='feriado'){h+=`<div class="card"><h3>${esc(s.motivo||'Feriado')}</h3><p class="muted sm" style="margin-top:0">Se vais dar aula neste feriado, confirma a hora.</p><div class="grid3"><div><label>Início</label><input type="time" value="${d.nini}" data-i="dr" data-k="nini"></div><div><label>Fim</label><input type="time" value="${d.nfim}" data-i="dr" data-k="nfim"></div><div></div></div>
    <button class="btn block" data-a="alterFer">Dar aula neste dia</button></div>`;openSheet(h);return}
  if(s.tipo==='normal'&&s.estado!=='cancelada'){h+=`<div class="card"><h3>Mudar a hora</h3><p class="muted sm" style="margin-top:0">A aula mantém-se neste dia, só muda o horário.</p><div class="grid3"><div><label>Início</label><input type="time" value="${d.nini}" data-i="dr" data-k="nini"></div><div><label>Fim</label><input type="time" value="${d.nfim}" data-i="dr" data-k="nfim"></div><div></div></div>
    <button class="btn block" data-a="alterTime">Guardar hora</button>${s.fer?`<button class="btn ghost block" style="margin-top:8px" data-a="alterFerUndo">Afinal não há aula (volta a feriado)</button>`:''}</div>`}
  if(s.tipo!=='normal'){h+=`<div class="card"><h3>Mudar data ou hora</h3><div class="grid3"><div><label>Data</label><input type="date" value="${d.ndata}" data-i="dr" data-k="ndata"></div><div><label>Início</label><input type="time" value="${d.nini}" data-i="dr" data-k="nini"></div><div><label>Fim</label><input type="time" value="${d.nfim}" data-i="dr" data-k="nfim"></div></div>
    <button class="btn block" data-a="alterMove">Guardar</button></div><button class="btn danger block" data-a="sessDelAlt">Apagar esta ${s.tipo==='reposicao'?'reposição':'aula extra'}</button>`;openSheet(h);return}
  if(s.estado==='cancelada'){h+=`<div class="card"><b>Cancelada</b>${s.motivo?' · '+esc(s.motivo):''}<div class="sm muted" style="margin-top:4px">${r?`Reposta em ${DOW[L.wdOf(r.data)]} ${fmtD(r.data)} (${esc(r.ini||'')})`:'Ainda sem reposição.'}</div></div>
    <button class="btn ghost block" data-a="alterUndo">Anular cancelamento (a aula vai acontecer)</button>`;
    if(r){h+=`<button class="btn ghost block" data-a="openAlterOf" data-id="${r.id}">Mudar a reposição</button>`;openSheet(h);return}}
  else{h+=`<div class="card"><h3>Não há aula (sem reposição)</h3><p class="muted sm" style="margin-top:0">Para vésperas de feriado, pontes e dias em que ninguém vem. Fica como um feriado: não há reposição, não conta como cancelada e aparece no plano do mês como “Sem aula”.</p>
    <label>Motivo</label><input value="${esc(d.smotivo||'')}" data-i="dr" data-k="smotivo" placeholder="ex.: Véspera de Natal">
    <button class="btn block" style="margin-top:8px" data-a="alterSem">Sem aula neste dia (todas as turmas)</button></div>`;
    h+=`<div class="card"><h3>Cancelar ou adiar</h3><label>Motivo</label><input value="${esc(d.motivo)}" data-i="dr" data-k="motivo" placeholder="ex.: doença, sala ocupada">`}
  if(s.estado==='cancelada')h+=`<div class="card">`;
  h+=`<label>Reposição</label><div class="seg" style="margin-top:4px"><button class="${d.repo?'':'on'}" data-a="alterRepoS" data-v="0">Repor mais tarde</button><button class="${d.repo?'on':''}" data-a="alterRepoS" data-v="1">Marcar já a reposição</button></div>
    ${d.repo?`<div class="grid3"><div><label>Data</label><input type="date" value="${d.rdata}" data-i="dr" data-k="rdata"></div><div><label>Início</label><input type="time" value="${d.rini}" data-i="dr" data-k="rini"></div><div><label>Fim</label><input type="time" value="${d.rfim}" data-i="dr" data-k="rfim"></div></div>`:''}</div>
    <button class="btn block" data-a="alterSave">${s.estado==='cancelada'?'Marcar reposição':'Cancelar aula'}${d.repo&&s.estado!=='cancelada'?' e marcar reposição':''}</button>`;
  openSheet(h)}
function createRepo(from,data,ini,fim){let id=`${data}_${from.turma}_R`,i=2;while(CL().sessions[id])id=`${data}_${from.turma}_R${i++}`;
  put('sessions',id,{id,data,turma:from.turma,ini,fim,tipo:'reposicao',estado:'prevista',repoe:[from.id],pres:{},plano:'',nota:''});return id}

function repoDraft(fromId,extra){const cd=CD();const sat=(()=>{let d=today();for(let i=0;i<7;i++){if(L.wdOf(d)===6)return d;d=L.addDays(d,1)}return d})();
  const pend=L.pendingCancelled(CL().sessions);const from=fromId?CL().sessions[fromId]:null;
  const turmas={},repoe={};for(const t of cd.turmas){turmas[t.id]=from?from.turma===t.id:!extra&&pend.some(p=>p.turma===t.id);repoe[t.id]=extra?'':(from&&from.turma===t.id?from.id:(pend.find(p=>p.turma===t.id)?.id||''))}
  if(!Object.values(turmas).some(Boolean))turmas[cd.turmas[0].id]=true;
  UI.draft={kind:'repo',data:extra?today():sat,ini:extra?'':'10:00',fim:extra?'':'11:00',turmas,repoe,extra:!!extra};UI.sheetLive=null;renderRepo()}
function renderRepo(){const d=UI.draft,cd=CD();const pend=L.pendingCancelled(CL().sessions);
  let h=shH(d.extra?'Aula extra':'Nova reposição')+`<div class="card"><div class="grid3"><div><label>Data</label><input type="date" value="${d.data}" data-i="dr" data-k="data"></div><div><label>Início</label><input type="time" value="${d.ini}" data-i="dr" data-k="ini"></div><div><label>Fim</label><input type="time" value="${d.fim}" data-i="dr" data-k="fim"></div></div>
   <label>Turmas</label><div class="chips">${cd.turmas.map(t=>`<button class="chip ${d.turmas[t.id]?'on':''}" data-a="repoT" data-t="${t.id}">${esc(t.nome)}</button>`).join('')}</div>`;
  for(const t of cd.turmas){if(!d.turmas[t.id])continue;const p=pend.filter(x=>x.turma===t.id);const cur=d.repoe[t.id]?CL().sessions[d.repoe[t.id]]:null;
    h+=`<label>${esc(t.nome)} — repõe a aula de</label><select data-c="repoS" data-t="${t.id}"><option value="">— nenhuma (aula extra) —</option>${[...p,...(cur&&!p.includes(cur)?[cur]:[])].map(x=>`<option value="${x.id}" ${d.repoe[t.id]===x.id?'selected':''}>${DOW[L.wdOf(x.data)]} ${fmtD(x.data)}${x.motivo?' · '+esc(x.motivo):''}</option>`).join('')}</select>`}
  h+=`<p class="muted sm">Uma reposição com várias turmas cria uma aula por turma, cada uma com o seu plano e as suas presenças. Aberta a toda a turma.</p></div><button class="btn block" data-a="saveRepo">Criar</button>`;openSheet(h)}

/* ---------- ATLETAS ---------- */
function athDebt(a){const cd=CD(),k=K(),cx=ctx(),M=META(),t=today();const items=[];
  if(cd.modelo==='gestao')for(const x of L.dueList(cd,cx,k,t.slice(0,7)))if(x.id===a.id)items.push({tipo:'mens',m:x.m,v:x.v});
  for(const f of Object.values(cx.fees))if(f.ath===a.id&&f.estado==='falta')items.push({tipo:'fee',f,v:L.feeValue(M,f,a,t)});
  for(const ev of Object.values(cx.events)){const x=ev.atl?.[a.id];if(x&&x.estado==='falta'&&+ev.valor)items.push({tipo:'ev',ev,v:+(x.v??ev.valor)||0})}
  return{items,total:L.round2(items.reduce((s,x)=>s+x.v,0))}}
V.atletas=()=>{const u=UI.ath;return `<div class="row gap"><input placeholder="Procurar nome ou nº FNKP/AWIKP" value="${esc(u.q)}" data-i="athQ"><button class="btn" data-a="newAth">+ Novo</button></div>
  <div class="seg">${[['ins','Inscritos'],['deve','Em falta'],['out','Não inscritos'],['all','Todos']].map(([v,l])=>`<button class="${u.f===v?'on':''}" data-a="athF" data-f="${v}">${l}</button>`).join('')}</div>
  <div style="display:flex;justify-content:flex-end;gap:8px;margin:-2px 0 8px"><button class="btn sm ghost" data-a="importList">⤓ Importar lista</button><button class="btn sm ghost" data-a="tab" data-t="aniv">🎂 Aniversários</button></div>
  ${u.f==='deve'?`<div class="chips sub">${[['','Todos'],['mens','Mensalidades'],['fee','Quotas e seguro'],['ev','Eventos']].map(([v,l])=>`<button class="chip ${(u.dt||'')===v?'on':''}" data-a="athDT" data-v="${v}">${l}</button>`).join('')}</div>`:''}<div id="athList">${athList()}</div>`};
function athList(){const u=UI.ath,k=K(),cd=CD(),q=u.q.trim().toLowerCase(),m=curMonth(k),cx=ctx(),graus=META().graus||[];const tm=today().slice(0,7);const left=a=>{const e=L.enr(a,k);return e&&e.ate&&e.ate<tm?1:0};const st=L.attStats(cd,cx,L.seasonRange(k).from,L.seasonRange(k).to,+cd.cfg?.pesoJ||0.2);
  const debt={};const D=a=>debt[a.id]||(debt[a.id]=athDebt(a));
  let as=Object.values(cx.athletes).filter(a=>{const e=L.enr(a,k);if((u.f==='ins'||u.f==='deve')&&!e)return false;if(u.f==='out'&&e)return false;if(u.f==='deve'&&!D(a).items.some(x=>!u.dt||x.tipo===u.dt))return false;return !q||a.nome.toLowerCase().includes(q)||(a.curto||'').toLowerCase().includes(q)||String(a.fnkp||'').includes(q)||String(a.awikp||'').includes(q)})
    .sort((a,b)=>(left(a)-left(b))||graus.indexOf(b.grau)-graus.indexOf(a.grau)||nameOf(a).localeCompare(nameOf(b)));
  if(!as.length)return empty(u.f==='ins'?'Ainda ninguém inscrito nesta época. Abre "Não inscritos" para inscrever quem continua, ou adiciona novos.':u.f==='deve'?'Ninguém com pagamentos em falta.':'Sem resultados.');
  const row=a=>{const e=L.enr(a,k);const x=st[a.id];const ag=a.nasc?L.ageAt(a.nasc,today()):null;
    const sub=e?[`${L.freqAt(e,m)}×/sem`,ag!=null?ag+' anos':'',e.ate?'saiu '+mShort(e.ate):''].filter(Boolean).join(' · '):[ag!=null?ag+' anos':'',a.fnkp?'FNKP '+a.fnkp:''].filter(Boolean).join(' · ');const sub2=e&&x?.pct!=null?'assid. '+Math.round(x.pct*100)+'%':'';
    let tag='';if(e){const dd=D(a);tag=`<button class="paybtn ${dd.total?'t-bad':'t-ok'}" data-a="openPay" data-id="${a.id}">${dd.total?'Pagamentos<br>em falta':'Pagamentos<br>em dia'}</button>`}else tag=`<button class="btn sm" data-a="quickEnr" data-id="${a.id}">Inscrever</button>`;
    return `<div class="li ${left(a)?'saiu':''}" data-a="editAth" data-id="${a.id}"><div class="grow"><div class="nm">${esc(nameOf(a))}${!a.fnkp?' <span class="tag t-warn" style="font-size:10px">FNKP?</span>':''}</div>${a.grau?`<div class="grauL">${esc(a.grau)}</div>`:''}<div class="muted sm">${esc(sub)}</div>${sub2?`<div class="muted sm">${sub2}</div>`:''}</div>${tag}</div>`};
  if(u.f==='ins'||u.f==='deve')return cd.turmas.map(t=>{const g=as.filter(a=>L.enr(a,k).turma===t.id);return g.length?`<div class="list"><div class="gh">${esc(t.nome)} · ${g.length}</div>${g.map(row).join('')}</div>`:''}).join('');
  return `<div class="list">${as.map(row).join('')}</div>`}
const MAILS='<svg class="ms" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
const MAILI='<svg class="mi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>';
const ST={pago:['Pago','t-ok'],isento:['Isento','t-mut'],isentoFixo:['Isento fixo','t-mut'],semPres:['Sem presenças','t-mut'],falta:['Em falta','t-bad']};
const stTag=s=>`<span class="tag ${ST[s.st][1]}">${ST[s.st][0]}</span>`;
function newEnr(prev,k){const cd=CD();const t=prev?.turma||cd.turmas[0].id;const h=L.hist(cd.horarios,today())||cd.horarios?.[cd.horarios.length-1];
  const cur=[...new Set((h?.slots||[]).filter(s=>s.t===t).map(s=>+s.wd))].sort();let dias=cur;
  if(prev?.dias?.length&&cur.length){const out=[];for(const d of [...prev.dias].sort()){const c=cur.includes(d)?d:cur.filter(x=>!out.includes(x)).sort((a,b)=>Math.abs(a-d)-Math.abs(b-d))[0];if(c!=null&&!out.includes(c))out.push(c)}dias=out.sort()}const ep=cd.epocas[k];let desde=today().slice(0,7);if(ep?.meses?.length&&desde<ep.meses[0])desde=ep.meses[0];
  return{turma:t,dias,freq:[{desde,n:prev?L.freqAt(prev,'9999-12'):Math.min(2,dias.length||1)}],isento:!!prev?.isento,desde,ate:'',manual:[]}}
function athDraft(id,tab){const k=K();const a=id?copy(ctx().athletes[id]):{id:'',fnkp:'',nome:'',nasc:'',curto:'',enc:'',tel:'',canal:'wa',notas:'',grau:'',irmaos:'',irmaoOutra:false,trazidoPor:'',insc:{}};
  a.insc=a.insc||{};if(!id)a.insc[k]=newEnr(null,k);UI.draft={kind:'ath',isNew:!id,a,tab:tab||(id?'evo':'dados')};UI.sheetLive=renderAth;renderAth()}
function renderAth(){if(UI.draft?.kind!=='ath')return;const{a,isNew}=UI.draft,k=K(),cd=CD(),cx=ctx(),M=META(),e=a.insc[k]||null,m=curMonth(k);const tab=UI.draft.tab;
  const tabs=isNew?[['dados','Dados'],['insc','Inscrição']]:[['evo','Evolução'],['pag','Pagamentos'],['dados','Dados'],['insc','Inscrição']];
  let h=shH(isNew?'Novo atleta':esc(nameOf(a))+(a.grau?` <span class="grau">${esc(a.grau)}</span>`:''))+`<div class="seg">${tabs.map(([v,l])=>`<button class="${tab===v?'on':''}" data-a="athTab" data-v="${v}">${l}</button>`).join('')}</div>`;
  if(tab==='dados'){const groups=[...new Set(Object.values(cx.athletes).map(x=>x.irmaos).filter(Boolean))];
    h+=`<div class="card"><label>Nome completo</label><input value="${esc(a.nome)}" data-i="af" data-k="nome">
    <div class="grid2"><div><label>Nome curto</label><input value="${esc(a.curto)}" placeholder="${esc(L.shortName(a.nome))}" data-i="af" data-k="curto"></div><div><label>Nº FNKP</label><input value="${esc(a.fnkp)}" data-i="af" data-k="fnkp" inputmode="numeric"></div>
    <div><label>Nº AWIKP</label><input value="${esc(a.awikp||'')}" data-i="af" data-k="awikp" inputmode="numeric"></div><div><label>Nº Cartão de Cidadão</label><input value="${esc(a.cc||'')}" data-i="af" data-k="cc" autocomplete="off"></div>
    <div><label>Nascimento</label><input type="date" value="${esc(a.nasc)}" data-c="af" data-k="nasc"></div><div><label>Idade / escalão</label><div class="ro">${a.nasc?L.ageAt(a.nasc,today())+' anos · '+L.escalao(a.nasc,k):'—'}</div></div>
    <div style="grid-column:1/-1"><label>Sexo</label><div class="seg" style="margin-top:4px"><button class="${a.sexo==='M'?'on':''}" data-a="afSet" data-k="sexo" data-v="M">Masculino</button><button class="${a.sexo==='F'?'on':''}" data-a="afSet" data-k="sexo" data-v="F">Feminino</button></div></div>
    <div><label>Encarregado / contacto</label><input value="${esc(a.enc)}" data-i="af" data-k="enc"></div><div><label>Telemóvel</label><input value="${esc(a.tel)}" data-i="af" data-k="tel" inputmode="tel"></div></div>
    <label>Mensagens por</label><div class="chips">${[['wa','WhatsApp'],['sms','SMS']].map(([v,l])=>`<button class="chip ${(a.canal||'wa')===v?'on':''}" data-a="afCanal" data-v="${v}">${l}</button>`).join('')}${a.tel&&!isNew?`<button class="chip" data-a="contact">Contactar</button>`:''}</div>
    <div class="grid2"><div><label>Irmãos no karaté (família)</label><input value="${esc(a.irmaos)}" list="grps" data-i="af" data-k="irmaos" placeholder="ex.: Saavedra"><datalist id="grps">${groups.map(g=>`<option>${esc(g)}</option>`).join('')}</datalist></div>
    <div><label>Irmão noutra modalidade</label><button class="chip ${a.irmaoOutra?'on':''}" style="width:100%;padding:9px" data-a="afTog" data-k="irmaoOutra">${a.irmaoOutra?'Sim':'Não'}</button></div></div>
    <label>Trazido por (traz um amigo)</label><select data-c="af" data-k="trazidoPor"><option value="">—</option>${Object.values(cx.athletes).filter(x=>x.id!==a.id).sort((x,y)=>nameOf(x).localeCompare(nameOf(y))).map(x=>`<option value="${x.id}" ${a.trazidoPor===x.id?'selected':''}>${esc(nameOf(x))}</option>`).join('')}</select>
    <label>Graduação</label><select data-c="af" data-k="grau"><option value="">—</option>${(M.graus||[]).map(g=>`<option ${a.grau===g?'selected':''}>${esc(g)}</option>`).join('')}</select>
    <label>Notas</label><textarea data-i="af" data-k="notas">${esc(a.notas)}</textarea></div>`}
  if(tab==='insc'){h+=`<div class="card"><div class="ch"><h3>Inscrição ${seasonLabel(k)}</h3><button class="chip ${e?'on':''}" data-a="togEnr">${e?'Inscrito':'Não inscrito'}</button></div>`;
    if(e){h+=`<div class="seg">${cd.turmas.map(t=>`<button class="${e.turma===t.id?'on':''}" data-a="eTurma" data-t="${t.id}">${esc(t.nome)}</button>`).join('')}</div>
      <label>Dias habituais</label><div class="chips">${[1,2,3,4,5,6].map(w=>`<button class="chip ${(e.dias||[]).includes(w)?'on':''}" data-a="eDia" data-w="${w}">${DOW[w]}</button>`).join('')}</div>
      <div class="grid2"><div><label>Desde (mês)</label><input type="month" value="${e.desde||''}" data-c="ef" data-k="desde"></div><div><label>Saiu / desistiu em</label><input type="month" value="${e.ate||''}" data-c="ef" data-k="ate"></div></div>`;
      if(cd.modelo==='gestao'){h+=`<label>Frequência (só muda a pedido)</label>${(e.freq||[]).slice().sort((x,y)=>x.desde<y.desde?-1:1).map(f=>`<div class="srow"><span>desde ${mLabel(f.desde)}</span><b>${f.n}×/semana</b>${e.freq.length>1?`<button class="x" data-a="rmFreq" data-d="${f.desde}">×</button>`:''}</div>`).join('')}
        <div class="row gap" style="margin-top:6px"><select id="nfN" style="width:auto">${[1,2,3].map(n=>`<option value="${n}">${n}×/semana</option>`).join('')}</select><input type="month" id="nfM" value="${L.addMonths(today().slice(0,7),1)}"><button class="btn sm" data-a="addFreq">Mudar</button></div>
        <div class="grid2"><div><label>Isento de mensalidade</label><button class="chip ${e.isento?'on':''}" style="width:100%;padding:9px" data-a="eIsento">${e.isento?'Sim':'Não'}</button></div><div></div></div>
        <label>Valor especial (sobrepõe-se às regras)</label>${(e.manual||[]).map(x=>`<div class="srow"><span>desde ${mLabel(x.desde)} · ${esc(x.nota||'')}</span><b>${x.v===''?'regras':eur(x.v)}</b><button class="x" data-a="rmMan" data-d="${x.desde}">×</button></div>`).join('')}
        <details><summary>Definir valor especial</summary><div class="row gap"><input type="month" id="vmM" value="${today().slice(0,7)}"><input type="number" step="0.5" id="vmV" placeholder="€" style="width:80px"></div><div class="row gap" style="margin-top:6px"><input id="vmN" placeholder="Motivo"><button class="btn sm" data-a="addMan">OK</button></div><p class="muted sm">Para voltar às regras a partir de um mês, define um valor vazio.</p></details>`;
        if(!isNew&&cx.athletes[a.id]){const v=L.monthValue(cd,a,cx,k,m);h+=`<p class="sm" style="margin-top:10px">Valor em ${mShort(m).toLowerCase()}: <b>${eur(v.v)}</b>${v.pausa?` <span class="muted">· ${Math.round(v.pausa.f*100)}% do mês (${esc(v.pausa.motivo)})</span>`:''}${v.desc.length?' <span class="muted">('+eur(v.base)+' '+v.desc.map(x=>'− '+x[1]+' '+x[0].toLowerCase()).join(' ')+(v.descTot<v.desc.reduce((s,x)=>s+x[1],0)?', máx. '+eur(v.descTot):'')+')</span>':''}${v.manual?' <span class="muted">('+esc(v.manual)+')</span>':''}</p>`}}}
    h+='</div>'}
  if(tab==='pag'&&!isNew&&cx.athletes[a.id]){const A0=cx.athletes[a.id];const dd=athDebt(A0);
    h+=`<div class="card ${dd.total?'banner':''}"><div class="ch"><div><small class="muted">Em atraso</small><div style="font-size:22px;font-weight:700;color:${dd.total?'var(--bad)':'var(--ok)'}">${dd.total?eur(dd.total):'Em dia'}</div></div>${dd.items.some(x=>x.tipo==='mens')?`<button class="btn lembrar ${A0.lemb?'ghost sent':''}" data-a="remindA" data-id="${a.id}">${MAILS}${A0.lemb?'Lembrado '+fmtD(A0.lemb).slice(0,5):'Lembrar'}</button>`:''}</div></div>`;
    if(cd.modelo==='gestao'&&L.enr(A0,k)){const ms=(cd.epocas[k].meses||[]);const rows=ms.map(mm=>({mm,s:L.monthStatus(cd,A0,cx,k,mm)})).filter(x=>x.s);
      const lastPaid=rows.filter(x=>x.s.st==='pago').map(x=>({m:x.mm,d:x.s.d})).sort((x,y)=>(x.d||'')<(y.d||'')?1:-1)[0];const sent=lastPaid&&cx.payments[lastPaid.m]?.[a.id]?.msg;
      h+=`<div class="ch" style="margin-top:6px"><h3>Mensalidades ${seasonLabel(k)}</h3>${dd.items.some(x=>x.tipo==='mens')?'<button class="btn sm" data-a="payAll" data-id="'+a.id+'">Pagar todos em falta</button>':''}</div>
        <div class="list">${rows.map(({mm,s})=>{const sub=s.st==='pago'?`${eur(s.v)}${s.d?' · pago a '+fmtD(s.d):''}`:s.v!=null?eur(s.v)+(s.val?.desc?.length?' · '+s.val.desc.map(x=>x[0]).join(', ').toLowerCase():'')+(s.val?.pausa?' · '+Math.round(s.val.pausa.f*100)+'% do mês ('+s.val.pausa.motivo+')':''):'';
          return `<div class="li"><div class="grow"><div class="nm">${mLabel(mm)}</div><div class="muted sm" ${s.st==='pago'?`data-a="payVal" data-id="${a.id}" data-m="${mm}"`:''}>${sub}</div></div><button class="tag ${ST[s.st][1]}" style="padding:7px 11px" data-a="payCycle" data-id="${a.id}" data-m="${mm}">${ST[s.st][0]}</button></div>`}).join('')}</div>
        ${lastPaid?`<button class="btn block mail ${sent?'sent':''}" data-a="payMsg" data-id="${a.id}" data-m="${lastPaid.m}">${MAILI}<span>${sent?'Confirmação enviada · reenviar':'Enviar confirmação'}</span></button>`:''}
        <p class="muted sm">Toca no estado de cada mês: Em falta → Pago → Isento. Toca no valor pago para o corrigir.</p>`}
    const fees=Object.values(cx.fees).filter(f=>f.ath===a.id).sort((x,y)=>x.ano<y.ano?1:-1);const evs=Object.values(cx.events).filter(ev=>ev.atl?.[a.id]).sort((x,y)=>x.data<y.data?1:-1);
    if(fees.length||evs.length){const ys=[...new Set(fees.map(f=>f.ano))].sort().reverse();const st=x=>`class="tag ${x==='entregue'?'t-ok':x==='cobrado'?'t-blue':'t-bad'}" style="padding:7px 11px"`;const sl=x=>x==='entregue'?'Entregue':x==='cobrado'?'Cobrado':'Em falta';
      h+=ys.map(y=>{const fy=fees.filter(f=>f.ano===y).sort((p,q)=>L.QITEMS.findIndex(z=>z[0]===p.item)-L.QITEMS.findIndex(z=>z[0]===q.item));const paid=fy.filter(f=>f.estado!=='falta');const sent=paid.length&&paid.every(f=>f.msg);
        return `<h3 style="margin:14px 0 8px">Quotas e seguro ${y}</h3><div class="list">${fy.map(f=>`<div class="li"><div class="grow"><div class="nm">${L.QITEMS.find(q=>q[0]===f.item)[1]}${f.red?' (red.)':''}</div><div class="muted sm">${eur(L.feeValue(M,f,A0,today()))}${f.dCob?' · pago a '+fmtD(f.dCob):''}</div></div><button ${st(f.estado)} data-a="feeCycle" data-id="${f.id}">${sl(f.estado)}</button></div>`).join('')}</div>
          <button class="btn block mail ${sent?'sent':''}" data-a="feeMsgA" data-id="${a.id}" data-y="${y}">${MAILI}<span>${sent?`Confirmação ${y} enviada · reenviar`:`Enviar confirmação ${y}`}</span></button>`}).join('');
      if(evs.length)h+=`<h3 style="margin:14px 0 8px">Eventos</h3><div class="list">${evs.map(ev=>{const x=ev.atl[a.id];return `<div class="li"><div class="grow"><div class="nm">${esc(ev.nome)}</div><div class="muted sm">${fmtD(ev.data)} · ${eur(x.v??ev.valor)}${x.grau?' · '+esc(x.grau):''}</div></div>${+ev.valor?`<button ${st(x.estado)} data-a="evCycleA" data-ev="${ev.id}" data-id="${a.id}">${sl(x.estado)}</button>`:'<span class="tag t-mut">Participa</span>'}</div>`}).join('')}</div>`}}
  if(tab==='evo'&&!isNew&&cx.athletes[a.id]){const pts=L.pointsTable(cd,cx,M,k,'E')[a.id];const rows=Object.keys(cd.epocas).sort().reverse().map(sk=>{const r=L.seasonRange(sk);const x=L.attStats(cd,cx,r.from,r.to,+cd.cfg?.pesoJ||0.2)[a.id];return x?`<div class="srow"><span>${seasonLabel(sk)}</span><span class="muted sm">${x.P} P · ${x.J} J de ${L.fmtNum(x.exp,x.exp%1?1:0)} previstas</span><b>${Math.round(x.pct*100)}%</b></div>`:''}).join('');
    h+=`<div class="card"><h3>Assiduidade e pontos</h3>${rows||'<div class="muted sm">Sem registos.</div>'}${pts?`<div class="srow"><span>Pontos ${seasonLabel(k)}</span><span class="muted sm">assid. ${pts.assid} · prémios ${pts.prem} · eventos ${pts.ev}</span><b>${pts.tot}</b></div>`:''}</div>`;
    const charts=(M.tests||[]).map(t=>{const hs=L.testHistory(cx.tests,a.id,t.id).map(x=>({d:x.data,v:L.bestOf(t,x.r)})).filter(x=>x.v!=null);return hs.length?`<div class="tchart"><div class="sm"><b>${esc(t.nome)}</b> <span class="muted">${esc(t.un)}</span></div>${spark(hs,t)}</div>`:''}).join('');
    h+=`<div class="card"><h3>Testes físicos</h3>${charts||'<div class="muted sm">Sem testes registados.</div>'}</div>`}
  if(tab==='dados'||tab==='insc')h+=`<button class="btn block" data-a="saveAth">Guardar</button>${isNew||tab!=='dados'?'':'<button class="btn danger block" data-a="delAth">Apagar atleta</button>'}`;
  const b=$('#sheetBody'),sc=b.scrollTop;openSheet(h);b.scrollTop=sc}
const feeTag=s=>`<span class="tag ${s==='entregue'?'t-ok':s==='cobrado'?'t-blue':'t-bad'}">${s==='entregue'?'Entregue':s==='cobrado'?'Cobrado':'Em falta'}</span>`;
function spark(pts,t){const W=300,H=70,P=16;const vs=pts.map(p=>p.v);let mn=Math.min(...vs),mx=Math.max(...vs);if(mn===mx){mn-=1;mx+=1}
  const x=i=>pts.length===1?W/2:P+i*(W-2*P)/(pts.length-1),y=v=>{const r=(v-mn)/(mx-mn);return t.melhor==='min'?P+r*(H-2*P):H-P-r*(H-2*P)};
  return `<svg viewBox="0 0 ${W} ${H+14}" class="spark"><polyline fill="none" stroke="var(--accent)" stroke-width="2" points="${pts.map((p,i)=>x(i)+','+y(p.v)).join(' ')}"/>${pts.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.v)}" r="3.5" fill="var(--accent)"/><text x="${x(i)}" y="${y(p.v)-7}" text-anchor="middle" font-size="10" fill="currentColor">${L.fmtNum(p.v,t.dec)}</text><text x="${x(i)}" y="${H+12}" text-anchor="middle" font-size="9" fill="var(--muted)">${fmtD(p.d).slice(0,5)}</text>`).join('')}</svg>`}

function importSheet(){UI.draft={kind:'imp',text:'',turma:CD().turmas[0].id};UI.sheetLive=null;renderImp()}
function renderImp(){const d=UI.draft,rows=L.parseAthleteList(d.text);
  openSheet(shH('Importar lista')+`<div class="card"><p class="sm">Cola uma linha por atleta: <b>nome; data de nascimento; nº FNKP</b>. Também funciona com colunas copiadas do Excel. Data como 03/04/2016.</p>
  <textarea data-i="impT" style="min-height:160px" placeholder="João Silva; 03/04/2016; 99123">${esc(d.text)}</textarea>
  <label>Inscrever na turma (${seasonLabel(K())})</label><div class="seg">${CD().turmas.map(t=>`<button class="${d.turma===t.id?'on':''}" data-a="impTurma" data-t="${t.id}">${esc(t.nome)}</button>`).join('')}</div>
  <div id="impPrev" class="muted sm">${rows.length} atleta(s) reconhecido(s)</div></div><button class="btn block" data-a="doImport">Importar</button>`)}

/* ---------- CONTAS ---------- */
V.contas=()=>{const cd=CD();const opts=cd.modelo==='gestao'?[['mens','Mês'],['epoca','Época'],['todos','Todos os clubes']]:[['rem','Remuneração'],['todos','Todos os clubes']];
  if(!opts.find(o=>o[0]===UI.con.v))UI.con.v=opts[0][0];
  return headAct('Contas','openValores','Valores')+`<div class="seg" style="margin-top:0">${opts.map(([v,l])=>`<button class="${UI.con.v===v?'on':''}" data-a="conV" data-v="${v}">${esc(l)}</button>`).join('')}</div>`+CV[UI.con.v]()};
const CV={};
function ctxOf(cid){const c=DB.clubs[cid];return{athletes:c.athletes,sessions:c.sessions,payments:c.payments,receitas:c.receitas,fees:c.fees,events:c.events,ledger:c.ledger,awards:c.awards,tests:c.tests,mp:L.monthPres(c.sessions)}}
function lotCard(){const cd=CD();const c=capacity();if(!c.sl.length)return '';
  const pct=+L.hist(cd.cfg?.pctEspaco,today().slice(0,7))?.v||0;const ges=cd.modelo==='gestao';const recNow=c.now*c.avg,recCap=c.cap*c.avg;
  return `<div class="card"><div class="ch"><h3>Alunos e vagas por treino</h3><button class="btn sm ghost" data-a="simOpen">Simulador</button></div>
    <table class="tbl"><thead><tr><th>Treino</th><th>Alunos</th><th>Lotação</th><th>Vagas</th></tr></thead><tbody>${c.sl.map(x=>`<tr><td>${DOW[+x.s.wd]} · ${esc(turma(x.s.t).nome)}</td><td>${x.n}</td><td>${x.lot||'—'}</td><td style="font-weight:700;color:${x.vagas==null?'inherit':x.vagas<=0?'var(--bad)':'var(--ok)'}">${x.vagas==null?'—':x.vagas}</td></tr>`).join('')}</tbody></table>
    ${c.ok?`<p class="sm" style="margin-top:10px">Com a sala cheia cabem cerca de <b>${c.cap} alunos</b> (hoje: ${c.now}). Mensalidade média real: ${eur(c.avg)}.</p>
    <table class="tbl"><thead><tr><th></th><th>Hoje</th><th>Sala cheia</th></tr></thead><tbody><tr><td>Receita/mês</td><td>${eur(recNow)}</td><td>${eur(recCap)}</td></tr>
    ${ges?`<tr><td>${esc(cd.cfg?.entNome||'Espaço')} (${pct}%)</td><td>${eur(recNow*pct/100)}</td><td>${eur(recCap*pct/100)}</td></tr><tr><td>Treinador</td><td>${eur(recNow*(1-pct/100))}</td><td>${eur(recCap*(1-pct/100))}</td></tr>`:''}</tbody></table>
    <p class="muted sm">Estimativa: a média real já inclui descontos, irmãos e isentos.${ges?' Antes da poupança mensal.':''}</p>`:`<p class="muted sm">Define a lotação de cada treino em Mais → Definições do clube → Horários para ver as vagas e a receita com a sala cheia.</p>`}</div>`}
/* ---------- HORÁRIOS · LOTAÇÃO · SIMULADOR (v2) ---------- */
const TCOL=['#7F77DD','#1D9E75','#D85A30','#378ADD','#D4537E','#BA7517'];
const tCol=id=>TCOL[Math.max(0,(CD().turmas||[]).findIndex(t=>t.id===id))%TCOL.length];
const WDORD=[1,2,3,4,5,6,0];
function curHorIdx(hs){let i=-1;hs.forEach((h,j)=>{if(h.desde<=today())i=j});return i<0?0:i}
const stpBtn='background:none;border:0;color:inherit;font-size:17px;line-height:1;padding:4px 10px;cursor:pointer';
function stepper(act,si,v){return `<span style="display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:8px"><button style="${stpBtn}" data-a="${act}" data-si="${si}" data-d="-1" aria-label="Menos">−</button><b style="min-width:22px;text-align:center">${v||'—'}</b><button style="${stpBtn}" data-a="${act}" data-si="${si}" data-d="1" aria-label="Mais">+</button></span>`}
function occRow(x,act,lot,first){const pct=lot?x.n/lot:0;const col=lot&&x.n>=lot?'#E24B4A':pct>=.75?'#EF9F27':tCol(x.s.t);const v=lot?lot-x.n:null;
  return `<div style="padding:9px 0;${first?'':'border-top:1px solid var(--line)'}"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px"><span>${DOW[+x.s.wd]} · ${esc(turma(x.s.t).nome)}</span><span style="display:flex;align-items:center;gap:6px"><span class="muted">${x.n} /</span>${stepper(act,x.si,lot)}</span></div>
  <div style="height:8px;background:var(--chip);border-radius:4px;overflow:hidden"><div style="width:${Math.min(100,Math.round(pct*100))}%;height:100%;background:${col}"></div></div>
  <div class="muted sm" style="margin-top:3px">${v==null?'lotação por definir':v>0?v+' vaga'+(v===1?'':'s'):v===0?'cheio':'excedido em '+(-v)}</div></div>`}
function occTurma(tid,sl,act,lot,first){const rows=sl.filter(x=>x.s.t===tid);if(!rows.length)return '';
  return `<div style="padding:10px 0 4px;${first?'':'border-top:1px solid var(--line)'}"><div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px"><b><span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${tCol(tid)};margin-right:6px"></span>${esc(turma(tid).nome)}</b><span style="display:flex;align-items:center;gap:6px"><span class="muted sm">lotação</span>${stepper(act,tid,lot)}</span></div>
  ${rows.map(x=>{const pct=lot?x.n/lot:0;const col=lot&&x.n>=lot?'#E24B4A':pct>=.75?'#EF9F27':tCol(tid);const v=lot?lot-x.n:null;return `<div style="display:flex;align-items:center;gap:10px;padding:5px 0"><span style="flex:0 0 34px" class="muted">${DOW[+x.s.wd]}</span><div style="flex:1;height:8px;background:var(--chip);border-radius:4px;overflow:hidden"><div style="width:${Math.min(100,Math.round(pct*100))}%;height:100%;background:${col}"></div></div><span class="sm" style="flex:0 0 auto;min-width:92px;text-align:right">${x.n}/${lot||'—'} · ${v==null?'—':v>0?v+' vaga'+(v===1?'':'s'):v===0?'cheio':'+'+(-v)}</span></div>`}).join('')}</div>`}
function turmaLot(sl,lots){const o={};for(const x of sl){const v=lots?lots[x.s.t]:x.lot;if(v&&!(x.s.t in o))o[x.s.t]=+v}return o}
function lotsBySlot(sl,byT){return Object.fromEntries(sl.map(x=>[x.si,byT[x.s.t]||0]))}
function earn(n,pct){const cd=CD(),cfg=cd.cfg||{},m=today().slice(0,7);const c=capacity();
  if(cd.modelo==='gestao'){const poup=+L.hist(cfg.poupMensal,m)?.v||0,sh=L.poupShareAt(cfg,m);const rec=n*c.avg;return{rec,tr:rec*(1-pct/100)-poup*(1-sh/100),ent:rec*pct/100-poup*sh/100}}
  if(cfg.modeloPag==='aula'){const tr=Math.round(slotDays()*4.33)*(+cfg.valorAula||0);return{rec:tr,tr,ent:0,fixo:true}}
  const tr=n*(+cfg.valorAluno||0);return{rec:tr,tr,ent:0}}
V.horarios=()=>{const c=setDraft().c;c.horarios.sort((a,b)=>a.desde<b.desde?-1:1);const ci=curHorIdx(c.horarios);
  const hv=hi=>{const ho=c.horarios[hi];return WDORD.filter(w=>ho.slots.some(s=>+s.wd===w)).map(w=>`<div class="card" style="padding:10px 14px"><h3 style="margin:0 0 2px">${DOWL[w]}</h3>${ho.slots.map((s,si)=>[s,si]).filter(([s])=>+s.wd===w).sort((a,b)=>a[0].ini<b[0].ini?-1:1).map(([s,si],j)=>`<div data-a="hoEdit" data-hi="${hi}" data-si="${si}" style="display:flex;align-items:center;gap:10px;padding:10px 0;cursor:pointer;${j?'border-top:1px solid var(--line)':''}"><span style="width:9px;height:9px;border-radius:50%;background:${tCol(s.t)};flex:none"></span><span style="flex:1">${esc(turma(s.t).nome)}</span><span class="muted">${s.ini||'—'} – ${s.fim||'—'}</span><span class="muted">›</span></div>`).join('')}</div>`).join('')+`<button class="btn ghost block" data-a="hoNewSlot" data-hi="${hi}">+ Acrescentar aula</button>`};
  let h=`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:2px 0 2px"><h2 class="ptitle" style="margin:0">Horários</h2><button class="btn sm ghost" data-a="hoChange">+ Mudar horário</button></div>`;
  if(!c.horarios.length)return h+`<div class="card"><p class="muted sm">Ainda sem horário.</p><button class="btn" data-a="hoChangeDo">Criar horário</button></div>`;
  h+=`<p class="muted sm" style="margin:0 2px 10px">Em vigor desde ${fmtD(c.horarios[ci].desde)}</p>`+hv(ci);
  const fut=c.horarios.map((x,i)=>i).filter(i=>i>ci),past=c.horarios.map((x,i)=>i).filter(i=>i<ci).reverse();
  for(const i of fut)h+=`<h3 style="margin:18px 2px 8px">A partir de ${fmtD(c.horarios[i].desde)}</h3>${hv(i)}<button class="btn sm ghost" style="color:var(--bad);margin-top:6px" data-a="hoRmV" data-hi="${i}">Apagar este horário</button>`;
  if(past.length)h+=`<details style="margin-top:16px"><summary class="muted" style="cursor:pointer">Horários anteriores (${past.length})</summary>${past.map(i=>`<h3 style="margin:12px 2px 8px">Desde ${fmtD(c.horarios[i].desde)}</h3>${hv(i)}`).join('')}</details>`;
  return h};
function hoSheet(hi,si){const c=UI.draft.c;const s=c.horarios[hi]?.slots[si];if(!s)return;UI.draft.inSheet=true;UI.sheetLive=()=>hoSheet(hi,si);
  const at=`data-hi="${hi}" data-si="${si}"`;
  openSheet(shH('Aula do horário')+`<div class="card"><label>Turma</label><div class="seg" style="flex-wrap:wrap">${c.turmas.map(t=>`<button class="${s.t===t.id?'on':''}" data-a="hoSet" ${at} data-f="t" data-v="${t.id}">${esc(t.nome)}</button>`).join('')}</div>
   <label>Dia</label><div class="seg">${WDORD.map(w=>`<button class="${+s.wd===w?'on':''}" data-a="hoSet" ${at} data-f="wd" data-v="${w}">${DOW[w]}</button>`).join('')}</div>
   <div class="grid2"><div><label>Início</label><input type="time" value="${s.ini||''}" data-c="hoS" ${at} data-f="ini"></div><div><label>Fim</label><input type="time" value="${s.fim||''}" data-c="hoS" ${at} data-f="fim"></div></div></div>
   <div class="row gap"><button class="btn ghost" style="color:var(--bad)" data-a="hoDelSlot" ${at}>Apagar aula</button><span class="grow"></span><button class="btn" data-a="saveCfgS">Guardar</button></div>`)}
function slotStats(lots){const cd=CD(),k=K(),m=curMonth(k);const hs=cd.horarios||[];const h=L.hist(hs,today())||hs[hs.length-1];
  return (h?.slots||[]).map((s,si)=>({s,si})).sort((a,b)=>(+a.s.wd||7)-(+b.s.wd||7)||(a.s.ini<b.s.ini?-1:1)).map(({s,si})=>{const n=athsIn(k,s.t,m).filter(a=>(L.enr(a,k).dias||[]).includes(+s.wd)).length;const lot=lots&&lots[si]!=null?+lots[si]:(+s.lot||0);return{s,si,n,lot,vagas:lot?lot-n:null}})}
function capacity(lots){const cd=CD(),k=K(),m=curMonth(k),cx=ctx();const sl=slotStats(lots);const byT={};
  for(const x of sl){const t=byT[x.s.t]||(byT[x.s.t]={seats:0,ok:true});if(!x.lot)t.ok=false;t.seats+=x.lot}
  let cap=0,ok=true;for(const t of cd.turmas){const st=byT[t.id];if(!st)continue;if(!st.ok)ok=false;const as=athsIn(k,t.id,m);const fm=as.length?as.reduce((s,a)=>s+L.freqAt(L.enr(a,k),m),0)/as.length:2;cap+=st.seats/Math.max(1,Math.min(fm,(sl.filter(x=>x.s.t===t.id).length)||1))}
  const now=athsIn(k,'',m).length;
  let avg=0;if(cd.modelo==='gestao'){const ms=(cd.epocas[k].meses||[]).filter(x=>x<=today().slice(0,7)).reverse();for(const mm of ms){const p=cx.payments[mm]||{};const v=Object.values(p).filter(x=>x.s==='P');if(v.length){avg=v.reduce((s,x)=>s+(+x.v||0),0)/v.length;break}}if(!avg){const vv=L.hist(cd.cfg?.valores,today().slice(0,7))||{};avg=+vv[2]||0}}else avg=+cd.cfg?.valorAluno||0;
  return{sl,cap:Math.round(cap),ok,now,avg:L.round2(avg)}}
const GRCOL=[['branc','#f2f2f2'],['amarel','#FAC775'],['laranj','#EF9F27'],['verde','#97C459'],['azul','#378ADD'],['roxo','#7F77DD'],['violet','#7F77DD'],['castanh','#8B5A2B'],['vermelh','#E24B4A'],['pret','#1a1a1a']];
const grCol=g=>{const s=String(g||'').toLowerCase();return (GRCOL.find(([k])=>s.includes(k))||[0,'#888780'])[1]};
function lotAnalysis(){const k=K(),m=curMonth(k),cd=CD(),M=META();const sel=UI.lotT||'';const as=athsIn(k,sel,m);const tot=as.length;
  const chips=`<div class="chips">${[['','Todas · '+athsIn(k,'',m).length],...cd.turmas.map(t=>[t.id,t.nome+' · '+athsIn(k,t.id,m).length])].map(([v,l])=>`<button class="chip ${sel===v?'on':''}" data-a="lotT" data-v="${v}">${esc(l)}</button>`).join('')}</div>`;
  if(!tot)return chips+`<p class="muted sm">Sem atletas.</p>`;
  const nm=as.filter(a=>a.sexo==='M').length,nf=as.filter(a=>a.sexo==='F').length,ns=tot-nm-nf;
  const seg=(n,c,l,dark)=>n?`<div style="width:${n/tot*100}%;background:${c};color:${dark?'#111':'#fff'};display:flex;align-items:center;padding-left:8px;font-size:11px;white-space:nowrap;overflow:hidden">${n} ${l}</div>`:'';
  let h=chips+`<div class="card"><h3>Sexo</h3><div style="display:flex;height:24px;border-radius:6px;overflow:hidden;background:var(--chip)">${seg(nm,'#378ADD','rapaz'+(nm===1?'':'es'))}${seg(nf,'#D4537E','rapariga'+(nf===1?'':'s'))}${seg(ns,'#5F5E5A','sem dados')}</div></div>`;
  const ages=as.filter(a=>a.nasc).map(a=>L.ageAt(a.nasc,today()));const bk=a=>a<18?String(a):a<30?'18–29':a<40?'30–39':a<50?'40–49':'50+';
  if(ages.length){const keys=[];const ch=[...new Set(ages.filter(a=>a<18))].sort((a,b)=>a-b);for(let a=ch[0];ch.length&&a<=ch[ch.length-1];a++)keys.push(String(a));for(const b of ['18–29','30–39','40–49','50+'])if(ages.some(a=>bk(a)===b))keys.push(b);
    const cnt=Object.fromEntries(keys.map(x=>[x,ages.filter(a=>bk(a)===x).length]));const mx=Math.max(...Object.values(cnt));const avg=ages.reduce((s,a)=>s+a,0)/ages.length;
    h+=`<div class="card"><div class="ch"><h3>Idades</h3><span class="muted sm">média ${String(Math.round(avg*10)/10).replace('.',',')} · ${Math.min(...ages)} a ${Math.max(...ages)} anos</span></div><div style="display:flex;align-items:flex-end;gap:5px;height:96px;margin-top:6px">${keys.map(x=>`<div style="flex:1;text-align:center;display:flex;flex-direction:column;justify-content:flex-end;height:100%"><div class="sm" style="margin-bottom:2px">${cnt[x]||''}</div><div style="background:#7F77DD;height:${cnt[x]?Math.max(6,Math.round(cnt[x]/mx*64)):0}px;border-radius:4px 4px 0 0"></div><div class="muted" style="font-size:11px;margin-top:3px">${x}</div></div>`).join('')}</div>${ages.length<tot?`<p class="muted sm">${tot-ages.length} sem data de nascimento.</p>`:''}</div>`}
  else h+=`<div class="card"><h3>Idades</h3><p class="muted sm">Sem datas de nascimento.</p></div>`;
  const gs=[...(M.graus||[])];const gc={};as.forEach(a=>{const g=a.grau||'';gc[g]=(gc[g]||0)+1});const order=[...gs.filter(g=>gc[g]),...Object.keys(gc).filter(g=>g&&!gs.includes(g))];if(gc[''])order.push('');
  h+=`<div class="card"><h3>Graduações</h3><div style="display:flex;height:24px;border-radius:6px;overflow:hidden;border:1px solid var(--line)">${order.map(g=>`<div style="width:${gc[g]/tot*100}%;background:${g?grCol(g):'#5F5E5A'}" title="${esc(g||'sem graduação')}"></div>`).join('')}</div>
   <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 12px;margin-top:8px">${order.map(g=>`<div class="sm"><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${g?grCol(g):'#5F5E5A'};border:1px solid var(--line);vertical-align:-1px"></span> ${esc(g||'Sem graduação')} · ${gc[g]}</div>`).join('')}</div></div>`;
  return h}
V.lotacao=()=>{const cd=CD();const c=capacity();const pct=+L.hist(cd.cfg?.pctEspaco,today().slice(0,7))?.v||0;
  let h=`<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:2px 0 12px"><h2 class="ptitle" style="margin:0">Lotação</h2>${c.sl.length?'<button class="btn sm ghost" data-a="simOpen">Simulador</button>':''}</div>`;
  if(!c.sl.length)return h+`<div class="card"><p class="muted sm">Este clube ainda não tem horário. Define-o em Secretaria → Horários.</p></div>`;
  const tl=turmaLot(c.sl);h+=`<div class="card"><h3>Ocupação por treino</h3>${cd.turmas.map((t,i)=>occTurma(t.id,c.sl,'lotStep',tl[t.id],!i)).join('')}<p class="muted sm" style="margin-bottom:0">A lotação é por turma e vale para todos os dias dessa turma.</p></div>`;
  const e0=earn(c.now,pct),e1=c.ok?earn(c.cap,pct):null;
  h+=`<div class="kpis"><div class="kpi"><small>Alunos agora</small><b>${c.now}</b><small>recebes ${eur(e0.tr)}/mês</small></div><div class="kpi"><small>Com a sala cheia</small>${e1?`<b>${c.cap}</b><small>${e1.fixo?'valor por aula: não muda':'+'+eur(e1.tr-e0.tr)+'/mês para ti'}</small>`:`<b>—</b><small>define a lotação de todos os treinos</small>`}</div></div>`;
  h+=`<h3 style="margin:18px 2px 8px">Turmas</h3>`+lotAnalysis();return h};
CV.lot=()=>V.lotacao();
function simDraft(){const cd=CD();const c=capacity();const tl=turmaLot(c.sl);for(const x of c.sl)if(!tl[x.s.t])tl[x.s.t]=Math.max(x.n,...c.sl.filter(y=>y.s.t===x.s.t).map(y=>y.n));UI.draft={kind:'sim',pct:+L.hist(cd.cfg?.pctEspaco,today().slice(0,7))?.v||0,tl};UI.sheetLive=null;renderSim()}
function simOut(){const d=UI.draft,cd=CD(),ges=cd.modelo==='gestao';const c0=capacity(),c1=capacity(lotsBySlot(c0.sl,d.tl));const meses=(cd.epocas[K()].meses||[]).length||11;const en=esc(cd.cfg?.entNome||'Cart');
  const S=[['Agora','os alunos que tens hoje',c0.now],['Sala cheia','com a lotação atual',c0.ok?c0.cap:null],['Lotação simulada','com os lugares acima',c1.ok?c1.cap:null]];const tr0=earn(c0.now,d.pct).tr;
  return S.map(([t,sub,n],i)=>{if(n==null)return `<div class="card"><b>${t}</b><p class="muted sm">Falta definir a lotação de algum treino.</p></div>`;const e=earn(n,d.pct);const tot=Math.max(0,e.tr)+Math.max(0,e.ent);const w=tot?Math.max(0,e.tr)/tot*100:100;const dif=e.tr-tr0;
   return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><b>${t}</b><span class="muted sm">${n} alunos · ${sub}</span></div>
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin:8px 0 5px"><span>Tu recebes <b style="font-size:18px;color:#85B7EB">${eur(e.tr)}</b>/mês</span>${ges?`<span style="color:#FAC775">${en} ${eur(e.ent)}</span>`:''}</div>
    ${ges?`<div style="display:flex;height:10px;border-radius:5px;overflow:hidden;background:#EF9F27"><div style="width:${w}%;background:#378ADD"></div></div>`:''}
    <div class="sm" style="margin-top:5px;color:${i&&dif>0?'var(--ok)':'var(--muted)'}">${i?`${dif>0?'+':''}${eur(dif)} por mês que agora · ${dif>0?'+':''}${eur(dif*meses)} na época`:`${eur(e.tr*meses)} na época (${meses} meses)`}</div></div>`}).join('')}
function renderSim(){const d=UI.draft,cd=CD(),ges=cd.modelo==='gestao';const c0=capacity(lotsBySlot(capacity().sl,d.tl));const en=esc(cd.cfg?.entNome||'Cart');
  let h=shH('Simulador')+`<p class="muted sm" style="margin-top:-6px">Nada aqui altera os dados reais. Usa a mensalidade média que os teus alunos pagam de facto.</p>`;
  if(ges)h+=`<div class="card"><div style="display:flex;justify-content:space-between"><span>Divisão da receita</span><b id="simPv">Tu ${100-d.pct}% · ${en} ${d.pct}%</b></div><input type="range" min="0" max="70" step="1" value="${d.pct}" data-i="simPct" style="width:100%;margin-top:8px"></div>`;
  h+=`<div class="card"><h3>Lugares por turma</h3>${cd.turmas.map((t,i)=>occTurma(t.id,c0.sl,'simStep',d.tl[t.id],!i)).join('')}</div><div id="simOut">${simOut()}</div>`;
  openSheet(h)}

CV.mens=()=>{const cd=CD(),k=K(),cx=ctx(),ep=cd.epocas[k];if(!UI.con.m||!ep.meses.includes(UI.con.m))UI.con.m=curMonth(k);const m=UI.con.m;const f=L.finGestao(cd,cx,k,m);const en=esc(cd.cfg?.entNome||'Espaço');
  const ids=[...new Set(L.dueList(cd,cx,k,m).map(x=>x.id))];
  return `<select data-c="conM">${ep.meses.map(x=>`<option value="${x}" ${x===m?'selected':''}>${mLabel(x)}</option>`).join('')}</select>
  <div class="kpis" style="margin-top:10px"><div class="kpi"><small>Recebido</small><b>${eur(f.rec)}</b></div><div class="kpi" data-a="goDeve" style="cursor:pointer"><small>Em falta até ${mShort(m)}</small><b style="color:${f.due?'var(--bad)':'inherit'}">${eur(f.due)}</b><small>${ids.length} atleta(s) · ver ›</small></div>
  <div class="kpi"><small>Pagar ${en} (${f.pct}%)</small><b>${eur(f.ent)}</b><small>c/ em falta ${eur(f.ent+f.dueEnt)}</small></div><div class="kpi"><small>Treinador</small><b>${eur(f.tr)}</b><small>c/ em falta ${eur(f.tr+f.dueTr)}</small></div></div>
  ${f.poup?`<p class="muted sm" style="margin:6px 2px">${esc(cd.cfg?.poupNome||'Poupança')}: ${eur(f.poup)} (${eur(f.poup*f.sh/100)} ${en} + ${eur(f.poup*(100-f.sh)/100)} treinador)</p>`:''}
  <button class="btn block" data-a="cartRep">🖨 Relatório do mês · ${en}</button>
  ${(()=>{const ST={pago:['t-ok','pago'],isento:['t-mut','isento'],isentoFixo:['t-mut','isento'],semPres:['t-mut','sem presenças'],falta:['t-bad','em falta']};const rows=athsIn(k,'',m).map(a=>({a,st:L.monthStatus(cd,a,cx,k,m)})).filter(x=>x.st).sort((x,y)=>(x.st.st==='falta'?0:1)-(y.st.st==='falta'?0:1)||nameOf(x.a).localeCompare(nameOf(y.a)));
    return rows.length?`<div class="list" style="margin-top:12px"><div class="gh">Pagamentos de ${esc(mLabel(m))}</div>${rows.map(({a,st})=>`<div class="li" data-a="editAth" data-id="${a.id}"><div class="grow nm">${esc(nameOf(a))}</div><span class="tag ${ST[st.st]?.[0]||'t-mut'}">${ST[st.st]?.[1]||st.st}${st.v!=null&&st.st!=='semPres'?' · '+eur(st.v):''}</span></div>`).join('')}</div>`:''})()}
  <p class="muted sm">Os pagamentos registam-se em Atletas → Pagamentos de cada atleta.</p>`};
/* ---------- RELATÓRIO MENSAL PARA A ENTIDADE (transparência) ---------- */
function printProfReport(m){const cd=CD(),k=K(),cx=ctx();const x=L.profMonth(cd,cx,k,m);const cfg=cd.cfg||{};const last=L.addDays(L.addMonths(m,1)+'-01',-1);
  const given=Object.values(CL().sessions).filter(s=>L.isGiven(s)&&s.data>=m+'-01'&&s.data<=last).sort((a,b)=>a.data<b.data?-1:1);const cnt={};given.forEach(s=>{for(const id in (s.pres||{}))if(s.pres[id]==='P')cnt[id]=(cnt[id]||0)+1});
  const as=athsIn(k,'',m);const vieram=as.filter(a=>cnt[a.id]).length;const porAula=cfg.modeloPag==='aula';const days=[...new Set(given.map(s=>s.data))];
  const rows=as.map(a=>{const pz=L.pauseFactor(cd,L.enr(a,k).turma,m);return `<tr><td style="text-align:left">${esc(nameOf(a))}</td><td>${esc(turma(L.enr(a,k).turma).nome)}</td><td>${cnt[a.id]||0}</td>${porAula?'':`<td>${eur((+cfg.valorAluno||0)*pz.f)}${pz.f<1?' <span class="pv">('+Math.round(pz.f*100)+'%)</span>':''}</td>`}</tr>`}).join('');
  const h=`<div class="mp"><h1>${esc(cd.nome)}</h1><h3>Relatório de ${esc(mLabel(m))}</h3>
   <table><tr><th>Aulas dadas</th><td>${days.length}</td><th>Atletas inscritos</th><td>${as.length}</td><th>Atletas que vieram</th><td>${vieram}</td></tr></table>
   <table><thead><tr><th style="text-align:left">Atleta</th><th>Turma</th><th>Presenças</th>${porAula?'':'<th>Valor</th>'}</tr></thead><tbody>${rows||'<tr><td colspan="4">Sem atletas</td></tr>'}</tbody></table>
   ${porAula?`<table class="box"><tr><th colspan="2" style="text-align:left">Aulas dadas</th></tr>${days.map(d=>`<tr><td>${DOW[L.wdOf(d)]} ${fmtD(d)}</td><td>${eur(cfg.valorAula)}</td></tr>`).join('')}</table>`:''}
   <table class="box"><tr><th colspan="2" style="text-align:left">Remuneração do treinador</th></tr>
    <tr><td>${porAula?`${days.length} aulas × ${eur(cfg.valorAula)}`:`${as.length} alunos × ${eur(cfg.valorAluno)}${x.porAluno<as.length*(+cfg.valorAluno||0)?' (com desconto de pausas)':''}`}</td><td><b>${eur(x.prev)}</b></td></tr>
    ${x.rec!=null?`<tr><td>Recebido${x.recD?' a '+fmtD(x.recD):''}</td><td>${eur(x.rec)}</td></tr>`:''}</table>
   <table style="margin-top:28px"><tr><td style="height:40px;vertical-align:bottom;text-align:left">Treinador: ______________________</td><td style="vertical-align:bottom;text-align:left">${esc(cd.nome)}: ______________________</td></tr><tr><td colspan="2" style="text-align:left">Data: ____/____/______</td></tr></table></div>`;
  $('#print').innerHTML=h;setTimeout(()=>window.print(),80)}
function printEntReport(m){const cd=CD(),k=K(),cx=ctx();const f=L.finGestao(cd,cx,k,m);const en=cd.cfg?.entNome||'Espaço';const last=L.addDays(L.addMonths(m,1)+'-01',-1);
  const given=Object.values(CL().sessions).filter(s=>L.isGiven(s)&&s.data>=m+'-01'&&s.data<=last);const cnt={};given.forEach(s=>{for(const id in (s.pres||{}))if(s.pres[id]==='P')cnt[id]=(cnt[id]||0)+1});
  const ST={pago:'Pago',isento:'Isento',isentoFixo:'Isento',semPres:'Sem presenças',falta:'Em falta'};
  const rows=athsIn(k,'',m).map(a=>({a,st:L.monthStatus(cd,a,cx,k,m),n:cnt[a.id]||0})).filter(x=>x.st);
  const vieram=rows.filter(x=>x.n>0).length;const pagos=rows.filter(x=>x.st.st==='pago');const falta=rows.filter(x=>x.st.st==='falta');
  const pct=f.pct,poupNome=cd.cfg?.poupNome||'Poupança';const mes=mLabel(m);
  let tb=rows.map(({a,st,n})=>`<tr><td style="text-align:left">${esc(nameOf(a))}</td><td>${esc(turma(L.enr(a,k).turma).nome)}</td><td>${n}</td><td style="text-align:left">${ST[st.st]}</td><td>${st.st==='pago'?eur(st.v):st.st==='falta'?'<span class="pv">('+eur(st.v)+')</span>':'—'}</td><td>${st.st==='pago'&&st.d?fmtD(st.d):''}</td></tr>`).join('');
  const h=`<div class="mp"><h1>${esc(cd.nome)}</h1><h3>Relatório de ${esc(mes)} · ${esc(en)}</h3>
   <table><tr><th>Aulas dadas no mês</th><td>${given.length}</td><th>Atletas inscritos</th><td>${rows.length}</td><th>Atletas que vieram</th><td>${vieram}</td></tr></table>
   <table><thead><tr><th style="text-align:left">Atleta</th><th>Turma</th><th>Presenças</th><th style="text-align:left">Mensalidade</th><th>Valor</th><th>Data</th></tr></thead><tbody>${tb||'<tr><td colspan="6">Sem atletas</td></tr>'}</tbody>
   <tbody><tr><td colspan="4" style="text-align:left"><b>Total recebido</b> (${pagos.length} pagamento${pagos.length===1?'':'s'})</td><td><b>${eur(f.rec)}</b></td><td></td></tr></tbody></table>
   <table class="box"><tr><th colspan="2" style="text-align:left">Divisão do valor recebido</th></tr>
    <tr><td>Total recebido</td><td>${eur(f.rec)}</td></tr>
    ${f.poup?`<tr><td>${esc(poupNome)} (fundo do clube) · ${eur(f.poup*f.sh/100)} ${esc(en)} + ${eur(f.poup*(100-f.sh)/100)} treinador</td><td>${eur(f.poup)}</td></tr>`:''}
    <tr><td><b>${esc(en)}</b> · ${pct}% de ${eur(f.rec)} = ${eur(f.rec*pct/100)}${f.poup?` − ${eur(f.poup*f.sh/100)}`:''}</td><td><b>${eur(f.ent)}</b></td></tr>
    <tr><td>Treinador · ${100-pct}% de ${eur(f.rec)} = ${eur(f.rec*(100-pct)/100)}${f.poup?` − ${eur(f.poup*(100-f.sh)/100)}`:''}</td><td>${eur(f.tr)}</td></tr></table>
   ${falta.length?`<p style="font-size:11px">Mensalidades em falta neste mês (${falta.length}): ${eur(falta.reduce((s,x)=>s+(+x.st.v||0),0))}. Quando forem pagas, entram na divisão e no relatório deste mês.</p>`:''}
   <table style="margin-top:28px"><tr><td style="height:40px;vertical-align:bottom;text-align:left">Entregue por: ______________________</td><td style="vertical-align:bottom;text-align:left">Recebido por: ______________________</td></tr><tr><td colspan="2" style="text-align:left">Data: ____/____/______</td></tr></table></div>`;
  $('#print').innerHTML=h;setTimeout(()=>window.print(),80)}
CV.epoca0=()=>{const cd=CD(),k=K(),cx=ctx(),ep=cd.epocas[k];const now=today().slice(0,7);const ms=(ep.meses||[]).filter(m=>m<=now);let T={rec:0,ent:0,tr:0,poup:0};
  const rows=ms.map(m=>{const f=L.finGestao(cd,cx,k,m);T.rec+=f.rec;T.ent+=f.ent;T.tr+=f.tr;T.poup+=f.poup;return `<tr><td>${mShort(m)}</td><td>${eur(f.rec)}</td><td>${eur(f.ent)}</td><td>${eur(f.tr)}</td><td>${eur(f.poup)}</td></tr>`});
  return `<div class="card"><h3>Época ${seasonLabel(k)} até ${mShort(now).toLowerCase()}</h3><div class="tscroll"><table class="tbl"><thead><tr><th>Mês</th><th>Recebido</th><th>${esc(cd.cfg?.entNome||'Espaço')}</th><th>Treinador</th><th>Poupança</th></tr></thead><tbody>${rows.join('')}
    <tr class="tot"><td>Total</td><td>${eur(T.rec)}</td><td>${eur(T.ent)}</td><td>${eur(T.tr)}</td><td>${eur(T.poup)}</td></tr></tbody></table></div></div>`};
CV.epoca=()=>CV.epoca0()+(CD().cfg?.poupMensal?`<h3 style="margin:18px 2px 8px">${esc(CD().cfg?.poupNome||'Poupança')}</h3>`+CV.poup():'');
CV.todos=()=>{const now=today().slice(0,7);let tm=0,te=0;const rows=Object.values(DB.clubs).filter(c=>c.doc).sort((a,b)=>a.doc.nome.localeCompare(b.doc.nome)).map(c=>{const cd=c.doc,cx=ctxOf(cd.id);const k=Object.keys(cd.epocas||{}).includes(L.seasonOf(today()))?L.seasonOf(today()):Object.keys(cd.epocas||{}).sort().pop();if(!k)return '';
    const ms=(cd.epocas[k].meses||[]).filter(m=>m<=now);let mes=0,ep=0,est=false;
    for(const m of ms){let v;if(cd.modelo==='gestao')v=L.finGestao(cd,cx,k,m).tr;else{const x=L.profMonth(cd,cx,k,m);v=x.rec!=null?x.rec:x.prev;if(x.rec==null)est=true}ep+=v;if(m===now)mes=v}
    tm+=mes;te+=ep;return `<tr><td>${esc(cd.nome)}${est?' *':''}</td><td>${eur(mes)}</td><td>${eur(ep)}</td></tr>`});
  return `<div class="card"><h3>O que recebes de cada clube</h3><table class="tbl"><thead><tr><th>Clube</th><th>${mShort(now)}</th><th>Época</th></tr></thead><tbody>${rows.join('')}<tr class="tot"><td>Total</td><td>${eur(tm)}</td><td>${eur(te)}</td></tr></tbody></table>
    <p class="muted sm">No Cart, a tua parte depois do espaço e da poupança. No Flexgym, o valor recebido; * inclui meses ainda por registar, contados pelo previsto.</p></div>`};
function slotDays(){const h=L.hist(CD().horarios,today())||CD().horarios?.[0];return new Set((h?.slots||[]).map(s=>+s.wd)).size}
function simCalc(d){if(d.ges){const rec=Math.max(0,d.n1*(d.v1-d.desc)+d.n2*(d.v2-d.desc));const ent=rec*d.pct/100-d.poup*d.share/100,tr=rec*(1-d.pct/100)-d.poup*(1-d.share/100);return{rec,ent,tr,poup:d.poup}}
  return{alu:d.n*d.va,aula:d.aulas*d.vl}}
function simRes(){const d=UI.draft,a=simCalc(d.base),s=simCalc(d);const dlt=(x,y)=>{const v=L.round2(y-x);return v?`<span style="color:${v>0?'var(--ok)':'var(--bad)'}">${v>0?'+':''}${eur(v)}</span>`:'='};
  if(d.ges)return `<table class="tbl"><thead><tr><th>Por mês</th><th>Atual</th><th>Simulado</th><th>Dif.</th></tr></thead><tbody>${[['Receita','rec'],['Espaço','ent'],['Treinador','tr'],['Poupança','poup']].map(([l,k])=>`<tr><td>${l}</td><td>${eur(a[k])}</td><td><b>${eur(s[k])}</b></td><td>${dlt(a[k],s[k])}</td></tr>`).join('')}
    <tr class="tot"><td>Treinador na época</td><td>${eur(a.tr*d.base.meses)}</td><td>${eur(s.tr*d.meses)}</td><td>${dlt(a.tr*d.base.meses,s.tr*d.meses)}</td></tr><tr class="tot"><td>Espaço na época</td><td>${eur(a.ent*d.base.meses)}</td><td>${eur(s.ent*d.meses)}</td><td>${dlt(a.ent*d.base.meses,s.ent*d.meses)}</td></tr></tbody></table>`;
  return `<table class="tbl"><thead><tr><th>Por mês</th><th>Atual</th><th>Simulado</th><th>Dif.</th></tr></thead><tbody><tr><td>Por aluno</td><td>${eur(a.alu)}</td><td><b>${eur(s.alu)}</b></td><td>${dlt(a.alu,s.alu)}</td></tr><tr><td>Por aula</td><td>${eur(a.aula)}</td><td><b>${eur(s.aula)}</b></td><td>${dlt(a.aula,s.aula)}</td></tr>
    <tr class="tot"><td>Época por aluno</td><td>${eur(a.alu*d.base.meses)}</td><td>${eur(s.alu*d.meses)}</td><td>${dlt(a.alu*d.base.meses,s.alu*d.meses)}</td></tr><tr class="tot"><td>Época por aula</td><td>${eur(a.aula*d.base.meses)}</td><td>${eur(s.aula*d.meses)}</td><td>${dlt(a.aula*d.base.meses,s.aula*d.meses)}</td></tr></tbody></table>`}
CV.poup=()=>{const cd=CD(),k=K(),p=L.poupanca(cd,ctx(),k);
  let h=`<div class="kpis"><div class="kpi"><small>Saldo</small><b>${eur(p.saldo)}</b><small>início da época ${eur(p.ini)}</small></div><div class="kpi"><small>Entradas (${eur(+L.hist(cd.cfg.poupMensal,today().slice(0,7))?.v||0)}/mês)</small><b>${eur(p.ent)}</b></div>
   <div class="kpi"><small>Saídas</small><b>${eur(p.said+p.reemb)}</b></div><div class="kpi"><small>A reembolsar-te</small><b style="color:${p.pend>0?'var(--warn)':'inherit'}">${eur(p.pend)}</b></div></div>
   <button class="btn block" data-a="newMov">+ Movimento</button>`;
  const lab={saida:['Saída','t-bad'],pessoal:['Paguei eu','t-warn'],reembolso:['Reembolso','t-blue'],ajuste:['Ajuste','t-mut']};
  h+=p.movs.length?`<div class="list" style="margin-top:12px">${p.movs.map(x=>`<div class="li" data-a="editMov" data-id="${x.id}"><div class="grow"><div class="nm">${esc(x.desc||'—')}</div><div class="muted sm">${fmtD(x.data)}${x.cat?' · '+esc(x.cat):''}</div></div><b>${eur(x.v)}</b><span class="tag ${lab[x.tipo][1]}">${lab[x.tipo][0]}</span></div>`).join('')}</div>`:empty('Sem movimentos nesta época.');
  h+=`<p class="muted sm">As entradas mensais são automáticas nos meses com recebimentos. “Paguei eu” regista uma despesa paga do teu bolso: fica a reembolsar até registares o reembolso.</p>`;return h};
CV.rem=()=>{const cd=CD(),k=K(),cx=ctx(),ep=cd.epocas[k];const cfg=cd.cfg||{};const now=today().slice(0,7);
  let h=`<div class="seg"><button class="${cfg.modeloPag!=='aula'?'on':''}" data-a="modPag" data-v="aluno">Por aluno · ${eur(cfg.valorAluno)}</button><button class="${cfg.modeloPag==='aula'?'on':''}" data-a="modPag" data-v="aula">Por aula · ${eur(cfg.valorAula)}</button></div>`;
  let tp=0,tr=0,ta=0,tl=0;const rows=ep.meses.filter(m=>m<=L.addMonths(now,1)).reverse().map(m=>{const x=L.profMonth(cd,cx,k,m);tp+=x.prev;ta+=x.porAluno;tl+=x.porAula;if(x.rec!=null)tr+=x.rec;
    return `<div class="card"><div class="ch"><h3>${mLabel(m)}</h3><span class="muted sm">${x.ativos} alunos · ${x.aulas} aulas</span></div>
    <div class="srow"><span class="${cfg.modeloPag!=='aula'?'':'muted'}">Por aluno</span><b class="${cfg.modeloPag!=='aula'?'':'muted'}">${eur(x.porAluno)}</b></div><div class="srow"><span class="${cfg.modeloPag==='aula'?'':'muted'}">Por aula</span><b class="${cfg.modeloPag==='aula'?'':'muted'}">${eur(x.porAula)}</b></div>
    <div class="srow"><span>Recebido${x.recD?' <span class="muted sm">'+fmtD(x.recD)+'</span>':''}${x.nota?' <span class="muted sm">· '+esc(x.nota)+'</span>':''}</span>${x.rec!=null?`<b>${eur(x.rec)}</b>`:''}<button class="btn sm ${x.rec!=null?'ghost':''}" data-a="recReg" data-m="${m}">${x.rec!=null?'Corrigir':'Registar'}</button></div><button class="btn sm ghost block" style="margin-top:6px" data-a="entRep" data-m="${m}">🖨 Relatório do mês · ${esc(cd.nome)}</button>
    ${x.dif!=null&&x.dif!==0?`<div class="srow"><span>Diferença</span><b style="color:${x.dif<0?'var(--bad)':'var(--ok)'}">${x.dif>0?'+':''}${eur(x.dif)}</b></div>`:''}</div>`});
  h+=`<div class="kpis"><div class="kpi"><small>Previsto na época</small><b>${eur(tp)}</b></div><div class="kpi"><small>Recebido</small><b>${eur(tr)}</b></div><div class="kpi"><small>Total por aluno</small><b>${eur(ta)}</b></div><div class="kpi"><small>Total por aula</small><b>${eur(tl)}</b></div></div>`+rows.join('');
  h+=`<p class="muted sm">Alunos ativos = inscritos que não desistiram. O ginásio pode não pagar alunos C.A.D.D.i que faltem — a diferença mostra isso.</p>`;return h};
CV.quotas=()=>{const cx=ctx(),M=META(),t=today(),ms=L.moneySummary(M,cx,t);
  let h=`<div class="kpis"><div class="kpi"><small>Por cobrar</small><b style="color:${ms.falta?'var(--bad)':'inherit'}">${eur(ms.falta)}</b></div><div class="kpi"><small>Em mão (não é teu)</small><b style="color:${ms.mao?'var(--warn)':'inherit'}">${eur(ms.mao)}</b></div></div>
   <div class="chips"><button class="chip ${UI.con.qv==='quotas'?'on':''}" data-a="qv" data-v="quotas">Quotas anuais</button><button class="chip ${UI.con.qv==='ev'?'on':''}" data-a="qv" data-v="ev">Estágios, exames, cintos</button></div>`;
  if(UI.con.qv==='quotas'){const ys=[...new Set([...Object.values(cx.fees).map(f=>f.ano),t.slice(0,4),...(+t.slice(5,7)>=10?[String(+t.slice(0,4)+1)]:[])])].sort();if(!UI.con.qa||!ys.includes(UI.con.qa))UI.con.qa=+t.slice(5,7)>=10?String(+t.slice(0,4)+1):t.slice(0,4);const Y=UI.con.qa;
    h+=`<div class="row gap"><select data-c="qa" class="grow">${ys.map(y=>`<option ${y===Y?'selected':''}>${y}</option>`).join('')}</select><button class="btn" data-a="genQuotas" data-y="${Y}">Gerar ${Y}</button></div>`;
    if(!M.quotas?.[Y]||!Object.values(M.quotas[Y]).some(x=>+x.norm))h+=`<div class="card banner sm" style="margin-top:10px">Os valores das quotas de ${Y} ainda não estão definidos. <button class="btn sm ghost" data-a="openQuotaVals">Definir valores</button></div>`;
    const fees=Object.values(cx.fees).filter(f=>f.ano===Y);const by={};fees.forEach(f=>(by[f.ath]=by[f.ath]||{})[f.item]=f);
    const ids=Object.keys(by).sort((a,b)=>N(a).localeCompare(N(b)));
    h+=ids.length?`<div class="list" style="margin-top:10px">${ids.map(id=>{const a=cx.athletes[id];const any=Object.values(by[id]).some(f=>f.estado!=='falta');
      return `<div class="li"><div class="grow"><div class="nm">${esc(N(id))}</div><div class="qchips">${L.QITEMS.map(([it,l])=>{const f=by[id][it];if(!f)return '';return `<button class="tag ${f.estado==='entregue'?'t-ok':f.estado==='cobrado'?'t-blue':'t-bad'}" data-a="feeCycle" data-id="${f.id}">${l.slice(0,3)}${f.red?'·r':''} ${L.fmtNum(L.feeValue(M,f,a,t),2)}€</button>`}).join('')}</div></div>${any?(()=>{const sent=Object.values(by[id]).some(f=>f.estado!=='falta'&&f.msg);return `<button class="btn sm ghost ${sent?'sent':''}" data-a="feeMsg" data-id="${id}" data-y="${Y}">${sent?'✉✓':'✉'}</button>`})():''}</div>`}).join('')}</div>
      <button class="btn ghost block" data-a="deliverAll" data-y="${Y}">Marcar todos os cobrados como entregues</button>`:empty(`Sem quotas de ${Y}. Usa “Gerar ${Y}” para criar as quotas dos atletas inscritos.`);
    h+=`<p class="muted sm">Toca em cada quota: Em falta → Cobrado → Entregue. Infantil até aos 9 anos (idade no dia da cobrança). “r” = valor reduzido de quem entrou entre setembro e dezembro.</p>`}
  else{const evs=Object.values(cx.events).sort((a,b)=>a.data<b.data?1:-1);
    h+=`<button class="btn block" data-a="newEv">+ Nova ocorrência</button>`+(evs.length?`<div class="list" style="margin-top:12px">${evs.map(ev=>{const at=Object.values(ev.atl||{});const cob=at.filter(x=>x.estado!=='falta').length;
      return `<div class="li" data-a="editEv" data-id="${ev.id}"><div class="grow"><div class="nm">${esc(ev.nome)}</div><div class="muted sm">${fmtD(ev.data)} · ${at.length} atletas · ${eur(ev.valor)}${ev.pontos?' · '+ev.pontos+' pts':''}</div></div><span class="tag ${cob===at.length?'t-ok':'t-warn'}">${cob}/${at.length}</span></div>`}).join('')}</div>`:empty('Sem ocorrências.'))}
  return h};
function evDraft(id){const ev=id?copy(ctx().events[id]):{id:'',nome:'',tipo:'estagio',data:today(),valor:'',pontos:5,local:'',horario:'',assoc:true,atl:{}};UI.draft={kind:'ev',isNew:!id,ev};UI.sheetLive=null;renderEv()}
function renderEv(){const{ev,isNew}=UI.draft,k=K(),M=META();const as=athsIn(k,'',curMonth(k));if(ev.tipo==='jornada')ev.tipo='estagio';const tipos=[['estagio','Estágio / jornada técnica'],['exame','Exame de graduação'],['cintos','Cintos'],['prova','Prova / torneio'],['outro','Outro']];const others=Object.values(DB.clubs).filter(c=>c.doc&&c.doc.id!==UI.club);
  let h=shH(isNew?'Nova ocorrência':'Ocorrência')+`<div class="card"><label>Nome</label><input value="${esc(ev.nome)}" data-i="evf" data-k="nome" placeholder="ex.: Estágio Nacional Porto">
  <div class="grid2"><div><label>Tipo</label><select data-c="evf" data-k="tipo">${tipos.map(([v,l])=>`<option value="${v}" ${ev.tipo===v?'selected':''}>${l}</option>`).join('')}</select></div><div><label>Data</label><input type="date" value="${ev.data}" data-c="evf" data-k="data"></div>
  <div><label>Valor por atleta (€)</label><input type="number" step="0.5" value="${ev.valor}" data-i="evf" data-k="valor"></div><div><label>Pontos de participação</label><input type="number" value="${ev.pontos}" data-i="evf" data-k="pontos"></div></div>
  <label>Local</label><input value="${esc(ev.local||'')}" data-i="evf" data-k="local" placeholder="ex.: Pombal">
  <label>Horário (uma linha por sessão: descrição; hora)</label><textarea data-i="evf" data-k="horario" placeholder="Tradicional (Jovens e Adultos); 10h00 – 13h00&#10;Karaté Games – Lúdico (Crianças); 15h00 – 17h00">${esc(ev.horario||'')}</textarea>
  ${others.length?`<label>Evento da associação</label><button class="chip ${ev.assoc?'on':''}" style="width:100%;padding:9px" data-a="evAssoc">${ev.assoc?'Sim — aparece em todos os clubes':'Não — só neste clube'}</button><p class="muted sm">Num evento da associação, nome, data, local, horário, valor e pontos ficam iguais em todos os clubes. Os atletas e os pagamentos são de cada clube.</p>`:''}</div>
  <details class="part" ${UI.draft.partOpen||Object.keys(ev.atl).length?'open':''}><summary><b>Participantes deste clube · ${Object.keys(ev.atl).length}</b> <span class="muted">(opcional: para cobrar, dar pontos ou registar o grau)</span></summary><div class="chips">${as.map(a=>`<button class="chip ${ev.atl[a.id]?'on':''}" data-a="evAth" data-id="${a.id}">${esc(nameOf(a))}</button>`).join('')}</div>`;
  const sel=Object.keys(ev.atl);if(sel.length)h+=`<div class="list">${sel.sort((a,b)=>N(a).localeCompare(N(b))).map(id=>{const x=ev.atl[id];return `<div class="li"><div class="grow nm">${esc(N(id))}</div>${ev.tipo==='exame'?`<select data-c="evGrau" data-id="${id}" style="width:auto">${['',...(M.graus||[])].map(g=>`<option ${x.grau===g?'selected':''}>${esc(g)}</option>`).join('')}</select>`:''}${+ev.valor?`<button class="tag ${x.estado==='entregue'?'t-ok':x.estado==='cobrado'?'t-blue':'t-bad'}" data-a="evCycle" data-id="${id}">${x.estado==='entregue'?'Entregue':x.estado==='cobrado'?'Cobrado':'Em falta'}</button>`:''}</div>`}).join('')}</div>`;
  if(ev.tipo==='exame')h+=`<p class="muted sm">No exame, o grau escolhido passa a ser a graduação do atleta ao guardar.</p>`;
  h+=`</details>`;
  h+=`<button class="btn block" data-a="saveEv">Guardar</button>${isNew?'':'<button class="btn danger block" data-a="delEv">Apagar</button>'}`;
  const b=$('#sheetBody'),sc=b.scrollTop;openSheet(h);b.scrollTop=sc}
function movDraft(id){const x=id?copy(ctx().ledger[id]):{id:'',tipo:'saida',data:today(),desc:'',cat:'Material',v:''};UI.draft={kind:'mov',isNew:!id,x};UI.sheetLive=null;renderMov()}
function renderMov(){const{x,isNew}=UI.draft;const tipos=[['saida','Saída da poupança'],['pessoal','Paguei eu (a reembolsar)'],['reembolso','Reembolso para mim'],['ajuste','Ajuste (+/−)']];
  openSheet(shH(isNew?'Novo movimento':'Movimento')+`<div class="card"><label>Tipo</label><div class="chips">${tipos.map(([v,l])=>`<button class="chip ${x.tipo===v?'on':''}" data-a="movT" data-v="${v}">${l}</button>`).join('')}</div>
  <div class="grid2"><div><label>Data</label><input type="date" value="${x.data}" data-i="mv" data-k="data"></div><div><label>Valor (€)</label><input type="number" step="0.01" value="${x.v}" data-i="mv" data-k="v"></div></div>
  <label>Descrição</label><input value="${esc(x.desc)}" data-i="mv" data-k="desc" placeholder="ex.: luvas de kumite"><label>Categoria</label><input value="${esc(x.cat)}" list="cats" data-i="mv" data-k="cat"><datalist id="cats">${['Material','Equipamento','Eventos','Limpeza','Outros'].map(c=>`<option>${c}</option>`).join('')}</datalist></div>
  <button class="btn block" data-a="saveMov">Guardar</button>${isNew?'':'<button class="btn danger block" data-a="delMov">Apagar</button>'}`)}

/* ---------- MAIS ---------- */
V.mais=()=>{const k=K();const nk=String(Math.max(...Object.keys(CD().epocas).map(Number))+1);
  const items=[['tab:premios','🏅','Prémios e pontos','Destaque do mês, prémio trimestral e classificação da época'],['tab:secretaria','🗂️','Secretaria','Definições do clube, horários, lotação, contas, quotas e nova época'],['tab:mensagens','💬','Modelos de mensagem','Textos para confirmações, lembretes e parabéns'],
  ['tab:dados','💾','Dados e backup','Exportar, importar, CSV']];
  return menuList(items)+`<p class="muted sm" style="text-align:center">${esc(DB.user.email)}${DB.mode==='demo'?' (demo)':''} · <a href="#" data-a="logout">Sair</a></p>`};
V.secretaria=()=>{const nk=String(Math.max(...Object.keys(CD().epocas).map(Number))+1);
  return back('Secretaria')+menuList([['tab:config','⚙️','Definições do clube','Nome, turmas, graduações, modelo de contas e época'],['tab:horarios','🕒','Horários','Dias, horas e lotação de cada turma'],['tab:lotacao','🪑','Lotação','Alunos e vagas por treino, receita com a sala cheia, simulador'],['tab:contas','💶','Contas','Mês, época, poupança, quotas e taxas, todos os clubes'],['newSeasonM','📅',`Nova época (${seasonLabel(nk)})`,'Cria a época seguinte e leva à reinscrição dos atletas'],['tab:quotas','🪪','Quotas FNKP e seguro','Valores por ano, cobranças e entregas à associação']])};
function menuList(items){return `<div class="list">${items.map(([a,i,l,s])=>{const[act,t]=a.split(':');return `<div class="li" data-a="${t?'tab':act}" ${t?`data-t="${t}"`:''}><span style="font-size:22px">${i}</span><div class="grow"><div class="nm">${l}</div><div class="muted sm">${s}</div></div><span class="muted">›</span></div>`}).join('')}</div>`}
function periodKey(k,t){return t==='E'?`${k}-E`:t.startsWith('M:')?t.slice(2):`${k}-${t}`}
function periodLabel(t){return t==='E'?'Prémio da época':t.startsWith('M:')?`Destaque de ${L.MESES[+t.slice(7,9)-1].toLowerCase()}`:`Prémio do ${L.TRIM.find(x=>x[0]===t)[1]}`}
function winners(tab,turmaId){const pc=x=>Math.round((x.pct??-1)*1000);const rows=Object.values(tab).filter(x=>x.turma===turmaId).sort((a,b)=>b.tot-a.tot||pc(b)-pc(a));if(!rows.length||!(rows[0].tot>0))return[];return rows.filter(x=>x.tot===rows[0].tot&&pc(x)===pc(rows[0]))}
function prizesDue(){const cd=CD(),k=K(),cx=ctx(),M=META(),t=today();const out=[];const ent=cd.entregas||{};
  const pm=L.addMonths(t.slice(0,7),-1);const per=[];if(L.seasonOf(pm+'-15')===k&&(cd.epocas[k].meses||[]).includes(pm))per.push('M:'+pm);
  for(const x of L.TRIM){const r=L.trimRange(k,x[0]);if(r.to<t&&r.to>=L.addDays(t,-60))per.push(x[0])}
  for(const p of per){const tab=L.pointsTable(cd,cx,M,k,p);for(const tu of cd.turmas){if(ent[periodKey(k,p)]?.[tu.id])continue;const w=winners(tab,tu.id);if(w.length)out.push({t:p,label:periodLabel(p),turma:tu.nome,nomes:w.map(x=>N(x.id)).join(', ')})}}
  return out}
V.premios=()=>{const cd=CD(),k=K(),cx=ctx(),M=META();const tm=today().slice(0,7);
  if(!UI.pre.t){UI.pre.t='M:'+tm}const t=UI.pre.t;const isM=t.startsWith('M:');
  const ms=(cd.epocas[k].meses||[]);const tab=L.pointsTable(cd,cx,M,k,t);const ent=cd.entregas?.[periodKey(k,t)]||{};
  let h=headAct('Prémios e pontos','openRegras','Regras')+`<div class="seg">${[['M','Mês'],...L.TRIM.map(x=>[x[0],x[0]]),['E','Época']].map(([v,l])=>`<button class="${(v==='M'?isM:t===v)?'on':''}" data-a="preT" data-t="${v==='M'?'M:'+(isM?t.slice(2):(ms.includes(tm)?tm:ms[ms.length-1])):v}">${l}</button>`).join('')}</div>`;
  if(isM)h+=`<select data-c="preM">${ms.map(m=>`<option value="${m}" ${'M:'+m===t?'selected':''}>${mLabel(m)}</option>`).join('')}</select>`;
  h+=`<button class="btn block" data-a="newAward">+ Atribuir pontos</button>`;
  for(const tu of cd.turmas){const pc=x=>Math.round((x.pct??-1)*1000);const rows=Object.values(tab).filter(x=>x.turma===tu.id).sort((a,b)=>b.tot-a.tot||pc(b)-pc(a)||nameOf(cx.athletes[a.id]).localeCompare(nameOf(cx.athletes[b.id])));if(!rows.length)continue;
    const rk=[];rows.forEach((x,i)=>{const p=rows[i-1];rk[i]=!p?1:p.tot===x.tot&&pc(p)===pc(x)?rk[i-1]:rk[i-1]+1});
    const w=winners(tab,tu.id);const e=ent[tu.id];
    const prize=w.length?(e?`<div class="srow entregue"><span>✅ ${esc(e.premio||'Prémio')} entregue a ${esc((e.ath||[]).map(N).join(', '))}</span><span class="muted sm">${fmtD(e.data)}</span><button class="x" data-a="prizeUndo" data-t="${t}" data-tu="${tu.id}">×</button></div>`
      :`<div class="srow"><span>${isM?'Destaque':'Prémio'}: <b>${esc(w.map(x=>N(x.id)).join(', '))}</b></span><button class="btn sm" data-a="prizeGive" data-t="${t}" data-tu="${tu.id}">Marcar entregue</button></div>`):'';
    h+=`<div class="list" style="margin-top:12px"><div class="gh">${esc(tu.nome)}</div>${prize?`<div style="padding:4px 12px;background:var(--card)">${prize}</div>`:''}${rows.map((x,i)=>`<div class="li" data-a="editAth" data-id="${x.id}"><span class="rank">${rk[i]<=3&&x.tot>0?['🥇','🥈','🥉'][rk[i]-1]:rk[i]}</span><div class="grow"><div class="nm">${esc(N(x.id))}</div><div class="muted sm">assid. ${x.pct!=null?Math.round(x.pct*100)+'% → ':''}${x.assid} · prémios ${x.prem}${x.mult>1?' (×'+x.mult+')':''} · eventos ${x.ev}</div></div><b>${x.tot}</b></div>`).join('')}</div>`}
  const r=L.trimRange(k,t);const aw=Object.values(cx.awards).filter(x=>x.data>=r.from&&x.data<=r.to).sort((a,b)=>a.data<b.data?1:-1);
  if(aw.length)h+=`<details><summary>Pontos atribuídos neste período (${aw.length})</summary><div class="list">${aw.map(x=>`<div class="li"><div class="grow"><div class="nm">${esc(N(x.ath))} · ${esc(x.nome)}</div><div class="muted sm">${fmtD(x.data)}${x.nota?' · '+esc(x.nota):''}</div></div><b>+${x.pts}</b><button class="x" data-a="delAward" data-id="${x.id}">×</button></div>`).join('')}</div></details>`;
  h+=`<p class="muted sm">Assiduidade: pontos proporcionais (100% = ${+(M.assidMax??10)} pts por ${isM?'mês':'trimestre'}). Ordenado por pontos e, em empate, pela assiduidade exata. O destaque do mês é sem custo; o prémio físico é trimestral.</p>`;return h};
function awardDraft(){const M=META();const ty=M.awardTypes?.[0]||{id:'',nome:'',pts:5};UI.draft={kind:'aw',tipo:ty.id,pts:ty.pts,data:today(),turma:CD().turmas[0].id,sel:{},nota:''};UI.sheetLive=null;renderAward()}
function renderAward(){const d=UI.draft,M=META(),k=K();const as=athsIn(k,d.turma,curMonth(k));
  openSheet(shH('Atribuir pontos')+`<div class="card"><label>Tipo</label><div class="chips">${(M.awardTypes||[]).map(t=>`<button class="chip ${d.tipo===t.id?'on':''}" data-a="awT" data-id="${t.id}">${esc(t.nome)} · ${t.pts}</button>`).join('')}</div>
  <div class="grid2"><div><label>Pontos</label><input type="number" value="${d.pts}" data-i="awf" data-k="pts"></div><div><label>Data</label><input type="date" value="${d.data}" data-i="awf" data-k="data"></div></div>
  <label>Nota</label><input value="${esc(d.nota)}" data-i="awf" data-k="nota"></div>
  <div class="seg">${CD().turmas.map(t=>`<button class="${d.turma===t.id?'on':''}" data-a="awTurma" data-t="${t.id}">${esc(t.nome)}</button>`).join('')}</div>
  <div class="chips">${as.map(a=>`<button class="chip ${d.sel[a.id]?'on':''}" data-a="awAth" data-id="${a.id}">${esc(nameOf(a))}</button>`).join('')}</div>
  <button class="btn block" data-a="saveAward">Atribuir a ${Object.keys(d.sel).filter(x=>d.sel[x]).length} atleta(s)</button>`)}

/* ---------- TESTES ---------- */
const tRange=s=>s.ate&&s.ate!==s.data?(s.data.slice(0,4)===s.ate.slice(0,4)?fmtD(s.data).slice(0,5):fmtD(s.data))+' a '+fmtD(s.ate):fmtD(s.data);
V.testes=()=>{const cx=ctx();const ss=Object.values(cx.tests).sort((a,b)=>a.data<b.data?1:-1);const M=META();
  return `<div style="display:flex;gap:8px"><button class="btn" style="flex:1" data-a="newTest">+ Sessão de testes</button><button class="btn ghost" data-a="testCfg" title="Bateria de testes" aria-label="Bateria de testes" style="flex:0 0 auto;font-size:18px;padding:0 14px">⚙</button></div>`+(ss.length?`<div class="list" style="margin-top:12px">${ss.map(s=>{const n=Object.keys(s.res||{}).length;return `<div class="li" data-a="openTest" data-id="${s.id}"><div class="grow"><div class="nm">${tRange(s)} · ${(s.turmas||[]).map(t=>turma(t).nome).join(' + ')}</div><div class="muted sm">${(s.testes||[]).map(id=>M.tests.find(t=>t.id===id)?.nome||id).join(', ')}</div></div><span class="tag t-mut">${s.fechada?'🔒 ':''}${n} atl.</span></div>`}).join('')}</div>`:empty('Sem sessões de testes.'))};
function testCfg(){UI.draft={kind:'tcfg',m:copy(META())};UI.sheetLive=null;renderTCfg()}
function renderTCfg(){if(UI.draft?.kind!=='tcfg')return;const m=UI.draft.m;
  openSheet(shH('Bateria de testes')+`<p class="muted sm">Testes disponíveis nas sessões. Arrasta (≡) para mudar a ordem. Tent. = tentativas; Dec. = casas decimais.</p><div class="card">${metaList(m,'tests',TEST_FIELDS,'teste',1)}</div><button class="btn block" data-a="saveTCfg">Guardar bateria</button>`)}
function rrMeta(){render();if(UI.draft?.kind==='tcfg')renderTCfg();else if(UI.draft?.inSheet)UI.sheetLive?.()}
function newTest(){const M=META();const id='t'+uid();const s={id,data:today(),turmas:CD().turmas.map(t=>t.id),testes:M.tests.map(t=>t.id),tent:Object.fromEntries(M.tests.map(t=>[t.id,+t.tent||1])),res:{}};put('tests',id,s);openTest(id)}
function openTest(id){UI.tst={id,test:null};UI.sheetLive=renderTest;renderTest()}
function renderTest(){const s=ctx().tests[UI.tst.id];if(!s){closeSheet();return}const M=META(),k=L.seasonOf(s.data);const tests=(s.testes||[]).map(id=>M.tests.find(t=>t.id===id)).filter(Boolean);
  if(!UI.tst.test||!tests.find(t=>t.id===UI.tst.test))UI.tst.test=tests[0]?.id;const T=tests.find(t=>t.id===UI.tst.test);const lk=!!s.fechada;if(lk)UI.sw.run=false;const dis=lk?'disabled':'';
  let h=shH('Testes físicos')+(lk?`<div class="lockbar"><div class="grow"><b>🔒 Sessão fechada</b><div class="muted sm">Fechada a ${fmtD(s.fechada)} · só consulta</div></div><button class="btn sm ghost" data-a="tsLock" data-v="0">Reabrir</button></div>`:'')+`<div class="grid2"><div><label>De</label><input type="date" value="${s.data}" data-c="tsF" data-k="data" ${dis}></div><div><label>Até</label><input type="date" value="${s.ate||''}" min="${s.data}" data-c="tsF" data-k="ate" ${dis}></div></div>${lk?'':'<p class="muted sm" style="margin:4px 0 8px">Os testes podem decorrer em várias aulas, entre estas datas.</p>'}<button class="btn ghost block" data-a="printTest">🖨 Imprimir A4</button>
   <label>Turmas</label><div class="chips">${CD().turmas.map(t=>`<button class="chip ${(s.turmas||[]).includes(t.id)?'on':''}" data-a="tsTurma" data-t="${t.id}" ${dis}>${esc(t.nome)}</button>`).join('')}</div>
   <label>Testes</label><div class="chips">${M.tests.map(t=>`<button class="chip ${(s.testes||[]).includes(t.id)?'on':''}" data-a="tsTeste" data-id="${t.id}" ${dis}>${esc(t.nome)}</button>`).join('')}</div>`;
  if(!T){openSheet(h+empty('Escolhe pelo menos um teste.'));return}
  h+=`<div class="seg" style="margin-top:14px">${tests.map(t=>`<button class="${t.id===T.id?'on':''}" data-a="tsTab" data-id="${t.id}">${esc(t.nome.split(' ').slice(0,2).join(' '))}</button>`).join('')}</div>
   <p class="muted sm">${esc(T.prot||'')} · ${esc(T.un)} · ${T.melhor==='min'?'menor é melhor':'maior é melhor'} · ${T.tent||1} tentativa(s), conta a melhor</p>`;
  const crono=!lk&&(T.crono||T.un==='s');const sw=UI.sw;
  if(crono)h+=`<div class="sw"><div class="seg" style="margin:0 0 8px">${[['ind','Individual'],['grp','Grupo']].map(([v,l])=>`<button class="${sw.mode===v?'on':''}" data-a="swMode" data-v="${v}">${l}</button>`).join('')}</div>
    <div class="swd" id="swd">${fmtSw(sw.run?(performance.now()-sw.t0)/1000:0)}</div><div class="muted sm" style="text-align:center">${sw.mode==='ind'?(sw.run?`A cronometrar <b>${esc(N(sw.ath))}</b> — toca ⏹ para parar`:'Toca ⏱ ao lado do atleta para começar'):(sw.run?'A correr — toca no nome de quem termina':'')}</div>
    ${sw.mode==='grp'?`<div class="row gap" style="margin-top:8px"><button class="btn grow" data-a="swGo">${sw.run?'Parar':'Iniciar'}</button></div>`:''}</div>`;
  for(const tid of (s.turmas||[])){const as=athsIn(k,tid);if(!as.length)continue;
    h+=`<div class="list"><div class="gh">${esc(turma(tid).nome)}</div>${as.map(a=>{const arr=s.res?.[a.id]?.[T.id]||[];const best=L.bestOf(T,arr);const prev=L.prevResult(ctx().tests,T,a.id,s.data,s.id);const imp=L.improved(T,best,prev);
      return `<div class="li tl">${crono&&sw.mode==='grp'?`<button class="nm grow btn ghost sm" style="text-align:left" data-a="swLap" data-id="${a.id}">${esc(nameOf(a))}</button>`:`<div class="grow"><div class="nm">${esc(nameOf(a))}</div>`}
        ${crono&&sw.mode==='grp'?'<div>':''}<div class="muted sm">${prev!=null?'ant. '+L.fmtNum(prev,T.dec):''}${best!=null&&prev!=null?` <b class="${imp>0?'up':imp<0?'down':''}">${imp>0?'▲':imp<0?'▼':'='} ${L.fmtNum(Math.abs(best-prev),T.dec)}</b>`:''}</div></div>
        <div class="tents">${Array.from({length:T.tent||1},(_,i)=>`<input type="number" step="any" inputmode="decimal" value="${arr[i]??''}" data-c="tsRes" data-id="${a.id}" data-n="${i}" class="tin ${best!=null&&+arr[i]===best?'best':''}" ${lk?'readonly tabindex="-1" placeholder="—"':''}>`).join('')}
        ${crono&&sw.mode==='ind'?`<button class="btn sm ${sw.run&&sw.ath===a.id?'danger':''}" data-a="swInd" data-id="${a.id}">${sw.run&&sw.ath===a.id?'⏹':'⏱'}</button>`:''}</div></div>`}).join('')}</div>`}
  h+=lk?'':`<button class="btn block" data-a="tsLock" data-v="1">🔒 Fechar sessão</button><p class="muted sm" style="text-align:center;margin:4px 0 12px">Depois de fechada, os resultados ficam só para consulta.</p><button class="btn danger block" data-a="delTest">Apagar sessão</button>`;openSheet(h);if(sw.run)tickSw()}
const fmtSw=s=>s.toFixed(2).replace('.',',')+' s';
function tickSw(){cancelAnimationFrame(tickSw.r);const f=()=>{const el=$('#swd');if(!el||!UI.sw.run)return;el.textContent=fmtSw((performance.now()-UI.sw.t0)/1000);tickSw.r=requestAnimationFrame(f)};tickSw.r=requestAnimationFrame(f)}
function recordTime(athId,sec){if(ctx().tests[UI.tst.id]?.fechada)return;const s=copy(ctx().tests[UI.tst.id]);const T=META().tests.find(t=>t.id===UI.tst.test);s.res=s.res||{};const r=(s.res[athId]=s.res[athId]||{});const arr=(r[T.id]=r[T.id]||[]);
  let i=arr.findIndex(x=>x===''||x==null);if(i<0)i=arr.length<(T.tent||1)?arr.length:(T.tent||1)-1;arr[i]=Math.round(sec*100)/100;put('tests',s.id,s);toast(`${N(athId)}: ${fmtSw(sec)}`)}
function printTest(){const s=ctx().tests[UI.tst.id],M=META(),cd=CD(),k=L.seasonOf(s.data);const tests=(s.testes||[]).map(id=>M.tests.find(t=>t.id===id)).filter(Boolean);
  let h=`<div class="ph"><div><h1>${esc(cd.nome)} · Testes físicos</h1><div>${s.ate&&s.ate!==s.data?'De '+fmtD(s.data)+' a '+fmtD(s.ate):DOWL[L.wdOf(s.data)]+', '+fmtD(s.data)}</div></div><div class="leg">resultado · (anterior) · progressão<br><span class="up">▲ melhorou</span> <span class="down">▼ piorou</span></div></div>`;
  for(const tid of (s.turmas||[])){const as=athsIn(k,tid).filter(a=>s.res?.[a.id]);if(!as.length)continue;
    h+=`<h2>${esc(turma(tid).nome)}</h2><table><thead><tr><th>Atleta</th>${tests.map(t=>`<th>${esc(t.nome)}<br><small>${esc(t.un)} · ${t.melhor==='min'?'menor é melhor':'maior é melhor'}</small></th>`).join('')}</tr></thead><tbody>
    ${as.map(a=>`<tr><td class="pn">${esc(nameOf(a))}</td>${tests.map(t=>{const b=L.bestOf(t,s.res[a.id]?.[t.id]);const p=L.prevResult(ctx().tests,t,a.id,s.data,s.id);const im=L.improved(t,b,p);
      return `<td><b>${L.fmtNum(b,t.dec)}</b>${p!=null?` <span class="pv">(${L.fmtNum(p,t.dec)})</span>`:''}${b!=null&&p!=null?` <span class="${im>0?'up':im<0?'down':''}">${im>0?'▲':im<0?'▼':'='}${L.fmtNum(Math.abs(b-p),t.dec)}</span>`:''}</td>`}).join('')}</tr>`).join('')}</tbody></table>`}
  $('#print').innerHTML=h;setTimeout(()=>window.print(),50)}

/* ---------- PLANO MENSAL ---------- */
function planDraft(){const m=UI.aul.m||today().slice(0,7);const f=META().frases?.[m]||{};UI.draft={kind:'plan',m,texto:f.texto||'',autor:f.autor||''};UI.sheetLive=null;renderPlan()}
function renderPlan(){const d=UI.draft;const rows=monthRows(d.m);
  openSheet(shH('Plano do mês')+`<div class="card"><div class="sm"><b>${esc(planTitle())}</b> · ${mLabel(d.m)}</div><p class="muted sm">${rows.filter(r=>r.tipo!=='ev').length} aulas e reposições · ${rows.filter(r=>r.tipo==='ev').length} evento(s). Inclui reposições e eventos marcados para o mês; feriados e pausas aparecem como “Sem aula”, e as aulas com horário diferente ficam assinaladas a azul-claro com a hora indicada. Aulas canceladas ficam de fora.</p>
  <label>Frase do mês</label><textarea data-i="pl" data-k="texto" placeholder="A vida contrai-se e expande-se…">${esc(d.texto)}</textarea><label>Autor</label><input value="${esc(d.autor)}" data-i="pl" data-k="autor" placeholder="Anaïs Nin">
  <p class="muted sm">A frase fica guardada para o mês e aparece também no plano do outro clube.</p></div>
  <button class="btn block" data-a="doPlan">🖨 Imprimir / guardar PDF</button><p class="muted sm">No telemóvel, escolhe “Guardar como PDF” na janela de impressão para partilhar.</p>`)}
function planTitle(){const cd=CD();const t=cd.cfg?.titulo;if(t)return t;const n=cd.nome.toUpperCase();return /WADO/.test(n)?n:n+' WADO KARATÉ'}
function monthRows(m){const cd=CD();const last=L.addDays(L.addMonths(m,1)+'-01',-1);const all=L.sessionsBetween(cd,CL().sessions,m+'-01',last);const ss=all.filter(s=>s.estado!=='cancelada'&&s.estado!=='feriado');
  const loc=cd.cfg?.local||cd.nome;const byDate={};const PR={aula:3,hd:4,rep:2,extra:1};
  for(const s of ss){const fe=s.tipo==='normal'?ferOf(s):'';const t=s.tipo==='reposicao'?'rep':s.tipo==='extra'?'extra':(fe||isAlt(s))?'hd':'aula';const x=byDate[s.data]||(byDate[s.data]={data:s.data,tipo:t,fer:'',alt:false});if(PR[t]>PR[x.tipo])x.tipo=t;if(fe)x.fer=fe;if(isAlt(s))x.alt=true}
  for(const s of all.filter(s=>s.estado==='feriado'))if(!byDate[s.data])byDate[s.data]={data:s.data,tipo:'nf',fer:s.motivo||'Feriado'};
  const rows=Object.values(byDate).map(x=>({data:x.data,tipo:x.tipo,nome:x.tipo==='rep'?'Aula Reposição':x.tipo==='extra'?'Aula Extra':x.tipo==='nf'?`Sem aula (${x.fer})`:x.tipo==='hd'?`Aula${x.fer?` (${x.fer})`:''}${x.alt?' · horário diferente':''}`:'Aula',local:x.tipo==='nf'?'—':loc}));
  for(const e of Object.values(ctx().events))if(e.data>=m+'-01'&&e.data<=last)rows.push({data:e.data,tipo:'ev',nome:e.nome,local:e.local||'',ev:e});
  return rows.sort((a,b)=>a.data!==b.data?(a.data<b.data?-1:1):(a.tipo==='ev'?1:-1)).map(r=>({...r,sem:L.weekNo(cd,r.data)}))}
const hh=t=>t?t.replace(':','h'):'';
function printMonth(m,frase){const cd=CD(),k=L.seasonOf(m+'-15');const rows=monthRows(m);const last=L.addDays(L.addMonths(m,1)+'-01',-1);
  const weeks=[];for(const r of rows){const w=weeks[weeks.length-1];if(w&&w.sem===r.sem)w.rows.push(r);else weeks.push({sem:r.sem,rows:[r]})}
  const mes=L.MESES[+m.slice(5,7)-1];let tb='';let first=true;
  for(const w of weeks)w.rows.forEach((r,i)=>{const cls=r.tipo==='rep'?'rp':r.tipo==='ev'?'ev':r.tipo==='nf'?'nf':r.tipo==='hd'?'hd':'';
    tb+=`<tr>${first?`<td rowspan="${rows.length}" class="mc">${mes}</td>`:''}${i===0?`<td rowspan="${w.rows.length}" class="mc">${w.sem}</td>`:''}<td class="${cls}">${esc(r.nome)}</td><td class="${cls}">${fmtD(r.data).slice(0,5)}</td><td class="${cls}">${esc(r.local)}</td></tr>`;first=false});
  let h=`<div class="mp"><h1>${esc(planTitle())} ${k} – ${+k+1}</h1><h3>Calendário ${mes}</h3>
   <table class="cal"><thead><tr><th>Mês</th><th>Semana</th><th>Evento</th><th>Data</th><th>Local</th></tr></thead><tbody>${tb||'<tr><td colspan="5">Sem atividades</td></tr>'}</tbody></table>`;
  {const bds=athsIn(k,'',m).filter(a=>a.nasc&&a.nasc.slice(5,7)===m.slice(5,7)).sort((a,b)=>a.nasc.slice(8)<b.nasc.slice(8)?-1:1);
   if(bds.length)h+=`<table class="box"><tr><th colspan="3" class="bd">Aniversários de ${mes}</th></tr><tr><td><b>Atleta</b></td><td><b>Dia</b></td><td><b>Faz</b></td></tr>${bds.map(a=>`<tr><td>${esc(nameOf(a))}</td><td>${a.nasc.slice(8)}/${m.slice(5,7)}</td><td>${L.ageAt(a.nasc,m+'-'+a.nasc.slice(8))} anos</td></tr>`).join('')}</table>`}
  const reps=Object.values(CL().sessions).filter(s=>s.tipo==='reposicao'&&s.estado!=='cancelada'&&s.data>=m+'-01'&&s.data<=last);
  if(reps.length){const slots={};reps.forEach(s=>{const key=`${s.ini}|${s.fim}`;(slots[key]=slots[key]||new Set()).add(turma(s.turma).nome)});const keys=Object.keys(slots).sort();
    const single=keys.length===1;h+=`<table class="box"><tr><th colspan="2" class="rp">Horário Aula de Reposição</th></tr>${keys.map(key=>{const[a,b]=key.split('|');const lab=[...slots[key]].join(' e ');return single&&slots[key].size>1?`<tr><td colspan="2">${hh(a)} – ${hh(b)}</td></tr>`:`<tr><td>Aula ${esc(lab)}:</td><td>${hh(a)} – ${hh(b)}</td></tr>`}).join('')}</table>`}
  {const alt=L.sessionsBetween(cd,CL().sessions,m+'-01',last).filter(s=>s.tipo==='normal'&&s.estado!=='cancelada'&&s.estado!=='feriado'&&isAlt(s));
   if(alt.length)h+=`<table class="box"><tr><th colspan="2" class="hd">Horário diferente do habitual</th></tr>${alt.map(s=>`<tr><td>${fmtD(s.data).slice(0,5)}${ferOf(s)?' ('+esc(ferOf(s))+')':''} · Aula ${esc(turma(s.turma).nome)}:</td><td>${hh(s.ini)} – ${hh(s.fim)}</td></tr>`).join('')}</table>`}
  for(const e of Object.values(ctx().events).filter(e=>e.data>=m+'-01'&&e.data<=last&&(e.horario||'').trim()).sort((a,b)=>a.data<b.data?-1:1)){
    h+=`<table class="box"><tr><th colspan="2" class="ev">Horário ${esc(e.nome)}</th></tr>${e.horario.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const i=Math.max(l.lastIndexOf(';'),l.lastIndexOf('|'));return i>0?`<tr><td>${esc(l.slice(0,i).trim())}</td><td>${esc(l.slice(i+1).trim())}</td></tr>`:`<tr><td colspan="2">${esc(l)}</td></tr>`}).join('')}</table>`}
  if(frase?.texto)h+=`<div class="fr"><div>Frase do Mês:</div><blockquote>“${esc(frase.texto.replace(/^[“"]|[”"]$/g,''))}”</blockquote>${frase.autor?`<div class="au">${esc(frase.autor)}</div>`:''}</div>`;
  $('#print').innerHTML=h+'</div>';setTimeout(()=>window.print(),80)}

/* ---------- ANIVERSÁRIOS ---------- */
V.aniv=()=>{const cd=CD(),k=K();const as=athsIn(k,'',curMonth(k)).filter(a=>a.nasc);const exp=new Set(cd.icsExp||[]);const nw=as.filter(a=>!exp.has(a.id));const up=L.upcomingBirthdays(as,today(),60);
  return back('Aniversários')+`<div class="card"><p class="sm">Exporta os aniversários para um <b>calendário separado</b> no Google Calendar (ex.: “Aniversários Karaté”). Cada atleta fica com um evento anual e alertas na véspera e no próprio dia.</p>
  <button class="btn block" data-a="ics" data-v="new" ${nw.length?'':'disabled'}>Exportar só os novos (${nw.length})</button><button class="btn ghost block" data-a="ics" data-v="all">Exportar todos (${as.length})</button>
  <details><summary>Como importar no Google Calendar</summary><ol class="sm"><li>No computador, abre calendar.google.com → ⚙️ Definições.</li><li>“Adicionar calendário” → “Criar novo calendário” → nome “Aniversários Karaté”.</li><li>“Importar e exportar” → escolhe o ficheiro .ics e, em “Adicionar ao calendário”, escolhe “Aniversários Karaté”.</li><li>Nas definições desse calendário, em “Notificações de eventos de dia inteiro”, põe “1 dia antes às 9:00” e “no dia às 9:00” (o Google ignora os alertas do ficheiro).</li><li>Para recomeçar do zero, apaga o calendário e importa todos de novo.</li></ol></details></div>
  <h3 style="margin:12px 0 8px">Próximos 60 dias</h3>${up.length?`<div class="list">${up.map(x=>`<div class="li"><div class="grow"><div class="nm">${esc(nameOf(x.a))}</div><div class="muted sm">${x.i===0?'Hoje':x.i===1?'Amanhã':DOW[L.wdOf(x.d)]+' '+fmtD(x.d).slice(0,5)} · faz ${x.age}</div></div><button class="btn sm ghost" data-a="parab" data-id="${x.a.id}">Parabéns</button></div>`).join('')}</div>`:empty('Sem aniversários nos próximos 60 dias.')}`};

/* ---------- DEFINIÇÕES DO CLUBE ---------- */
V.config=()=>{const c=setDraft().c,k=K(),ep=c.epocas[k];const cfg=c.cfg=c.cfg||{};const ges=c.modelo==='gestao';
  let h=back('Definições do clube')+`<div class="card"><label>Nome</label><input value="${esc(c.nome)}" data-c="cfgTop" data-k="nome">
   <div class="grid2"><div><label>Título no plano mensal</label><input value="${esc(cfg.titulo||'')}" placeholder="${esc(/WADO/i.test(c.nome)?c.nome.toUpperCase():c.nome.toUpperCase()+' WADO KARATÉ')}" data-c="cfgCfg" data-k="titulo"></div><div><label>Local das aulas</label><input value="${esc(cfg.local||'')}" placeholder="${esc(c.nome)}" data-c="cfgCfg" data-k="local"></div></div>
   <label>Modelo de contas</label><div class="seg">${[['gestao','Gestão completa'],['professor','Só professor']].map(([v,l])=>`<button class="${c.modelo===v?'on':''}" data-a="cfgModelo" data-v="${v}">${l}</button>`).join('')}</div>
   <label>Turmas</label>${c.turmas.map((t,i)=>`<div class="hrow"><label class="mini">Nome<input value="${esc(t.nome)}" data-c="cfgTurma" data-i="${i}" data-f="nome"></label><label class="mini" style="flex:0 0 80px">Prefixo<input value="${esc(t.pre)}" data-c="cfgTurma" data-i="${i}" data-f="pre"></label></div>`).join('')}</div>`;
  h+=`<div class="card"><div class="ch"><h3>Época ${seasonLabel(k)}</h3><button class="btn sm ghost" data-a="newSeason">+ Nova época</button></div><div class="grid2"><div><label>Início</label><input type="date" value="${ep.inicio}" data-c="epF" data-k="inicio"></div><div><label>Fim</label><input type="date" value="${ep.fim||''}" data-c="epF" data-k="fim"></div></div>
   <label>${ges?'Meses de cobrança':'Meses com remuneração'}</label><div class="chips">${L.seasonMonthsAll(k).map(m=>`<button class="chip ${(ep.meses||[]).includes(m)?'on':''}" data-a="epMes" data-m="${m}">${mShort(m)}</button>`).join('')}</div>
   ${ges?`<label>Saldo da poupança no início da época (€)</label><input type="number" step="0.01" value="${ep.poupInicial||0}" data-c="epF" data-k="poupInicial">`:''}</div>`;
  h+=`<div class="card"><h3>Graduações</h3><p class="muted sm" style="margin-top:0">Uma por linha, da mais baixa para a mais alta. São comuns aos dois clubes.</p><textarea data-c="mGraus" rows="8">${esc((UI.draft.m.graus||[]).join('\n'))}</textarea></div>`;
  h+=`<button class="btn block" data-a="saveCfgAll">Guardar definições</button><button class="btn danger block" data-a="delClub">Apagar este clube</button>`;return h};
const rows=(key,list,fields,addLabel)=>`${(list||[]).map((r,i)=>`<div class="hrow">${fields.map(([f,l,t,w])=>`<label class="mini" style="${w?'flex:0 0 '+w:''}">${l}<input ${t?`type="${t}"`:''} step="any" value="${esc(r[f]??'')}" data-c="cfgRow" data-key="${key}" data-i="${i}" data-f="${f}"></label>`).join('')}<button class="x" data-a="cfgRm" data-key="${key}" data-i="${i}">×</button></div>`).join('')}<button class="btn sm ghost" data-a="cfgAdd" data-key="${key}">+ ${addLabel}</button>`;
function setDraft(){if(UI.draft?.kind!=='set'||UI.draft.cid!==UI.club)UI.draft={kind:'set',cid:UI.club,c:copy(CD()),m:copy(META())};return UI.draft}
function cfgSheet(title,body,save){const d=setDraft();d.inSheet=true;UI.sheetLive=()=>{if(UI.draft?.kind!=='set')return;openSheet(shH(title)+body()+`<button class="btn block" data-a="${save}">Guardar</button>`)};UI.sheetLive()}
function pausasBody(){const c=UI.draft.c,cfg=c.cfg=c.cfg||{};let h='';
  h+=`<div class="card"><p class="muted sm">Os feriados nacionais (incluindo Sexta-feira Santa e Corpo de Deus) são automáticos: essas aulas aparecem como feriado, não ficam por repor e saem do plano mensal. Se mesmo assim deres aula, usa Alterar nessa aula.</p>
   <label>Feriado municipal (MM-DD, ex.: 06-24 para São João)</label><input value="${esc(cfg.municipal||'')}" placeholder="06-24" data-c="cfgCfg" data-k="municipal">
   <label>Pausas (Natal, Páscoa, Carnaval…)</label>${rows('pausas',cfg.pausas,[['desde','De','date'],['ate','Até','date'],['motivo','Motivo']],'pausa')}</div>`;
  return h}
function valoresBody(){const c=UI.draft.c,cfg=c.cfg=c.cfg||{};const ges=c.modelo==='gestao';let h='';
  if(ges)h+=`<div class="card"><h3>Mensalidades</h3><label>Valores base (a partir do mês)</label>${rows('valores',cfg.valores,[['desde','Desde','month'],['1','1×/sem','number','70px'],['2','2×/sem','number','70px']],'valores')}
   <h3 style="margin-top:14px">Descontos</h3><p class="muted sm">Tipos: irmao (irmão no karaté), irmaoOutra (irmão noutra modalidade), amigo (traz um amigo, com duração em meses). Cada linha vale a partir do mês indicado; para terminar uma regra, cria uma linha com valor 0.</p>
   ${rows('descontos',cfg.descontos,[['tipo','Tipo','','95px'],['desde','Desde','month'],['v1','1×','number','55px'],['v2','2×','number','55px'],['meses','Meses','number','55px']],'desconto')}
   <label>Desconto máximo por atleta (€/mês)</label><input type="number" value="${cfg.descMax??''}" data-c="cfgCfg" data-k="descMax"></div>
   <div class="card"><h3>Divisão das receitas</h3><div class="grid2"><div><label>Entidade a pagar</label><input value="${esc(cfg.entNome||'')}" data-c="cfgCfg" data-k="entNome"></div><div><label>Nome da poupança</label><input value="${esc(cfg.poupNome||'')}" data-c="cfgCfg" data-k="poupNome"></div></div>
   <label>% para a entidade (a partir do mês)</label>${rows('pctEspaco',cfg.pctEspaco,[['desde','Desde','month'],['v','%','number','80px']],'percentagem')}
   <label>Poupança mensal (a partir do mês)</label>${rows('poupMensal',cfg.poupMensal,[['desde','Desde','month'],['v','€/mês','number','80px']],'valor')}
   <label>% da poupança suportada pela entidade</label><input type="number" value="${cfg.poupShare??50}" data-c="cfgCfg" data-k="poupShare"></div>`;
  else h+=`<div class="card"><h3>Remuneração</h3><div class="grid2"><div><label>Valor por aluno/mês (€)</label><input type="number" step="0.5" value="${cfg.valorAluno??''}" data-c="cfgCfg" data-k="valorAluno"></div><div><label>Valor por aula (€)</label><input type="number" step="0.5" value="${cfg.valorAula??''}" data-c="cfgCfg" data-k="valorAula"></div></div></div>`;
  return h}
function regrasBody(){const m=UI.draft.m,cfg=UI.draft.c.cfg=UI.draft.c.cfg||{};
  return `<div class="card"><h3>Tipos de prémio</h3>${metaList(m,'awardTypes',[['nome','Nome'],['pts','Pontos','number','70px']],'tipo')}<h3 style="margin-top:12px">Pontos de assiduidade</h3><label>Valor de 100% de assiduidade (ex.: 93% = 9,3 pts)</label><input type="number" step="1" value="${m.assidMax??10}" data-c="mTop" data-k="assidMax"><p class="muted sm">O mês e cada trimestre valem até este valor; a época soma os três trimestres.</p>
   <label>Peso da falta justificada na assiduidade</label><input type="number" step="0.05" value="${cfg.pesoJ??0.2}" data-c="cfgCfg" data-k="pesoJ"><p class="muted sm">Ex.: 0,2 = cada falta justificada conta como 20% de uma presença.</p>
   <h3 style="margin-top:12px">Compensar quem treina menos vezes por semana</h3><div class="seg"><button class="${cfg.compFreq?'':'on'}" data-a="compFreq" data-v="0">Desligado</button><button class="${cfg.compFreq?'on':''}" data-a="compFreq" data-v="1">Ligado</button></div>
   <p class="muted sm">Ligado: os pontos dados em aula multiplicam pelas aulas da turma ÷ aulas do atleta (1×/sem. numa turma de 2 aulas = ×2). Assiduidade e eventos não mudam.</p>
   ${cfg.compFreq?`<label>Tipos de prémio dados em aula (são os compensados)</label><div class="chips">${(m.awardTypes||[]).map((t,i)=>`<button class="chip ${t.aula===false?'':'on'}" data-a="awAula" data-i="${i}">${esc(t.nome||'—')}</button>`).join('')}</div><p class="muted sm">Desliga os que não dependem das aulas, como "Livro lido".</p>`:''}</div>
   <div class="card"><h3>Prémios já dados</h3><p class="muted sm">Cada prémio guarda os pontos que valia no dia em que foi dado. Se mudares os valores acima, podes atualizar os prémios antigos para a nova escala (nos dois clubes).</p><button class="btn" data-a="awRecalc">Atualizar prémios já dados</button></div>`}
function awStale(m){const ty=Object.fromEntries((m.awardTypes||[]).map(t=>[t.id,+t.pts||0]));const out=[];
  for(const cid of Object.keys(DB.clubs||{}))for(const w of Object.values(DB.clubs[cid].awards||{}))if(w&&w.tipo in ty&&(+w.pts||0)!==ty[w.tipo])out.push([cid,w,ty[w.tipo]]);return out}
/* ---------- DEFINIÇÕES GERAIS ---------- */
function metaList(m,key,fields,label,drag){return `${(m[key]||[]).map((r,i)=>`<div class="hrow" ${drag?`data-drow="${key}" data-idx="${i}"`:''}>${drag?'<span class="grip" aria-label="Arrastar">≡</span>':''}${fields.map(([f,l,t,w])=>t==='sel'?`<label class="mini" style="flex:0 0 ${w}">${l}<select data-c="mRow" data-key="${key}" data-i="${i}" data-f="${f}"><option value="max" ${r[f]==='max'?'selected':''}>maior</option><option value="min" ${r[f]==='min'?'selected':''}>menor</option></select></label>`:`<label class="mini" style="${w?'flex:0 0 '+w:''}">${l}<input ${t?`type="${t}"`:''} step="any" value="${esc(r[f]??'')}" data-c="mRow" data-key="${key}" data-i="${i}" data-f="${f}"></label>`).join('')}<button class="x" data-a="mRm" data-key="${key}" data-i="${i}">×</button></div>`).join('')}<button class="btn sm ghost" data-a="mAdd" data-key="${key}">+ ${label}</button>`;}
const TEST_FIELDS=[['nome','Nome'],['un','Unid.','','55px'],['melhor','Melhor','sel','80px'],['tent','Tent.','number','50px'],['dec','Dec.','number','50px']];
function quotaValsBody(){const m=UI.draft.m;const Y=Object.keys(m.quotas||{}).sort();
  let h=`<div class="card"><p class="muted sm" style="margin-top:0">Valores por ano civil.</p><p class="muted sm">Infantil = até aos 9 anos. Reduzido = quem entra entre setembro e dezembro (só federação e associação).</p>
   ${Y.map(y=>`<div class="blk"><b>${y}</b>${L.QITEMS.map(([it,l])=>`<div class="hrow"><span style="flex:0 0 78px" class="sm">${l}</span>${(it==='seg'?[['inf','Infantil'],['norm','Normal']]:[['inf','Infantil'],['norm','Normal'],['redInf','Red. inf.'],['redNorm','Red. norm.']]).map(([f,fl])=>`<label class="mini">${fl}<input type="number" step="0.01" value="${m.quotas[y][it]?.[f]??0}" data-c="mQ" data-y="${y}" data-it="${it}" data-f="${f}"></label>`).join('')}</div>`).join('')}</div>`).join('')}
   <button class="btn sm ghost" data-a="mQAdd">+ Ano ${Y.length?+Y[Y.length-1]+1:today().slice(0,4)}</button></div>
`;return h}
V.geral=()=>V.quotas();
V.quotas=()=>headAct('Quotas FNKP e seguro','openQuotaVals','Valores')+CV.quotas();

V.mensagens=()=>{const m=setDraft().m;return back('Modelos de mensagem')+`<p class="muted sm">Textos usados quando envias mensagens aos atletas e encarregados (WhatsApp ou SMS).</p>
<div class="card"><p class="muted sm">Variáveis: {nome} {clube} {detalhe} {mens}</p>${[['pag','Confirmação de mensalidade'],['lemb','Lembrete de mensalidade'],['quota','Confirmação de quotas e taxas'],['parab','Parabéns']].map(([k,l])=>`<label>${l}</label><textarea data-c="mMsg" data-k="${k}">${esc(m.msgs?.[k]||'')}</textarea>`).join('')}</div>
   <button class="btn block" data-a="saveMeta">Guardar mensagens</button>`};
/* ---------- DADOS ---------- */
V.dados=()=>back('Dados e backup')+`<div class="card"><p class="sm">Os dados estão guardados na tua conta Firebase e sincronizados entre dispositivos. Um backup extra de vez em quando não faz mal.</p>
  <button class="btn block" data-a="exportAll">Exportar backup completo (.json)</button><button class="btn ghost block" data-a="importJSON">Importar backup (.json)</button>
  <div class="grid2"><button class="btn ghost block" data-a="csvAtt">Presenças CSV</button><button class="btn ghost block" data-a="csvPay">Mensalidades CSV</button></div>
  <p class="muted sm">A importação aceita backups desta app e também os da versão offline anterior (ficheiro cwk/karate-backup), que entram no clube atual.</p></div>`;

/* ---------- SHEET ---------- */
function openSheet(h){$('#sheetBody').innerHTML=h;$('#sheet').classList.remove('hidden');document.body.classList.add('noscroll')}
function closeSheet(){$('#sheet').classList.add('hidden');document.body.classList.remove('noscroll');UI.sheetLive=null;if(UI.sw.run){UI.sw.run=false}if(UI.draft&&(UI.draft.kind!=='set'||UI.draft.inSheet))UI.draft=null;render()}
const shH=t=>`<div class="sh-h"><h2 style="margin:0">${t}</h2><button class="x" data-a="close" aria-label="Fechar">×</button></div>`;

/* ---------- VOLTAR ---------- */
function goBack(){if(!$('#sheet').classList.contains('hidden')){closeSheet();return true}
  if(UI.club&&UI.tab==='mes'){UI.tab='aulas';UI.draft=null;render();window.scrollTo(0,0);return true}
  if(UI.club&&UI.tab==='aniv'){UI.tab='atletas';render();window.scrollTo(0,0);return true}
  if(UI.club&&SEC_SUB.includes(UI.tab)){UI.tab='secretaria';UI.draft=null;render();window.scrollTo(0,0);return true}
  if(UI.club&&MAIS_SUB.includes(UI.tab)){UI.tab='mais';UI.draft=null;render();window.scrollTo(0,0);return true}
  if(UI.club){UI.club=null;UI.draft=null;render();window.scrollTo(0,0);return true}return false}
try{history.pushState({ws:1},'')}catch(e){}
addEventListener('popstate',()=>{if(goBack()){try{history.pushState({ws:1},'')}catch(e){}}});

/* ---------- AÇÕES ---------- */
function sibsOf(id,k){const a=ctx().athletes[id];if(!a?.irmaos)return[a];const g=a.irmaos.trim().toLowerCase();
  return Object.values(ctx().athletes).filter(o=>o.id===id||((o.irmaos||'').trim().toLowerCase()===g&&L.enr(o,k))).sort((x,y)=>x.id===id?-1:y.id===id?1:nameOf(x).localeCompare(nameOf(y)))}
const first=a=>nameOf(a).split(' ')[0];
function buildMsg(tpl,groups,lead){const many=groups.length>1;const nItems=groups.reduce((s,g)=>s+g.items.length,0);
  const detalhe=many?L.sibPayDetail(groups.map(g=>({nome:first(g.a),items:g.items}))):L.payDetail(groups[0].items);const nome=many?L.joinPt(groups.map(g=>first(g.a))):nameOf(lead);
  let t=L.fill(tpl,{nome,clube:CD().nome,detalhe,mens:nItems>1?'das mensalidades':'da mensalidade'});if(many)t=t.replace('do(a) '+nome,'dos irmãos '+nome);return t}
function payItems(id,m){const cd=CD(),k=K(),cx=ctx();const p=cx.payments[m]?.[id];const ms=(cd.epocas[k].meses||[]).filter(mm=>{const q=cx.payments[mm]?.[id];return q?.s==='P'&&(mm===m||(p?.d&&q.d===p.d))});
  return ms.map(mm=>({m:mm,f:L.freqAt(L.enr(cx.athletes[id],k),mm),v:+cx.payments[mm][id].v}))}
function msgVars(id,items,detailFn){return{nome:N(id),clube:CD().nome,detalhe:detailFn(items),mens:items.length>1?'das mensalidades':'da mensalidade'}}
function quotaGen(Y){const cx=ctx(),k=(CD().epocas[String(+Y-1)]?String(+Y-1):K());const as=Object.values(cx.athletes).filter(a=>L.enr(a,k)&&!L.enr(a,k).ate);let n=0;
  for(const a of as)for(const[it]of L.QITEMS){const id=`q_${Y}_${it}_${a.id}`;if(!cx.fees[id]){put('fees',id,{id,ano:Y,item:it,ath:a.id,red:false,estado:'falta'});n++}}toast(n?`${n} quotas de ${Y} criadas`:'Já estavam todas criadas')}
const A={
  tAdd:()=>{const i=$('#tNew');const txt=(i?.value||'').trim();if(!txt){i?.focus();return}const{todo}=tasksOf(UI.club);const ord=todo.length?Math.max(...todo.map(t=>t.ord??0))+1:0;tPut({id:uid(),txt,ord,done:false,criada:today()});render();setTimeout(()=>$('#tNew')?.focus(),0)},
  tDone:d=>{const t=CL().tasks?.[d.id];if(t){tPut({...t,done:true,doneAt:today()});render()}},
  tUndo:(d,el,e)=>{e.preventDefault();const t=CL().tasks?.[d.id];if(t){const{todo}=tasksOf(UI.club);tPut({...t,done:false,doneAt:null,ord:todo.length?Math.max(...todo.map(x=>x.ord??0))+1:0});render()}},
  tClear:(d,el,e)=>{e.preventDefault();e.stopPropagation();const{done}=tasksOf(UI.club);if(!done.length||!confirm(`Apagar ${done.length} tarefa(s) concluída(s)?`))return;done.forEach(t=>del('tasks',t.id));render()},
  tEdit:d=>tEditSheet(d.id),
  tSave:d=>{const t=CL().tasks?.[d.id];const txt=($('#tTxt')?.value||'').trim();if(t&&txt)tPut({...t,txt,notas:($('#tNotas')?.value||'').trim(),data:$('#tData')?.value||''});closeSheet()},
  tDt:d=>{const i=$('#tData');if(i)i.value=d.v},
  tDel:d=>{const t=copy(CL().tasks?.[d.id]||null);if(!t)return;const cid=UI.club;del('tasks',t.id);closeSheet();showUndo('Tarefa apagada',()=>{api().put(cid,'tasks',t.id,t)})},
  undo:()=>{const f=UNDO;UNDO=null;$('#undo')?.classList.remove('show');if(f){f();render()}},
  login:async()=>{try{await api().login()}catch(e){alert('Não foi possível entrar: '+(e.code||e.message))}},
  logout:(d,el,e)=>{e.preventDefault();if(confirm('Sair da conta?'))api().logout()},
  clrErr:()=>{DB.error='';render()},
  tab:d=>{UI.tab=d.t;UI.draft=null;if(d.t==='aulas')UI.aul.scroll=true;closeSheet();window.scrollTo(0,0)},
  close:()=>closeSheet(),
  sheetBg:(d,el,e)=>{if(e.target.id==='sheet')closeSheet()},
  seedAll:async(d,el)=>{el.disabled=true;el.textContent='A criar…';const S=seedClubs();const ops=[{meta:true,data:seedMeta()}];
    for(const cid in S){const c=S[cid];ops.push({cid,data:c.doc});for(const col of ['athletes','sessions','payments'])for(const id in (c[col]||{}))ops.push({cid,col,id,data:c[col][id]})}
    try{await api().bulk(ops);UI.club='cart';pref('club','cart');UI.tab='dados';toast('Clubes criados — agora importa o ficheiro cart-2025-26.json')}catch(e){alert('Erro: '+e.message);el.disabled=false}},
  newClub:()=>{const n=prompt('Nome do clube');if(!n||!n.trim())return;const id='c'+uid();const k=L.seasonOf(today());const pre=n.trim().slice(0,1).toUpperCase();
    if(!DB.meta)api().putMeta(seedMeta());
    api().put(id,null,null,{id,nome:n.trim(),modelo:'gestao',turmas:[{id:'C',nome:'Crianças',pre:pre+'C'},{id:'A',nome:'Adultos',pre:pre+'A'}],horarios:[{desde:`${k}-09-01`,slots:[]}],
      epocas:{[k]:{inicio:`${k}-09-01`,fim:`${+k+1}-07-31`,meses:L.seasonMonthsAll(k).slice(0,11),poupInicial:0}},cfg:{valores:[{desde:`${k}-09`,1:20,2:28}],pctEspaco:[{desde:`${k}-09`,v:0}],poupMensal:[{desde:`${k}-09`,v:0}],poupShare:50,entNome:'Espaço',poupNome:'Poupança',descontos:[],descMax:10,pesoJ:0.2,valorAluno:0,valorAula:0,modeloPag:'aluno'},icsExp:[]});
    UI.club=id;pref('club',id);UI.tab='config';UI.draft=null;toast('Clube criado — define horários e contas')},
  goContas:d=>{UI.tab='contas';UI.con.v=d.v;closeSheet()},
  goInscrever:()=>{UI.tab='atletas';UI.ath.f='out';closeSheet()},
  goDeve:()=>{UI.tab='atletas';UI.ath.f='deve';UI.ath.q='';closeSheet();window.scrollTo(0,0)},
  goPremios:d=>{UI.tab='premios';UI.pre.t=d.t;closeSheet()},
  pickClub:d=>{UI.club=d.id;pref('club',d.id);UI.tab='aulas';UI.aul={m:null,t:'',scroll:true};UI.con.m=null;UI.draft=null;_ctx=null;render();window.scrollTo(0,0)},
  toPicker:()=>goBack(),
  goMes:()=>{UI.tab='mes';UI.aul.m=null;UI.aul.scroll=true;closeSheet()},
  addMenu:()=>{UI.sheetLive=null;renderAdd()},
  addPick:d=>{if(d.v==='repo')repoDraft(null,false);else if(d.v==='extra')repoDraft(null,true);else{evDraft(null);if(UI.tab==='mes'&&UI.aul.m&&today().slice(0,7)!==UI.aul.m){UI.draft.ev.data=UI.aul.m+'-01';renderEv()}}},
  showAlerts:()=>{UI.sheetLive=renderAlerts;renderAlerts()},
  alterSess:(d,el,e)=>{e.stopPropagation();alterDraft(d.id)},
  openAlterOf:d=>alterDraft(d.id),
  alterRepoT:()=>{UI.draft.repo=!UI.draft.repo;renderAlter()},
  alterRepoS:d=>{UI.draft.repo=d.v==='1';renderAlter()},
  alterSave:()=>{const d=UI.draft;const s=getSessById(d.id);if(!s)return;
    if(s.estado!=='cancelada'){s.estado='cancelada';s.motivo=(d.motivo||'').trim();s.pres={};delete s.trocas;putSess(s)}
    if(d.repo){if(!d.rdata){toast('Falta a data da reposição');return}createRepo(s,d.rdata,d.rini,d.rfim);toast(`Cancelada · reposição a ${fmtD(d.rdata).slice(0,5)}`)}else toast('Aula cancelada');UI.draft=null;closeSheet()},
  alterUndo:()=>{const s=getSessById(UI.draft.id);if(!s)return;const r=L.reposedBy(CL().sessions,s.id);if(r&&!confirm('Esta aula já tem uma reposição marcada. Anular o cancelamento e apagar a reposição?'))return;
    if(r&&!Object.keys(r.pres||{}).length)del('sessions',r.id);else if(r)put('sessions',r.id,{...copy(r),repoe:[],tipo:'extra'});
    s.estado='prevista';s.motivo='';if(s.virtual===false&&!s.plano&&!s.nota)del('sessions',s.id);else putSess(s);UI.draft=null;closeSheet();toast('Cancelamento anulado')},
  alterTime:()=>{const d=UI.draft;const s=getSessById(d.id);if(!d.nini){toast('Falta a hora');return}putSess({...s,ini:d.nini,fim:d.nfim,hOrig:s.hOrig||{ini:s.ini||'',fim:s.fim||''}});UI.draft=null;closeSheet();toast('Hora alterada')},
  alterSem:()=>{const d=UI.draft;const s=getSessById(d.id);const mot=(d.smotivo||'').trim()||'Sem aula';
    for(const x of sessionsOn(s.data))if(x.tipo==='normal'&&x.estado!=='cancelada'&&x.estado!=='feriado'&&x.estado!=='dada'){const{virtual,...y}=x;putSess({...y,estado:'feriado',motivo:mot,semAula:true})}
    UI.draft=null;closeSheet();toast('Dia sem aula')},
  alterSemUndo:()=>{const d=UI.draft;const s=getSessById(d.id);for(const x of sessionsOn(s.data))if(x.semAula){const y={...x,estado:'prevista',motivo:''};delete y.semAula;delete y.virtual;putSess(y)}UI.draft=null;closeSheet()},
  alterFer:()=>{const d=UI.draft;const s=getSessById(d.id);if(!d.nini){toast('Falta a hora');return}putSess({...s,estado:'prevista',fer:s.motivo||'Feriado',motivo:'',ini:d.nini,fim:d.nfim,hOrig:s.hOrig||{ini:s.ini||'',fim:s.fim||''}});UI.draft=null;closeSheet();toast('Aula marcada no feriado')},
  alterFerUndo:()=>{const d=UI.draft;const s=getSessById(d.id);const n=Object.keys(s.pres||{}).length;if(n&&!confirm('Esta aula já tem presenças registadas. Voltar mesmo a feriado?'))return;const x={...s,estado:'feriado',motivo:s.fer};delete x.fer;if(x.hOrig){x.ini=x.hOrig.ini;x.fim=x.hOrig.fim;delete x.hOrig}putSess(x);UI.draft=null;closeSheet()},
  alterMove:()=>{const d=UI.draft;const s=getSessById(d.id);if(!d.ndata){toast('Falta a data');return}putSess({...s,data:d.ndata,ini:d.nini,fim:d.nfim});UI.draft=null;closeSheet();toast('Aula alterada')},
  sessDelAlt:()=>{if(!confirm('Apagar esta aula?'))return;del('sessions',UI.draft.id);UI.draft=null;closeSheet()},
  sessTr:d=>{UI.sess.tr=UI.sess.tr===d.id?null:d.id;UI.sess.aw=null;renderSess()},
  trocaSet:d=>{const s=getSess();const tg=getSessById(d.to);if(!tg)return;s.trocas={...(s.trocas||{}),[d.id]:tg.id};if(s.pres)delete s.pres[d.id];saveSess(s);
    tg.vem={...(tg.vem||{}),[d.id]:s.id};putSess(tg);UI.sess.tr=null;toast(`${N(d.id)} vem ${DOW[L.wdOf(tg.data)]} ${fmtD(tg.data).slice(0,5)}`)},
  trocaDel:d=>{const s=getSess();const to=s.trocas?.[d.id];if(!confirm('Anular a troca de dia de '+N(d.id)+'?'))return;delete s.trocas[d.id];saveSess(s);const tg=to&&getSessById(to);if(tg&&tg.vem){delete tg.vem[d.id];if(tg.pres)delete tg.pres[d.id];putSess(tg)}},
  athTab:d=>{UI.draft.tab=d.v;renderAth();$('#sheetBody').scrollTop=0},
  openPay:(d,el,e)=>{e.stopPropagation();athDraft(d.id,'pag')},
  payAll:d=>{const cd=CD(),k=K(),cx=ctx();const a=cx.athletes[d.id];const due=L.dueList(cd,cx,k,today().slice(0,7)).filter(x=>x.id===d.id);if(!due.length)return;
    if(!confirm(`Marcar ${due.length} mês(es) como pagos (${eur(due.reduce((s,x)=>s+x.v,0))})?`))return;for(const x of due){const pm=copy(cx.payments[x.m]||{});pm[d.id]={s:'P',v:x.v,d:today()};put('payments',x.m,pm)}
    if(a.lemb)put('athletes',a.id,{...copy(a),lemb:''});toast('Pagamentos registados')},
  remindA:d=>{UI.con.m=today().slice(0,7);A.remind(d);if(UI.draft?.kind==='ath'&&UI.draft.a.id===d.id)UI.draft.a.lemb=today()},
  evCycleA:d=>{const ev=copy(ctx().events[d.ev]);const x=ev.atl[d.id];x.estado=x.estado==='falta'?'cobrado':x.estado==='cobrado'?'entregue':'falta';if(x.estado==='cobrado'){x.v=+ev.valor||0;x.d=today()}put('events',ev.id,ev)},
  feeMsgA:d=>A.feeMsg({id:d.id,y:d.y}),
  simOpen:()=>simDraft(),simReset:()=>{const b=UI.draft.base;UI.draft={...copy(b),base:b};renderSim()},
  prizeGive:d=>{const cd=CD(),k=K();const tab=L.pointsTable(cd,ctx(),META(),k,d.t);const w=winners(tab,d.tu);if(!w.length)return;const isM=d.t.startsWith('M:');
    const pr=prompt(`Prémio entregue a ${w.map(x=>N(x.id)).join(', ')}:`,isM?'Destaque do mês':'Patch');if(pr==null)return;const c=copy(cd);c.entregas=c.entregas||{};const key=periodKey(k,d.t);c.entregas[key]={...(c.entregas[key]||{}),[d.tu]:{ath:w.map(x=>x.id),premio:pr.trim()||'Prémio',data:today()}};saveClub(c);toast('Entrega registada')},
  prizeUndo:d=>{if(!confirm('Anular o registo desta entrega?'))return;const c=copy(CD());const key=periodKey(K(),d.t);if(c.entregas?.[key]){delete c.entregas[key][d.tu];saveClub(c)}},
  newSeasonM:()=>{const c=copy(CD());const k=String(Math.max(...Object.keys(c.epocas).map(Number))+1);if(!confirm(`Criar a época ${seasonLabel(k)} em ${c.nome}? Fica com os mesmos meses de cobrança e horário, e com o saldo da poupança transitado.`))return;
    const prevK=String(+k-1);let poup=0;if(c.modelo==='gestao'&&c.epocas[prevK])poup=L.poupanca(c,ctx(),prevK).saldo;const pe=c.epocas[prevK];
    c.epocas[k]={inicio:`${k}-09-01`,fim:`${+k+1}-07-31`,meses:(pe?.meses||L.seasonMonthsAll(k).slice(0,11)).map(m=>pe?L.addMonths(m,12):m),poupInicial:poup};saveClub(c);UI.season[UI.club]=k;pref('season',UI.season);
    UI.tab='atletas';UI.ath.f='out';toast(`Época ${seasonLabel(k)} criada — inscreve quem continua`);render()},
  openSess:d=>openSess(d.id),
  sessEst:d=>{const s=getSess();if(s.estado===d.v)s.estado='prevista';else{s.estado=d.v;if(d.v==='cancelada')s.pres={};if(d.v==='dada'&&!s.plano)s.plano=L.suggestCode(CD(),CL().sessions,s)}
    if(s.estado==='prevista'&&!Object.keys(s.pres||{}).length&&!s.plano&&!s.nota&&s.tipo==='normal'){del('sessions',s.id);UI.sess.v={...s,virtual:true};renderSess();return}saveSess(s)},
  sessAw:d=>{UI.sess.aw=UI.sess.aw===d.id?null:d.id;renderSess()},
  sessAwAdd:d=>{const s=getSess();const t=(META().awardTypes||[]).find(x=>x.id===d.t);if(!t)return;const id='w'+uid();put('awards',id,{id,ath:d.id,tipo:t.id,nome:t.nome,pts:+t.pts||0,data:s.data,sess:s.id,nota:''});toast(`${N(d.id)}: ${t.nome} +${t.pts}`)},
  sessAwDel:d=>{del('awards',d.id)},
  sessSug:()=>{const s=getSess();s.plano=L.suggestCode(CD(),CL().sessions,s);if(s.estado!=='dada')s.estado='dada';saveSess(s)},
  mark:d=>{const s=getSess();s.pres=s.pres||{};if(s.pres[d.id]===d.s)delete s.pres[d.id];else s.pres[d.id]=d.s;if(Object.keys(s.pres).length&&s.estado!=='dada'){s.estado='dada'}if(s.estado==='dada'&&!s.plano)s.plano=L.suggestCode(CD(),CL().sessions,s);saveSess(s)},
  allP:()=>{const s=getSess();s.pres=s.pres||{};expectedList(s).forEach(a=>{if(!s.pres[a.id])s.pres[a.id]='P'});s.estado='dada';if(!s.plano)s.plano=L.suggestCode(CD(),CL().sessions,s);saveSess(s)},
  sessDel:()=>{if(!confirm('Apagar o registo desta aula (presenças, plano, estado)?'))return;const s=getSess();del('sessions',s.id);closeSheet()},
  newRepo:d=>repoDraft(d.from,false),newExtra:()=>repoDraft(null,true),
  repoT:d=>{UI.draft.turmas[d.t]=!UI.draft.turmas[d.t];renderRepo()},
  saveRepo:()=>{const d=UI.draft;if(!d.data){toast('Falta a data');return}const sel=Object.keys(d.turmas).filter(t=>d.turmas[t]);if(!sel.length){toast('Escolhe uma turma');return}
    let first=null;for(const t of sel){let id=`${d.data}_${t}_R`,i=2;while(CL().sessions[id])id=`${d.data}_${t}_R${i++}`;const rep=d.repoe[t];
      put('sessions',id,{id,data:d.data,turma:t,ini:d.ini,fim:d.fim,tipo:rep?'reposicao':'extra',estado:'prevista',repoe:rep?[rep]:[],pres:{},plano:'',nota:''});first=first||id}
    toast(sel.length>1?`${sel.length} aulas criadas`:'Aula criada');UI.draft=null;openSess(first)},
  aulT:d=>{UI.aul.t=d.t;render()},
  athF:d=>{UI.ath.f=d.f;if(d.f!=='deve')UI.ath.dt='';render()},
  athDT:d=>{UI.ath.dt=d.v;render()},
  newAth:()=>athDraft(null),
  editAth:(d,el,e)=>{if(e.target.closest('[data-a="quickEnr"]'))return;athDraft(d.id)},
  quickEnr:(d,el,e)=>{e.stopPropagation();const k=K();const a=copy(ctx().athletes[d.id]);const prev=Object.keys(a.insc||{}).filter(s=>s<k).sort().map(s=>a.insc[s]).pop();a.insc=a.insc||{};a.insc[k]=newEnr(prev,k);put('athletes',a.id,a);toast(nameOf(a)+' inscrito em '+seasonLabel(k))},
  afCanal:d=>{UI.draft.a.canal=d.v;renderAth()},afTog:d=>{UI.draft.a[d.k]=!UI.draft.a[d.k];renderAth()},
  contact:()=>{const a=UI.draft.a;sendMsg(a,'')},
  togEnr:()=>{const k=K(),a=UI.draft.a;if(a.insc[k]){if(!confirm('Tirar a inscrição desta época?'))return;delete a.insc[k]}else{const prev=Object.keys(a.insc).filter(s=>s<k).sort().map(s=>a.insc[s]).pop();a.insc[k]=newEnr(prev,k)}renderAth()},
  eTurma:d=>{UI.draft.a.insc[K()].turma=d.t;renderAth()},
  eDia:d=>{const e=UI.draft.a.insc[K()],w=+d.w;e.dias=(e.dias||[]).includes(w)?e.dias.filter(x=>x!==w):[...(e.dias||[]),w].sort();if(UI.draft.isNew&&e.freq?.length===1)e.freq[0].n=Math.max(1,e.dias.length);renderAth()},
  eIsento:()=>{const e=UI.draft.a.insc[K()];e.isento=!e.isento;renderAth()},
  addFreq:()=>{const e=UI.draft.a.insc[K()];const n=+$('#nfN').value,m=$('#nfM').value;if(!m)return;e.freq=(e.freq||[]).filter(f=>f.desde!==m);e.freq.push({desde:m,n});renderAth()},
  rmFreq:d=>{const e=UI.draft.a.insc[K()];e.freq=e.freq.filter(f=>f.desde!==d.d);renderAth()},
  addMan:()=>{const e=UI.draft.a.insc[K()];const m=$('#vmM').value,v=$('#vmV').value,n=$('#vmN').value;if(!m)return;e.manual=(e.manual||[]).filter(x=>x.desde!==m);e.manual.push({desde:m,v:v===''?'':+v,nota:n});renderAth()},
  rmMan:d=>{const e=UI.draft.a.insc[K()];e.manual=e.manual.filter(x=>x.desde!==d.d);renderAth()},
  saveAth:()=>{const{a,isNew}=UI.draft;if(!a.nome.trim()){toast('Falta o nome');return}a.nome=a.nome.trim().toUpperCase();
    if(isNew){a.id=a.fnkp?'a'+a.fnkp.trim():'n'+uid();if(ctx().athletes[a.id]){alert('Já existe um atleta com este nº FNKP.');return}}
    put('athletes',a.id,a);const k=K();const t=today();
    if(isNew&&a.insc[k]&&+t.slice(5,7)>=9){const Y=t.slice(0,4);for(const[it]of L.QITEMS){const id=`q_${Y}_${it}_${a.id}`;put('fees',id,{id,ano:Y,item:it,ath:a.id,red:it!=='seg',estado:'falta'})}toast(`Guardado · quotas ${Y} (reduzidas) criadas`)}else toast('Guardado');
    UI.draft=null;closeSheet()},
  delAth:()=>{const id=UI.draft.a.id;if(!confirm('Apagar '+N(id)+' e todo o histórico? Para quem só não treina este ano, basta tirar a inscrição.'))return;
    del('athletes',id);const cx=ctx();for(const s of Object.values(cx.sessions))if(s.pres?.[id]){const c=copy(s);delete c.pres[id];put('sessions',c.id,c)}
    for(const m in cx.payments)if(cx.payments[m][id]){const c=copy(cx.payments[m]);delete c[id];put('payments',m,c)}for(const f of Object.values(cx.fees))if(f.ath===id)del('fees',f.id);UI.draft=null;closeSheet()},
  importList:()=>importSheet(),
  impTurma:d=>{UI.draft.turma=d.t;renderImp()},
  doImport:()=>{const rows=L.parseAthleteList(UI.draft.text);if(!rows.length){toast('Nada reconhecido');return}const k=K(),cx=ctx();let n=0,skip=0;
    for(const r of rows){const id=r.fnkp?'a'+r.fnkp:'n'+uid();if(cx.athletes[id]){skip++;continue}const a={id,fnkp:r.fnkp,nome:r.nome,nasc:r.nasc,curto:'',enc:'',tel:'',canal:'wa',notas:'',grau:'',irmaos:'',irmaoOutra:false,trazidoPor:'',insc:{}};
      const e=newEnr(null,k);e.turma=UI.draft.turma;const h=L.hist(CD().horarios,today());e.dias=[...new Set((h?.slots||[]).filter(s=>s.t===e.turma).map(s=>+s.wd))];e.freq[0].n=Math.min(2,e.dias.length||1);a.insc[k]=e;put('athletes',id,a);n++}
    toast(`${n} atletas importados${skip?` · ${skip} já existiam`:''}`);UI.draft=null;closeSheet()},
  conV:d=>{UI.con.v=d.v;render()},
  payCycle:d=>{const cd=CD(),k=K(),cx=ctx();const a=cx.athletes[d.id];const s=L.monthStatus(cd,a,cx,k,d.m);const pm=copy(cx.payments[d.m]||{});
    if(!s||['falta','semPres','isentoFixo'].includes(s.st)){pm[d.id]={s:'P',v:L.monthValue(cd,a,cx,k,d.m).v,d:today()};if(a.lemb&&!L.dueList(cd,{...cx,payments:{...cx.payments,[d.m]:pm}},k,d.m).some(x=>x.id===a.id))put('athletes',a.id,{...copy(a),lemb:''})}else if(s.st==='pago')pm[d.id]={s:'I'};else delete pm[d.id];put('payments',d.m,pm)},
  payVal:d=>{const pm=copy(ctx().payments[d.m]||{});const p=pm[d.id];if(!p||p.s!=='P')return;const v=prompt('Valor pago (€)',p.v);if(v==null)return;const n=parseFloat(String(v).replace(',','.'));if(isNaN(n))return;p.v=n;put('payments',d.m,pm)},
  payMsg:d=>{const k=K(),cx=ctx();const p=cx.payments[d.m]?.[d.id];if(!p)return;
    const sibs=sibsOf(d.id,k).filter(s=>{const q=cx.payments[d.m]?.[s.id];return s.id===d.id||(q?.s==='P'&&(!p.d||q.d===p.d))});
    const groups=sibs.map(a=>({a,items:[{m:d.m,f:L.freqAt(L.enr(a,k),d.m),v:+cx.payments[d.m][a.id].v}]}));sendMsg(cx.athletes[d.id],buildMsg(META().msgs?.pag,groups,cx.athletes[d.id]));
    const byM={};groups.forEach(g=>g.items.forEach(x=>{(byM[x.m]=byM[x.m]||copy(cx.payments[x.m]||{}));if(byM[x.m][g.a.id])byM[x.m][g.a.id].msg=today()}));for(const m in byM)put('payments',m,byM[m])},
  remind:d=>{const k=K(),cx=ctx();const due=L.dueList(CD(),cx,k,UI.con.m);const groups=sibsOf(d.id,k).map(a=>({a,items:due.filter(x=>x.id===a.id).map(x=>({m:x.m,f:x.f,v:x.v}))})).filter(g=>g.items.length);
    if(!groups.length)return;sendMsg(cx.athletes[d.id],buildMsg(META().msgs?.lemb,groups,cx.athletes[d.id]));groups.forEach(g=>put('athletes',g.a.id,{...copy(g.a),lemb:today()}))},
  newMov:()=>movDraft(null),editMov:d=>movDraft(d.id),movT:d=>{UI.draft.x.tipo=d.v;renderMov()},
  saveMov:()=>{const x=UI.draft.x;if(!x.v||isNaN(+x.v)){toast('Falta o valor');return}x.v=+x.v;if(!x.id)x.id='m'+uid();put('ledger',x.id,x);UI.draft=null;closeSheet()},
  delMov:()=>{if(!confirm('Apagar este movimento?'))return;del('ledger',UI.draft.x.id);UI.draft=null;closeSheet()},
  modPag:d=>{const c=copy(CD());c.cfg.modeloPag=d.v;saveClub(c)},
  recReg:d=>{const r=ctx().receitas[d.m];const prev=L.profMonth(CD(),ctx(),K(),d.m).prev;const v=prompt(`Valor recebido do ginásio em ${mLabel(d.m)} (€)`,r?r.valor:prev);if(v==null)return;if(v===''){del('receitas',d.m);return}
    const n=parseFloat(String(v).replace(',','.'));if(isNaN(n))return;const nota=n!==prev?(prompt('Nota (opcional), ex.: quem não contou',r?.nota||'')||''):'';put('receitas',d.m,{valor:n,data:today(),nota})},
  qv:d=>{UI.con.qv=d.v;render()},
  genQuotas:d=>quotaGen(d.y),
  feeCycle:d=>{const f=copy(ctx().fees[d.id]);const a=ctx().athletes[f.ath];if(f.estado==='falta'&&!a?.nasc&&!confirm(`${nameOf(a)} não tem data de nascimento: a quota é calculada como para maiores de 9 anos. Continuar?`))return;if(f.estado==='falta'){f.estado='cobrado';f.v=L.quotaValue(META(),f.ano,f.item,f.red,a?.nasc,today());f.dCob=today()}else if(f.estado==='cobrado'){f.estado='entregue';f.dEnt=today()}else{f.estado='falta';delete f.v;delete f.dCob;delete f.dEnt}put('fees',f.id,f)},
  feeMsg:d=>{const fs=Object.values(ctx().fees).filter(f=>f.ath===d.id&&f.ano===d.y&&f.estado!=='falta').sort((p,q)=>L.QITEMS.findIndex(z=>z[0]===p.item)-L.QITEMS.findIndex(z=>z[0]===q.item));
    if(!fs.length){toast(`Ainda nenhuma quota de ${d.y} está paga. Toca primeiro em cada uma para a marcar.`);return}const items=fs.map(f=>({label:`${f.item==='seg'?'seguro':'quota da '+L.QITEMS.find(q=>q[0]===f.item)[1]} ${f.ano}`,v:f.v}));
    if(!ctx().athletes[d.id]?.nasc&&!confirm(`${N(d.id)} não tem data de nascimento: as quotas são calculadas como para maiores de 9 anos. Enviar mesmo assim?`))return;
    sendMsg(ctx().athletes[d.id],L.fill(META().msgs?.quota,{nome:N(d.id),clube:CD().nome,detalhe:L.feeDetail(items)}));fs.forEach(f=>put('fees',f.id,{...copy(f),msg:today()}))},
  deliverAll:d=>{const fs=Object.values(ctx().fees).filter(f=>f.ano===d.y&&f.estado==='cobrado');if(!fs.length){toast('Nada cobrado por entregar');return}if(!confirm(`Marcar ${fs.length} quotas cobradas como entregues?`))return;fs.forEach(f=>put('fees',f.id,{...f,estado:'entregue',dEnt:today()}))},
  newEv:()=>evDraft(null),editEv:d=>evDraft(d.id),
  newEvA:()=>{evDraft(null);const m=UI.aul.m;if(m&&today().slice(0,7)!==m){UI.draft.ev.data=m+'-01';renderEv()}},
  evAlso:d=>{UI.draft.also=UI.draft.also||{};UI.draft.also[d.id]=!UI.draft.also[d.id];renderEv()},
  planMes:()=>planDraft(),
  cartRep:()=>printEntReport(UI.con.m||curMonth(K())),
  entRep:d=>printProfReport(d.m),
  doPlan:()=>{const d=UI.draft;const M=copy(META());M.frases=M.frases||{};M.frases[d.m]={texto:d.texto.trim(),autor:d.autor.trim()};api().putMeta(M);printMonth(d.m,M.frases[d.m])},
  evAth:d=>{UI.draft.partOpen=true;const ev=UI.draft.ev;if(ev.atl[d.id])delete ev.atl[d.id];else ev.atl[d.id]={estado:'falta'};renderEv()},
  evCycle:d=>{const x=UI.draft.ev.atl[d.id];x.estado=x.estado==='falta'?'cobrado':x.estado==='cobrado'?'entregue':'falta';if(x.estado==='cobrado'){x.v=+UI.draft.ev.valor||0;x.d=today()}renderEv()},
  saveEv:()=>{const ev=UI.draft.ev;if(!ev.nome.trim()){toast('Falta o nome');return}ev.valor=+ev.valor||0;ev.pontos=+ev.pontos||0;if(!ev.id)ev.id='e'+uid();put('events',ev.id,ev);
    if(ev.assoc)for(const c of Object.values(DB.clubs)){if(!c.doc||c.doc.id===UI.club)continue;const ex=c.events?.[ev.id];api().put(c.doc.id,'events',ev.id,{...copy(ev),atl:ex?.atl||{}})}
    if(ev.tipo==='exame')for(const id in ev.atl){const g=ev.atl[id].grau;const a=ctx().athletes[id];if(g&&a&&a.grau!==g)put('athletes',id,{...copy(a),grau:g})}UI.draft=null;closeSheet()},
  delEv:()=>{const ev=UI.draft.ev;if(!confirm(ev.assoc?'Apagar este evento da associação em todos os clubes?':'Apagar este evento?'))return;del('events',ev.id);
    if(ev.assoc)for(const c of Object.values(DB.clubs))if(c.doc&&c.doc.id!==UI.club&&c.events?.[ev.id])api().del(c.doc.id,'events',ev.id);UI.draft=null;closeSheet()},
  evAssoc:()=>{UI.draft.ev.assoc=!UI.draft.ev.assoc;renderEv()},
  parab:d=>{const a=ctx().athletes[d.id];sendMsg(a,L.fill(META().msgs?.parab,{nome:nameOf(a),clube:CD().nome}))},
  ics:d=>{const cd=CD(),k=K();const as=athsIn(k,'',curMonth(k)).filter(a=>a.nasc);const exp=new Set(cd.icsExp||[]);const list=(d.v==='new'?as.filter(a=>!exp.has(a.id)):as).map(a=>({id:a.id,nome:nameOf(a),nasc:a.nasc,clube:cd.nome}));
    if(!list.length){toast('Nada para exportar');return}dl(`aniversarios-${cd.id}${d.v==='new'?'-novos':''}.ics`,L.icsBirthdays(list),'text/calendar');const c=copy(cd);c.icsExp=[...new Set([...(c.icsExp||[]),...list.map(x=>x.id)])];saveClub(c)},
  preT:d=>{UI.pre.t=d.t;render()},
  newAward:()=>awardDraft(),awT:d=>{const t=META().awardTypes.find(x=>x.id===d.id);UI.draft.tipo=t.id;UI.draft.pts=t.pts;renderAward()},awTurma:d=>{UI.draft.turma=d.t;renderAward()},awAth:d=>{UI.draft.sel[d.id]=!UI.draft.sel[d.id];renderAward()},
  saveAward:()=>{const d=UI.draft;const ids=Object.keys(d.sel).filter(x=>d.sel[x]);if(!ids.length){toast('Escolhe atletas');return}const t=META().awardTypes.find(x=>x.id===d.tipo)||{nome:'Prémio'};
    for(const ath of ids){const id='w'+uid();put('awards',id,{id,ath,tipo:d.tipo,nome:t.nome,pts:+d.pts||0,data:d.data,nota:d.nota})}toast(`+${d.pts} pts a ${ids.length} atleta(s)`);UI.draft=null;closeSheet()},
  delAward:d=>{if(confirm('Remover estes pontos?'))del('awards',d.id)},
  newTest:()=>newTest(),openTest:d=>openTest(d.id),testCfg:()=>testCfg(),
  saveTCfg:()=>{const nm=copy(META());nm.tests=UI.draft.m.tests||[];api().putMeta(nm);UI.draft=null;toast('Bateria de testes guardada');closeSheet()},
  tsTurma:d=>{if(ctx().tests[UI.tst.id]?.fechada)return;const s=copy(ctx().tests[UI.tst.id]);s.turmas=s.turmas.includes(d.t)?s.turmas.filter(x=>x!==d.t):[...s.turmas,d.t];put('tests',s.id,s)},
  tsTeste:d=>{if(ctx().tests[UI.tst.id]?.fechada)return;const s=copy(ctx().tests[UI.tst.id]);s.testes=s.testes.includes(d.id)?s.testes.filter(x=>x!==d.id):[...s.testes,d.id];put('tests',s.id,s)},
  tsTab:d=>{UI.tst.test=d.id;UI.sw.run=false;renderTest()},
  swMode:d=>{UI.sw.mode=d.v;UI.sw.run=false;renderTest()},
  swInd:d=>{if(ctx().tests[UI.tst.id]?.fechada)return;const sw=UI.sw;if(sw.run&&sw.ath===d.id){const t=(performance.now()-sw.t0)/1000;sw.run=false;recordTime(d.id,t)}else{sw.run=true;sw.ath=d.id;sw.t0=performance.now();renderTest()}},
  swGo:()=>{if(ctx().tests[UI.tst.id]?.fechada)return;const sw=UI.sw;if(sw.run){sw.run=false}else{sw.run=true;sw.t0=performance.now()}renderTest()},
  swLap:d=>{if(ctx().tests[UI.tst.id]?.fechada)return;const sw=UI.sw;if(!sw.run){toast('Primeiro toca em Iniciar');return}recordTime(d.id,(performance.now()-sw.t0)/1000)},
  printTest:()=>printTest(),
  tsLock:d=>{const s=copy(ctx().tests[UI.tst.id]);if(d.v==='1'){s.fechada=today();toast('Sessão fechada')}else{if(!confirm('Reabrir a sessão para editar os resultados?'))return;delete s.fechada}put('tests',s.id,s)},
  delTest:()=>{if(ctx().tests[UI.tst.id]?.fechada)return;if(!confirm('Apagar esta sessão de testes?'))return;del('tests',UI.tst.id);closeSheet()},
  cfgModelo:d=>{UI.draft.c.modelo=d.v;render()},
  cfgAdd:d=>{const c=UI.draft.c.cfg;const m=today().slice(0,7);const def={valores:{desde:m,1:20,2:28},descontos:{tipo:'irmao',desde:m,v1:5,v2:5,meses:''},pctEspaco:{desde:m,v:40},poupMensal:{desde:m,v:20},pausas:{desde:today(),ate:today(),motivo:''}}[d.key];(c[d.key]=c[d.key]||[]).push(def);render();if(UI.draft?.inSheet)UI.sheetLive?.()},
  cfgRm:d=>{UI.draft.c.cfg[d.key].splice(+d.i,1);render();if(UI.draft?.inSheet)UI.sheetLive?.()},
  hoAdd:()=>{const c=UI.draft.c;const last=c.horarios[c.horarios.length-1];c.horarios.push({desde:today(),slots:copy(last?.slots||[])});render()},
  hoRm:d=>{UI.draft.c.horarios.splice(+d.hi,1);render()},
  hoSAdd:d=>{UI.draft.c.horarios[+d.hi].slots.push({t:UI.draft.c.turmas[0].id,wd:1,ini:'18:00',fim:'19:00'});render()},
  hoSRm:d=>{UI.draft.c.horarios[+d.hi].slots.splice(+d.si,1);render()},
  epMes:d=>{const ep=UI.draft.c.epocas[K()];ep.meses=(ep.meses||[]).includes(d.m)?ep.meses.filter(x=>x!==d.m):[...(ep.meses||[]),d.m].sort();render()},
  newSeason:()=>{const c=UI.draft.c;const k=String(Math.max(...Object.keys(c.epocas).map(Number))+1);if(!confirm('Criar a época '+seasonLabel(k)+'?'))return;
    const prevK=String(+k-1);let poup=0;if(c.modelo==='gestao'&&c.epocas[prevK])poup=L.poupanca(c,ctx(),prevK).saldo;
    c.epocas[k]={inicio:`${k}-09-01`,fim:`${+k+1}-07-31`,meses:(c.epocas[prevK]?.meses||[]).map(m=>L.addMonths(m,12)),poupInicial:poup};saveClub(c);UI.season[UI.club]=k;pref('season',UI.season);UI.draft=null;toast('Época criada');render()},
  compFreq:d=>{UI.draft.c.cfg=UI.draft.c.cfg||{};UI.draft.c.cfg.compFreq=d.v==='1';UI.sheetLive?.()},
  awAula:d=>{const t=UI.draft.m.awardTypes[+d.i];t.aula=t.aula===false?true:false;UI.sheetLive?.()},
  openQuotaVals:()=>cfgSheet('Valores das quotas',quotaValsBody,'saveMetaS'),
  saveMetaS:()=>{api().putMeta(UI.draft.m);UI.draft=null;closeSheet();toast('Valores guardados');render()},
  saveCfgAll:()=>{api().putMeta(UI.draft.m);A.saveCfg()},
  hoEdit:d=>{setDraft();hoSheet(+d.hi,+d.si)},
  hoSet:d=>{const s=UI.draft.c.horarios[+d.hi].slots[+d.si];s[d.f]=d.f==='wd'?+d.v:d.v;UI.sheetLive?.()},
  hoNewSlot:d=>{const c=setDraft().c;const sl=c.horarios[+d.hi].slots;const last=sl[sl.length-1];sl.push({t:last?.t||c.turmas[0].id,wd:last?+last.wd:1,ini:last?.ini||'18:00',fim:last?.fim||'19:00'});hoSheet(+d.hi,sl.length-1)},
  hoDelSlot:d=>{if(!confirm('Apagar esta aula do horário?'))return;UI.draft.c.horarios[+d.hi].slots.splice(+d.si,1);A.saveCfg();closeSheet()},
  hoChange:()=>{setDraft();UI.draft.inSheet=true;UI.sheetLive=null;openSheet(shH('Mudar horário')+`<div class="card"><p class="muted sm" style="margin-top:0">Cria um horário novo, igual ao atual, que vale a partir da data escolhida. Depois ajustas as aulas. As aulas anteriores não mudam.</p><label>A partir de</label><input type="date" value="${today()}" data-i="dr" data-k="newDesde"></div><button class="btn block" data-a="hoChangeDo">Criar horário</button>`)},
  hoChangeDo:()=>{const d=setDraft();const c=d.c;const ds=d.newDesde||today();const cur=c.horarios.length?c.horarios[curHorIdx(c.horarios)]:null;if(c.horarios.some(h=>h.desde===ds)){toast('Já existe um horário com essa data');return}c.horarios.push({desde:ds,slots:copy(cur?.slots||[])});A.saveCfg();closeSheet()},
  hoRmV:d=>{if(!confirm('Apagar este horário?'))return;const c=setDraft().c;c.horarios.splice(+d.hi,1);A.saveCfg()},
  lotStep:d=>{const tid=d.si;const cd=copy(CD());const hs=cd.horarios||[];const cur=L.hist(CD().horarios,today())||CD().horarios[CD().horarios.length-1];const hi=CD().horarios.indexOf(cur);const ho=hs[hi];if(!ho)return;const sl=slotStats().filter(y=>y.s.t===tid);const curLot=turmaLot(sl)[tid]||0;const mx=Math.max(0,...sl.map(y=>y.n));const nv=curLot?Math.max(0,curLot+(+d.d)):Math.max(1,mx);for(const s of ho.slots)if(s.t===tid)s.lot=nv;saveClub(cd);render()},
  lotT:d=>{UI.lotT=d.v;render()},
  simStep:d=>{const l=UI.draft.tl;l[d.si]=Math.max(0,(+l[d.si]||0)+(+d.d));renderSim()},
  afSet:d=>{UI.draft.a[d.k]=UI.draft.a[d.k]===d.v?'':d.v;renderAth()},
  openPausas:()=>cfgSheet('Feriados e pausas',()=>`<div class="card">${pausasBody()}</div>`,'saveCfgS'),
  openValores:()=>cfgSheet(CD().modelo==='gestao'?'Mensalidades e divisão':'Remuneração',valoresBody,'saveCfgS'),
  openRegras:()=>cfgSheet('Regras dos pontos',regrasBody,'saveSetS'),
  saveCfgS:()=>{A.saveCfg();closeSheet()},
  saveSetS:()=>{api().putMeta(UI.draft.m);A.saveCfg();closeSheet()},
  awRecalc:()=>{const m=UI.draft.m,list=awStale(m);if(!list.length){toast('Os prémios já estão todos com estes valores');return}
    if(!confirm(`Atualizar ${list.length} prémio(s) já dados para os valores atuais?\nAs regras também ficam guardadas. Isto não se desfaz automaticamente.`))return;
    api().putMeta(m);A.saveCfg();list.forEach(([cid,w,p])=>api().put(cid,'awards',w.id,{...w,pts:p}));_ctx=null;closeSheet();toast(`${list.length} prémio(s) atualizados`)},
  saveCfg:()=>{const c=UI.draft.c;c.horarios.sort((a,b)=>a.desde<b.desde?-1:1);for(const r of (c.cfg.descontos||[]))if(r.meses==='')delete r.meses;saveClub(c);UI.draft=null;toast('Definições guardadas');render()},
  delClub:async()=>{const n=CD().nome;if(!confirm('Apagar o clube '+n+' com TODOS os atletas, aulas e contas?'))return;if(prompt('Escreve o nome do clube para confirmar')!==n)return;const id=UI.club;UI.club=null;UI.tab='hoje';UI.draft=null;await api().delClub(id);toast('Clube apagado')},
  mAdd:d=>{const m=UI.draft.m;const def={awardTypes:{id:'p'+uid(),nome:'',pts:5},assidTiers:{min:50,pts:1},tests:{id:'t'+uid(),nome:'',un:'',melhor:'max',tent:1,dec:0,prot:''}}[d.key];(m[d.key]=m[d.key]||[]).push(def);rrMeta()},
  mRm:d=>{if(!confirm('Remover?'))return;UI.draft.m[d.key].splice(+d.i,1);rrMeta()},
  mQAdd:()=>{const m=UI.draft.m;setTimeout(()=>UI.draft?.inSheet&&UI.sheetLive?.(),0);const ys=Object.keys(m.quotas||{}).sort();const y=ys.length?String(+ys[ys.length-1]+1):today().slice(0,4);const base=ys.length?copy(m.quotas[ys[ys.length-1]]):{fed:{},ass:{},seg:{}};(m.quotas=m.quotas||{})[y]=base;render()},
  saveMeta:()=>{api().putMeta(UI.draft.m);UI.draft=null;toast('Definições guardadas');render()},
  exportAll:()=>{const o={app:'wadosensei',v:1,date:today(),meta:DB.meta,clubs:{}};for(const cid in DB.clubs)o.clubs[cid]=DB.clubs[cid];dl(`wadosensei-backup-${today()}.json`,JSON.stringify(o),'application/json')},
  importJSON:()=>$('#importFile').click(),
  csvAtt:()=>{const cx=ctx();const rows=['data;turma;tipo;plano;fnkp;nome;estado'];Object.values(cx.sessions).sort((a,b)=>a.data<b.data?-1:1).forEach(s=>{for(const id in (s.pres||{})){const a=cx.athletes[id];rows.push([s.data,turma(s.turma).nome,s.tipo,s.plano||'',a?.fnkp||'',a?.nome||id,s.pres[id]].join(';'))}});dl(`${CD().id}-presencas.csv`,'﻿'+rows.join('\n'),'text/csv')},
  csvPay:()=>{const cx=ctx();const rows=['mes;fnkp;nome;estado;valor;data'];Object.keys(cx.payments).sort().forEach(m=>{for(const id in cx.payments[m]){const a=cx.athletes[id],p=cx.payments[m][id];rows.push([m,a?.fnkp||'',a?.nome||id,p.s==='P'?'PAGO':'ISENTO',p.v!=null?String(p.v).replace('.',','):'',p.d||''].join(';'))}});dl(`${CD().id}-mensalidades.csv`,'﻿'+rows.join('\n'),'text/csv')}
};
const I={simPct:t=>{UI.draft.pct=+t.value;const pv=$('#simPv');if(pv)pv.textContent=`Tu ${100-UI.draft.pct}% · ${CD().cfg?.entNome||'Cart'} ${UI.draft.pct}%`;const o=$('#simOut');if(o)o.innerHTML=simOut()},sim:t=>{UI.draft[t.dataset.k]=t.value===''?0:+t.value;const r=$('#simRes');if(r)r.innerHTML=simRes()},pl:t=>{UI.draft[t.dataset.k]=t.value},athQ:t=>{UI.ath.q=t.value;$('#athList').innerHTML=athList()},af:t=>{UI.draft.a[t.dataset.k]=t.value},dr:t=>{UI.draft[t.dataset.k]=t.value},
  impT:t=>{UI.draft.text=t.value;$('#impPrev').textContent=L.parseAthleteList(t.value).length+' atleta(s) reconhecido(s)'},
  evf:t=>{UI.draft.ev[t.dataset.k]=t.value},mv:t=>{UI.draft.x[t.dataset.k]=t.value},awf:t=>{UI.draft[t.dataset.k]=t.value}};
const C={
  club:t=>{if(t.value==='__new'){t.value=UI.club;A.newClub();return}UI.club=t.value;pref('club',t.value);UI.draft=null;UI.con.m=null;UI.aul.m=null;_ctx=null;render()},
  season:t=>{UI.season[UI.club]=t.value;pref('season',UI.season);UI.con.m=null;UI.aul.m=null;UI.draft=null;render()},
  aulM:t=>{UI.aul.m=t.value;render()},conM:t=>{UI.con.m=t.value;render()},qa:t=>{UI.con.qa=t.value;render()},
  af:t=>{UI.draft.a[t.dataset.k]=t.value;if(t.dataset.k==='nasc')renderAth()},
  ef:t=>{UI.draft.a.insc[K()][t.dataset.k]=t.value;renderAth()},
  repoS:t=>{UI.draft.repoe[t.dataset.t]=t.value},
  evf:t=>{UI.draft.ev[t.dataset.k]=t.value;renderEv()},evGrau:t=>{UI.draft.ev.atl[t.dataset.id].grau=t.value},
  sessF:t=>{const s=getSess();s[t.dataset.k]=t.value.trim();if(t.dataset.k==='plano'&&s.plano&&s.estado!=='dada'&&s.tipo==='normal')s.estado='dada';saveSess(s)},
  tsF:t=>{if(ctx().tests[UI.tst.id]?.fechada)return;const s=copy(ctx().tests[UI.tst.id]);s[t.dataset.k]=t.value;if(s.ate&&s.ate<s.data)s.ate=s.data;if(s.ate===s.data||!s.ate)delete s.ate;put('tests',s.id,s)},
  tsRes:t=>{if(ctx().tests[UI.tst.id]?.fechada)return;const s=copy(ctx().tests[UI.tst.id]);s.res=s.res||{};const r=(s.res[t.dataset.id]=s.res[t.dataset.id]||{});const arr=(r[UI.tst.test]=r[UI.tst.test]||[]);const v=t.value.replace(',','.');arr[+t.dataset.n]=v===''?'':+v;for(let i=0;i<arr.length;i++)if(arr[i]==null)arr[i]='';put('tests',s.id,s)},
  cfgTop:t=>{UI.draft.c[t.dataset.k]=t.value},cfgTurma:t=>{UI.draft.c.turmas[+t.dataset.i][t.dataset.f]=t.value},
  cfgCfg:t=>{const v=t.value;UI.draft.c.cfg[t.dataset.k]=['entNome','poupNome','titulo','local','municipal'].includes(t.dataset.k)?v:(v===''?'':+v)},
  cfgRow:t=>{const v=t.value;const f=t.dataset.f;UI.draft.c.cfg[t.dataset.key][+t.dataset.i][f]=['1','2','v','v1','v2','meses'].includes(f)?(v===''?'':+v):v},
  hoDesde:t=>{UI.draft.c.horarios[+t.dataset.hi].desde=t.value},hoS:t=>{const s=UI.draft.c.horarios[+t.dataset.hi].slots[+t.dataset.si];s[t.dataset.f]=t.dataset.f==='wd'?+t.value:t.dataset.f==='lot'?(t.value===''?'':+t.value):t.value},
  epF:t=>{const ep=UI.draft.c.epocas[K()];ep[t.dataset.k]=t.dataset.k==='poupInicial'?+t.value||0:t.value},
  mRow:t=>{const v=t.value,f=t.dataset.f;UI.draft.m[t.dataset.key][+t.dataset.i][f]=['nome','un','melhor','prot'].includes(f)?v:(v===''?'':+v)},
  mQ:t=>{const q=UI.draft.m.quotas[t.dataset.y];(q[t.dataset.it]=q[t.dataset.it]||{})[t.dataset.f]=+t.value||0},
  mTop:t=>{UI.draft.m[t.dataset.k]=t.value===''?10:+t.value},
  preM:t=>{UI.pre.t='M:'+t.value;render()},
  mGraus:t=>{UI.draft.m.graus=t.value.split('\n').map(s=>s.trim()).filter(Boolean)},mMsg:t=>{(UI.draft.m.msgs=UI.draft.m.msgs||{})[t.dataset.k]=t.value},
  importFile:t=>{const f=t.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{importBackup(JSON.parse(r.result))}catch(e){alert('Ficheiro inválido: '+e.message)}t.value=''};r.readAsText(f)}
};
async function importBackup(o){
  if(o.app==='wadosensei'){if(!confirm('Importar este backup? Os documentos com o mesmo identificador são substituídos.'))return;const ops=[];if(o.meta)ops.push({meta:true,data:o.meta});
    for(const cid in o.clubs){const c=o.clubs[cid];if(c.doc)ops.push({cid,data:c.doc});for(const col of ['athletes','sessions','payments','receitas','fees','events','ledger','awards','tests'])for(const id in (c[col]||{}))ops.push({cid,col,id,data:c[col][id]})}
    await api().bulk(ops);toast('Backup importado');return}
  // versão offline anterior (v1: um clube; v2: vários)
  const clubs=o.clubs?Object.values(o.clubs):o.athletes?[o]:null;if(!clubs)throw new Error('formato desconhecido');
  const src=clubs.find(c=>(c.nome||'').toLowerCase().includes(CD().nome.toLowerCase().split(' ')[0]))||clubs[0];
  if(!confirm(`Importar "${src.nome||'clube'}" da versão offline para ${CD().nome}?`))return;
  const tmap=n=>/adult/i.test(n)?'A':'C';const ops=[];const cid=UI.club;
  for(const id in src.athletes){const a=src.athletes[id];const insc={};for(const k in (src.seasons||{})){const e=src.seasons[k].enr?.[id];if(e)insc[k]={turma:tmap(e.turma),dias:e.dias||[],freq:[{desde:`${k}-09`,n:(e.dias||[]).length||1}],isento:!!e.isento,desde:e.desde||'',ate:e.ate||'',manual:[]}}
    const cur=ctx().athletes[id];ops.push({cid,col:'athletes',id,data:{...(cur||{}),id,fnkp:a.fnkp||'',nome:a.nome,nasc:a.nasc||'',curto:a.curto||'',enc:a.enc||'',tel:a.tel||'',canal:'wa',notas:a.notas||'',grau:a.grau||'',irmaos:a.irmaos||'',irmaoOutra:false,trazidoPor:'',insc:{...(cur?.insc||{}),...insc}}})}
  for(const key in (src.att||{})){const[d,tn]=key.split('|');const t=tmap(tn);const sid=`${d}_${t}`;const cur=ctx().sessions[sid];ops.push({cid,col:'sessions',id:sid,data:{...(cur||{id:sid,data:d,turma:t,ini:'',fim:'',tipo:'normal',plano:'',nota:''}),estado:'dada',pres:{...(cur?.pres||{}),...src.att[key]}}})}
  for(const m in (src.pay||{}))ops.push({cid,col:'payments',id:m,data:{...(ctx().payments[m]||{}),...src.pay[m]}});
  await api().bulk(ops);toast(`Importado: ${Object.keys(src.athletes).length} atletas`)}

// arrastar para reordenar (bateria de testes)
let DRG=null;
document.addEventListener('pointerdown',e=>{const g=e.target.closest('.grip');if(!g)return;const row=g.closest('[data-drow]');e.preventDefault();
  DRG={row,key:row.dataset.drow,from:+row.dataset.idx,rows:[...row.parentNode.querySelectorAll(`[data-drow="${row.dataset.drow}"]`)],y0:e.clientY,to:+row.dataset.idx};row.classList.add('drag');document.body.classList.add('nosel');g.setPointerCapture?.(e.pointerId)});
document.addEventListener('pointermove',e=>{if(!DRG)return;const dy=e.clientY-DRG.y0;DRG.row.style.transform=`translateY(${dy}px)`;
  let to=DRG.from;DRG.rows.forEach((r,i)=>{if(r===DRG.row)return;const b=r.getBoundingClientRect(),mid=b.top+b.height/2;if(i>DRG.from&&e.clientY>mid)to=Math.max(to,i);if(i<DRG.from&&e.clientY<mid)to=Math.min(to,i)});DRG.to=to;
  DRG.rows.forEach((r,i)=>r.classList.toggle('dropmark',i===to&&to!==DRG.from))});
const dragEnd=()=>{if(!DRG)return;const{key,from,to,row}=DRG;DRG=null;row.style.transform='';document.body.classList.remove('nosel');if(key==='tasks'){document.querySelectorAll('.dropmark').forEach(r=>r.classList.remove('dropmark'));if(from!==to){const arr=tasksOf(UI.club).todo;const[x]=arr.splice(from,1);arr.splice(to,0,x);arr.forEach((t,i)=>{if(t.ord!==i)tPut({...t,ord:i})})}render();return}
  if(from!==to&&UI.draft?.m?.[key]){const arr=UI.draft.m[key];const[x]=arr.splice(from,1);arr.splice(to,0,x)}rrMeta()};
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='tNew'){e.preventDefault();A.tAdd()}});
document.addEventListener('toggle',e=>{if(e.target.classList?.contains('tdone'))UI.tdOpen=e.target.open},true);
document.addEventListener('pointerup',dragEnd);document.addEventListener('pointercancel',dragEnd);
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const f=A[b.dataset.a];if(f){f(b.dataset,b,e)}});
document.addEventListener('input',e=>{const t=e.target,f=t.dataset&&I[t.dataset.i];if(f)f(t)});
document.addEventListener('change',e=>{const t=e.target,f=t.dataset&&C[t.dataset.c];if(f)f(t)});

