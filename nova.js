// Wado Sensei, versão nova. Usa os mesmos dados e as mesmas regras da app atual (logic.js e store.js são cópias iguais).
import * as L from './logic.js';
import {DB,init,api} from './store.js';

const FIREBASE={apiKey:"AIzaSyC6LSMa62K2QOfQNqyJaK4n9uU8_ZbcvUA",authDomain:"wadosensei.firebaseapp.com",projectId:"wadosensei",storageBucket:"wadosensei.firebasestorage.app",messagingSenderId:"613268049409",appId:"1:613268049409:web:cbb2bd7de5f88e1bbcba00"};
const DEMO=new URLSearchParams(location.search).has('demo');
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-4);
const copy=o=>JSON.parse(JSON.stringify(o));
const {today,nameOf,DOW,DOWL,eur}=L;
const pref=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('ws_'+k)||'null');localStorage.setItem('ws_'+k,JSON.stringify(v))}catch(e){return null}};
const guardado=(()=>{try{return JSON.parse(sessionStorage.getItem('ws_ui')||'null')}catch(e){return null}})();
const UI={club:guardado?.club||null,season:pref('season')||{},dia:null,falhou:false,sess:null,folha:null};

/* ---------- dados ---------- */
const CL=()=>DB.clubs[UI.club];
const CD=()=>CL().doc;
const META=()=>DB.meta||{};
function K(){const eps=Object.keys(CD().epocas||{}).sort();const k=UI.season[UI.club];if(k&&eps.includes(k))return k;const c=L.seasonOf(today());return eps.includes(c)?c:eps[eps.length-1]}
let _ctx=null;
const ctx=()=>_ctx||(_ctx=(c=>({athletes:c.athletes,sessions:c.sessions,payments:c.payments,receitas:c.receitas,fees:c.fees,events:c.events,ledger:c.ledger,awards:c.awards,tests:c.tests,mp:L.monthPres(c.sessions)}))(CL()));
const put=(col,id,d)=>{api().put(UI.club,col,id,d);_ctx=null};
const del=(col,id)=>{api().del(UI.club,col,id);_ctx=null};
const turma=id=>(CD().turmas||[]).find(t=>t.id===id)||{id,nome:id,pre:id};
const curMonth=k=>{const ms=CD().epocas?.[k]?.meses||[],t=today().slice(0,7);if(ms.includes(t))return t;const p=ms.filter(m=>m<=t);return p.length?p[p.length-1]:ms[0]||t};
const athsIn=(k,t,m)=>Object.values(ctx().athletes).filter(a=>{const e=L.enr(a,k);return e&&(!t||e.turma===t)&&(!m||L.activeIn(a,k,m))}).sort((a,b)=>nameOf(a).localeCompare(nameOf(b)));
const N=id=>nameOf(ctx().athletes[id]);
const sessionsOn=d=>L.sessionsBetween(CD(),CL().sessions,d,d);
function expectedList(s){const k=L.seasonOf(s.data),wd=L.wdOf(s.data),m=s.data.slice(0,7),out=s.trocas||{},inn=s.vem||{};
  const base=athsIn(k,s.turma,m).filter(a=>(L.enr(a,k).dias||[]).includes(wd)&&!out[a.id]);
  return[...base,...Object.keys(inn).map(id=>ctx().athletes[id]).filter(a=>a&&!base.includes(a))]}
const origOf=s=>s.hOrig||(()=>{const x=L.slotsOn(CD(),s.data).find(x=>x.t===s.turma);return x?{ini:x.ini||'',fim:x.fim||''}:null})();
const isAlt=s=>{if(s.tipo&&s.tipo!=='normal')return false;const o=origOf(s);return!!(o&&(o.ini!==(s.ini||'')||o.fim!==(s.fim||'')))};
function getSessById(id){const st=CL().sessions[id];if(st)return{...copy(st),id,virtual:false};const v=sessionsOn(id.split('_')[0]).find(s=>s.id===id);return v?copy(v):null}
function putSess(s){const d={...s};delete d.virtual;put('sessions',d.id,d)}

/* ---------- semanas de treino e código do plano ---------- */
const segunda=d=>L.addDays(d,-((L.wdOf(d)+6)%7));
// as semanas em que todas as aulas caem numa pausa (Natal, férias) não contam
function semanaDe(d){const cd=CD(),ini=segunda(cd.epocas?.[L.seasonOf(d)]?.inicio||`${L.seasonOf(d)}-09-01`),fim=segunda(d);let n=0;
  for(let w=ini;w<=fim;w=L.addDays(w,7)){let tem=0,pausa=0;for(let i=0;i<7;i++){const x=L.addDays(w,i),q=L.slotsOn(cd,x).length;tem+=q;if(q&&L.pausaIn(cd,x))pausa+=q}if(!(tem&&tem===pausa))n++}
  return Math.max(1,n)}
// o que fica gravado: igual à app atual, com a semana de treino
function codigo(s,prever){const k=L.seasonOf(s.data),antes=x=>x.data<s.data||(x.data===s.data&&(x.ini||'')<(s.ini||''));
  let n=Object.values(CL().sessions).filter(x=>x.id!==s.id&&x.turma===s.turma&&L.isGiven(x)&&L.seasonOf(x.data)===k&&antes(x)).length;
  if(prever&&s.data>today())n+=L.sessionsBetween(CD(),CL().sessions,today(),s.data).filter(x=>x.id!==s.id&&x.turma===s.turma&&x.estado==='prevista'&&antes(x)).length;
  return `${turma(s.turma).pre||s.turma}-S${L.pad(semanaDe(s.data))}A${L.pad(n+1)}`}

