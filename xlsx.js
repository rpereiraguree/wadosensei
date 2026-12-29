// Folhas de Excel sem bibliotecas: lê e escreve o zip, preenche o impresso da associação ou cria uma lista simples.
const enc=new TextEncoder(),dec=new TextDecoder();
const TAB=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc=b=>{let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=TAB[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
async function abreZip(buf){const b=new Uint8Array(buf),v=new DataView(buf);let e=b.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('zip');
  const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);const o=[];
  for(let i=0;i<n;i++){if(v.getUint32(p,true)!==0x02014b50)throw Error('zip');const met=v.getUint16(p+10,true),tam=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),lo=v.getUint32(p+42,true),nome=dec.decode(b.subarray(p+46,p+46+nl));
    const ini=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true),d=b.slice(ini,ini+tam);o.push([nome,met===0?d:met===8?new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()):(()=>{throw Error('zip')})()]);p+=46+nl+xl+cl}
  return new Map(o)}
function fazZip(m){const ps=[],cs=[];let off=0,ct=0;for(const [nome,d0] of m){const d=typeof d0==='string'?enc.encode(d0):d0,n=enc.encode(nome),c=crc(d),h=new Uint8Array(30+n.length),v=new DataView(h.buffer);
    v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,0x21,true);v.setUint32(14,c,true);v.setUint32(18,d.length,true);v.setUint32(22,d.length,true);v.setUint16(26,n.length,true);h.set(n,30);
    const k=new Uint8Array(46+n.length),w=new DataView(k.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,0x21,true);w.setUint32(16,c,true);w.setUint32(20,d.length,true);w.setUint32(24,d.length,true);w.setUint16(28,n.length,true);w.setUint32(42,off,true);k.set(n,46);
    ps.push(h,d);cs.push(k);off+=h.length+d.length;ct+=k.length}
  const f=new Uint8Array(22),z=new DataView(f.buffer);z.setUint32(0,0x06054b50,true);z.setUint16(8,m.size,true);z.setUint16(10,m.size,true);z.setUint32(12,ct,true);z.setUint32(16,off,true);
  return new Blob([...ps,...cs,f],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
const NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main',liso=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
const colN=r=>[...r.replace(/\d/g,'')].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0),colL=n=>n>26?colL(Math.floor((n-1)/26))+colL((n-1)%26+1):String.fromCharCode(64+n);
/* d: {atividade, clube:[nomes possíveis], local, data, linhas:[{nome,idade,vert,atual,para,vEx,vEst,vCin,cinto,nota}]} */
export async function preenche(buf,d){const z=await abreZip(buf),P=new DOMParser(),ler=n=>P.parseFromString(dec.decode(z.get(n)),'application/xml');
  const ss=z.has('xl/sharedStrings.xml')?[...ler('xl/sharedStrings.xml').getElementsByTagNameNS(NS,'si')].map(s=>[...s.getElementsByTagNameNS(NS,'t')].filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('')):[];
  const listas=new Map(ss.map(s=>[liso(s),s])),daLista=x=>listas.get(liso(x))??x;
  const txt=c=>{const v=c?.getElementsByTagNameNS(NS,'v')[0]?.textContent;return !c?'':c.getAttribute('t')==='s'?ss[+v]||'':c.getAttribute('t')==='inlineStr'?c.textContent:v||''};
  for(const nome of [...z.keys()].filter(n=>/^xl\/worksheets\/[^/]+\.xml$/.test(n)).sort()){const doc=ler(nome),rows=[...doc.getElementsByTagNameNS(NS,'row')],cel=r=>[...r.children].filter(c=>c.localName==='c');
    let cab=null,col={};for(const r of rows){const m={};for(const c of cel(r)){const t=liso(txt(c)),n=colN(c.getAttribute('r'));if(t==='nome')m.nome=n;else if(t==='idade')m.idade=n;else if(t.startsWith('ludico'))m.vert=n;else if(/^graduacao\s+atual/.test(t))m.atual=n;else if(t==='exame para')m.para=n;else if(t==='valor exame')m.vEx=n;else if(t==='valor estagio')m.vEst=n;else if(t==='valor cinto')m.vCin=n;else if(t==='tamanho cinto')m.cinto=n;else if(t==='total')m.total=n}if(m.nome&&m.para&&m.atual){cab=r;col=m;break}}
    if(!cab)continue;
    const poe=(r,n,v)=>{const ref=colL(n)+r.getAttribute('r');let c=cel(r).find(x=>x.getAttribute('r')===ref);if(!c){if(v===''||v==null)return;c=doc.createElementNS(NS,'c');c.setAttribute('r',ref);r.insertBefore(c,cel(r).find(x=>colN(x.getAttribute('r'))>n)||null)}while(c.firstChild)c.firstChild.remove();c.removeAttribute('t');if(v===''||v==null)return;
      if(typeof v==='number'){const e=doc.createElementNS(NS,'v');e.textContent=v;c.append(e)}else{c.setAttribute('t','inlineStr');const i=doc.createElementNS(NS,'is'),t=doc.createElementNS(NS,'t');t.textContent=v;t.setAttribute('xml:space','preserve');i.append(t);c.append(i)}};
    const total=(r,v)=>{const c=cel(r).find(x=>x.getAttribute('r')===colL(col.total)+r.getAttribute('r'));if(!c)return;let e=c.getElementsByTagNameNS(NS,'v')[0];if(!e){e=doc.createElementNS(NS,'v');c.append(e)}e.textContent=v};
    // cabeçalho: o valor fica na célula a seguir à etiqueta
    const cabs={atividade:d.atividade,'nome do clube':d.clube.map(x=>listas.get(liso(x))).find(Boolean)||d.clube[0],local:daLista(d.local),data:d.data};
    for(const r of rows){if(r===cab)break;for(const c of cel(r)){const t=liso(txt(c)).replace(/:$/,'');if(t in cabs&&cabs[t])poe(r,colN(c.getAttribute('r'))+1,cabs[t])}}
    const tab=[];for(const r of rows.slice(rows.indexOf(cab)+1)){if(cel(r).some(c=>/^total/.test(liso(txt(c)))))break;if(col.total&&!cel(r).some(c=>c.getAttribute('r')===colL(col.total)+r.getAttribute('r')))break;tab.push(r)}
    if(d.linhas.length>tab.length)throw Error('cheio:'+tab.length);
    let soma=0;tab.forEach((r,i)=>{const x=d.linhas[i]||{};for(const k of ['nome','idade','vert','atual','para','vEx','vEst','vCin','cinto'])if(col[k])poe(r,col[k],typeof x[k]==='string'?daLista(x[k]):x[k]);const t=(x.vEx||0)+(x.vEst||0)+(x.vCin||0);soma+=t;if(col.total){total(r,t);poe(r,col.total+1,x.nota||'')}});
    const ft=rows[rows.indexOf(tab[tab.length-1])+1];if(ft&&col.total)total(ft,soma);
    const S=new XMLSerializer();z.set(nome,S.serializeToString(doc));z.delete('xl/calcChain.xml');
    const wb=ler('xl/workbook.xml'),cp=wb.getElementsByTagNameNS(NS,'calcPr')[0];if(cp){cp.setAttribute('fullCalcOnLoad','1');z.set('xl/workbook.xml',S.serializeToString(wb))}
    for(const [f,re] of [['[Content_Types].xml',/<Override[^>]*calcChain[^>]*\/>/g],['xl/_rels/workbook.xml.rels',/<Relationship [^>]*calcChain[^>]*\/>/g]])z.set(f,dec.decode(z.get(f)).replace(re,''));
    return fazZip(z)}
  throw Error('impresso')}
