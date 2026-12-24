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
/* rows = array of arrays, as read from the QuickBooks "Statement of Activity by Month" export */
function parseQBO(rows){
 let h=-1,cols=[];
 rows.slice(0,25).forEach((r,i)=>{const c=[];(r||[]).forEach((v,j)=>{if(j>0){const m=ym(v);if(m)c.push([j,m])}});if(c.length>cols.length){h=i;cols=c}});
 if(h<0)return{error:'No month columns were found. Export the Statement of Activity with columns by month.'};
 const seen={};for(const c of cols){if(seen[c[1]])return{error:'The month '+label(c[1])+' appears twice in the file.'};seen[c[1]]=1}
 const title=rows.slice(0,h+1).flat().filter(v=>typeof v==='string'&&v.trim()&&!ym(v)&&!/^total$/i.test(v.trim())).join(' · ');
 const acc={},tot={};let done=false,first=Math.min(...cols.map(c=>c[0]));cols.forEach(c=>tot[c[1]]={inc:null,net:null});
 for(const r of rows.slice(h+1)){if(done)break;const lab=(r||[]).slice(0,first).map(v=>v==null?'':String(v).trim()).filter(Boolean).join(' ').trim();if(!lab)continue;
  const vals=cols.map(c=>num(r[c[0]]));
  if(/^total (for )?(revenue|income)$/i.test(lab)){cols.forEach((c,i)=>tot[c[1]].inc=cents(vals[i]));continue}
  if(/^net (operating )?(revenue|income)$/i.test(lab)){cols.forEach((c,i)=>tot[c[1]].net=cents(vals[i]));done=true;continue}
  if(/^(total\b|gross profit|accrual basis|cash basis)/i.test(lab)||vals.every(v=>v==null))continue;
  const m=lab.match(/^(\d{4,6})\b\s*(.*)$/),k=m?m[1]:lab.replace(/[~*/[\]`]/g,' ').slice(0,80);
  acc[k]=acc[k]||{n:m?m[2]:lab,m:{}};cols.forEach((c,i)=>{const x=cents(vals[i]);if(x)acc[k].m[c[1]]=cents((acc[k].m[c[1]]||0)+x)})}
 if(!done)return{error:'The "Net Revenue" or "Net Income" row was not found, so the file cannot be checked against its own totals.'};
 const ms=cols.map(c=>c[1]).sort();
 return{title,months:ms,acc,tot,ties:tie(acc,tot,ms)}}
const isInc=c=>/^4/.test(c);
function tie(acc,tot,ms){return ms.map(m=>{let i=0,e=0;for(const c in acc){const x=acc[c].m[m]||0;isInc(c)?i+=x:e+=x}const t=tot[m]||{};return{m,inc:t.inc==null?0:cents(i-t.inc),net:t.net==null?0:cents(i-e-t.net)}})}
/* p = program, f = forecast, a = actuals, gm = shared account map */
function calc(p,f,a,gm){f=f||{};a=a||{};gm=gm||{};const M=months(p.start,p.end),closed=p.closed||'',nC=M.filter(m=>m<=closed).length,U='Not mapped',fl=f.lines||{};
 const names=[...new Set([...(p.lines||[]),...Object.keys(p.budget||{}),...Object.keys(fl)])],L={};names.forEach(l=>L[l]=M.map(()=>0));
 const inc=M.map(()=>0),un={};
 M.forEach((m,i)=>{if(i>=nC){inc[i]=+(f.inc||{})[m]||0;names.forEach(l=>L[l][i]=+((fl[l]||{})[m])||0)}});
 for(const c in a.acc||{}){const to=(p.map||{})[c]??gm[c];M.slice(0,nC).forEach((m,i)=>{const x=a.acc[c].m[m]||0;if(!x)return;if(to==='Income')inc[i]+=x;else if(to==='(ignore)')return;else if(to&&to!==''){(L[to]=L[to]||M.map(()=>0))[i]+=isInc(c)?-x:x}else{un[c]=(un[c]||0)+x;if(isInc(c))inc[i]+=x;else(L[U]=L[U]||M.map(()=>0))[i]+=x}})}
 const ex=p.ohEx||[],r=(+p.ohRate||0)/100,dir=M.map((_,i)=>cents(Object.values(L).reduce((s,v)=>s+v[i],0)));
 const oh=M.map((m,i)=>{const ov=(f.oh||{})[m];if(p.ohBase==='manual')return i<nC?0:+ov||0;if(p.ohBase==='income')return cents(inc[i]*r);if(p.ohBase==='direct')return cents((dir[i]-ex.reduce((s,l)=>s+(L[l]?L[l][i]:0),0))*r);return 0});
 const tot=dir.map((x,i)=>cents(x+oh[i])),net=tot.map((x,i)=>cents(inc[i]-x));let b=+p.opening||0;const bal=net.map(x=>b=cents(b+x));
 const A=v=>cents(v.slice(0,nC).reduce((s,x)=>s+x,0)),F=v=>cents(v.slice(nC).reduce((s,x)=>s+x,0));
 const missing=M.slice(0,nC).filter(m=>!(a.tot||{})[m]),ties=tie(a.acc||{},a.tot||{},M.slice(0,nC).filter(m=>(a.tot||{})[m])).filter(t=>Math.abs(t.inc)>.005||Math.abs(t.net)>.005);
 return{M,nC,L,inc,dir,oh,tot,net,bal,A,F,un,missing,ties}}
/* what changes in already saved months if this file is saved */
function diff(old,neu,ms,closed){const out=[];const O=(old||{}).acc||{};for(const c of new Set([...Object.keys(O),...Object.keys(neu)]))for(const m of ms){if(!((old||{}).tot||{})[m])continue;const x=(O[c]||{m:{}}).m[m]||0,y=(neu[c]||{m:{}}).m[m]||0;if(Math.abs(x-y)>.005)out.push({c,n:(neu[c]||O[c]).n,m,was:x,now:y,closed:m<=(closed||'')})}return out}
function merge(old,neu,ms,tot){const acc={};for(const [c,v] of Object.entries((old||{}).acc||{})){const m={};for(const k in v.m)if(!ms.includes(k))m[k]=v.m[k];if(Object.keys(m).length)acc[c]={n:v.n,m}}for(const [c,v] of Object.entries(neu)){if(!Object.keys(v.m).length)continue;acc[c]={n:v.n,m:{...(acc[c]||{m:{}}).m,...v.m}}}return{acc,tot:{...((old||{}).tot||{}),...tot}}}
root.Engine={months,ymAdd,label,num,cents,parseQBO,calc,diff,merge,isInc};
})(typeof window==='undefined'?globalThis:window);
