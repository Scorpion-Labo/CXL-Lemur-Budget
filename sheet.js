/* CXL Lemur Budget: how tables behave on screen. Column widths by dragging, frozen header rows and columns, the Top button,
   moving between cells with the keyboard, and pasting a block copied from Excel. No figures are kept in this file.
   Developed by Sorphoan Ear, CXL Finance. */
(function(root){
const doc=document,$=i=>doc.getElementById(i),LS='cxlb.colw.1',MIN=40,MAX=900;
/* on a phone or a narrow window the page scrolls as a whole and the work area is not a frame of its own */
const narrow=()=>{const m=$('main');return !!m&&getComputedStyle(m).overflowY==='visible'};
const MON=/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)( \d{1,2}-\d{1,2},)?[ -]\d{2,4}$/;
/* widths chosen by this person, kept in this browser only: {screen and table: {column label: pixels}} */
let W={};try{const j=JSON.parse(localStorage.getItem(LS)||'{}');if(j&&typeof j==='object'&&!Array.isArray(j))W=j}catch(e){}
const keep=()=>{try{localStorage.setItem(LS,JSON.stringify(W))}catch(e){}};
/* A table can let each person choose its columns (data-fzk on the table and on its Columns box): the ones that stay in view,
   and the order of those that can be moved. Kept in this browser only: {table: {fz: [column names], ord: [column names]}} */
const LC='cxlb.cols.1';let PF={};try{const j=JSON.parse(localStorage.getItem(LC)||'{}');if(j&&typeof j==='object'&&!Array.isArray(j))PF=j}catch(e){}
const keepP=()=>{try{localStorage.setItem(LC,JSON.stringify(PF))}catch(e){}},own=k=>Object.prototype.hasOwnProperty.call(PF,k)&&PF[k]&&typeof PF[k]==='object'?PF[k]:null;
const frozen=k=>{const o=own(k);return o&&Array.isArray(o.fz)?o.fz.filter(x=>typeof x==='string'):null};
/* the order this person chose, for the columns the table has today: a column they have not placed yet goes after the one before it in the usual order */
const order=(k,def)=>{const o=own(k),a=o&&Array.isArray(o.ord)?o.ord.filter((x,i,q)=>def.includes(x)&&q.indexOf(x)===i):[];def.forEach((x,i)=>{if(!a.includes(x))a.splice(i?a.indexOf(def[i-1])+1:0,0,x)});return a};
const setOrder=(k,a)=>{PF[k]={...(own(k)||{}),ord:a.filter(x=>typeof x==='string')};keepP()},resetCols=k=>{delete PF[k];keepP()};
const txt=c=>c.textContent.replace(/\s+/g,' ').trim();
/* the name of a row or column as a person reads it: without the buttons, marks and boxes that sit in the cell */
const label=c=>{const k=c.cloneNode(true);k.querySelectorAll('button,select,input,.tag,.rz').forEach(x=>x.remove());return txt(k)};
const heads=t=>t.tHead?[...t.tHead.rows]:[...t.rows].filter(r=>r.classList.contains('head'));
/* cells of a row with the column each one starts in (a cell can span several columns) */
const cols=r=>{let k=0;return [...r.cells].map(c=>{const o=[c,k];k+=c.colSpan||1;return o})};
const pos=td=>{let k=0;for(let c=td.parentElement.firstElementChild;c&&c!==td;c=c.nextElementSibling)k+=c.colSpan||1;return k};
const cellAt=(r,k)=>{const f=cols(r).find(([c,i])=>i===k&&(c.colSpan||1)===1);return f&&f[0]};
/* the name a column's width is saved under: all month columns of a table share one width, and so do the totals by year of a project's month table */
const names=t=>{const h=heads(t)[0],o=[];if(h)cols(h).forEach(([c,k])=>{if((c.colSpan||1)===1){const s=txt(c);o[k]=MON.test(s)?'#month':c.classList.contains('yy')?'#year':s||'#'+k}});return o};
const tkey=(t,N)=>((root.App&&root.App.draw.vk)||'')+'|'+N.filter(x=>x&&x[0]!=='#').slice(0,2).join('|');
/* put this person's widths on a table: one variable per column on the table, and each cell of the column reads it */
const apply=t=>{const N=t._n,w=W[t._k];t.querySelectorAll('.cut').forEach(c=>{c.classList.remove('cut');c.style.removeProperty('--cw')});[...t.style].filter(p=>p.startsWith('--w')).forEach(p=>t.style.removeProperty(p));
 const use={};let any=false;N.forEach((n,k)=>{if(w&&n&&w[n]>=MIN){use[k]='--w'+k;t.style.setProperty('--w'+k,Math.min(MAX,Math.round(w[n]))+'px');any=true}});if(!any)return;
 for(const r of t.rows)for(const [c,k] of cols(r))if(use[k]&&(c.colSpan||1)===1){c.classList.add('cut');c.style.setProperty('--cw','var('+use[k]+')')}};
const setup=t=>{const H=heads(t);if(!H.length)return;t._n=names(t);t._k=tkey(t,t._n);
 H.forEach(r=>cols(r).forEach(([c])=>{if((c.colSpan||1)>1||c.querySelector(':scope>.rz'))return;const i=doc.createElement('i');i.className='rz';i.setAttribute('aria-hidden','true');i.title='Drag to make the column wider or narrower. Double-click to go back to the automatic width.';c.appendChild(i)}));
 apply(t);
 /* two header rows one under the other: the second stays below the first when both are frozen */
 let run=0,prev=null;for(const r of H){if(prev&&prev.nextElementSibling===r){run+=prev.offsetHeight;for(const c of r.cells)c.style.top=run+'px'}else run=0;prev=r}sect(t)};
/* A sheet that fits the visible width, or fits once its text wraps a little (up to 15% too wide), stays inside the view.
   Any other sheet keeps the natural width of its columns, and the work area scrolls. */
const sheets=m=>[...m.querySelectorAll('.pg>.card>.scroll,.rl>div>.card>.scroll')];
const mode=list=>{const m=$('main');if(!m||!fit.w||getComputedStyle(m).overflowY==='visible')return;const S=(list||sheets(m)).filter(s=>s.firstElementChild&&s.firstElementChild.tagName==='TABLE');if(!S.length)return;
 S.forEach(s=>s.parentElement.classList.remove('fit'));
 const c=S.map(s=>{const k=s.parentElement,q=getComputedStyle(k),rl=k.parentElement.parentElement,off=rl.classList.contains('rl')?k.parentElement.offsetLeft-rl.offsetLeft:0;return fit.w-off-parseFloat(q.paddingLeft)-parseFloat(q.paddingRight)-parseFloat(q.borderLeftWidth)-parseFloat(q.borderRightWidth)-2}),w=S.map(s=>s.firstElementChild.offsetWidth),T=S.filter((s,i)=>w[i]<=c[i]*1.15+1);
 T.forEach(s=>s.parentElement.classList.add('fit'));T.filter(s=>s.firstElementChild.offsetWidth>s.clientWidth+1).forEach(s=>s.parentElement.classList.remove('fit'))};
/* The first column is always frozen (style sheet). When its names repeat down the sheet, as in a report that names the
   program in the first column and the line in the second, the second column is frozen too, if the two together take
   no more than six tenths of the visible width. A sheet can also name the column to freeze (data-fz on its heading):
   it scrolls with the sheet until it reaches the first column, and stays there. */
const note=t=>{const k=t.dataset.fzk;if(k===undefined)return;const nar=narrow();doc.querySelectorAll('details.fzm .fzo').forEach(p=>{const b=p.closest('[data-fzk]');if(!b||b.dataset.fzk!==k)return;const o=t._fzo||[];p.hidden=!nar&&!o.length;p.textContent=nar?'On a phone or a narrow window only the first column stays in view.':o.length?'There is no room to freeze '+o.join(', ')+'. Untick a column, or make one narrower.':''})};
/* A browser puts each frozen cell on the nearest screen pixel by itself. Two frozen neighbours, or a frozen cell and the edge of the work area, can then be
   one screen pixel apart, and a hairline of the figures passing underneath shows in between. It shows when the browser is zoomed or the screen is set to 125% or 150%.
   It was also seen at 100%, in the browser of the Claude desktop app, where the page has no way to tell. So this is always on (v0.5.9): a frozen column overlaps
   the one before it by 2px and draws the line between them itself, and two thin covers in index.html close the left and top edges of the work area. */
const zm=()=>{doc.documentElement.classList.add('zm');return true};zm();
const freeze=t=>{t.querySelectorAll('.fz').forEach(c=>{c.classList.remove('fz','fzl');c.style.left=''});t.classList.remove('nf0');t._fzo=null;const sc=t.parentElement,m=$('main'),OV=doc.documentElement.classList.contains('zm')?2:0;
 const nar=narrow();if(!m||!sc||!sc.matches(nar?'.pg .scroll':'.pg>.card:not(.fit)>.scroll,.rl>div>.card:not(.fit)>.scroll'))return note(t);
 const H=heads(t)[0];if(!H)return;const hc=cols(H),h0=hc[0]&&hc[0][0],h1=hc[1]&&hc[1][0];if(!h0||!h1||!h0.classList.contains('name')||(h0.colSpan||1)>1||(h1.colSpan||1)>1)return;
 /* the columns this person ticked: each stays where the ones ticked before it end, as long as they take no more than seven tenths of the visible width together, so that the months can still scroll */
 const pick=t.dataset.fzk!==undefined?frozen(t.dataset.fzk):null;
 if(pick){if(nar)return note(t);const lim=m.clientWidth*.7,out=[];let left=0,nb=0;if(pick.includes(txt(h0))){left=h0.offsetWidth;nb=1}else t.classList.add('nf0');
  for(const [c,k] of hc){if(!k||(c.colSpan||1)>1||!pick.includes(txt(c)))continue;const w=c.offsetWidth;if(left+w>lim){out.push(txt(c));continue}const at=left-(nb?OV:0);for(const r of t.rows){const x=cellAt(r,k);if(x){x.classList.add('fz');if(nb&&OV)x.classList.add('fzl');x.style.left=at+'px'}}left=at+w;nb++}
  t._fzo=out;return note(t)}
 note(t);
 const ask=!nar&&hc.find(([c,k])=>k>0&&c.dataset.fz!==undefined&&(c.colSpan||1)===1);if(ask){const left=h0.offsetWidth;if(left+ask[0].offsetWidth>m.clientWidth*.6)return;for(const r of t.rows){const c=cellAt(r,ask[1]);if(c){c.classList.add('fz');if(OV)c.classList.add('fzl');c.style.left=left-OV+'px'}}return}
 const seen=new Set;let n=0,nt=0,yt=0;for(const r of t.rows){if(r===H||r.classList.contains('head'))continue;const a=cellAt(r,0),b=cellAt(r,1);if(!a||!b)continue;const x=txt(a);if(x){n++;seen.add(x)}if(txt(b)){nt++;if(b.classList.contains('l')||b.classList.contains('wr'))yt++}if(n>=400)break}
 if(n<4||seen.size>n*.7||!(/\b(l|wr)\b/.test(h1.className)||nt&&yt/nt>=.8))return;
 /* a narrow screen has room for one column in view: here the second, which names the row, and the first, which only repeats its group, scrolls away */
 if(nar){t.classList.add('nf0');for(const r of t.rows){const c=cellAt(r,1);if(c){c.classList.add('fz');c.style.left='0px'}}return}
 const left=h0.offsetWidth;if(left+h1.offsetWidth>m.clientWidth*.6)return;
 for(const r of t.rows){const c=cellAt(r,1);if(c){c.classList.add('fz');if(OV)c.classList.add('fzl');c.style.left=left-OV+'px'}}};
/* A report grid can hold several tables one under the other. A frozen header row is let go once the last row that
   has figures under its columns has passed it, so it never stands over notes or over a table with other columns. */
const sect=t=>{t._sec=null;if(t.tHead)return;const H=heads(t);if(!H.length)return;const rows=[...t.rows],S=[];
 H.forEach((h,i)=>{if(i&&H[i-1].nextElementSibling===h){S.push({h,ref:S[S.length-1].ref||S[S.length-1]});return}
  const hc=cols(h).filter(([c,k])=>k>0&&(c.colSpan||1)===1&&txt(c)).map(x=>x[1]),need=Math.max(1,Math.ceil(hc.length*.4));let end=null;
  for(let a=rows.indexOf(h)+1;a<rows.length;a++){const r=rows[a];if(r.classList.contains('head')){if(r.previousElementSibling&&r.previousElementSibling.classList.contains('head'))continue;break}let n=0;for(const [c,k] of cols(r))if((c.colSpan||1)===1&&hc.includes(k)&&txt(c))n++;if(n>=need)end=r}
  S.push({h,end})});t._sec=S};
let rq=0;const rel=()=>{rq=0;const m=$('main');if(!m)return;const top=m.getBoundingClientRect().top;m.querySelectorAll('table').forEach(t=>{if(!t._sec)return;t._sec.forEach(s=>{const e=(s.ref||s).end,h=s.h;h.classList.toggle('free',!e||e.getBoundingClientRect().bottom<top+(parseFloat(h.cells[0]&&h.cells[0].style.top)||0)+h.offsetHeight-1)})})};
/* ---- narrow screens: the page scrolls as a whole and a sheet shows in full, so its heading row leaves the screen with the top of the sheet.
   While rows of the sheet are on screen and its heading is above the screen, a copy of the heading stays at the top of the screen. The copy is fixed:
   it does not move while the page scrolls. It follows the sheet when the sheet is scrolled sideways, and its first cell stays in view like the first column.
   Screen readers and the keyboard use the heading of the sheet itself. (v0.6.2) ---- */
let fh=null,fq=0;
const fhOff=()=>{if(fh){fh.el.remove();fh=null}};
/* the heading rows that stand for the rows now at the top of the screen, and the last row they stand for: the thead of a table,
   or in a report grid the heading rows of the table that is passing the top */
const fhRows=(t,top)=>{if(t.tHead&&t.tHead.rows.length)return{rows:[...t.tHead.rows],end:t};const S=t._sec;if(!S)return null;let g=null;
 for(const s of S){const q=s.ref||s;if(q.end&&q.h.getBoundingClientRect().top<top-1)g=q}
 return g?{rows:S.filter(s=>(s.ref||s)===g).map(s=>s.h),end:g.end}:null};
const fhMake=(sc,t,rows)=>{const n=Math.max(0,...[...t.rows].slice(0,80).map(r=>cols(r).reduce((a,[c])=>a+(c.colSpan||1),0))),ruler=[...t.rows].find(r=>r.cells.length===n&&[...r.cells].every(c=>(c.colSpan||1)===1));if(!ruler)return null;
 const el=doc.createElement('div'),tb=doc.createElement('table'),cg=doc.createElement('colgroup'),bd=doc.createElement(t.tHead?'thead':'tbody');
 el.id='fh';if(sc.parentElement.classList.contains('bg'))el.className='bg';el.setAttribute('aria-hidden','true');
 /* the columns at the widths they are drawn with */
 for(const c of ruler.cells){const k=doc.createElement('col');k.style.width=c.getBoundingClientRect().width+'px';cg.appendChild(k)}
 tb.className=t.className;tb.style.cssText=t.style.cssText;tb.style.tableLayout='fixed';tb.style.width=t.getBoundingClientRect().width+'px';tb.style.minWidth='0';
 rows.forEach(r=>{const k=r.cloneNode(true);k.classList.remove('free');k.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));k.querySelectorAll('.rz').forEach(x=>x.remove());k.querySelectorAll('button,a,input,select').forEach(x=>x.setAttribute('tabindex','-1'));bd.appendChild(k)});
 tb.appendChild(cg);tb.appendChild(bd);el.appendChild(tb);doc.body.appendChild(el);return{el,t,sc,first:rows[0]}};