/* ---------- textos ---------- */
const dMes=d=>`${+d.slice(8)} ${L.mShort(d).toLowerCase()}`;
const dLongo=d=>`${DOWL[L.wdOf(d)]}, ${dMes(d)}`;
const dCurto=d=>`${DOW[L.wdOf(d)]} ${+d.slice(8)}`;
const quando=d=>{const n=L.dayDiff(today(),d);return n===0?'hoje':n===1?'amanhã':n<7?DOWL[L.wdOf(d)].toLowerCase():`${DOW[L.wdOf(d)]} ${dMes(d)}`};
const nomeClube=d=>/^cart\b/i.test(d.nome)?'CART Wado Karaté':/^flex ?gym$/i.test(d.nome)?'FlexGym':d.nome;
const temFoto=d=>/^cart\b/i.test(d.nome);
const ic=(p,t=20,w=2,x='')=>`<svg aria-hidden="true" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}>${p}</svg>`;
const I={sino:'<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9M10 20a2.2 2.2 0 0 0 4 0"/>',baixo:'<path d="M5 9l7 7 7-7"/>',dir:'<path d="M9 5l7 7-7 7"/>',mais:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',visto:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',troca:'<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>',estrela:'<path d="M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.800z"/>'};
const pontos=(n,tot)=>`<div class="pontos${tot>16?' muitos':''}" aria-hidden="true">${Array.from({length:tot},(_,i)=>`<i${i<n?' class="on"':''}></i>`).join('')}</div>`;

/* ---------- cintos ---------- */
const COR={branco:['#8E8E92','#FAFAFA'],amarelo:['#D69808','#FFD440'],laranja:['#CE4E06','#FF8830'],verde:['#1E7A3C','#4CC46E'],azul:['#1852BA','#4A92FF'],roxo:['#5A2EA6','#9A6BF0'],vermelho:['#A81E1E','#F0504A'],castanho:['#5C3216','#AC6A3C'],preto:['#060607','#26262A'],negro:['#060607','#26262A']};
function cinto(g){const t=String(g||'').toLowerCase();if(!t)return'';let c=Object.keys(COR).filter(x=>t.includes(x)).sort((a,b)=>t.indexOf(a)-t.indexOf(b));if(/\bdan\b/.test(t))c=['preto'];if(!c.length)return'';
  const bg=c.length>1?`linear-gradient(180deg,${COR[c[1]][1]} 25%,${COR[c[0]][1]} 80%)`:`linear-gradient(90deg,${COR[c[0]]})`;
  return `<i class="cinto" aria-hidden="true" style="background:${bg}${c[0]==='preto'?';box-shadow:inset 0 0 0 1px rgba(255,255,255,.3)':''}"></i>`}

/* ---------- alertas (as mesmas condições da app atual) ---------- */
const periodKey=(k,t)=>t==='E'?`${k}-E`:t.startsWith('M:')?t.slice(2):`${k}-${t}`;
const periodLabel=t=>t.startsWith('M:')?`Destaque de ${L.MESES[+t.slice(7,9)-1].toLowerCase()}`:`Prémio do ${L.TRIM.find(x=>x[0]===t)[1]}`;
function winners(tab,tu){const pc=x=>Math.round((x.pct??-1)*1000);const r=Object.values(tab).filter(x=>x.turma===tu).sort((a,b)=>b.tot-a.tot||pc(b)-pc(a));return !r.length||!(r[0].tot>0)?[]:r.filter(x=>x.tot===r[0].tot&&pc(x)===pc(r[0]))}
function prizesDue(){const cd=CD(),k=K(),t=today(),out=[],ent=cd.entregas||{},per=[],pm=L.addMonths(t.slice(0,7),-1);if(L.seasonOf(pm+'-15')===k&&(cd.epocas[k].meses||[]).includes(pm))per.push('M:'+pm);
  for(const x of L.TRIM){const r=L.trimRange(k,x[0]);if(r.to<t&&r.to>=L.addDays(t,-60))per.push(x[0])}
  for(const p of per){const tab=L.pointsTable(cd,ctx(),META(),k,p);for(const tu of cd.turmas){if(ent[periodKey(k,p)]?.[tu.id])continue;const w=winners(tab,tu.id);if(w.length)out.push({label:periodLabel(p),turma:tu.nome,nomes:w.map(x=>N(x.id)).join(', ')})}}return out}
