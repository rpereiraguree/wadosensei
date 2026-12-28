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
const UI={tab:['atletas','testes','mais'].includes(guardado?.tab)?guardado.tab:'inicio',q:'',f:'ins',club:guardado?.club||null,season:pref('season')||{},dia:null,falhou:false,sess:null,folha:null};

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
const temFoto=d=>/^cart\b/i.test(d.nome)?'foto.jpg':/^flex ?gym/i.test(d.nome)?'foto-flex.jpg':'';
const clsFoto=d=>temFoto(d)==='foto-flex.jpg'?' flex':'';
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
function alertas(){const cd=CD(),k=K(),t=today(),cx=ctx(),al=[];if(!k)return al;const ins=athsIn(k,'',curMonth(k));const add=(b,s,ir,f)=>al.push({b,s,ir,f});
  const pend=L.pendingCancelled(CL().sessions);if(pend.length)add(`${pend.length} aula${pend.length>1?'s canceladas':' cancelada'} sem reposição`,pend.map(s=>`${turma(s.turma).nome}, ${dMes(s.data)}`).join('; '),'mes');
  const bd=L.upcomingBirthdays(ins,t,7);if(bd.length)add('Aniversários',bd.map(x=>`${nameOf(x.a)} faz ${x.age}, ${quando(x.d)}`).join('; '),'aniv');
  if(cd.modelo==='gestao'){const due=L.dueList(cd,cx,k,curMonth(k)),ids=[...new Set(due.map(x=>x.id))];if(ids.length)add(`Mensalidades em falta, ${eur(due.reduce((a,x)=>a+x.v,0))}`,ids.slice(0,6).map(N).join(', ')+(ids.length>6?` e mais ${ids.length-6}`:''),'atletas','deve')}
  else{const pm=L.addMonths(t.slice(0,7),-1);if((cd.epocas?.[k]?.meses||[]).includes(pm)&&!cx.receitas[pm])add(`Pagamento de ${L.MESES[+pm.slice(5)-1].toLowerCase()} por registar`,`Previsto ${eur(L.profMonth(cd,cx,k,pm).prev)}`,'contas')}
  const ms=L.moneySummary(META(),cx,t);if(ms.falta||ms.mao)add('Quotas e taxas',`Por cobrar ${eur(ms.falta)}, por entregar ${eur(ms.mao)}`,'quotas');
  const Y=t.slice(0,4);if(+t.slice(5,7)<=3&&ins.length&&!Object.values(cx.fees).some(f=>f.ano===Y))add(`Quotas de ${Y} por gerar`,'Federação, associação e seguro dos inscritos','quotas');
  for(const p of prizesDue())add(`${p.label} por entregar`,`${p.turma}: ${p.nomes}`,'premios');
  const r=L.seasonRange(k),st=L.attStats(cd,cx,r.from,r.to,+cd.cfg?.pesoJ||.2),low=ins.filter(a=>{const h=(st[a.id]?.hist||[]).slice(-6);return h.length>=4&&h.filter(z=>z[1]!=='F').length/h.length<.5});
  if(low.length)add('Assiduidade baixa nas últimas aulas',low.map(nameOf).join(', '),'atletas');
  if(!ins.length)add(`Época ${L.seasonLabel(k)} sem atletas inscritos`,'Inscreve quem continua e junta os novos','atletas','fora');return al}

/* ---------- navegação ---------- */
const guardaUI=tab=>{try{sessionStorage.setItem('ws_ui',JSON.stringify({club:UI.club,tab}))}catch(e){}};
// o que ainda não foi redesenhado abre na app atual, já no clube e no separador certos, com uma barra para voltar
function irAtual(tab,acao,id){if($('#atual'))return;if(tab)guardaUI(tab);const de=!!UI.folha;fechar(true);const x=document.createElement('section');x.id='atual';
  x.innerHTML=`<button data-a="voltaNova">${ic('<path d="M15 5l-7 7 7 7"/>',18)}Voltar à versão nova</button><iframe title="App atual" src="atual.html${DEMO?'?demo':''}"></iframe>`;
  document.body.append(x);$('#view').inert=true;document.body.style.overflow='hidden';try{de?history.replaceState({i:1},''):history.pushState({i:1},'')}catch(e){}x.querySelector('button').focus({preventScroll:true});if(acao)pede(x.querySelector('iframe'),acao,id,0)}
// abre logo o ecrã certo da app atual, assim que ela tiver os dados
function pede(f,acao,id,n){if(!f.isConnected||n>100)return;const d=f.contentDocument;if(!d?.querySelector('#tabs button')){setTimeout(()=>pede(f,acao,id,n+1),100);return}
  const b=d.createElement('button');b.hidden=true;b.dataset.a=acao;if(id)b.dataset.id=id;d.body.append(b);b.click();b.remove()}
function saiAtual(){const x=$('#atual');if(!x)return false;x.remove();$('#view').inert=false;document.body.style.overflow='';if(UI.club)guardaUI(UI.tab==='inicio'?'aulas':UI.tab);if(DEMO){setTimeout(()=>location.reload(),150);return true}onData();return true}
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
  if(!$('#atual'))guardaUI(UI.tab==='inicio'?'aulas':UI.tab);
  if(UI.tab==='inicio'){v.innerHTML=vInicio();poe();return}
  const sc=v.querySelector('.rola')?.scrollTop||0,mesmo=v.dataset.tab===UI.tab;v.innerHTML={atletas:vAtletas,testes:vTestes,mais:vMais}[UI.tab]();v.dataset.tab=UI.tab;if(UI.tab==='atletas')listaAtletas();if(mesmo)v.querySelector('.rola').scrollTop=sc}
const redesenha=()=>UI.folha?UI.folha():render();
function vaiPara(t){if(t===UI.tab)return;if(t==='inicio'&&history.state?.t){history.back();return}const era=UI.tab;UI.tab=t;UI.q='';UI.f='ins';$('#view').dataset.tab='';try{era==='inicio'?history.pushState({t:1},''):history.replaceState({t:1},'')}catch(e){}render();scrollTo(0,0)}