const fhRun=()=>{fq=0;const m=$('main');if(!m||!narrow())return fhOff();let hit=null;
 for(const sc of m.querySelectorAll('.scroll')){const t=sc.firstElementChild;if(!t||t.tagName!=='TABLE')continue;const r=sc.getBoundingClientRect();if(!r.width||r.top>=0||r.bottom<=40)continue;
  const q=fhRows(t,0);if(!q||!q.rows.length)continue;const h=q.rows.reduce((a,x)=>a+x.offsetHeight,0);
  if(q.rows[0].getBoundingClientRect().top<-1&&q.end.getBoundingClientRect().bottom>h+24){hit={sc,t,r,rows:q.rows};break}}
 if(!hit)return fhOff();
 if(!fh||fh.t!==hit.t||fh.first!==hit.rows[0]||!fh.t.isConnected){fhOff();fh=fhMake(hit.sc,hit.t,hit.rows);if(!fh)return}
 const s=fh.el.style;s.left=hit.r.left+hit.sc.clientLeft+'px';s.width=hit.sc.clientWidth+'px';if(fh.el.scrollLeft!==hit.sc.scrollLeft)fh.el.scrollLeft=hit.sc.scrollLeft};
/* called after every redraw of the page */
const fit=()=>{zm();const m=$('main');if(!m)return up();const w=Math.max(280,m.clientWidth-40),h=m.clientHeight,e=doc.documentElement;if(w!==fit.w){fit.w=w;e.style.setProperty('--vw',w+'px')}if(h!==fit.h){fit.h=h;e.style.setProperty('--vh',h+'px')}
 m.querySelectorAll('table').forEach(setup);mode();m.querySelectorAll('table').forEach(freeze);
 /* on a narrow screen a sheet scrolls inside its own frame: the frame must then be reachable with the keyboard */
 if(getComputedStyle(m).overflowY==='visible')m.querySelectorAll('.scroll').forEach(x=>x.setAttribute('tabindex','0'));
 if(doc.activeElement===doc.body||!doc.activeElement)m.focus({preventScroll:true});rel();up();fhRun()};