function alertas(){const cd=CD(),k=K(),t=today(),cx=ctx(),al=[];if(!k)return al;const ins=athsIn(k,'',curMonth(k));const add=(b,s,ir)=>al.push({b,s,ir});
  const pend=L.pendingCancelled(CL().sessions);if(pend.length)add(`${pend.length} aula${pend.length>1?'s canceladas':' cancelada'} sem reposição`,pend.map(s=>`${turma(s.turma).nome}, ${dMes(s.data)}`).join('; '),'mes');
  const bd=L.upcomingBirthdays(ins,t,7);if(bd.length)add('Aniversários',bd.map(x=>`${nameOf(x.a)} faz ${x.age}, ${quando(x.d)}`).join('; '),'aniv');
  if(cd.modelo==='gestao'){const due=L.dueList(cd,cx,k,curMonth(k)),ids=[...new Set(due.map(x=>x.id))];if(ids.length)add(`Mensalidades em falta, ${eur(due.reduce((a,x)=>a+x.v,0))}`,ids.slice(0,6).map(N).join(', ')+(ids.length>6?` e mais ${ids.length-6}`:''),'atletas')}
  else{const pm=L.addMonths(t.slice(0,7),-1);if((cd.epocas?.[k]?.meses||[]).includes(pm)&&!cx.receitas[pm])add(`Pagamento de ${L.MESES[+pm.slice(5)-1].toLowerCase()} por registar`,`Previsto ${eur(L.profMonth(cd,cx,k,pm).prev)}`,'contas')}
  const ms=L.moneySummary(META(),cx,t);if(ms.falta||ms.mao)add('Quotas e taxas',`Por cobrar ${eur(ms.falta)}, por entregar ${eur(ms.mao)}`,'quotas');
  const Y=t.slice(0,4);if(+t.slice(5,7)<=3&&ins.length&&!Object.values(cx.fees).some(f=>f.ano===Y))add(`Quotas de ${Y} por gerar`,'Federação, associação e seguro dos inscritos','quotas');
  for(const p of prizesDue())add(`${p.label} por entregar`,`${p.turma}: ${p.nomes}`,'premios');
  const r=L.seasonRange(k),st=L.attStats(cd,cx,r.from,r.to,+cd.cfg?.pesoJ||.2),low=ins.filter(a=>{const h=(st[a.id]?.hist||[]).slice(-6);return h.length>=4&&h.filter(z=>z[1]!=='F').length/h.length<.5});
  if(low.length)add('Assiduidade baixa nas últimas aulas',low.map(nameOf).join(', '),'atletas');
  if(!ins.length)add(`Época ${L.seasonLabel(k)} sem atletas inscritos`,'Inscreve quem continua e junta os novos','atletas');return al}

/* ---------- navegação ---------- */
const guardaUI=tab=>{try{sessionStorage.setItem('ws_ui',JSON.stringify({club:UI.club,tab}))}catch(e){}};
// o que ainda não foi redesenhado abre na app atual, já no clube e no separador certos, com uma barra para voltar
function irAtual(tab,acao,id){if($('#atual'))return;if(tab)guardaUI(tab);const de=!!UI.folha;fechar(true);const x=document.createElement('section');x.id='atual';
  x.innerHTML=`<button data-a="voltaNova">${ic('<path d="M15 5l-7 7 7 7"/>',18)}Voltar à versão nova</button><iframe title="App atual" src="atual.html${DEMO?'?demo':''}"></iframe>`;
  document.body.append(x);$('#view').inert=true;document.body.style.overflow='hidden';try{de?history.replaceState({i:1},''):history.pushState({i:1},'')}catch(e){}x.querySelector('button').focus({preventScroll:true});if(acao)pede(x.querySelector('iframe'),acao,id,0)}
// abre logo o ecrã certo da app atual, assim que ela tiver os dados
function pede(f,acao,id,n){if(!f.isConnected||n>100)return;const d=f.contentDocument;if(!d?.querySelector('#tabs button')){setTimeout(()=>pede(f,acao,id,n+1),100);return}
  const b=d.createElement('button');b.hidden=true;b.dataset.a=acao;if(id)b.dataset.id=id;d.body.append(b);b.click();b.remove()}
function saiAtual(){const x=$('#atual');if(!x)return false;x.remove();$('#view').inert=false;document.body.style.overflow='';if(UI.club)guardaUI('aulas');if(DEMO){setTimeout(()=>location.reload(),150);return true}onData();return true}
let _t;function aviso(t){const el=$('#aviso');el.textContent=t;el.classList.add('on');clearTimeout(_t);_t=setTimeout(()=>el.classList.remove('on'),2200)}
function sendMsg(a,txt){const l=L.msgLink(a?.tel,a?.canal,txt);if(l){window.open(l,'_blank');return}
  if(navigator.clipboard)navigator.clipboard.writeText(txt).then(()=>aviso('Sem telemóvel na ficha: mensagem copiada'),()=>prompt('Copia a mensagem',txt));else prompt('Copia a mensagem',txt)}

/* ---------- ecrãs ---------- */
function render(){const v=$('#view');
  if(!DB.authReady){v.innerHTML='<div class="espera">A carregar…</div>';return}
  if(!DB.user){fechar(true);v.innerHTML=`<div class="entrada"><img class="foto" src="foto.jpg" alt=""><div class="veu"></div><div class="pe"><h1>Wado<br>Sensei</h1>${UI.falhou?'<p class="falhou" role="alert">Não foi possível entrar. Verifica a ligação à internet e tenta outra vez.</p>':''}<button class="cheio" data-a="login">Entrar com Google</button></div></div>`;return}
  if(!DB.metaLoaded||!DB.clubsLoaded){v.innerHTML=`<div class="espera">A carregar os dados…${DB.error?'<br>'+esc(DB.error):''}</div>`;return}
  const cs=Object.values(DB.clubs).filter(c=>c.doc);
  if(!cs.length){v.innerHTML='<div class="espera"><div>Ainda não há clubes nesta conta.<button class="cheio" data-a="atual">Criar na app atual</button></div></div>';return}
  if(!UI.club||!CL()?.doc){UI.club=null;fechar(true);v.innerHTML=vClubes(cs);return}
  if(!$('#atual'))guardaUI('aulas');v.innerHTML=vInicio();poe()}