export function lista(d){const x=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),L=[],H=['Nº','Nome','Idade','Vertente','Graduação atual','Exame para','Valor exame','Valor estágio','Valor cinto','Tamanho cinto','Total','Nota'];
  const lin=(cs,s)=>{const n=L.length+1;L.push(`<row r="${n}">${cs.map((v,i)=>v===''||v==null?'':typeof v==='object'?`<c r="${colL(i+1)}${n}" s="1"><f>${v.f}</f><v>${v.v}</v></c>`:typeof v==='number'?`<c r="${colL(i+1)}${n}"${s?` s="${s}"`:''}><v>${v}</v></c>`:`<c r="${colL(i+1)}${n}" t="inlineStr"${s?` s="${s}"`:''}><is><t>${x(v)}</t></is></c>`).join('')}</row>`)};
  lin([d.atividade],1);lin([[d.clube[0],d.local,d.data].filter(Boolean).join(', ')]);lin([]);lin(H,1);const t=r=>(r.vEx||0)+(r.vEst||0)+(r.vCin||0);
  d.linhas.forEach((r,i)=>{const n=L.length+1;lin([i+1,r.nome,r.idade,r.vert,r.atual,r.para,r.vEx,r.vEst,r.vCin,r.cinto,{f:`G${n}+H${n}+I${n}`,v:t(r)},r.nota])});
  if(d.linhas.length)lin(['','','','','','','','','','Total',{f:`SUM(K5:K${L.length})`,v:d.linhas.reduce((s,r)=>s+t(r),0)}],1);
  const X='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',K='http://schemas.openxmlformats.org/package/2006/';
  return fazZip(new Map([['[Content_Types].xml',`${X}<Types xmlns="${K}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels',`${X}<Relationships xmlns="${K}relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],['xl/workbook.xml',`${X}<workbook xmlns="${NS}" xmlns:r="${R}"><sheets><sheet name="Inscrições" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels',`${X}<Relationships xmlns="${K}relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',`${X}<styleSheet xmlns="${NS}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`],
    ['xl/worksheets/sheet1.xml',`${X}<worksheet xmlns="${NS}"><cols><col min="1" max="1" width="5" customWidth="1"/><col min="2" max="2" width="32" customWidth="1"/><col min="3" max="3" width="7" customWidth="1"/><col min="4" max="6" width="20" customWidth="1"/><col min="7" max="11" width="13" customWidth="1"/><col min="12" max="12" width="36" customWidth="1"/></cols><sheetData>${L.join('')}</sheetData></worksheet>`]]))}