function vClubes(cs){const era=UI.club;const h=cs.sort((a,b)=>a.doc.nome.localeCompare(b.doc.nome,'pt')).map(c=>{UI.club=c.doc.id;_ctx=null;const d=c.doc,t=today();
    const p=L.sessionsBetween(d,c.sessions,t,L.addDays(t,30)).find(s=>s.estado!=='feriado'&&s.estado!=='cancelada'),n=alertas().length,nm=nomeClube(d);
    return `<button class="clube${clsFoto(d)}" data-a="clube" data-id="${esc(d.id)}">${temFoto(d)?`<img src="${temFoto(d)}" alt=""><span class="veu"></span>`:''}${n?`<span class="bola">${n}<span class="so"> alertas</span></span>`:''}<span class="pe"><span class="nome">${nm.startsWith('CART ')?'CART<br>'+esc(nm.slice(5)):esc(nm)}</span>${p?`<span class="prox">Próxima aula, ${quando(p.data)}<b>${esc(p.ini)}</b></span>`:''}</span></button>`}).join('');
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
  return `<div class="inicio${temFoto(cd)?clsFoto(cd):' semfoto'}"><div class="fundo">${temFoto(cd)?`<img src="${temFoto(cd)}" alt="">`:''}<i></i></div>
  <header class="topo"><div><h1 class="t22" id="titulo"></h1><button class="cl" data-a="clubes" aria-label="Mudar de clube">${esc(nomeClube(cd))}<span>${k?L.seasonLabel(k):''}${sinc}</span>${ic(I.baixo,12,2.4)}</button></div>
  <button class="sino" data-a="alertas" aria-label="${al?al+' alerta'+(al>1?'s':''):'Sem alertas'}">${ic(I.sino,24)}${al?`<b>${al}</b>`:''}</button></header>
  <div class="barra"><div id="legenda" aria-live="polite"></div><button data-a="aulasAtual">${ic(I.mais,14)}Adicionar</button><button data-a="mesAtual">Aulas do mês${ic(I.dir,14)}</button></div>
  ${DB.error?`<div class="erro" role="alert">${esc(DB.error)}</div>`:''}
  ${DIAS.length?`<div class="roleta" id="roleta" tabindex="0" role="group" aria-label="Aulas, usa as setas do teclado para mudar"><div class="fila" id="fila">${DIAS.map(d=>`<div class="dia">${d.ev.map(vEvento).join('')}${d.ss.map((s,i,a)=>vAula(s,a.length%2&&i===a.length-1?' larga':'',i===a.findIndex(x=>x.estado!=='cancelada'))).join('')}</div>`).join('')}</div></div>`:'<div class="barra" style="margin-top:0">Sem aulas nos próximos dias.</div>'}
  <div class="baixo"><section class="cx fazer"><div class="l1"><h2>A fazer</h2><span>${todo.length||''}</span></div>${todo.map(t=>tr(t)).join('')}${hj.map(t=>tr(t,1)).join('')}<label class="novat">${ic(I.mais,18,1.8)}<input id="nova" type="text" aria-label="Nova tarefa" placeholder="Nova tarefa" enterkeyhint="done" autocomplete="off"></label></section>
  ${bd?`<button class="cx aniv" data-a="anivAtual"><b>Aniversário</b><span class="d"><span class="num">${+bd.d.slice(8)}</span>${L.mShort(bd.d).toLowerCase()}</span><span class="n">${esc(nameOf(bd.a).split(' ')[0])}, faz ${bd.age}</span></button>`:''}</div>
  ${menu('inicio')}</div>`}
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
function abrir(fn){const novo=!UI.folha;UI.folha=fn;const f=$('#folha');f.hidden=false;f.classList.toggle('sobe',novo);document.body.style.overflow='hidden';$('#view').inert=true;fn();if(novo){setTimeout(()=>f.classList.remove('sobe'),440);try{history.pushState({f:1},'')}catch(e){}f.querySelector('.fechar')?.focus({preventScroll:true})}}
function fechar(calado){if(!UI.folha)return;if(UI.volta&&!calado){const f=UI.volta;UI.volta=null;UI.folha=f;$('#folha').innerHTML='';f();return}UI.volta=null;CR.on=false;UI.folha=null;UI.sess=null;$('#folha').hidden=true;$('#folha').innerHTML='';document.body.style.overflow='';$('#view').inert=false;if(!calado)render()}
const folha=(topo,meio,pe='')=>{const f=$('#folha'),sc=f.querySelector('.lista')?.scrollTop||0;f.innerHTML=`${fotoFundo()}<div class="corpo"><div class="ftopo">${topo}</div><div class="lista">${meio}</div>${pe}</div>`;f.querySelector('.lista').scrollTop=sc};
const ftit=(t,s)=>`<div class="ftit"><div><h1 class="t22">${t}</h1>${s?`<p>${s}</p>`:''}</div><button class="fechar" data-a="fechar" aria-label="Fechar">${ic(I.x,22)}</button></div>`;
function vAlertas(){const a=alertas();folha(ftit('Alertas'),a.length?a.map(x=>`<button class="al" data-a="alerta" data-t="${x.ir}" data-f="${x.f||''}"><div><b>${esc(x.b)}</b><span>${esc(x.s)}</span></div>${ic(I.dir,16)}</button>`).join(''):'<p class="vazio">Tudo em dia.</p>')}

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
  clube:d=>{UI.club=d.id;UI.tab='inicio';pref('club',d.id);UI.dia=null;_ctx=null;try{history.pushState({c:1},'')}catch(e){}render();scrollTo(0,0)},
  clubes:()=>{UI.club=null;UI.tab='inicio';UI.dia=null;_ctx=null;try{sessionStorage.removeItem('ws_ui')}catch(e){}render();scrollTo(0,0)},
  tab:d=>irAtual(d.t),mesAtual:()=>irAtual('mes'),aulasAtual:()=>irAtual('aulas','addMenu'),alterar:d=>irAtual('aulas','alterSess',d.id),evento:d=>irAtual('aulas','editEv',d.id),anivAtual:()=>irAtual('aniv'),
  alertas:()=>abrir(vAlertas),alerta:d=>{if(d.t!=='atletas'){irAtual(d.t);return}fechar(true);UI.tab='atletas';UI.q='';UI.f=d.f||'ins';try{history.replaceState({t:1},'')}catch(e){}render()},fechar:()=>UI.volta||!history.state?.f?fechar():history.back(),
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
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b||arrastou)return;$('#folha').classList.remove('sobe');const a=b.dataset.a;
  const foco=b.closest('#folha')?`[data-a="${a}"]${b.dataset.id?`[data-id="${CSS.escape(b.dataset.id)}"]`:''}${b.dataset.s?`[data-s="${b.dataset.s}"]`:''}${a!=='marca'&&b.dataset.t?`[data-t="${CSS.escape(b.dataset.t)}"]`:''}${b.dataset.to?`[data-to="${CSS.escape(b.dataset.to)}"]`:''}`:'';
  A[a]?.(b.dataset);if(DESENHA.includes(a)&&UI.folha===vPresencas){UI.folha();if(foco)$('#folha')?.querySelector(foco)?.focus({preventScroll:true})}});
document.addEventListener('change',e=>{if(e.target.id==='nota'&&UI.sess){const s=getSess();s.nota=e.target.value.trim();saveSess(s)}});
document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.id==='nova'){const txt=e.target.value.trim();if(!txt)return;e.preventDefault();const id=uid();e.target.value='';put('tasks',id,{id,txt,ord:ordFim(),done:false,criada:today()});render();$('#nova')?.focus();return}
  if(e.key==='Enter'&&e.target.id==='nota'){e.target.blur();return}
  if(e.key==='Escape'&&UI.folha)A.fechar();
  if(e.target.id==='roleta'){if(e.key==='ArrowRight')vai(idx()+1);if(e.key==='ArrowLeft')vai(idx()-1)}});
addEventListener('popstate',()=>{if(saiAtual())return;if(UI.folha){document.activeElement?.blur?.();const v=!!UI.volta;fechar();if(v){try{history.pushState({f:1},'')}catch(e){}}}else if(UI.club&&UI.tab!=='inicio'&&!history.state?.t){UI.tab='inicio';render();scrollTo(0,0)}else if(UI.club&&!history.state?.c&&!history.state?.t&&DB.clubsLoaded)A.clubes()});

/* =============== ATLETAS, FICHA E PAGAMENTOS =============== */
const din=v=>{const n=L.round2(v);return (Number.isInteger(n)?String(n):n.toLocaleString('pt-PT',{minimumFractionDigits:2,maximumFractionDigits:2}))+' €'};
const cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
const liso=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const mesNome=m=>L.MESES[+m.slice(5,7)-1].toLowerCase();
const fotoFundo=()=>temFoto(CD())?`<img class="foto${clsFoto(CD())}" src="${temFoto(CD())}" alt="">`:'';
const menu=on=>`<nav class="menu">${[['inicio','Início'],['atletas','Atletas'],['testes','Testes'],['mais','Mais']].map(([t,l])=>`<button ${on===t?'class="on" aria-current="page"':`data-a="ir" data-t="${t}"`}>${l}</button>`).join('')}</nav>`;
const pagina=(on,topo,meio)=>`<div class="pag">${fotoFundo()}<div class="corpo"><div class="ptopo">${topo}</div><div class="lista rola">${meio}</div></div>${menu(on)}</div>`;
const ptit=(t,b='')=>`<div class="ftit"><div><h1 class="t22">${t}</h1><p>${esc(nomeClube(CD()))}</p></div>${b}</div>`;

// tudo o que um atleta deve: mensalidades com presenças, quotas e eventos
function dividas(){const cd=CD(),k=K(),cx=ctx(),t=today(),o={};const add=(id,x)=>(o[id]||(o[id]=[])).push(x);
  if(cd.modelo==='gestao')for(const x of L.dueList(cd,cx,k,t.slice(0,7)))add(x.id,{ch:'m:'+x.m,v:x.v});
  for(const f of Object.values(cx.fees))if(f.estado==='falta')add(f.ath,{ch:'f:'+f.id,v:L.feeValue(META(),f,cx.athletes[f.ath],t)});
  for(const ev of Object.values(cx.events))for(const id in (ev.atl||{})){const x=ev.atl[id];if(x.estado==='falta'&&+ev.valor)add(id,{ch:'e:'+ev.id,v:+(x.v??ev.valor)||0})}
  return o}
const soma=l=>L.round2((l||[]).reduce((s,x)=>s+x.v,0));