function vClubes(cs){const era=UI.club;const h=cs.sort((a,b)=>a.doc.nome.localeCompare(b.doc.nome,'pt')).map(c=>{UI.club=c.doc.id;_ctx=null;const d=c.doc,t=today();
    const p=L.sessionsBetween(d,c.sessions,t,L.addDays(t,30)).find(s=>s.estado!=='feriado'&&s.estado!=='cancelada'),n=alertas().length,nm=nomeClube(d);
    return `<button class="clube" data-a="clube" data-id="${esc(d.id)}">${temFoto(d)?'<img src="foto.jpg" alt=""><span class="veu"></span>':''}${n?`<span class="bola">${n}<span class="so"> alertas</span></span>`:''}<span class="pe"><span class="nome">${nm.startsWith('CART ')?'CART<br>'+esc(nm.slice(5)):esc(nm)}</span>${p?`<span class="prox">Próxima aula, ${quando(p.data)}<b>${esc(p.ini)}</b></span>`:''}</span></button>`}).join('');
  UI.club=era;_ctx=null;return `<h1 class="so">Escolher clube</h1><div class="clubes">${h}</div>`}

// dias da roleta: três semanas para trás, dois meses para a frente
function dias(){const t=today(),a=L.addDays(t,-21),b=L.addDays(t,60),o={};
  for(const s of L.sessionsBetween(CD(),CL().sessions,a,b))if(s.estado!=='feriado')(o[s.data]||(o[s.data]={data:s.data,ss:[],ev:[]})).ss.push(s);
  for(const e of Object.values(ctx().events))if(e.data>=a&&e.data<=b)(o[e.data]||(o[e.data]={data:e.data,ss:[],ev:[]})).ev.push(e);
  return Object.values(o).sort((x,y)=>x.data<y.data?-1:1)}
let DIAS=[];
const idx=()=>{let i=DIAS.findIndex(d=>d.data===UI.dia);if(i<0)i=DIAS.findIndex(d=>d.data>=(UI.dia||today()));return i<0?DIAS.length-1:i};
function legenda(d){if(!d)return'';const r=d.ss.find(s=>s.tipo==='reposicao');if(r){const o=(r.repoe||[]).map(id=>CL().sessions[id]?.data||id.split('_')[0]).sort()[0];return 'Reposição'+(o?' de '+dMes(o):'')}
  if(d.ss.some(s=>s.tipo==='extra'))return'Aula extra';if(!d.ss.length)return'Evento';
  const sg=segunda(d.data),ds=[];for(let i=0;i<7;i++){const x=L.addDays(sg,i);if(L.slotsOn(CD(),x).length)ds.push(x)}const n=ds.indexOf(d.data)+1;return `Semana ${semanaDe(d.data)}${n?', D'+n:''}`}
function vAula(s,larga,claro){const t=turma(s.turma),fut=s.data>today();const f=s.fim?'até '+esc(s.fim):'';
  if(s.estado==='cancelada'){const r=L.reposedBy(CL().sessions,s.id);return `<div class="aula canc${larga}"><button class="cab" data-a="alterar" data-id="${esc(s.id)}" aria-label="Alterar a aula de ${esc(t.nome)}"><span class="l1"><b>${esc(t.nome)}</b><span>${f}</span></span><div class="num">${esc(s.ini)}</div></button><div class="nota">Cancelada${s.motivo?': '+esc(s.motivo):''}. ${r?'Reposta '+dCurto(r.data)+' '+L.mShort(r.data).toLowerCase()+'.':'Por repor.'}</div>${r?'':'<button class="ir" data-a="alterar" data-id="${esc(s.id)}">Repor</button>'}</div>`}
  const rep=s.tipo&&s.tipo!=='normal',P=Object.values(s.pres||{}).filter(v=>v==='P').length,ex=expectedList(s).length,tot=rep?P:Math.max(ex,P);
  const cta=P?`${P}${rep?'':' de '+tot} presente${(rep?P:tot)===1?'':'s'}`:fut?(rep?'Aberta a toda a turma':`${tot} esperado${tot===1?'':'s'}`):rep?'Por registar':`0 de ${tot} presentes`;
  return `<div class="aula${rep?' repo':isAlt(s)?' hora':''}${larga}"><button class="cab" data-a="alterar" data-id="${esc(s.id)}" aria-label="Alterar a aula de ${esc(t.nome)}"><span class="l1"><b>${esc(t.nome)}</b><span>${f}</span></span><div class="num">${esc(s.ini)}</div></button>${pontos(P,Math.max(1,tot))}<div class="conta">${cta}</div><div class="plano"><span>Plano</span><span>${esc(s.plano||codigo(s,true))}</span></div><div class="resp"></div><button class="ir${claro?' claro':''}" data-a="presencas" data-id="${esc(s.id)}">Presenças</button></div>`}