let rs=0;addEventListener('resize',()=>{cancelAnimationFrame(rs);rs=requestAnimationFrame(()=>{const m=$('main');if(!m)return;const w=Math.max(280,m.clientWidth-40),h=m.clientHeight,e=doc.documentElement,z0=e.classList.contains('zm'),zc=zm()!==z0;if(h!==fit.h){fit.h=h;e.style.setProperty('--vh',h+'px')}if(w!==fit.w||zc){fit.w=w;e.style.setProperty('--vw',w+'px');mode();m.querySelectorAll('table').forEach(freeze);fhOff()}fhRun()})});

/* crossing between a wide and a narrow screen changes what scrolls: draw the page again */
if(root.matchMedia){const mq=root.matchMedia('(max-width:820px)'),go=()=>{if(root.App&&$('main'))root.App.draw()};mq.addEventListener?mq.addEventListener('change',go):mq.addListener&&mq.addListener(go)}

/* ---- drag a column bar ---- */
let dr=null;const all=()=>{const m=$('main');if(m){m.querySelectorAll('table').forEach(t=>{if(t._n)apply(t)});mode();m.querySelectorAll('table').forEach(freeze)}};
const put=(k,n,w)=>{if(w===undefined){const o=W[k];if(o){delete o[n];if(!Object.keys(o).length)delete W[k]}}else(W[k]=W[k]||{})[n]=w};
doc.addEventListener('pointerdown',e=>{const h=e.target;if(!h.classList||!h.classList.contains('rz')||e.button)return;e.preventDefault();e.stopPropagation();const c=h.parentElement,t=c.closest('table');if(!t||!t._n)return;const k=pos(c),n=t._n[k];if(!n)return;
 const w0=Math.round(c.getBoundingClientRect().width);dr={t,n,x:e.clientX,w0,w:w0,h,id:e.pointerId,had:(W[t._k]||{})[n],ks:t._n.map((x,i)=>x===n?i:-1).filter(i=>i>=0)};
 /* hold the column (all month columns together) at its present width before the first move */
 put(t._k,n,w0);apply(t);const sc=t.parentElement;if(sc&&sc.classList.contains('scroll'))mode([sc]);h.classList.add('on');doc.documentElement.classList.add('rzing');try{h.setPointerCapture(e.pointerId)}catch(x){}});