function vAtletas(){return pagina('atletas',ptit('Atletas',`<button class="txt" data-a="novoAtleta">${ic(I.mais,16)}Novo atleta</button>`)+`<label class="procura">${ic('<path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14M16 16l4.5 4.5"/>',18)}<input id="procura" type="search" aria-label="Procurar atleta" placeholder="Nome ou n.º FNKP" autocomplete="off" value="${esc(UI.q)}"></label><div class="filtros" id="filtros"></div>`,'<div id="lista"></div>')}
function listaAtletas(){const k=K(),cd=CD(),cx=ctx(),m=curMonth(k),tm=today().slice(0,7),g=META().graus||[],dv=dividas(),q=liso(UI.q.trim()),f=UI.f;
  const saiu=a=>{const e=L.enr(a,k);return e&&e.ate&&e.ate<tm?1:0};const passa={ins:a=>L.enr(a,k),deve:a=>L.enr(a,k)&&soma(dv[a.id]),fora:a=>!L.enr(a,k),todos:()=>true};
  const todos=Object.values(cx.athletes),nd=todos.filter(passa.deve).length;
  $('#filtros').innerHTML=[['ins','Inscritos'],['deve','Em falta'+(nd?' '+nd:'')],['fora','Não inscritos'],['todos','Todos']].map(([v,l])=>`<button class="pil${f===v?' on':''}" aria-pressed="${f===v}" data-a="filtro" data-t="${v}">${l}</button>`).join('');
  const as=todos.filter(a=>passa[f](a)&&(!q||liso(a.nome).includes(q)||liso(nameOf(a)).includes(q)||String(a.fnkp||'').includes(q)||String(a.awikp||'').includes(q))).sort((a,b)=>saiu(a)-saiu(b)||g.indexOf(b.grau)-g.indexOf(a.grau)||nameOf(a).localeCompare(nameOf(b)));
  const linha=a=>{const e=L.enr(a,k),d=soma(dv[a.id]),nm=esc(nameOf(a)),info=[a.grau,a.nasc?L.ageAt(a.nasc,today())+' anos':'',e?.ate?'saiu em '+mesNome(e.ate):''].filter(Boolean).join(', ');
    return `<div class="al2${saiu(a)?' saiu':''}"><button class="quem" data-a="ficha" data-id="${esc(a.id)}"><b>${nm}</b><span>${cinto(a.grau)}${esc(info)}</span></button>${e?`<button class="bp${d?' deve':''}" data-a="pagar" data-id="${esc(a.id)}" aria-label="Pagamentos de ${nm}">Pagar${d?' '+din(d):''}</button>`:`<button class="bp" data-a="inscrever" data-id="${esc(a.id)}" aria-label="Inscrever ${nm}">Inscrever</button>`}</div>`};
  const grupos=[...cd.turmas.map(t=>[t.nome,as.filter(a=>L.enr(a,k)?.turma===t.id)]),[f==='todos'?'Não inscritos':'',as.filter(a=>!L.enr(a,k))]].filter(x=>x[1].length);
  $('#lista').innerHTML=grupos.map(([n,l])=>`<section class="grupo"><h2><span>${esc(n)}</span><span>${l.length}</span></h2>${l.map(linha).join('')}</section>`).join('')||`<p class="vazio">${q?'Nenhum atleta com esse nome.':f==='deve'?'Ninguém com pagamentos em falta.':f==='ins'?'Ainda ninguém inscrito nesta época. Vê em Não inscritos quem continua.':'Todos inscritos nesta época.'}</p>`}

/* inscrição: a mesma regra da app anterior */
function novaInscricao(prev,k){const cd=CD(),t=prev?.turma||cd.turmas[0].id,h=L.hist(cd.horarios,today())||cd.horarios?.[cd.horarios.length-1],cur=[...new Set((h?.slots||[]).filter(s=>s.t===t).map(s=>+s.wd))].sort();let dias=cur;
  if(prev?.dias?.length&&cur.length){const o=[];for(const d of [...prev.dias].sort()){const c=cur.includes(d)?d:cur.filter(x=>!o.includes(x)).sort((a,b)=>Math.abs(a-d)-Math.abs(b-d))[0];if(c!=null&&!o.includes(c))o.push(c)}dias=o.sort()}
  let desde=today().slice(0,7);const ep=cd.epocas[k];if(ep?.meses?.length&&desde<ep.meses[0])desde=ep.meses[0];
  return{turma:t,dias,freq:[{desde,n:prev?L.freqAt(prev,'9999-12'):Math.min(2,dias.length||1)}],isento:!!prev?.isento,desde,ate:'',manual:[]}}
function inscreve(id){const k=K(),a=copy(ctx().athletes[id]);const prev=Object.keys(a.insc||{}).filter(s=>s<k).sort().map(s=>a.insc[s]).pop();a.insc=a.insc||{};a.insc[k]=novaInscricao(prev,k);put('athletes',a.id,a);aviso(`${nameOf(a)}, inscrição ${L.seasonLabel(k)} feita`)}

/* ficha */
const HERO={branco:['#FFFFFF','#D2D2D6','#77777C'],amarelo:['#FFDD6B','#F0B414','#8A5E04'],laranja:['#FFB27A','#F07A22','#8A3A06'],verde:['#7BDB9C','#25A455','#0C4F26'],azul:['#7DB4FF','#2467DB','#0C2C6E'],roxo:['#B79BFF','#6E41C8','#2E1666'],vermelho:['#FF8A80','#D3292E','#5E0C10'],castanho:['#C98A5C','#85502A','#3A1E0C'],preto:['#5A5A60','#2A2A2E','#0C0C0D']};
function hero(g){const t=String(g||'').toLowerCase().replace('negro','preto');let c=/\bdan\b/.test(t)?['preto']:Object.keys(HERO).filter(x=>t.includes(x)).sort((a,b)=>t.indexOf(a)-t.indexOf(b));if(!c.length)c=['preto'];
  const u=HERO[c[1]||c[0]],lo=c[1]?HERO[c[0]][1]:u[2];return{bg:`linear-gradient(180deg,rgba(12,12,13,0) 38%,rgba(12,12,13,.78) 76%,#0C0C0D 100%),radial-gradient(130% 95% at 22% -8%,${u[0]} 0%,${u[1]} 48%,${lo} 100%)`,ink:['branco','amarelo'].includes(c[1]||c[0])?'#0A0A0A':'#fff'}}