function vEvento(e){const l=[e.local,(e.horario||'').trim().split('\n')[0]].filter(Boolean).join(', ');return `<div class="aula larga evento"><div class="l1"><b>${esc(e.nome)}</b><span>Evento</span></div><div class="nota">${esc(l)}</div><button class="ir claro" data-a="evento" data-id="${esc(e.id)}">Inscrições</button></div>`}
function vInicio(){const cd=CD(),k=K();DIAS=dias();const al=alertas().length;const agora=today();
  const {todo,done}=tarefas();const hj=done.filter(t=>t.doneAt===agora);
  const bd=k?L.upcomingBirthdays(athsIn(k,'',curMonth(k)),agora,30)[0]:null;
  const sinc=!navigator.onLine?', sem rede':DB.pending?', a gravar':'';
  const tr=(t,f)=>`<button class="tarefa${f?' feita':''}" data-a="${f?'desfaz':'feita'}" data-id="${esc(t.id)}" role="checkbox" aria-checked="${!!f}"><span class="q">${f?ic(I.visto,12,3.5):''}</span><span class="x">${esc(t.txt)}</span>${t.data&&!f?`<small${t.data<agora?' class="tarde"':''}>${t.data<agora?dMes(t.data):quando(t.data)}</small>`:''}</button>`;
  return `<div class="inicio${temFoto(cd)?'':' semfoto'}"><div class="fundo">${temFoto(cd)?'<img src="foto.jpg" alt="">':''}<i></i></div>
  <header class="topo"><div><h1 class="t22" id="titulo"></h1><button class="cl" data-a="clubes" aria-label="Mudar de clube">${esc(nomeClube(cd))}<span>${k?L.seasonLabel(k):''}${sinc}</span>${ic(I.baixo,12,2.4)}</button></div>
  <button class="sino" data-a="alertas" aria-label="${al?al+' alerta'+(al>1?'s':''):'Sem alertas'}">${ic(I.sino,24)}${al?`<b>${al}</b>`:''}</button></header>
  <div class="barra"><div id="legenda" aria-live="polite"></div><button data-a="aulasAtual">${ic(I.mais,14)}Adicionar</button><button data-a="mesAtual">Aulas do mês${ic(I.dir,14)}</button></div>
  ${DB.error?`<div class="erro" role="alert">${esc(DB.error)}</div>`:''}
  ${DIAS.length?`<div class="roleta" id="roleta" tabindex="0" role="group" aria-label="Aulas, usa as setas do teclado para mudar"><div class="fila" id="fila">${DIAS.map(d=>`<div class="dia">${d.ev.map(vEvento).join('')}${d.ss.map((s,i,a)=>vAula(s,a.length%2&&i===a.length-1?' larga':'',i===a.findIndex(x=>x.estado!=='cancelada'))).join('')}</div>`).join('')}</div></div>`:'<div class="barra" style="margin-top:0">Sem aulas nos próximos dias.</div>'}
  <div class="baixo"><section class="cx fazer"><div class="l1"><h2>A fazer</h2><span>${todo.length||''}</span></div>${todo.map(t=>tr(t)).join('')}${hj.map(t=>tr(t,1)).join('')}<label class="novat">${ic(I.mais,18,1.8)}<input id="nova" type="text" aria-label="Nova tarefa" placeholder="Nova tarefa" enterkeyhint="done" autocomplete="off"></label></section>
  ${bd?`<button class="cx aniv" data-a="anivAtual"><b>Aniversário</b><span class="d"><span class="num">${+bd.d.slice(8)}</span>${L.mShort(bd.d).toLowerCase()}</span><span class="n">${esc(nameOf(bd.a).split(' ')[0])}, faz ${bd.age}</span></button>`:''}</div>
  <nav class="menu"><button class="on" aria-current="page">Início</button><button data-a="tab" data-t="atletas">Atletas</button><button data-a="tab" data-t="testes">Testes</button><button data-a="tab" data-t="mais">Mais</button></nav></div>`}
// põe a roleta no dia escolhido, sem redesenhar o ecrã
function poe(anima){const f=$('#fila'),t=$('#titulo');if(!t)return;if(!f){t.textContent=dLongo(today());return}const i=idx(),d=DIAS[i];
  if(!anima)f.classList.add('mexe');f.style.transform=`translateX(calc(${-i} * (100% + 10px)))`;if(!anima){f.offsetWidth;f.classList.remove('mexe')}
  t.textContent=dLongo(d.data);$('#legenda').textContent=(d.data===today()?'Hoje, ':'')+(d.data===today()?legenda(d).replace(/^./,c=>c.toLowerCase()):legenda(d));
  [...f.children].forEach((x,n)=>{x.inert=n!==i})}
const vai=n=>{UI.dia=DIAS[Math.max(0,Math.min(DIAS.length-1,n))].data;poe(true)};

/* ---------- tarefas ---------- */
function tarefas(){const a=Object.values(CL().tasks||{});return{todo:a.filter(t=>!t.done).sort((x,y)=>(x.ord??0)-(y.ord??0)),done:a.filter(t=>t.done)}}
const ordFim=()=>{const{todo}=tarefas();return todo.length?Math.max(...todo.map(t=>t.ord??0))+1:0};