doc.addEventListener('pointermove',e=>{if(!dr)return;const w=Math.max(MIN,Math.min(MAX,Math.round(dr.w0+e.clientX-dr.x)));if(w===dr.w)return;dr.w=w;dr.ks.forEach(k=>dr.t.style.setProperty('--w'+k,w+'px'));const sc=dr.t.parentElement;if(sc&&sc.classList.contains('scroll')&&sc.parentElement.classList.contains('fit')&&dr.t.offsetWidth>sc.clientWidth+1)sc.parentElement.classList.remove('fit')});
const drop=e=>{if(!dr)return;const d=dr;dr=null;doc.documentElement.classList.remove('rzing');d.h.classList.remove('on');try{d.h.releasePointerCapture(d.id)}catch(x){}
 /* a press without a move changes nothing */
 put(d.t._k,d.n,e&&e.type==='pointercancel'||Math.abs(d.w-d.w0)<2?d.had:d.w);keep();all()};
doc.addEventListener('pointerup',drop);doc.addEventListener('pointercancel',drop);
doc.addEventListener('dblclick',e=>{const h=e.target;if(!h.classList||!h.classList.contains('rz'))return;e.preventDefault();const c=h.parentElement,t=c.closest('table');if(!t||!t._n)return;const n=t._n[pos(c)];if(n){put(t._k,n);keep();all()}});
/* a click on a bar must not act as a click on what is under it */
doc.addEventListener('click',e=>{if(e.target.classList&&e.target.classList.contains('rz')){e.preventDefault();e.stopPropagation()}},true);
const reset=()=>{W={};keep();all()};