const campo=(l,c)=>`<label class="campo"><span>${l}</span>${c}</label>`;
const inp=(k,v,x='')=>`<input data-c="dado" data-k="${k}" value="${esc(v??'')}" placeholder="Por preencher" autocomplete="off" ${x}>`;
const sel=(c,k,v,ops)=>`<select data-c="${c}" data-k="${k}">${ops.map(([x,l])=>`<option value="${esc(x)}"${String(x)===String(v??'')?' selected':''}>${esc(l)}</option>`).join('')}</select>`;
const anterior=(tab,ac,id,t)=>`<button class="ligacao" data-a="abreAnterior" data-t="${tab}" data-ac="${ac}" data-id="${esc(id||'')}">${t}</button>`;
function vFicha(){const a=ctx().athletes[UI.at];if(!a){fechar();return}const k=K(),cd=CD(),cx=ctx(),M=META(),e=L.enr(a,k),h=hero(a.grau),d=soma(dividas()[a.id]),tab=UI.ftab||'evo';
  const falta=[['nasc','nascimento'],['sexo','sexo'],['tel','telemóvel'],['fnkp','n.º FNKP'],['awikp','n.º AWIKP'],['cc','cartão de cidadão']].filter(x=>!a[x[0]]).map(x=>x[1]);
  const quem=[e?turma(e.turma).nome:'Não inscrito',a.nasc?L.ageAt(a.nasc,today())+' anos':''].filter(Boolean).join(', ');let c='';
  if(tab==='evo'){const r=L.seasonRange(k),w=+cd.cfg?.pesoJ||.2,st=L.attStats(cd,cx,r.from,r.to,w)[a.id],p=L.pointsTable(cd,cx,M,k,'E')[a.id];
    const ant=Object.keys(cd.epocas).filter(s=>s<k).sort().reverse().map(s=>{const q=L.seasonRange(s),x=L.attStats(cd,cx,q.from,q.to,w)[a.id];return x&&x.pct!=null?`<div class="lin"><span>Assiduidade ${L.seasonLabel(s)}</span><b>${Math.round(x.pct*100)}%</b></div>`:''}).join('');
    const ul=(st?.hist||[]).slice(-12),n=v=>ul.filter(x=>x[1]===v).length,fj=[n('F')?`${n('F')} falta${n('F')>1?'s':''}`:'',n('J')?`${n('J')} justificada${n('J')>1?'s':''}`:''].filter(Boolean).join(', ')||'Sem faltas';
    const ts=(M.tests||[]).map(t=>{const hs=L.testHistory(cx.tests,a.id,t.id).map(x=>({d:x.data,v:L.bestOf(t,x.r)})).filter(x=>x.v!=null);if(!hs.length)return'';const v=hs.map(x=>x.v),u=v[v.length-1],g=L.improved(t,u,v[0]),lo=Math.min(...v),hi=Math.max(...v),un=t.un==='°'?'°':' '+t.un;
      const pts=v.map((y,i)=>`${(3+i*58/Math.max(1,v.length-1)).toFixed(1)},${(hi===lo?13:t.melhor==='min'?3+(y-lo)/(hi-lo)*20:23-(y-lo)/(hi-lo)*20).toFixed(1)}`).join(' ');
      return `<div class="lin teste"><span>${esc(t.nome)}<small>${v.length<2?'Primeira medição':g?`${g>0?'Melhorou':'Baixou'} ${L.fmtNum(Math.abs(u-v[0]),t.dec)}${un} desde ${mesNome(hs[0].d)}`:'Igual a '+mesNome(hs[0].d)}</small></span>${v.length>1?`<svg aria-hidden="true" width="64" height="26" viewBox="0 0 64 26" fill="none"><polyline points="${pts}" stroke="${g<0?'#FFA08C':'#fff'}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`:''}<b>${L.fmtNum(u,t.dec)}${un}</b></div>`}).join('');
    c=`<div class="dois"><div><h2>Assiduidade</h2><div class="num">${st?.tot&&st.pct!=null?Math.round(st.pct*100)+'%':'–'}</div><p>${st?.tot?`${st.P} presença${st.P===1?'':'s'}${st.exp?` de ${L.fmtNum(st.exp,st.exp%1?1:0)} aulas`:''}`:'Ainda sem aulas'}</p></div><div><h2>Pontos</h2><div class="num">${p?L.fmtNum(p.tot,p.tot%1?1:0):'–'}</div><p>${p&&[[p.assid,'de assiduidade'],[p.prem,'de prémios'],[p.ev,'de eventos']].filter(x=>x[0]).map(x=>L.fmtNum(x[0],x[0]%1?1:0)+' '+x[1]).join(', ')||'Ainda sem pontos'}</p></div></div>
    ${ul.length?`<div><h2>Últimas ${ul.length>1?ul.length+' aulas':'aula'}</h2><div class="pontos ult" role="img" aria-label="${n('P')} presenças, ${fj}">${ul.map(x=>`<i class="${x[1]}"></i>`).join('')}</div><p>${fj}</p></div>`:''}${ts?`<div><h2>Testes físicos</h2><div class="linhas">${ts}</div></div>`:''}${ant?`<div><h2>Épocas anteriores</h2><div class="linhas">${ant}</div></div>`:''}`}
  if(tab==='dados')c=`<div class="campos">${campo('Nome completo',inp('nome',a.nome))}${campo('Nome curto',`<input data-c="dado" data-k="curto" value="${esc(a.curto||'')}" placeholder="${esc(L.shortName(a.nome))}" autocomplete="off">`)}${campo('Graduação',sel('dado','grau',a.grau,[['','Escolher'],...[...new Set([...(M.graus||[]),...(a.grau?[a.grau]:[])])].map(g=>[g,g])]))}${campo('Nascimento',inp('nasc',a.nasc,'type="date"'))}${campo('Sexo',sel('dado','sexo',a.sexo,[['','Escolher'],['M','Masculino'],['F','Feminino']]))}${campo('N.º FNKP',inp('fnkp',a.fnkp,'inputmode="numeric"'))}${campo('N.º AWIKP',inp('awikp',a.awikp,'inputmode="numeric"'))}${campo('Cartão de Cidadão',inp('cc',a.cc,'class="segredo"'))}${campo('Encarregado',inp('enc',a.enc))}${campo('Telemóvel',inp('tel',a.tel,'inputmode="tel"'))}${campo('Mensagens por',sel('dado','canal',a.canal||'wa',[['wa','WhatsApp'],['sms','SMS']]))}${campo('Irmãos no karaté',`<input data-c="dado" data-k="irmaos" value="${esc(a.irmaos||'')}" placeholder="Apelido da família" list="fams" autocomplete="off">`)}<datalist id="fams">${[...new Set(Object.values(cx.athletes).map(x=>x.irmaos).filter(Boolean))].map(x=>`<option>${esc(x)}</option>`).join('')}</datalist>${campo('Irmão noutra modalidade',sel('dado','irmaoOutra',a.irmaoOutra?'1':'',[['','Não'],['1','Sim']]))}${campo('Notas',`<input data-c="dado" data-k="notas" value="${esc(a.notas||'')}" placeholder="Nenhuma" autocomplete="off">`)}</div><p>Toca num valor para o alterar. Fica logo gravado.</p><button class="limpar" data-a="apagaAtleta">Apagar atleta</button>`;
  if(tab==='insc'){if(!e)c=`<p>Não está inscrito na época ${L.seasonLabel(k)}.</p><button class="cheio" data-a="inscrever" data-id="${esc(a.id)}">Inscrever</button>`;else{const m=curMonth(k),v=cd.modelo==='gestao'?L.monthValue(cd,a,cx,k,m):null,fu=(e.freq||[]).slice().sort((x,y)=>x.desde<y.desde?-1:1).pop(),fx=fu&&fu.desde>m?fu:null;
    c=`<div class="campos">${campo('Turma',sel('insc','turma',e.turma,cd.turmas.map(t=>[t.id,t.nome])))}<div class="campo dias"><span>Dias</span><div>${[1,2,3,4,5,6].map(w=>`<button class="pil${(e.dias||[]).includes(w)?' on':''}" aria-pressed="${(e.dias||[]).includes(w)}" data-a="diaInsc" data-w="${w}">${DOW[w]}</button>`).join('')}</div></div>${v?campo('Frequência',sel('insc','freq',fx?fx.n:L.freqAt(e,m),[1,2,3].map(n=>[n,n+(n>1?' aulas':' aula')+' por semana'])))+campo('Mensalidade',`<em>${e.isento?'Isento':din(v.v)}</em>`)+campo('Desconto',`<em>${esc(v.manual?cap(v.manual):v.desc.length?v.desc.map(x=>x[0]).join(', '):'Nenhum')}</em>`)+campo('Isento de mensalidade',sel('insc','isento',e.isento?'1':'',[['','Não'],['1','Sim']])):''}${campo('Desde',`<input type="month" data-c="insc" data-k="desde" value="${esc(e.desde||'')}">`)}${campo('Desistiu em',`<input type="month" data-c="insc" data-k="ate" value="${esc(e.ate||'')}">`)}</div><p>${fx?`A frequência de ${fx.n} aula${fx.n>1?'s':''} vale a partir de ${mesNome(fx.desde)}. `:''}${v?'Uma mudança de frequência só conta a partir do mês seguinte.':''}</p>${v?anterior('atletas','editAth',a.id,'Valor especial e outras opções'):''}<button class="limpar" data-a="tiraInsc">Tirar a inscrição desta época</button>`}}
  const f=$('#folha'),sc=f.querySelector('.rolaf')?.scrollTop||0;
  f.innerHTML=`<div class="corpo opaco rolaf"><div class="hero" style="background:${h.bg}"><button class="fechar" data-a="fechar" aria-label="Fechar ficha" style="color:${h.ink}">${ic(I.x,22)}</button><div><h1>${esc(nameOf(a))}</h1><b>${esc(a.grau||'Sem graduação')}</b><span>${esc(quem)}</span></div></div><div class="fcorpo"><div class="par"><button class="bp${d?' deve':''}" data-a="pagar" data-id="${esc(a.id)}">Pagar${d?' '+din(d):''}</button><button class="bp" data-a="mensagem" data-id="${esc(a.id)}">Mensagem</button></div>
  ${falta.length&&tab!=='dados'?`<button class="completar" data-a="ftab" data-t="dados"><span><b>Completar ficha</b><small>Falta ${esc(L.joinPt(falta))}</small></span>${ic(I.dir,18)}</button>`:''}<div class="seps" role="tablist">${[['evo','Evolução'],['dados','Dados'],['insc','Inscrição']].map(([v,l])=>`<button role="tab" aria-selected="${tab===v}" data-a="ftab" data-t="${v}">${l}</button>`).join('')}</div><div class="fsec">${c}</div></div></div>`;f.querySelector('.rolaf').scrollTop=sc}
function mudaDado(k,v){const a=copy(ctx().athletes[UI.at]);v=String(v).trim();if(k==='nome'){if(!v){aviso('O nome não pode ficar vazio');return}v=v.toUpperCase()}a[k]=k==='irmaoOutra'?!!v:v;put('athletes',a.id,a)}
function mudaInsc(k,v){const s=K(),a=copy(ctx().athletes[UI.at]),e=a.insc?.[s];if(!e)return;
  if(k==='freq'){const m=curMonth(s),jaPagou=Object.keys(ctx().payments).some(x=>ctx().payments[x]?.[a.id]?.s==='P'&&L.seasonOf(x+'-15')===s);const nova=(e.freq||[]).length<=1&&(!e.freq?.[0]||e.freq[0].desde>=m)&&!jaPagou;const d=nova?(e.freq?.[0]?.desde||e.desde||m):L.addMonths(m,1);e.freq=(e.freq||[]).filter(f=>f.desde<d);if(!(e.freq.length&&L.freqAt({freq:e.freq},d)===+v))e.freq.push({desde:d,n:+v})}
  else e[k]=k==='isento'?!!v:v;put('athletes',a.id,a)}

/* pagamentos */
function linhasPag(a){const cd=CD(),k=K(),cx=ctx(),mm=today().slice(0,7),M=META();
  const meses=cd.modelo==='gestao'&&L.enr(a,k)?(cd.epocas[k].meses||[]).map(m=>({ch:'m:'+m,m,s:L.monthStatus(cd,a,cx,k,m)})).filter(x=>x.s).map(x=>({...x,v:x.s.st==='pago'?x.s.v:L.monthValue(cd,a,cx,k,x.m).v,deve:x.s.st==='falta'&&x.m<=mm,naoVeio:x.s.st==='semPres'&&x.m<mm})):[];
  const o=['fed','seg','ass'];const taxas=Object.values(cx.fees).filter(f=>f.ath===a.id).sort((x,y)=>x.ano!==y.ano?(x.ano<y.ano?1:-1):o.indexOf(x.item)-o.indexOf(y.item)).map(f=>({ch:'f:'+f.id,f,ano:f.ano,nome:L.QITEMS.find(q=>q[0]===f.item)[1]+(f.red?', reduzida':''),v:L.feeValue(M,f,a,today()),pago:f.estado!=='falta',d:f.dCob}));
  const evs=Object.values(cx.events).filter(e=>e.atl?.[a.id]&&+e.valor).sort((x,y)=>x.data<y.data?1:-1).map(e=>{const x=e.atl[a.id];return{ch:'e:'+e.id,e,nome:`${e.nome}, ${dMes(e.data)}`,v:+(x.v??e.valor)||0,pago:x.estado!=='falta',d:x.d}});
  return{meses,taxas,evs}}
function abrePagar(id){const a=ctx().athletes[id];if(!a)return;UI.volta=UI.folha===vFicha?vFicha:null;UI.pag={id,sel:(dividas()[id]||[]).map(x=>x.ch).filter(c=>c.startsWith('m:')),aberto:null,ult:null};abrir(vPagar)}
function vPagar(){const P=UI.pag,a=ctx().athletes[P.id];if(!a){fechar();return}const cd=CD(),k=K(),T=linhasPag(a),todas=[...T.meses,...T.taxas,...T.evs],S=new Set(P.sel),esc1=todas.filter(x=>S.has(x.ch)),d=soma(dividas()[a.id]);
  const mes=x=>{const st=x.s.st,on=S.has(x.ch),ise=st==='isento'||st==='isentoFixo';return `<button class="mes${on?' on':x.deve?' deve':st==='pago'||ise||x.naoVeio?' fim':''}" data-a="escolhe" data-id="${x.ch}" aria-pressed="${on}" aria-label="${mesNome(x.m)}, ${st==='pago'?'pago':ise?'isento':din(x.v)+(x.deve?', em falta':'')}"><b>${L.mShort(x.m).toLowerCase()}</b><span>${on?din(x.v):st==='pago'?'Pago':ise?'Isento':x.naoVeio?'Não veio':din(x.v)}</span></button>`};
  const lin=x=>`<button class="escolha${S.has(x.ch)?' on':x.pago?' pago':''}" data-a="escolhe" data-id="${esc(x.ch)}" aria-pressed="${S.has(x.ch)}"><i>${ic(I.visto,13,3.4)}</i><span>${esc(x.nome)}</span><b>${x.pago?'Pago':din(x.v)}</b></button>${P.aberto===x.ch?painel(x):''}`;
  const painel=x=>{const ise=x.s&&x.s.st==='isento',nome=x.m?cap(mesNome(x.m)):x.nome;return `<div class="painel">${x.m&&!ise?`<label>${nome}, pago${x.s.d?' a '+dMes(x.s.d):''}<span><input type="number" min="0" step="0.5" inputmode="decimal" data-c="valorPago" data-k="${x.m}" value="${x.s.v}" aria-label="Valor pago">€</span></label>`:`<label>${esc(nome)}${ise?', isento':`, pago ${din(x.v)}${x.d?' a '+dMes(x.d):''}`}</label>`}<div><button class="sal" data-a="anula" data-id="${esc(x.ch)}">Anular ${ise?'isenção':'pagamento'}</button>${ise||x.e?'':`<button data-a="reenvia" data-id="${esc(x.ch)}">Reenviar confirmação</button>`}</div></div>`};
  const ab=T.meses.find(x=>x.ch===P.aberto),anos=[...new Set(T.taxas.map(x=>x.ano))].filter((y,i)=>i===0||y>=today().slice(0,4)||T.taxas.some(x=>x.ano===y&&!x.pago));
  const txAno=y=>{const l=T.taxas.filter(x=>x.ano===y),f=l.filter(x=>!x.pago),tudo=f.length&&f.every(x=>S.has(x.ch));return `<div><div class="cabs"><span>Quotas e seguro ${y}</span>${f.length>1?`<button data-a="escolheAno" data-id="${y}">${tudo?'Tirar tudo':'Escolher tudo, '+din(soma(f))}</button>`:''}</div><div class="linhas">${l.map(lin).join('')}</div></div>`};
  const soMeses=esc1.length&&esc1.every(x=>x.m),U=P.ult,devM=T.meses.some(x=>x.deve);
  folha(ftit(esc(nameOf(a)),d?din(d)+' em falta':'Pagamentos em dia'),`<div class="pagos">${T.meses.length?`<div><div class="cabs"><span>Mensalidades ${L.seasonLabel(k)}</span></div><div class="grelha">${T.meses.map(mes).join('')}</div>${ab?painel(ab):''}</div>`:''}${anos.map(txAno).join('')}${T.evs.length?`<div><div class="cabs"><span>Eventos</span></div><div class="linhas">${T.evs.map(lin).join('')}</div></div>`:''}${todas.length?'':'<p class="vazio">Ainda não há nada para cobrar a este atleta.</p>'}</div>`,
    `<div class="fpag">${U?`<div class="feito" role="status"><span>${esc(U.txt)}</span><button data-a="desfazPag">Desfazer</button></div>${U.msg?`<div class="previa">${esc(U.msg)}</div><button class="cheio" data-a="confirma">Enviar confirmação</button>`:''}`:`${soMeses||(devM&&cd.modelo==='gestao')?`<div class="ligs">${soMeses?`<button data-a="isenta">Marcar ${L.joinPt(esc1.map(x=>mesNome(x.m)))} como isento${esc1.length>1?'s':''}</button>`:'<i></i>'}${devM?`<button data-a="lembra">${a.lemb?'Lembrado a '+dMes(a.lemb):'Enviar lembrete'}</button>`:''}</div>`:''}<div class="total"><div aria-live="polite"><small>${esc1.length===1?'1 pagamento':esc1.length+' pagamentos'}</small><b>${din(soma(esc1))}</b></div><button class="cheio" data-a="regista" ${esc1.length?'':'disabled'}>Registar pagamento</button></div>`}</div>`)}
// guarda e permite desfazer: só mexe na parte deste atleta
function gravaPag(l){const id=UI.pag.id,ant=[];for(const x of l){if(x.t==='m'){const pm=copy(ctx().payments[x.k]||{});ant.push({t:'m',k:x.k,d:pm[id]??null});if(x.d)pm[id]=x.d;else delete pm[id];put('payments',x.k,pm)}
    if(x.t==='f'){ant.push({t:'f',k:x.k,d:copy(ctx().fees[x.k])});put('fees',x.k,x.d)}
    if(x.t==='e'){const ev=copy(ctx().events[x.k]);ant.push({t:'e',k:x.k,d:copy(ev.atl[id])});ev.atl[id]=x.d;put('events',x.k,ev)}}return ant}
const primeiro=a=>nameOf(a).split(' ')[0];
const doDa=(t,a)=>a.sexo?t.replace(/do\(a\)/g,a.sexo==='M'?'do':'da'):t;
function familia(id,k){const a=ctx().athletes[id];if(!a?.irmaos)return[a];const g=a.irmaos.trim().toLowerCase();return Object.values(ctx().athletes).filter(o=>o.id===id||((o.irmaos||'').trim().toLowerCase()===g&&L.enr(o,k))).sort((x,y)=>x.id===id?-1:y.id===id?1:nameOf(x).localeCompare(nameOf(y)))}
function textoMens(tpl,gs,a){const mt=gs.length>1,n=gs.reduce((s,g)=>s+g.items.length,0),nome=mt?L.joinPt(gs.map(g=>primeiro(g.a))):nameOf(a);let t=L.fill(tpl,{nome,clube:nomeClube(CD()),detalhe:mt?L.sibPayDetail(gs.map(g=>({nome:primeiro(g.a),items:g.items}))):L.payDetail(gs[0].items),mens:n>1?'das mensalidades':'da mensalidade'});if(mt)t=t.replace('do(a) '+nome,'dos irmãos '+nome);return doDa(t,a)}
// texto da confirmação; junta os irmãos que pagaram os mesmos meses no mesmo dia
function confirmacao(id,chs){const cx=ctx(),k=K(),a=cx.athletes[id],ms=chs.filter(c=>c[0]==='m').map(c=>c.slice(2)).sort(),fs=chs.filter(c=>c[0]==='f').map(c=>cx.fees[c.slice(2)]),es=chs.filter(c=>c[0]==='e').map(c=>cx.events[c.slice(2)]),marca=[];
  if(!fs.length&&!es.length){const gs=familia(id,k).map(s=>({a:s,items:ms.filter(m=>{const q=cx.payments[m]?.[s.id],p=cx.payments[m]?.[id];return s.id===id||(q?.s==='P'&&(!p?.d||q.d===p.d))}).map(m=>({m,f:L.freqAt(L.enr(s,k),m),v:+cx.payments[m][s.id].v}))})).filter(g=>g.items.length);gs.forEach(g=>g.items.forEach(x=>marca.push(['m',x.m,g.a.id])));return{txt:textoMens(META().msgs?.pag,gs,a),marca}}
  const it=[...ms.map(m=>({label:'mensalidade de '+mesNome(m),v:+cx.payments[m][id].v})),...fs.map(f=>({label:`${f.item==='seg'?'seguro':'quota da '+L.QITEMS.find(q=>q[0]===f.item)[1]} ${f.ano}`,v:+f.v})),...es.map(e=>({label:e.nome,v:+e.atl[id].v}))];ms.forEach(m=>marca.push(['m',m,id]));fs.forEach(f=>marca.push(['f',f.id]));
  return{txt:doDa(L.fill(META().msgs?.quota,{nome:nameOf(a),clube:nomeClube(CD()),detalhe:L.feeDetail(it)}),a),marca}}
function enviaConf(id,chs){const c=confirmacao(id,chs);sendMsg(ctx().athletes[id],c.txt);const pm={};for(const [t,x,at] of c.marca){if(t==='m'){(pm[x]=pm[x]||copy(ctx().payments[x]||{}));if(pm[x][at])pm[x][at].msg=today()}else put('fees',x,{...copy(ctx().fees[x]),msg:today()})}for(const m in pm)put('payments',m,pm[m])}

/* =============== TESTES =============== */
const intervalo=s=>{const a=s.data,b=s.ate&&s.ate!==s.data?s.ate:null,y=a.slice(0,4)!==today().slice(0,4)&&L.seasonOf(a)!==L.seasonOf(today())?' '+a.slice(0,4):'';return (b?(a.slice(0,7)===b.slice(0,7)?`${+a.slice(8)} a ${dMes(b)}`:`${dMes(a)} a ${dMes(b)}`):dMes(a))+y};
const provas=s=>(s.testes||[]).map(id=>(META().tests||[]).find(t=>t.id===id)).filter(Boolean);
const gente=(s,tu)=>athsIn(L.seasonOf(s.data),tu,s.data.slice(0,7)>today().slice(0,7)?null:undefined);
const tents=(s,at,t)=>(s.res?.[at]?.[t]||[]).filter(x=>x!==''&&x!=null);
function vTestes(){const ss=Object.values(ctx().tests).sort((a,b)=>a.data<b.data?1:-1),at=ss.find(s=>!s.fechada);
  const n=s=>Object.keys(s.res||{}).filter(id=>provas(s).some(t=>tents(s,id,t.id).length)).length;
  const cart=s=>{const ps=provas(s),as=(s.turmas||[]).flatMap(t=>gente(s,t)),cols=Math.max(1,as.length);const feitas=ps.map(t=>as.filter(a=>tents(s,a.id,t.id).length>=(+t.tent||1)).length);return `<div class="cartao"><div class="l1"><b>${intervalo(s)}</b><span>${esc(L.joinPt((s.turmas||[]).map(t=>turma(t).nome)))}</span></div>${as.length&&ps.length?`<div class="malha" role="img" aria-label="${feitas.reduce((x,y)=>x+y,0)} de ${as.length*ps.length} provas feitas" style="grid-template-columns:repeat(${cols},minmax(0,18px))${cols>11?';column-gap:4px':''}">${ps.map((t,i)=>as.map((_,j)=>`<i${j<feitas[i]?' class="on"':''}></i>`).join('')).join('')}</div>`:''}<button class="cheio" data-a="sessao" data-id="${esc(s.id)}">Continuar</button></div>`};
  return pagina('testes',ptit('Testes',`<button class="txt" data-a="novaSessao">${ic(I.mais,16)}Nova sessão</button>`),(at?cart(at):'')+(ss.length>(at?1:0)?`<section class="grupo"><h2><span>${at?'Outras sessões':'Sessões'}</span></h2>${ss.filter(s=>s!==at).map(s=>`<button class="lig2" data-a="sessao" data-id="${esc(s.id)}"><span><b>${intervalo(s)}</b><small>${n(s)} atleta${n(s)===1?'':'s'}, ${provas(s).length} teste${provas(s).length===1?'':'s'}${s.fechada?', fechada':''}</small></span>${ic(I.dir,18)}</button>`).join('')}</section>`:at?'':'<p class="vazio">Ainda não há sessões de testes.</p>')+anterior('testes','testCfg','','Escolher os testes da bateria'))}
let CR={on:false,t0:0};
function abreSessao(id){CR.on=false;UI.ts={id,test:null,tu:null,quem:null,txt:'',op:false,log:[]};abrir(vSessao)}
const cheios=(s,at,T)=>tents(s,at,T.id).length>=(+T.tent||1);
function seguinte(s,T,as,de){const l=as.filter(a=>!cheios(s,a.id,T));if(!l.length)return de||as[0]?.id;const m=Math.min(...l.map(a=>tents(s,a.id,T.id).length)),o=l.filter(a=>tents(s,a.id,T.id).length===m),i=as.findIndex(a=>a.id===de);return(o.find(a=>as.indexOf(a)>i)||o[0]).id}
function estado(){const U=UI.ts,s=ctx().tests[U.id];if(!s)return null;const ps=provas(s);if(!ps.some(t=>t.id===U.test))U.test=ps[0]?.id;const T=ps.find(t=>t.id===U.test),tus=s.turmas||[];if(!tus.includes(U.tu))U.tu=tus[0];const as=U.tu?gente(s,U.tu):[];if(T&&!as.some(a=>a.id===U.quem))U.quem=seguinte(s,T,as);return{U,s,ps,T,tus,as}}
const curtoT=t=>t.nome.length<13?t.nome:/zig/i.test(t.nome)?'Zig-zag':/coxo/i.test(t.nome)?'Coxo-femoral':/pike/i.test(t.nome)?'Pike':t.nome.split(' ')[0];
const nT=(v,t)=>L.fmtNum(v,t.dec).replace('-','−');
function vSessao(){const E=estado();if(!E){fechar();return}const{U,s,ps,T,tus,as}=E,lk=!!s.fechada;
  const topo=`<div class="stopo"><button class="fechar" data-a="fechar" aria-label="Voltar aos testes">${ic('<path d="M15 5l-7 7 7 7"/>',22)}</button><h1 class="t22">${intervalo(s)}</h1><button class="txt" data-a="opcoes" aria-expanded="${U.op}">${U.op?'Fechar':'Opções'}</button></div>`;const f=$('#folha'),sc=f.querySelector('.gente')?.scrollTop||0,scl=f.querySelector('.provas')?.scrollLeft||0;let c='';
  if(U.op||!T){const dis=lk?'disabled':'';c=`<div class="lista">${lk?'<p class="vazio">Sessão fechada, só para consulta.</p>':''}<div class="campos">${campo('De',`<input type="date" data-c="tsData" data-k="data" value="${s.data}" ${dis}>`)}${campo('Até',`<input type="date" data-c="tsData" data-k="ate" value="${s.ate||''}" min="${s.data}" ${dis}>`)}<div class="campo dias"><span>Turmas</span><div>${CD().turmas.map(t=>`<button class="pil${tus.includes(t.id)?' on':''}" aria-pressed="${tus.includes(t.id)}" data-a="tsTurma" data-t="${esc(t.id)}" ${dis}>${esc(t.nome)}</button>`).join('')}</div></div><div class="campo dias"><span>Testes</span><div>${(META().tests||[]).map(t=>`<button class="pil${(s.testes||[]).includes(t.id)?' on':''}" aria-pressed="${(s.testes||[]).includes(t.id)}" data-a="tsProva" data-id="${esc(t.id)}" ${dis}>${esc(t.nome)}</button>`).join('')}</div></div></div>${anterior('testes','openTest',s.id,'Imprimir resultados, A4')}<button class="ligacao" data-a="tsFecha">${lk?'Reabrir sessão':'Fechar sessão'}</button>${lk?'':'<button class="limpar" data-a="tsApaga">Apagar sessão</button>'}</div>`}
  else{const nt=+T.tent||1,crono=T.crono||T.un==='s',q=ctx().athletes[U.quem],g=q?tents(s,q.id,T.id):[],ant=q?L.prevResult(ctx().tests,T,q.id,s.data,s.id):null,un=T.un==='°'?'°':' '+T.un,at=Math.min(g.length,nt-1),lg=U.log[U.log.length-1];
    c=`<div class="provas" role="tablist">${ps.map(t=>`<button role="tab" aria-selected="${t.id===T.id}" data-a="prova" data-id="${esc(t.id)}">${esc(curtoT(t))}</button>`).join('')}</div>
    ${lk||!q?'':`<div class="visor">${lg&&lg.t===T.id&&!CR.on?'<button class="txt" data-a="tsDesfaz">Desfazer</button>':''}<b>${esc(nameOf(q))}</b><div class="gr"><span id="crono">${crono?(CR.on?'':'0,00'):esc(U.txt||'0')}</span><small>${esc(T.un)}</small></div><p>${g.length>=nt?'Já tem todas as tentativas, a próxima substitui a última':`Tentativa ${g.length+1} de ${nt}`}${ant!=null?`, da última vez ${nT(ant,T)}${un}`:''}</p></div>`}
    <div class="tcab"><span>${tus.length>1?tus.map(t=>`<button class="pil${t===U.tu?' on':''}" aria-pressed="${t===U.tu}" data-a="tsVe" data-t="${esc(t)}">${esc(turma(t).nome)}</button>`).join(''):''}</span>${nt>1?`<span aria-hidden="true">${Array.from({length:nt},(_,i)=>`<i${i===at&&!lk?' class="on"':''}>T${i+1}</i>`).join('')}</span>`:''}</div>
    <div class="gente">${as.map(a=>{const on=!lk&&a.id===U.quem,v=s.res?.[a.id]?.[T.id]||[],b=L.bestOf(T,v),p=L.prevResult(ctx().tests,T,a.id,s.data,s.id),im=L.improved(T,b,p);return `<button class="${on?'on':''}" ${lk?'tabindex="-1"':`data-a="tsQuem" data-id="${esc(a.id)}"`} aria-pressed="${on}"><b>${esc(nameOf(a))}</b><small>${im?`${im>0?'▲':'▼'} ${nT(Math.abs(b-p),T)}`:''}</small>${Array.from({length:nt},(_,i)=>{const x=v[i],ha=x!==''&&x!=null;return `<i class="${ha&&+x===b?'mel':ha?'':'nao'}">${ha?nT(+x,T):'–'}</i>`}).join('')}</button>`}).join('')||'<p class="vazio">Ninguém inscrito nesta turma.</p>'}</div>
    ${lk||!q?'':`<div class="tpe">${crono?`<button class="grande${CR.on?' para':''}" data-a="cronoB">${CR.on?'Parar':'Começar'}</button>`:`<div class="teclas">${['1','2','3','4','5','6','7','8','9',T.id==='pike'||/pike|negativ/i.test(T.nome+T.prot)?'−':',','0','⌫'].map(x=>`<button data-a="tecla" data-k="${x}" aria-label="${x==='⌫'?'Apagar':x==='−'?'Negativo':x}">${x}</button>`).join('')}</div><button class="grande" data-a="guardaT" ${/\d/.test(U.txt)?'':'disabled'}>Guardar</button>`}</div>`}`}
  f.innerHTML=`${fotoFundo()}<div class="corpo">${topo}${c}</div>`;const x=f.querySelector('.gente');if(x){x.scrollTop=sc;const o=x.querySelector('.on');if(o){const a=o.offsetTop-x.offsetTop,h=o.offsetHeight;if(a<x.scrollTop)x.scrollTop=a;else if(a+h+12>x.scrollTop+x.clientHeight)x.scrollTop=a+h+12-x.clientHeight}}const y=f.querySelector('.provas');if(y)y.scrollLeft=scl;if(CR.on)bate()}
function bate(){cancelAnimationFrame(CR.r);const f=()=>{const e=$('#crono');if(!e||!CR.on)return;e.textContent=((performance.now()-CR.t0)/1000).toFixed(2).replace('.',',');CR.r=requestAnimationFrame(f)};f()}
function gravaT(v){const{U,s,T,as}=estado();if(s.fechada)return;const n=copy(s),nt=+T.tent||1;n.res=n.res||{};const r=(n.res[U.quem]=n.res[U.quem]||{}),arr=(r[T.id]=r[T.id]||[]);U.log.push({t:T.id,at:U.quem,arr:copy(arr)});let i=arr.findIndex(x=>x===''||x==null);if(i<0)i=arr.length<nt?arr.length:nt-1;arr[i]=v;put('tests',n.id,n);U.txt='';U.quem=seguinte(n,T,as,U.quem)}
const mexeT=fn=>{const s=copy(ctx().tests[UI.ts.id]);if(!s||s.fechada)return;fn(s);put('tests',s.id,s)};

/* =============== MAIS =============== */
const MENU=[["Dinheiro", [["abreAnterior|contas", "<path d=\"M4 7h16v12H4zM4 11h16M15 15h2\"/>", "Contas"], ["abreAnterior|contas|openValores", "<path d=\"M4 12V4h8l8 8-8 8zM8.500 8.500h0.010\"/>", "Preços e descontos"], ["abreAnterior|quotas", "<path d=\"M4 5h16v14H4zM8 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4M5.500 15c0.500-2 4.500-2 5 0M14 9h3M14 13h3\"/>", "Quotas e seguro"]]], ["Clube", [["abreAnterior|horarios", "<path d=\"M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2\"/>", "Horários"], ["abreAnterior|aulas|openPausas", "<path d=\"M9 6v12M15 6v12\"/>", "Feriados e pausas"], ["abreAnterior|lotacao", "<path d=\"M8 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6M3 19c0-5 10-5 10 0M16 11.500a2.500 2.500 0 1 0 0-5M16 14.500c3 0 5 1.500 5 4.500\"/>", "Lotação"], ["abreAnterior|config", "<path d=\"M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4M9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4\"/>", "Clube, turmas e graduações"], ["abreAnterior|secretaria|newSeasonM", "<path d=\"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M12 12.500v5M9.500 15h5\"/>", "Nova época"]]], ["Atletas", [["abreAnterior|premios", "<path d=\"M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12M9 14l-1.500 7 4.500-2.500 4.500 2.500L15 14\"/>", "Prémios e pontos"]]], ["Aplicação", [["abreAnterior|mensagens", "<path d=\"M4 5h16v11H10l-4 4v-4H4z\"/>", "Modelos de mensagem"], ["abreAnterior|dados", "<path d=\"M12 4v10M8 10l4 4 4-4M4 16v4h16v-4\"/>", "Dados e cópia de segurança"], ["sair", "<path d=\"M10 4H5v16h5M14 8l4 4-4 4M18 12H9\"/>", "Sair"]]]];
function vMais(){const nk=String(Math.max(...Object.keys(CD().epocas).map(Number))+1);
  return pagina('mais',ptit('Mais'),MENU.map(([h,it])=>{return `<section class="grupo"><h2><span>${h}</span></h2>${it.map(([ac,p,t])=>{const [a,tab,acao]=ac.split('|');return `<button class="menul" data-a="${a}" data-t="${tab||''}" data-ac="${acao||''}">${ic(p,22,1.7)}<span>${t==='Nova época'?`Nova época ${L.seasonLabel(nk)}`:t}</span>${a==='sair'?'':ic(I.dir,18)}</button>`}).join('')}</section>`}).join('')+`<p class="conta2">${esc(DB.user.email)}</p>`)}

Object.assign(A,{
  ir:d=>vaiPara(d.t),
  filtro:d=>{UI.f=d.t;listaAtletas()},
  ficha:d=>{UI.at=d.id;UI.ftab='evo';UI.volta=null;abrir(vFicha)},ftab:d=>{UI.ftab=d.t;vFicha()},
  novoAtleta:()=>irAtual('atletas','newAth'),
  abreAnterior:d=>irAtual(d.t,d.ac,d.id),
  inscrever:d=>{inscreve(d.id);redesenha()},
  mensagem:d=>sendMsg(ctx().athletes[d.id],''),
  diaInsc:d=>{const a=copy(ctx().athletes[UI.at]),e=a.insc[K()],w=+d.w;e.dias=(e.dias||[]).includes(w)?e.dias.filter(x=>x!==w):[...(e.dias||[]),w].sort();put('athletes',a.id,a);vFicha()},
  tiraInsc:()=>{if(!confirm('Tirar a inscrição desta época?'))return;const a=copy(ctx().athletes[UI.at]);delete a.insc[K()];put('athletes',a.id,a);vFicha()},
  apagaAtleta:()=>{const id=UI.at;if(!confirm('Apagar '+N(id)+' e todo o histórico? Para quem só não treina este ano, basta tirar a inscrição.'))return;del('athletes',id);const cx=ctx();
    for(const s of Object.values(cx.sessions))if(s.pres?.[id]){const c=copy(s);delete c.pres[id];put('sessions',c.id,c)}for(const m in cx.payments)if(cx.payments[m][id]){const c=copy(cx.payments[m]);delete c[id];put('payments',m,c)}for(const f of Object.values(cx.fees))if(f.ath===id)del('fees',f.id);A.fechar()},
  pagar:d=>abrePagar(d.id),
  escolhe:d=>{const P=UI.pag,a=ctx().athletes[P.id],T=linhasPag(a),x=[...T.meses,...T.taxas,...T.evs].find(x=>x.ch===d.id);if(!x)return;P.ult=null;if(x.pago||x.s?.st==='pago'||x.s?.st==='isento'){P.aberto=P.aberto===x.ch?null:x.ch}else P.sel=P.sel.includes(x.ch)?P.sel.filter(c=>c!==x.ch):[...P.sel,x.ch];vPagar()},
  escolheAno:d=>{const P=UI.pag,l=linhasPag(ctx().athletes[P.id]).taxas.filter(x=>x.ano===d.id&&!x.pago).map(x=>x.ch),t=l.every(c=>P.sel.includes(c));P.ult=null;P.sel=P.sel.filter(c=>!l.includes(c));if(!t)P.sel.push(...l);vPagar()},
  regista:()=>{const P=UI.pag,a=ctx().athletes[P.id],T=linhasPag(a),l=[...T.meses,...T.taxas,...T.evs].filter(x=>P.sel.includes(x.ch));if(!l.length)return;if(l.some(x=>x.f)&&!a.nasc&&!confirm(`${nameOf(a)} não tem data de nascimento: a quota é calculada como para maiores de 9 anos. Continuar?`))return;
    const t=today(),ant=gravaPag(l.map(x=>x.m?{t:'m',k:x.m,d:{s:'P',v:x.v,d:t}}:x.f?{t:'f',k:x.f.id,d:{...copy(x.f),estado:'cobrado',v:x.v,dCob:t}}:{t:'e',k:x.e.id,d:{...copy(x.e.atl[P.id]),estado:'cobrado',v:x.v,d:t}}));
    const lemb=a.lemb;if(lemb&&!(dividas()[a.id]||[]).some(x=>x.ch[0]==='m'))put('athletes',a.id,{...copy(a),lemb:''});const chs=l.map(x=>x.ch);P.sel=[];P.aberto=null;P.ult={txt:din(soma(l))+' registados',msg:confirmacao(a.id,chs).txt,ant,chs,lemb};vPagar()},
  isenta:()=>{const P=UI.pag,l=linhasPag(ctx().athletes[P.id]).meses.filter(x=>P.sel.includes(x.ch));const ant=gravaPag(l.map(x=>({t:'m',k:x.m,d:{s:'I'}})));P.ult={txt:cap(L.joinPt(l.map(x=>mesNome(x.m))))+(l.length>1?' isentos':' isento'),ant,chs:P.sel};P.sel=[];P.aberto=null;vPagar()},
  anula:d=>{const P=UI.pag,[t,k]=[d.id[0],d.id.slice(2)];let x;if(t==='m')x={t,k,d:null};if(t==='f'){const f=copy(ctx().fees[k]);if(f.estado==='entregue'&&!confirm('Esta quota já foi entregue. Anular mesmo?'))return;f.estado='falta';delete f.v;delete f.dCob;delete f.dEnt;x={t,k,d:f}}if(t==='e'){const y=copy(ctx().events[k].atl[P.id]);if(y.estado==='entregue'&&!confirm('Este valor já foi entregue. Anular mesmo?'))return;y.estado='falta';delete y.d;x={t,k,d:y}}
    const ant=gravaPag([x]);P.aberto=null;P.ult={txt:t==='m'&&ant[0].d?.s==='I'?'Isenção anulada':'Pagamento anulado',ant,chs:[]};vPagar()},
  desfazPag:()=>{const P=UI.pag;gravaPag(P.ult.ant);if(P.ult.lemb)put('athletes',P.id,{...copy(ctx().athletes[P.id]),lemb:P.ult.lemb});P.sel=P.ult.chs;P.ult=null;vPagar()},
  confirma:()=>{const P=UI.pag;enviaConf(P.id,P.ult.chs);P.ult=null;vPagar()},reenvia:d=>enviaConf(UI.pag.id,[d.id]),
  lembra:()=>{const id=UI.pag.id,k=K(),due=L.dueList(CD(),ctx(),k,today().slice(0,7)),gs=familia(id,k).map(a=>({a,items:due.filter(x=>x.id===a.id).map(x=>({m:x.m,f:x.f,v:x.v}))})).filter(g=>g.items.length);if(!gs.length)return;sendMsg(ctx().athletes[id],textoMens(META().msgs?.lemb,gs,ctx().athletes[id]));gs.forEach(g=>put('athletes',g.a.id,{...copy(g.a),lemb:today()}));vPagar()},
  novaSessao:()=>{const M=META(),id='t'+uid(),ts=M.tests||[];put('tests',id,{id,data:today(),turmas:CD().turmas.map(t=>t.id),testes:ts.map(t=>t.id),tent:Object.fromEntries(ts.map(t=>[t.id,+t.tent||1])),res:{}});abreSessao(id)},
  sessao:d=>abreSessao(d.id),opcoes:()=>{CR.on=false;UI.ts.op=!UI.ts.op;vSessao()},
  prova:d=>{CR.on=false;Object.assign(UI.ts,{test:d.id,txt:'',quem:null});vSessao()},tsVe:d=>{CR.on=false;Object.assign(UI.ts,{tu:d.t,txt:'',quem:null});vSessao()},tsQuem:d=>{if(CR.on)return;UI.ts.quem=d.id;UI.ts.txt='';vSessao()},
  cronoB:()=>{if(CR.on){const v=Math.round((performance.now()-CR.t0)/10)/100;CR.on=false;gravaT(v)}else{CR.on=true;CR.t0=performance.now()}vSessao()},
  tecla:d=>{const U=UI.ts,k=d.k;let x=U.txt;if(k==='⌫')x=x.slice(0,-1);else if(k==='−')x=x[0]==='−'?x.slice(1):'−'+x;else if(k===',')x=x.includes(',')||!x?x:x+',';else if(x.length<6)x+=k;U.txt=x;vSessao()},
  guardaT:()=>{const v=parseFloat(UI.ts.txt.replace(',','.').replace('−','-'));if(!isNaN(v))gravaT(v);vSessao()},
  tsDesfaz:()=>{const l=UI.ts.log.pop();mexeT(s=>{if(l.arr.length)s.res[l.at][l.t]=l.arr;else{delete s.res[l.at][l.t];if(!Object.keys(s.res[l.at]).length)delete s.res[l.at]}});UI.ts.quem=l.at;UI.ts.txt='';vSessao()},
  tsTurma:d=>{mexeT(s=>{s.turmas=s.turmas.includes(d.t)?s.turmas.filter(x=>x!==d.t):[...s.turmas,d.t]});vSessao()},tsProva:d=>{mexeT(s=>{s.testes=s.testes.includes(d.id)?s.testes.filter(x=>x!==d.id):[...s.testes,d.id]});vSessao()},
  tsFecha:()=>{const s=copy(ctx().tests[UI.ts.id]);if(s.fechada){if(!confirm('Reabrir a sessão para editar os resultados?'))return;delete s.fechada}else{if(!confirm('Fechar a sessão? Os resultados ficam só para consulta.'))return;s.fechada=today()}put('tests',s.id,s);vSessao()},
  tsApaga:()=>{if(!confirm('Apagar esta sessão de testes?'))return;del('tests',UI.ts.id);A.fechar()},
  sair:()=>{if(confirm('Sair da conta?'))api().logout()}
});
const MUDA={dado:t=>mudaDado(t.dataset.k,t.value),insc:t=>mudaInsc(t.dataset.k,t.value),
  valorPago:t=>{const n=parseFloat(t.value.replace(',','.'));if(isNaN(n)||n<0)return;const pm=copy(ctx().payments[t.dataset.k]||{});if(pm[UI.pag.id]){pm[UI.pag.id].v=n;put('payments',t.dataset.k,pm)}},
  tsData:t=>mexeT(s=>{if(t.dataset.k==='data'&&!t.value)return;s[t.dataset.k]=t.value;if(s.ate&&s.ate<s.data)s.ate=s.data;if(s.ate===s.data||!s.ate)delete s.ate})};
document.addEventListener('change',e=>{const f=MUDA[e.target.dataset?.c];if(!f)return;f(e.target);if(e.target.tagName==='SELECT')e.target.blur()});
document.addEventListener('input',e=>{if(e.target.id==='procura'){UI.q=e.target.value;listaAtletas()}});

/* arrastar a roleta com o dedo */
let D=null,arrastou=false;
document.addEventListener('pointerdown',e=>{arrastou=false;const r=e.target.closest?.('#roleta');if(r&&e.isPrimary)D={x:e.clientX,y:e.clientY,w:r.clientWidth+10,i:idx(),dx:0,on:false}});
document.addEventListener('pointermove',e=>{if(!D)return;let d=e.clientX-D.x;if(!D.on){if(Math.abs(d)<8||Math.abs(d)<Math.abs(e.clientY-D.y))return;D.on=true;arrastou=true;try{$('#roleta').setPointerCapture(e.pointerId)}catch(x){}}
  if((D.i===0&&d>0)||(D.i===DIAS.length-1&&d<0))d*=.3;D.dx=d;const f=$('#fila');if(f){f.classList.add('mexe');f.style.transform=`translateX(${d-D.i*D.w}px)`}});
const larga=()=>{if(!D)return;const q=D;D=null;if(!q.on)return;$('#fila')?.classList.remove('mexe');vai(q.dx<-50?q.i+1:q.dx>50?q.i-1:q.i);setTimeout(()=>{arrastou=false;if(suja)onData()},60)};
document.addEventListener('pointerup',larga);document.addEventListener('pointercancel',larga);

/* ---------- arranque ---------- */
// não redesenha por cima de quem está a escrever ou a arrastar
const ocupado=()=>{const e=document.activeElement;return D?.on||CR.on||!!e?.closest?.('[data-c]')||(e?.tagName==='INPUT'&&e.id!=='procura'&&e.value!==e.defaultValue)};
function onData(){_ctx=null;if(ocupado()){suja=true;return}suja=false;if(UI.club&&DB.clubsLoaded&&!DB.clubs[UI.club]?.doc)UI.club=null;
  if(UI.folha&&UI.club){const n=document.activeElement?.id==='nota';UI.folha();if(n)$('#nota')?.focus()}else{const n=document.activeElement?.id;if(n==='procura')listaAtletas();else{render();if(n==='nova')$('#nova')?.focus()}}}
document.addEventListener('focusout',()=>setTimeout(()=>{if(suja)onData()},60));
addEventListener('online',onData);addEventListener('offline',onData);
// a app pode ficar aberta de um dia para o outro
let hoje=today();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&today()!==hoje){hoje=today();UI.dia=null;onData()}});
init(FIREBASE,onData,DEMO).catch(e=>{$('#view').innerHTML=`<div class="espera">Não foi possível carregar a app. Na primeira utilização precisas de internet.<br>${esc(e.message)}</div>`});
if('serviceWorker' in navigator&&!DEMO)navigator.serviceWorker.register('sw.js').catch(()=>{});