/* ---------- folhas ---------- */
let suja=false;
function abrir(fn){const novo=!UI.folha;UI.folha=fn;const f=$('#folha');f.hidden=false;f.classList.toggle('sobe',novo);document.body.style.overflow='hidden';$('#view').inert=true;fn();if(novo){try{history.pushState({f:1},'')}catch(e){}f.querySelector('.fechar')?.focus({preventScroll:true})}}
function fechar(calado){if(!UI.folha)return;UI.folha=null;UI.sess=null;$('#folha').hidden=true;$('#folha').innerHTML='';document.body.style.overflow='';$('#view').inert=false;if(!calado)render()}
const folha=(topo,meio,pe='')=>{const f=$('#folha'),sc=f.querySelector('.lista')?.scrollTop||0;f.innerHTML=`${temFoto(CD())?'<img class="foto" src="foto.jpg" alt="">':''}<div class="corpo"><div class="ftopo">${topo}</div><div class="lista">${meio}</div>${pe}</div>`;f.querySelector('.lista').scrollTop=sc};
const ftit=(t,s)=>`<div class="ftit"><div><h1 class="t22">${t}</h1>${s?`<p>${s}</p>`:''}</div><button class="fechar" data-a="fechar" aria-label="Fechar">${ic(I.x,22)}</button></div>`;
function vAlertas(){const a=alertas();folha(ftit('Alertas'),a.length?a.map(x=>`<button class="al" data-a="tab" data-t="${x.ir}"><div><b>${esc(x.b)}</b><span>${esc(x.s)}</span></div>${ic(I.dir,16)}</button>`).join(''):'<p class="vazio">Tudo em dia.</p>')}

/* ---------- presenças ---------- */
const getSess=()=>getSessById(UI.sess.id)||copy(UI.sess.v);
const saveSess=s=>putSess({...s,id:UI.sess.id});
function vPresencas(){const s=getSess(),cd=CD(),k=L.seasonOf(s.data),m=s.data.slice(0,7),M=META(),U=UI.sess,rep=!!s.tipo&&s.tipo!=='normal',pres=s.pres||{},out=s.trocas||{},inn=s.vem||{},g=M.graus||[];
  const all=athsIn(k,s.turma,m),dela=expectedList(s),extra=Object.keys(pres).filter(id=>!all.some(a=>a.id===id)&&ctx().athletes[id]).map(id=>ctx().athletes[id]);
  const ord=l=>l.sort((x,y)=>g.indexOf(y.grau)-g.indexOf(x.grau)||nameOf(x).localeCompare(nameOf(y)));let exp,outros=[];
  if(rep)exp=ord([...new Set([...all,...extra])]);
  else{exp=ord([...new Set([...dela,...extra.filter(a=>!inn[a.id])])]);const o=ord(all.filter(a=>!exp.includes(a)&&!out[a.id]));exp=[...exp,...o.filter(a=>pres[a.id]),...all.filter(a=>out[a.id])];outros=o.filter(a=>!pres[a.id])}
  const P=Object.values(pres).filter(v=>v==='P').length,tot=exp.filter(a=>!out[a.id]).length,aw=Object.values(ctx().awards||{}).filter(x=>x.sess===s.id),tipos=M.awardTypes||[];
  const linha=a=>{const v=pres[a.id]||'',meus=aw.filter(x=>x.ath===a.id),pts=meus.reduce((q,x)=>q+(+x.pts||0),0),para=out[a.id],de=inn[a.id],ab=U.ab===a.id?U.tipo:'';const nm=nameOf(a);
    const fora=!rep&&!para&&!de&&v&&!dela.includes(a),dt=id=>{const z=getSessById(id);return z?z.data:id.split('_')[0]};
    let x='';if(ab==='troca'){const ops=L.sessionsBetween(cd,CL().sessions,L.addDays(s.data,-7),L.addDays(s.data,14)).filter(z=>z.turma===s.turma&&z.id!==s.id&&z.estado!=='cancelada'&&z.estado!=='feriado'&&z.data>=L.addDays(today(),-7));
      x=`<div class="mais"><span>Vem antes noutro dia</span>${ops.map(z=>`<button class="pil${para===z.id?' on':''}" aria-pressed="${para===z.id}" data-a="troca" data-id="${esc(a.id)}" data-to="${esc(z.id)}">${dCurto(z.data)}</button>`).join('')||'<span>Sem aulas próximas desta turma.</span>'}${para?`<div class="msg"><div>${esc(msgTroca(a,s,para))}</div><button data-a="avisar" data-id="${esc(a.id)}">Avisar por WhatsApp</button></div>`:''}</div>`}
    if(ab==='pts')x=`<div class="mais">${tipos.map(t=>{const q=meus.find(y=>y.tipo===t.id);return `<button class="pil${q?' on':''}" aria-pressed="${!!q}" data-a="ponto" data-id="${esc(a.id)}" data-t="${esc(t.id)}">${esc(t.nome)} +${+t.pts||0}</button>`}).join('')||'<span>Ainda não há tipos de prémio.</span>'}</div>`;
    const info=[a.grau,de?'veio de '+dCurto(dt(de)):fora?'não é o seu dia':''].filter(Boolean).join(', ');
    return `<div class="at"><div class="li"><div class="quem"><b>${esc(nm)}${pts?` <small>+${pts}</small>`:''}</b><span>${cinto(a.grau)}${esc(info)}</span></div>${rep?'':`<button class="ib${ab==='troca'||para?' on':''}" data-a="abre" data-t="troca" data-id="${esc(a.id)}" aria-expanded="${ab==='troca'}" aria-label="Troca de dia de ${esc(nm)}">${ic(I.troca,20,1.7)}</button>`}<button class="ib${ab==='pts'||pts?' on':''}" data-a="abre" data-t="pts" data-id="${esc(a.id)}" aria-expanded="${ab==='pts'}" aria-label="Pontos extra de ${esc(nm)}">${ic(I.estrela,20,1.7,pts?'style="fill:#fff"':'')}</button>${para?`<span class="vem">vem ${dCurto(dt(para))}</span>`:`<div class="pfj" role="group" aria-label="Presença de ${esc(nm)}">${(rep?[['P','Presente']]:[['P','Presente'],['F','Falta'],['J','Falta justificada']]).map(([c,l])=>`<button class="${c}${v===c?' on':''}" data-a="marca" data-id="${esc(a.id)}" data-s="${c}" aria-pressed="${v===c}" aria-label="${l}">${c}</button>`).join('')}</div>`}</div>${x}</div>`};
  folha(ftit(esc(turma(s.turma).nome),`${dLongo(s.data)}, ${esc(s.ini)}${rep?(s.tipo==='reposicao'?', reposição':', aula extra'):''}`)+`<div class="fcont"><div aria-live="polite"><span class="num">${P}</span>${rep?(P===1?'presente':'presentes'):`de ${tot} presentes`}</div>${rep?'':'<button class="todos" data-a="todos">Todos presentes</button>'}</div>${pontos(P,Math.max(1,rep?all.length:tot))}`,
    (exp.length?exp.map(linha).join(''):'<p class="vazio">Ninguém inscrito nesta turma.</p>')+(outros.length?`<button class="outros" data-a="outros" aria-expanded="${!!U.outros}"><span>Outros da turma</span><span>${outros.length}${ic(I.baixo,14)}</span></button>${U.outros?outros.map(linha).join(''):''}`:'')+(s.virtual?'':`<button class="limpar" data-a="limpar">${rep?'Apagar esta aula':'Limpar o registo desta aula'}</button>`),
    `<div class="fpe"><input id="nota" type="text" aria-label="Nota rápida" placeholder="Nota rápida sobre a aula" value="${esc(s.nota||'')}"><div><small>Plano</small><div>${s.plano?esc(s.plano):'por gerar'}</div></div></div>`)}