/* ---- back to the top ---- */
const ub=$('up');
function up(){if(!ub)return;const m=$('main');ub.classList.toggle('on',(m?m.scrollTop:0)+(root.scrollY||0)>300)}
doc.addEventListener('scroll',()=>{up();if(!rq)rq=requestAnimationFrame(rel);if(!fq)fq=requestAnimationFrame(fhRun)},{capture:true,passive:true});
/* straight to the top, with no glide: a long report took two seconds to glide back */
if(ub)ub.addEventListener('click',()=>{const m=$('main');if(m)m.scrollTop=0;root.scrollTo(0,root.scrollX||0);if(m)m.focus({preventScroll:true});up()});

/* ---- moving between the boxes of a table with the keyboard ---- */
const box=c=>c&&c.querySelector('input.c:not([disabled]):not([readonly])');
const next=(t,dr,dc)=>{const td=t.closest('td');if(!td)return null;if(dc){let c=td;while((c=dc>0?c.nextElementSibling:c.previousElementSibling)){const q=box(c);if(q)return q}return null}
 const k=pos(td);let r=td.parentElement;while((r=dr>0?r.nextElementSibling:r.previousElementSibling)){const q=box(cellAt(r,k));if(q)return q}return null};
doc.addEventListener('keydown',e=>{const t=e.target;if(!t.matches||!t.matches('input.c')||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;const k=e.key,a=t.selectionStart,b=t.selectionEnd,L=t.value.length,full=a===0&&b===L;let d=null;
 if(k==='Enter')d=[e.shiftKey?-1:1,0];else if(e.shiftKey)return;else if(k==='ArrowDown')d=[1,0];else if(k==='ArrowUp')d=[-1,0];else if(k==='ArrowLeft'&&(full||a===0&&b===0))d=[0,-1];else if(k==='ArrowRight'&&(full||a===L&&b===L))d=[0,1];
 else if(k==='Escape'){if(t.value!==t.defaultValue){t.value=t.defaultValue;t.select();e.preventDefault()}return}
 if(!d)return;const q=next(t,d[0],d[1]);if(q){e.preventDefault();q.focus();q.select()}else if(k==='Enter'){e.preventDefault();t.blur()}});
/* a box reached with the keyboard must not hide under the frozen header row or the frozen first column */
doc.addEventListener('focusin',e=>{const t=e.target,m=$('main');if(!m||!t.closest||!m.contains(t)||t===m)return;const td=t.closest('td');if(!td||getComputedStyle(m).overflowY==='visible')return;const tb=td.closest('table'),r=t.getBoundingClientRect(),mr=m.getBoundingClientRect();
 let top=mr.top;heads(tb).forEach(h=>{const c=h.cells[0];if(c&&getComputedStyle(c).position==='sticky'){const q=c.getBoundingClientRect();if(q.top<=mr.top+parseFloat(c.style.top||0)+1&&q.bottom<=r.bottom)top=Math.max(top,q.bottom)}});if(r.top<top)m.scrollTop-=top-r.top+6;
 /* the frozen columns before this cell end at a fixed place: the cell must start after it. A frozen cell is always in view */
 const row=td.parentElement,port=mr.left+m.clientLeft,st=c=>(c===row.cells[0]||c.classList.contains('fz'))&&getComputedStyle(c).position==='sticky';if(st(td))return;let edge=port;for(const c of row.cells){if(c===td)break;if(st(c))edge=Math.max(edge,port+(parseFloat(c.style.left)||0)+c.offsetWidth)}if(r.left<edge)m.scrollLeft-=edge-r.left+6});

/* ---- paste from Excel ---- */
const num=v=>{const s=String(v).replace(/[$\s]/g,'');return s==='-'||s==='–'||s==='—'?0:root.App.E.num(v)};
const grid=s=>{const L=String(s).replace(/\r\n?/g,'\n').split('\n');while(L.length>1&&L[L.length-1].trim()==='')L.pop();return L.map(l=>l.split('\t'))};
const same=(a,b)=>Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>a[k]===b[k]);
const live=ds=>[...doc.querySelectorAll('input.c')].find(x=>same(x.dataset,ds));
const held=q=>{const x=num(q.defaultValue);return x==null?0:x},near=(a,b)=>Math.abs(a-b)<.0051,sleep=ms=>new Promise(r=>setTimeout(r,ms)),cut=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s;
let busy=false;
const one=(t,s)=>{const App=root.App,x=num(s.trim());if(x==null){App.say('The copied text is not a number: '+cut(s.trim(),30));return}if(App.guard())return;t.value=String(x);t.dispatchEvent(new Event('change',{bubbles:true}));if(t.isConnected&&t.value===String(x)){t.defaultValue=t.value;t.select()}};
const block=async(t,G)=>{const App=root.App;if(busy)return App.say('A paste is still running');if(App.guard())return;const td=t.closest('td'),tb=td.closest('table'),k0=pos(td),N=tb._n||[],R=[],KK=[];for(let r=td.parentElement;r;r=r.nextElementSibling)if(r.querySelector('input.c'))R.push(r);/* a pasted block steps over the totals by year, as the months do in Excel */for(let k=k0;KK.length<600&&k<k0+800;k++)if(N[k]!=='#year')KK.push(k);
 const plan=[],bad=[],rn=[],cn=new Set;let blank=0,lock=0,off=0;
 G.forEach((row,i)=>{const r=R[i];let hit=false;row.forEach((s,j)=>{const v=s.trim();if(v===''){blank++;return}const x=num(v);if(x==null){bad.push(v);return}if(!r){off++;return}const q=box(cellAt(r,KK[j]));if(!q){lock++;return}plan.push({ds:{...q.dataset},x});hit=true;cn.add(KK[j])});if(hit)rn.push(cut(label(r.cells[0]),40))});
 if(!plan.length)return App.say(bad.length?'Nothing was pasted: the copied cells are not numbers':'Nothing was pasted: there is no box to type in under the copied cells');
 const ck=[...cn].sort((a,b)=>a-b),cl=k=>{const n=N[k]||'';if(n[0]!=='#')return n;const h=heads(tb)[0],c=h&&cellAt(h,k);return c?label(c):''},left=[];
 if(blank)left.push(blank+' empty cell'+(blank>1?'s':'')+' (the box keeps what it holds)');if(bad.length)left.push(bad.length+' that '+(bad.length>1?'are':'is')+' not a number ('+bad.slice(0,3).map(x=>'"'+cut(x,16)+'"').join(', ')+(bad.length>3?', …':'')+')');if(lock)left.push(lock+' that fall'+(lock>1?'':'s')+' on a cell that cannot be typed in');if(off)left.push(off+' below the last row');
 if(!confirm('Paste '+plan.length+' number'+(plan.length>1?'s':'')+' here?\n\nRows ('+rn.length+'): '+rn.slice(0,6).join('; ')+(rn.length>6?'; … '+rn[rn.length-1]:'')+'\nColumns ('+ck.length+'): '+(ck.length>2?cl(ck[0])+' to '+cl(ck[ck.length-1]):ck.map(cl).join(', '))+(left.length?'\n\nLeft out: '+left.join('; ')+'.':'')+'\n\nEach changed box is saved and written to the audit log, as if you had typed it.'))return;
 busy=true;let ok=0,eq=0,no=0,stop=false,late=false;if(doc.activeElement&&doc.activeElement.blur)doc.activeElement.blur();await sleep(0);
 const online=()=>!(typeof navigator!=='undefined'&&navigator.onLine===false),going=()=>typeof DB!=='undefined'&&DB.pend>0;
 try{const step=plan.some(p=>p.ds.na!==undefined)?1:8;for(let i=0;i<plan.length&&!stop;i+=step){const ch=plan.slice(i,i+step);
   ch.forEach(p=>{const q=live(p.ds);if(!q){p.r='no';return}if(near(held(q),p.x)){p.r='eq';return}q.value=String(p.x);q.dispatchEvent(new Event('change',{bubbles:true}));p.r='sent'});
   /* first the screen must show every number, then the server must have answered: a refused save puts the old number back */
   const shown=p=>{const q=live(p.ds);return !!q&&near(held(q),p.x)};let t0=Date.now();while(ch.some(p=>p.r==='sent'&&!shown(p))&&Date.now()-t0<8000)await sleep(25);
   if(online()){t0=Date.now();while(going()&&Date.now()-t0<15000)await sleep(25);if(going())late=true;else await sleep(40)}else late=true;
   ch.forEach(p=>{if(p.r==='sent')p.r=shown(p)?'ok':'no';p.r==='ok'?ok++:p.r==='eq'?eq++:no++});if(ch.some(p=>p.r!=='eq')&&!ch.some(p=>p.r==='ok'))stop=true;else if(i+step<plan.length)App.say('Pasting… '+Math.min(i+step,plan.length)+' of '+plan.length,60000)}}
 finally{busy=false}
 const rest=plan.length-ok-eq-no,bad2=no+rest;App.say((ok?'Pasted '+ok+' number'+(ok>1?'s':''):'Nothing was changed')+(eq?'; '+eq+' already held the same number':'')+(bad2?'. '+bad2+' could not be saved: check '+(bad2>1?'them':'it'):'')+(ok&&late?'. Not saved on the server yet: keep this page open until the top bar says Saved':''),bad2||late?10000:4000);const q=live(plan[0].ds);if(q){q.focus();q.select()}};
