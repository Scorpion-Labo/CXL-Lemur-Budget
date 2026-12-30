/* CXL Lemur Budget: calculations and QuickBooks export reader. No figures are kept in this file. */
(function(root){
const MON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
const ymAdd=(s,k)=>{let y=+s.slice(0,4),q=+s.slice(5,7)-1+k;y+=Math.floor(q/12);q=((q%12)+12)%12;return y+'-'+String(q+1).padStart(2,'0')};
const months=(a,b)=>{const r=[];for(let m=a;m<=b&&r.length<240;m=ymAdd(m,1))r.push(m);return r};
const label=s=>MON[+s.slice(5,7)-1].replace(/^./,c=>c.toUpperCase())+' '+s.slice(2,4);
const cents=x=>Math.round((+x||0)*100)/100;
const num=v=>{if(typeof v==='number')return isFinite(v)?v:null;if(v==null)return null;let s=String(v).trim();if(!s)return null;const neg=/^\(.*\)$/.test(s)||/^-/.test(s)||/-$/.test(s);s=s.replace(/[()$,\s\-]/g,'');if(!/^\d*\.?\d+$|^\d+\.$/.test(s))return null;return (neg?-1:1)*parseFloat(s)};
const ym=v=>{if(v instanceof Date&&!isNaN(v)){const d=new Date(v.getTime()+432e5);return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')}
 if(v==null||typeof v==='number')return null;const s=String(v).toLowerCase(),m=s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\b[^a-z]*?(?:[a-z]*[^a-z]*?)?(20\d\d)/);if(/total/.test(s))return null;if(m)return m[2]+'-'+String(MON.indexOf(m[1])+1).padStart(2,'0');const i=s.match(/^(20\d\d)-(\d\d)/);return i?i[1]+'-'+i[2]:null};
/* rows = array of arrays, as read from the QuickBooks "Statement of Activity by Month" export.
   Income and expense come from the file's own sections. An income account without a number is kept as "4-name"; a numbered one outside the 4xxxx range is marked i:1.
   Accounts are read down to Net Operating Revenue (or Net Revenue when the file has no such row). Amounts below it, under Other Revenue or Other Expenditures, are listed in "other" and not imported. */
const SI=/^(other )?(revenue|income)s?$/i,SE=/^(other )?(expenditures?|expenses?)$|^cost of (goods sold|sales)$/i;
function parseQBO(rows){
 let h=-1,cols=[];
 rows.slice(0,25).forEach((r,i)=>{const c=[];(r||[]).forEach((v,j)=>{if(j>0){const m=ym(v);if(m)c.push([j,m])}});if(c.length>cols.length){h=i;cols=c}});
 if(h<0)return{error:'No month columns were found. Export the Statement of Activity with columns by month.'};
 const seen={};for(const c of cols){if(seen[c[1]])return{error:'The month '+label(c[1])+' appears twice in the file.'};seen[c[1]]=1}
 const title=rows.slice(0,h+1).flat().filter(v=>typeof v==='string'&&v.trim()&&!ym(v)&&!/^total$/i.test(v.trim())).join(' · ');
 const acc={},tot={},other=[];let done=false,after=false,sec=null,first=Math.min(...cols.map(c=>c[0]));cols.forEach(c=>tot[c[1]]={inc:null,net:null});
 for(const r of rows.slice(h+1)){if(done)break;const lab=(r||[]).slice(0,first).map(v=>v==null?'':String(v).trim()).filter(Boolean).join(' ').trim();if(!lab)continue;
  const vals=cols.map(c=>num(r[c[0]]));
  if(after){if(/^net (revenue|income)$/i.test(lab)){done=true;continue}if(/^(total\b|net other\b)/i.test(lab)||SI.test(lab)||SE.test(lab))continue;cols.forEach((c,i)=>{const x=cents(vals[i]);if(x)other.push({n:lab,m:c[1],v:x})});continue}
  if(SI.test(lab)){sec='inc';continue}if(SE.test(lab)){sec='exp';continue}
  if(/^total (for )?(revenue|income)s?$/i.test(lab)){cols.forEach((c,i)=>tot[c[1]].inc=cents(vals[i]));continue}
  if(/^net operating (revenue|income)$/i.test(lab)){cols.forEach((c,i)=>tot[c[1]].net=cents(vals[i]));after=true;continue}
  if(/^net (revenue|income)$/i.test(lab)){cols.forEach((c,i)=>tot[c[1]].net=cents(vals[i]));done=true;continue}
  if(/^(total\b|gross profit|accrual basis|cash basis)/i.test(lab)||vals.every(v=>v==null))continue;
  const m=lab.match(/^(\d{4,6})\b\s*(.*)$/),k=m?m[1]:(sec==='inc'&&!/^4/.test(lab)?'4-':'')+lab.replace(/[~*/[\]`]/g,' ').slice(0,80);
  acc[k]=acc[k]||{n:m?m[2]:lab,m:{}};if(sec==='inc'&&!/^4/.test(k))acc[k].i=1;cols.forEach((c,i)=>{const x=cents(vals[i]);if(x)acc[k].m[c[1]]=cents((acc[k].m[c[1]]||0)+x)})}
 if(!done&&!after)return{error:'The "Net Revenue" or "Net Income" row was not found, so the file cannot be checked against its own totals.'};
 const ms=cols.map(c=>c[1]).sort();
 return{title,months:ms,acc,tot,other,ties:tie(acc,tot,ms)}}
/* v0.9.3: a QuickBooks transaction detail by account, for the whole organization, with a Class column. Only totals by class, account and month are kept: no name, no description, no transaction */
function glDay(v){if(v==null||v==='')return null;const iso=t=>t.getUTCFullYear()+'-'+String(t.getUTCMonth()+1).padStart(2,'0')+'-'+String(t.getUTCDate()).padStart(2,'0');if(v instanceof Date)return isNaN(v)?null:iso(new Date(v.getTime()+12*3600e3));if(typeof v==='number')return v<20000||v>80000?null:iso(new Date(Math.round((v-25569)*864e5)+12*3600e3));const s=String(v).trim();let m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);if(m)return +m[1]>=1&&+m[1]<=12&&+m[2]>=1&&+m[2]<=31?m[3]+'-'+m[1].padStart(2,'0')+'-'+m[2].padStart(2,'0'):null;m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);return m&&+m[2]>=1&&+m[2]<=12?m[1]+'-'+m[2]+'-'+m[3]:null}
function glMonth(v){const x=glDay(v);return x?x.slice(0,7):null}
function parseGL(rows,keep){rows=Array.isArray(rows)?rows:[];let h=-1,ix=null;const tx={},txt=(v,n)=>v==null?'':String(v).replace(/\s+/g,' ').trim().slice(0,n);
 for(let i=0;i<Math.min(rows.length,40)&&h<0;i++){const r=(rows[i]||[]).map(c=>c==null?'':String(c).trim().toLowerCase()),dd=r.findIndex(x=>x==='transaction date'||x==='date'),a=r.indexOf('amount');if(dd>=0&&a>=0){h=i;ix={d:dd,a,c:r.findIndex(x=>x==='class full name'||x==='class'),t:r.findIndex(x=>x==='transaction type'||x==='type'),u:r.findIndex(x=>x==='num'||x==='no.'),n:r.indexOf('name'),m:r.findIndex(x=>x==='description'||x==='memo/description'||x==='memo')}}}
 if(h<0)return{error:'The columns "Transaction date" and "Amount" were not found. In QuickBooks run Transaction Detail by Account and export it to Excel.'};
 if(ix.c<0)return{error:'The file has no Class column. Add the column "Class full name" to the report in QuickBooks, then export it again.'};
 const title=rows.slice(0,h).flat().filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim()).join(' · ').slice(0,200),by={},none={n:0,v:0};let acct='',n=0,lo='',hi='',bad=0;
 for(const r of rows.slice(h+1)){if(!r)continue;const a0=r[0]==null?'':String(r[0]).trim(),dv=r[ix.d];
  if(dv==null||dv===''){if(a0&&!/^total\b/i.test(a0)&&!/^(accrual|cash) basis/i.test(a0)&&a0.length<=120)acct=a0;continue}
  const m=glMonth(dv),x=num(r[ix.a]);if(!m||!acct||x==null){bad++;continue}
  const q=acct.match(/^(\d{4,6})\b\s*(.*)$/),inc=!q&&/income|revenue/i.test(acct),k=q?q[1]:(inc?'4-':'')+acct.replace(/[~*/[\]`.]/g,' ').slice(0,80),c=r[ix.c]==null?'':String(r[ix.c]).trim().slice(0,160);
  n++;if(!lo||m<lo)lo=m;if(!hi||m>hi)hi=m;if(!c){none.n++;none.v=cents(none.v+x);continue}
  const B=by[c]=by[c]||{},e=B[k]=B[k]||{n:q?q[2]:acct,m:{},...(inc?{i:1}:{})};e.m[m]=cents((e.m[m]||0)+x);
  if(keep)(tx[c]=tx[c]||[]).push({d:glDay(dv),t:ix.t<0?'':txt(r[ix.t],30),u:ix.u<0?'':txt(r[ix.u],30),n:ix.n<0?'':txt(r[ix.n],80),m:ix.m<0?'':txt(r[ix.m],120),a:k,v:cents(x)})}
 if(!n)return{error:'No transaction was found in this file.'};
 const ms=[];for(let m=lo;m<=hi&&ms.length<240;m=ymAdd(m,1))ms.push(m);
 return{title,months:ms,by,n,none,bad,...(keep?{tx}:{})}}
const isInc=(c,a)=>!!(a&&a.i)||/^4/.test(c);
function tie(acc,tot,ms){return ms.map(m=>{let i=0,e=0;for(const c in acc){const x=acc[c].m[m]||0;isInc(c,acc[c])?i+=x:e+=x}const t=tot[m]||{};return{m,inc:t.inc==null?0:cents(i-t.inc),net:t.net==null?0:cents(i-e-t.net)}})}
/* p = program, f = forecast, a = actuals, gm = shared account map */
function calc(p,f,a,gm){f=f||{};a=a||{};gm=gm||{};const M=months(p.start,p.end),closed=p.closed||'',nC=M.filter(m=>m<=closed).length,U='Not mapped',fl=f.lines||{};
 const names=[...new Set([...(p.lines||[]),...Object.keys(p.budget||{}),...Object.keys(fl)])],L={};names.forEach(l=>L[l]=M.map(()=>0));
 const inc=M.map(()=>0),un={};
 M.forEach((m,i)=>{if(i>=nC){inc[i]=+(f.inc||{})[m]||0;names.forEach(l=>L[l][i]=+((fl[l]||{})[m])||0)}});
 for(const c in a.acc||{}){const to=((p.map||{})[c]||undefined)??gm[c];M.slice(0,nC).forEach((m,i)=>{const x=a.acc[c].m[m]||0;if(!x)return;if(to==='Income')inc[i]+=x;else if(to==='(ignore)')return;else if(to&&to!==''){(L[to]=L[to]||M.map(()=>0))[i]+=isInc(c,a.acc[c])?-x:x}else{un[c]=(un[c]||0)+x;if(isInc(c,a.acc[c]))inc[i]+=x;else(L[U]=L[U]||M.map(()=>0))[i]+=x}})}
 const ex=p.ohEx||[],r=(+p.ohRate||0)/100,dir=M.map((_,i)=>cents(Object.values(L).reduce((s,v)=>s+v[i],0)));
 /* v0.9.0: a project whose IC comes from its awards (p.icSrc 'awards'). From the month p.icFrom its overhead is the IC of its awards, written into the forecast by Finance's app (f.ohAw). Before that month the overhead rule still counts, unless months are typed (p.ohFz): then the typed months count and the others are 0 */
 const aw=p.icSrc==='awards',icFrom=aw?(p.icFrom||''):'',fz=aw&&p.ohFz&&typeof p.ohFz==='object'&&Object.keys(p.ohFz).length?p.ohFz:null,fa=f.ohAw||{};
 const oh=M.map((m,i)=>{if(aw&&m>=icFrom)return cents(+fa[m]||0);if(fz)return cents(+fz[m]||0);const ov=(f.oh||{})[m];if(p.ohBase==='manual')return i<nC?0:+ov||0;if(p.ohBase==='income')return cents(inc[i]*r);if(p.ohBase==='direct')return cents((dir[i]-ex.reduce((s,l)=>s+(L[l]?L[l][i]:0),0))*r);return 0});
 const tot=dir.map((x,i)=>cents(x+oh[i])),net=tot.map((x,i)=>cents(inc[i]-x));let b=+p.opening||0;const bal=net.map(x=>b=cents(b+x));
 const A=v=>cents(v.slice(0,nC).reduce((s,x)=>s+x,0)),F=v=>cents(v.slice(nC).reduce((s,x)=>s+x,0));
 const missing=M.slice(0,nC).filter(m=>!(a.tot||{})[m]),ties=tie(a.acc||{},a.tot||{},M.slice(0,nC).filter(m=>(a.tot||{})[m])).filter(t=>Math.abs(t.inc)>.005||Math.abs(t.net)>.005);
 return{M,nC,L,inc,dir,oh,tot,net,bal,A,F,un,missing,ties}}
/* what changes in already saved months if this file is saved */
function diff(old,neu,ms,closed){const out=[];const O=(old||{}).acc||{};for(const c of new Set([...Object.keys(O),...Object.keys(neu)]))for(const m of ms){if(!((old||{}).tot||{})[m])continue;const x=(O[c]||{m:{}}).m[m]||0,y=(neu[c]||{m:{}}).m[m]||0;if(Math.abs(x-y)>.005)out.push({c,n:(neu[c]||O[c]).n,m,was:x,now:y,closed:m<=(closed||'')})}return out}
function merge(old,neu,ms,tot){const acc={};for(const [c,v] of Object.entries((old||{}).acc||{})){const m={};for(const k in v.m)if(!ms.includes(k))m[k]=v.m[k];if(Object.keys(m).length)acc[c]={n:v.n,m,...(v.i?{i:1}:{})}}for(const [c,v] of Object.entries(neu)){if(!Object.keys(v.m).length)continue;acc[c]={n:v.n,m:{...(acc[c]||{m:{}}).m,...v.m},...(v.i?{i:1}:{})}}return{acc,tot:{...((old||{}).tot||{}),...tot}}}
/* stored data is read defensively: an amount under a month must be a number; damaged parts are left out. Returns what was found, in plain words. */
const MK=/^\d{4}-\d\d[ab]?$/,obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),ml=k=>label(k.slice(0,7))+(k.length>7?' ('+(k.endsWith('a')?'1-14':'15-31')+')':'');
function tidy(c,doc){const bad=[],say=(w,t)=>{if(bad.length<40)bad.push(w?w+': '+t:t)};if(!obj(doc))return bad;
 const amt=(o,w)=>{for(const k of Object.keys(o)){const v=o[k];if(!MK.test(k)){if(obj(v))amt(v,w);continue}
   if(typeof v==='number'){if(!isFinite(v)){delete o[k];say(w,ml(k)+' is not a number and counts as 0')}}
   else if(obj(v))amt(v,w);else if(v==null)delete o[k];
   else{const x=typeof v==='string'?num(v):null;if(x==null){delete o[k];say(w,ml(k)+' holds "'+String(v).slice(0,24)+'", which is not a number; it counts as 0')}else{o[k]=x;say(w,ml(k)+' was stored as text and is read as '+x)}}}};
 const map=(o,k,w)=>{if(o[k]===undefined)return false;if(!obj(o[k])){o[k]={};say(w,'could not be read and counts as 0');return false}return true};
 if(c==='forecast'){
  if(map(doc,'rows','Budget lines'))for(const k of Object.keys(doc.rows)){const r=doc.rows[k];if(!obj(r)){delete doc.rows[k];say('Budget line '+k,'could not be read and is left out');continue}
   ['l','c','d','p'].forEach(f=>{if(typeof r[f]!=='string')r[f]=r[f]==null?'':String(r[f])});const w='Budget line "'+(r.d||k)+'"';if(!obj(r.m)){if(r.m!==undefined)say(w,'its months could not be read and count as 0');r.m={}}amt(r.m,w)}
  if(map(doc,'inc','Income'))amt(doc.inc,'Income');if(map(doc,'oh','Overhead'))amt(doc.oh,'Overhead');
  if(map(doc,'lines','Forecast lines'))for(const l of Object.keys(doc.lines)){const w='Line "'+l+'"';if(!obj(doc.lines[l])){doc.lines[l]={};say(w,'could not be read and counts as 0')}else amt(doc.lines[l],w)}}
 else if(c==='actuals'){
  if(map(doc,'acc','Accounts'))for(const k of Object.keys(doc.acc)){const a=doc.acc[k],w='Account '+k;if(!obj(a)){delete doc.acc[k];say(w,'could not be read and is left out');continue}if(typeof a.n!=='string')a.n=a.n==null?'':String(a.n);if(!obj(a.m)){if(a.m!==undefined)say(w,'its months could not be read and count as 0');a.m={}}amt(a.m,w)}
  if(map(doc,'tot','QuickBooks totals'))for(const m of Object.keys(doc.tot)){const t=doc.tot[m];if(!obj(t)){delete doc.tot[m];say('QuickBooks totals',ml(m)+' could not be read');continue}['inc','net'].forEach(f=>{const v=t[f];if(v==null||typeof v==='number'&&isFinite(v))return;const x=typeof v==='string'?num(v):null;t[f]=x;say('QuickBooks totals',ml(m)+(x==null?' could not be read':' was stored as text and is read as '+x))})}}
 else amt(doc,c==='cash'?'Cash flow model':'');
 return bad}
/* 'v0.5.3' against 'v0.5.10': below 0 when a is older */
const vcmp=(a,b)=>{const p=v=>String(v||'').replace(/^v/,'').split('.').map(x=>+x||0),x=p(a),y=p(b);for(let i=0;i<Math.max(x.length,y.length);i++){const d=(x[i]||0)-(y[i]||0);if(d)return d}return 0};
root.Engine={months,ymAdd,label,num,cents,parseQBO,parseGL,calc,diff,merge,isInc,tidy,vcmp};
})(typeof window==='undefined'?globalThis:window);