function msgTroca(a,s,id){const z=getSessById(id);if(!z)return'';const f=d=>`${DOWL[L.wdOf(d)].toLowerCase()}, ${dMes(d)}`;return `Olá! A aula de ${nameOf(a).split(' ')[0]} de ${f(s.data)}, passa para ${f(z.data)}, às ${z.ini}. Obrigado! Rodrigo, ${nomeClube(CD())}`}
const dada=s=>{s.estado='dada';if(!s.plano)s.plano=codigo(s)};
function desfazTroca(s,id){const to=s.trocas?.[id];if(!to)return;delete s.trocas[id];saveSess(s);const z=getSessById(to);if(z?.vem){delete z.vem[id];if(z.pres)delete z.pres[id];putSess(z)}}

/* ---------- ações ---------- */
const A={
  login:async()=>{try{UI.falhou=false;await api().login()}catch(e){if(!['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(e.code))UI.falhou=true;render()}},
  atual:()=>irAtual(),voltaNova:()=>{const v=history.state?.i;saiAtual();if(v)history.back()},
  clube:d=>{UI.club=d.id;pref('club',d.id);UI.dia=null;_ctx=null;try{history.pushState({c:1},'')}catch(e){}render();scrollTo(0,0)},
  clubes:()=>{UI.club=null;UI.dia=null;_ctx=null;try{sessionStorage.removeItem('ws_ui')}catch(e){}render();scrollTo(0,0)},
  tab:d=>irAtual(d.t),mesAtual:()=>irAtual('mes'),aulasAtual:()=>irAtual('aulas','addMenu'),alterar:d=>irAtual('aulas','alterSess',d.id),evento:d=>irAtual('aulas','editEv',d.id),anivAtual:()=>irAtual('aniv'),
  alertas:()=>abrir(vAlertas),fechar:()=>history.state?.f?history.back():fechar(),
  presencas:d=>{const v=getSessById(d.id);if(!v)return;UI.sess={id:d.id,v,ab:null,tipo:'',outros:false};abrir(vPresencas)},
  marca:d=>{const s=getSess();s.pres=s.pres||{};if(s.pres[d.id]===d.s)delete s.pres[d.id];else s.pres[d.id]=d.s;if(Object.keys(s.pres).length)s.estado='dada';if(s.estado==='dada')dada(s);saveSess(s)},
  todos:()=>{const s=getSess();s.pres=s.pres||{};expectedList(s).forEach(a=>{if(!s.pres[a.id])s.pres[a.id]='P'});dada(s);saveSess(s)},
  abre:d=>{const U=UI.sess,ja=U.ab===d.id&&U.tipo===d.t;U.ab=ja?null:d.id;U.tipo=ja?'':d.t},
  outros:()=>{UI.sess.outros=!UI.sess.outros},
  troca:d=>{let s=getSess();const tinha=s.trocas?.[d.id];if(tinha){const z=getSessById(tinha);if(z?.pres?.[d.id]&&!confirm(`${N(d.id)} já tem presença marcada nesse dia. Anular a troca?`))return;desfazTroca(s,d.id);if(tinha===d.to)return;s=getSess()}
    const z=getSessById(d.to);if(!z)return;s.trocas={...(s.trocas||{}),[d.id]:z.id};if(s.pres)delete s.pres[d.id];saveSess(s);z.vem={...(z.vem||{}),[d.id]:s.id};putSess(z)},
  avisar:d=>{const s=getSess();sendMsg(ctx().athletes[d.id],msgTroca(ctx().athletes[d.id],s,s.trocas[d.id]))},
  ponto:d=>{const s=getSess(),q=Object.values(ctx().awards||{}).find(x=>x.sess===s.id&&x.ath===d.id&&x.tipo===d.t);if(q){del('awards',q.id);return}const t=(META().awardTypes||[]).find(x=>x.id===d.t);if(!t)return;const id='w'+uid();put('awards',id,{id,ath:d.id,tipo:t.id,nome:t.nome,pts:+t.pts||0,data:s.data,sess:s.id,nota:''})},
  limpar:()=>{const s=getSess();if(!confirm(s.tipo==='normal'||!s.tipo?'Apagar o registo desta aula (presenças, plano e nota)?':'Apagar esta aula?'))return;del('sessions',s.id);A.fechar()},
  feita:d=>{const t=CL().tasks?.[d.id];if(t)put('tasks',t.id,{...t,done:true,doneAt:today()})},
  desfaz:d=>{const t=CL().tasks?.[d.id];if(t)put('tasks',t.id,{...t,done:false,doneAt:null,ord:ordFim()})}
};
const DESENHA=['marca','todos','abre','outros','troca','ponto'];
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||arrastou)return;const a=b.dataset.a;
  const foco=b.closest('#folha')?`[data-a="${a}"]${b.dataset.id?`[data-id="${CSS.escape(b.dataset.id)}"]`:''}${b.dataset.s?`[data-s="${b.dataset.s}"]`:''}${a!=='marca'&&b.dataset.t?`[data-t="${CSS.escape(b.dataset.t)}"]`:''}${b.dataset.to?`[data-to="${CSS.escape(b.dataset.to)}"]`:''}`:'';
  A[a]?.(b.dataset);if(DESENHA.includes(a)&&UI.folha){UI.folha();if(foco)$('#folha')?.querySelector(foco)?.focus({preventScroll:true})}});
document.addEventListener('change',e=>{if(e.target.id==='nota'&&UI.sess){const s=getSess();s.nota=e.target.value.trim();saveSess(s)}});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.id==='nova'){const txt=e.target.value.trim();if(!txt)return;e.preventDefault();const id=uid();e.target.value='';put('tasks',id,{id,txt,ord:ordFim(),done:false,criada:today()});render();$('#nova')?.focus();return}
  if(e.key==='Enter'&&e.target.id==='nota'){e.target.blur();return}
  if(e.key==='Escape'&&UI.folha)A.fechar();
  if(e.target.id==='roleta'){if(e.key==='ArrowRight')vai(idx()+1);if(e.key==='ArrowLeft')vai(idx()-1)}});