doc.addEventListener('paste',e=>{const t=e.target;if(!t.matches||!t.matches('input.c'))return;const s=e.clipboardData?e.clipboardData.getData('text'):'';if(!s||!s.trim())return;e.preventDefault();const G=grid(s);if(G.length===1&&G[0].length===1)one(t,G[0][0]);else block(t,G).catch(x=>{console.error(x);busy=false})});

/* ---- the Columns box of a table: frozen columns are ticked here; the box closes on a click outside it and on Esc ---- */
doc.addEventListener('change',e=>{const t=e.target;if(!t.dataset||t.dataset.fzc===undefined)return;const b=t.closest('[data-fzk]');if(!b)return;const k=b.dataset.fzk;PF[k]={...(own(k)||{}),fz:[...b.querySelectorAll('input[data-fzc]')].filter(x=>x.checked).map(x=>x.dataset.fzc)};keepP();const m=$('main');if(m)m.querySelectorAll('table').forEach(x=>{if(x.dataset.fzk===k)freeze(x)})});
doc.addEventListener('click',e=>{if(!e.target.isConnected)return;doc.querySelectorAll('details.fzm[open]').forEach(d=>{if(!d.contains(e.target))d.open=false})});
doc.addEventListener('keydown',e=>{if(e.key!=='Escape'||!e.target.closest)return;const d=e.target.closest('details.fzm[open]');if(!d)return;d.open=false;const q=d.querySelector('summary');if(q)q.focus();e.preventDefault()});
/* when the person opens the box low on the screen the work area moves up just enough to show all of it, and never so far that its button leaves the screen. Only on their own click: a redraw that keeps the box open moves nothing */
let opn=0;doc.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('details.fzm>summary'))opn=Date.now()},true);
doc.addEventListener('toggle',e=>{const d=e.target;if(!d||!d.matches||!d.matches('details.fzm')||!d.open||Date.now()-opn>1500)return;opn=0;const p=d.querySelector('.fzp'),m=$('main');if(!p||!m||getComputedStyle(p).position==='fixed'||getComputedStyle(m).overflowY==='visible')return;const r=p.getBoundingClientRect(),mr=m.getBoundingClientRect(),by=Math.min(r.bottom-mr.bottom+12,d.getBoundingClientRect().top-mr.top-8);if(by>0)m.scrollTop+=by},true);

/* the Columns box opens under its button; when that would put part of it past the right edge of the screen it lines up with the right side of the button instead. Checked on every open, also the open that a redraw keeps */
const fzSide=d=>{const p=d&&d.querySelector('.fzp');if(!p||!d.open)return;p.classList.remove('rt');if(getComputedStyle(p).position==='fixed')return;const r=p.getBoundingClientRect(),b=d.getBoundingClientRect();if(r.right>doc.documentElement.clientWidth-8&&b.right-r.width>=8)p.classList.add('rt')};
doc.addEventListener('toggle',e=>{const d=e.target;if(d&&d.matches&&d.matches('details.fzm'))fzSide(d)},true);
new MutationObserver(()=>doc.querySelectorAll('details.fzm[open]').forEach(d=>{const p=d.querySelector('.fzp');if(p&&!p.dataset.fs){p.dataset.fs=1;fzSide(d)}})).observe(doc.documentElement,{childList:true,subtree:true});
root.addEventListener('resize',()=>doc.querySelectorAll('details.fzm[open]').forEach(fzSide));

root.Sheet={fit,reset,widths:()=>W,grid,num,busy:()=>busy,frozen,order,setOrder,resetCols};
/* a page drawn before this file was read could not know the columns this person chose: it is drawn again */
if($('main')){if(root.App&&root.App.draw&&Object.keys(PF).length&&doc.querySelector('table[data-fzk]')){root.App.draw.force=true;root.App.draw()}else fit()}
})(typeof window==='undefined'?globalThis:window);