addEventListener('popstate',()=>{if(saiAtual())return;if(UI.folha){document.activeElement?.blur?.();fechar()}else if(UI.club&&!history.state?.c&&DB.clubsLoaded)A.clubes()});

/* arrastar a roleta com o dedo */
let D=null,arrastou=false;
document.addEventListener('pointerdown',e=>{arrastou=false;const r=e.target.closest?.('#roleta');if(r&&e.isPrimary)D={x:e.clientX,y:e.clientY,w:r.clientWidth+10,i:idx(),dx:0,on:false}});
document.addEventListener('pointermove',e=>{if(!D)return;let d=e.clientX-D.x;if(!D.on){if(Math.abs(d)<8||Math.abs(d)<Math.abs(e.clientY-D.y))return;D.on=true;arrastou=true;try{$('#roleta').setPointerCapture(e.pointerId)}catch(x){}}
  if((D.i===0&&d>0)||(D.i===DIAS.length-1&&d<0))d*=.3;D.dx=d;const f=$('#fila');if(f){f.classList.add('mexe');f.style.transform=`translateX(${d-D.i*D.w}px)`}});
const larga=()=>{if(!D)return;const q=D;D=null;if(!q.on)return;$('#fila')?.classList.remove('mexe');vai(q.dx<-50?q.i+1:q.dx>50?q.i-1:q.i);setTimeout(()=>{arrastou=false;if(suja)onData()},60)};
document.addEventListener('pointerup',larga);document.addEventListener('pointercancel',larga);

/* ---------- arranque ---------- */
// não redesenha por cima de quem está a escrever ou a arrastar
const ocupado=()=>D?.on||(/INPUT/.test(document.activeElement?.tagName||'')&&document.activeElement.value!==document.activeElement.defaultValue);
function onData(){_ctx=null;if(ocupado()){suja=true;return}suja=false;if(UI.club&&DB.clubsLoaded&&!DB.clubs[UI.club]?.doc)UI.club=null;
  if(UI.folha&&UI.club){const n=document.activeElement?.id==='nota';UI.folha();if(n)$('#nota')?.focus()}else{const n=document.activeElement?.id==='nova';render();if(n)$('#nova')?.focus()}}
document.addEventListener('focusout',()=>setTimeout(()=>{if(suja)onData()},60));
addEventListener('online',onData);addEventListener('offline',onData);
// a app pode ficar aberta de um dia para o outro
let hoje=today();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&today()!==hoje){hoje=today();UI.dia=null;onData()}});
init(FIREBASE,onData,DEMO).catch(e=>{$('#view').innerHTML=`<div class="espera">Não foi possível carregar a app. Na primeira utilização precisas de internet.<br>${esc(e.message)}</div>`});
if('serviceWorker' in navigator&&!DEMO)navigator.serviceWorker.register('sw.js').catch(()=>{});
