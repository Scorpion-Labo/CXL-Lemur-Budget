/* Data layer: Firebase when config.js is filled in, otherwise a test copy kept in this browser. */
(function(){
const C=['users','programs','forecast','actuals','settings','cash','pay','sheets','pub','mail'],data=Object.fromEntries(C.map(c=>[c,{}]));
const DB=window.DB={data,test:!window.FIREBASE_CONFIG,me:null,email:null,ready:false};
let hook=()=>{},fail=()=>{};
DB.id=()=>{const a='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';let s='';crypto.getRandomValues(new Uint8Array(20)).forEach(b=>s+=a[b%62]);return s};
const setIn=(o,p,v)=>{let x=o;p.slice(0,-1).forEach(k=>x=(x[k]&&typeof x[k]==='object')?x[k]:(x[k]={}));v===undefined?delete x[p.at(-1)]:x[p.at(-1)]=v};
if(DB.test){
 const KEY='cxl-lemur-budget-test';let audit=[];
 try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s){Object.assign(data,s.data);audit=s.audit||[]}}catch(e){}
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({data,audit}))}catch(e){fail('This browser did not save the change.')}};
 DB.start=(h,f)=>{hook=h;fail=f;DB.email='test@local';if(!data.users[DB.email])data.users[DB.email]={name:'Test Admin',role:'developer',active:true,pay:true,proj:{}};DB.ready=true;hook()};
 DB.now=()=>Date.now();DB.write=async(ops,a)=>{for(const o of ops){const t=data[o.c];if(o.put){t[o.id]=structuredClone(o.put);if(o.c==='mail')t[o.id].delivery={state:'TEST'}}else{t[o.id]=t[o.id]||{};o.set.forEach(([p,v])=>setIn(t[o.id],p,v===undefined?v:structuredClone(v)))}}if(a)audit.unshift({...a,by:DB.email,at:Date.now()});audit=audit.slice(0,2000);save();hook()};
 DB.audit=async m=>m?[]:audit;DB.signOut=()=>{};DB.wipe=()=>{try{localStorage.removeItem(KEY)}catch(e){}location.reload()};return}
firebase.initializeApp(window.FIREBASE_CONFIG);const au=firebase.auth(),fs=firebase.firestore(),FV=firebase.firestore.FieldValue;let subs=[],got=new Set(),seen='';
const stop=()=>{subs.forEach(f=>f());subs=[];got.clear();seen='';C.forEach(c=>data[c]={});DB.me=null;DB.ready=false;DB.err=false;DB.mailErr=false};
const err=e=>{DB.err=!DB.ready;hook();fail(e&&e.code==='permission-denied'?'The database refused this. Your role may have changed; reload the page.':'Database: '+(e&&e.message||e))};
const need=n=>{if(!DB.ready&&n.every(k=>got.has(k)))DB.ready=true};
function listen(u){const key=JSON.stringify([u.role,u.proj,u.pay,u.board]);if(key===seen)return;seen=key;subs.slice(1).forEach(f=>f());subs=subs.slice(0,1);got.clear();DB.ready=false;C.slice(1).forEach(c=>data[c]={});
 const wide=['admin','developer'].includes(u.role),mine=Object.keys(u.proj||{}).filter(k=>u.proj[k]),want=['settings'];const done=k=>{got.add(k);need(want);hook()};
 subs.push(fs.collection('settings').doc('accounts').onSnapshot(s=>{data.settings.accounts=s.data()||{map:{},names:{}};done('settings')},err));
 const one=(c,id)=>{want.push(c);subs.push(fs.collection(c).doc(id).onSnapshot(s=>{if(s.exists)data[c][id]=s.data();else delete data[c][id];done(c)},err))};if(wide){want.push('cash');subs.push(fs.collection('cash').onSnapshot(q=>{data.cash={};q.forEach(d=>data.cash[d.id]=d.data());done('cash')},err))}if(u.pay)one('pay','roster');if(wide||mine.includes('sentinel'))one('sheets','sentinel');if(wide||u.board){want.push('pub');subs.push(fs.collection('pub').onSnapshot(q=>{data.pub={};q.forEach(d=>data.pub[d.id]=d.data());done('pub')},err))}
 for(const c of ['programs','forecast','actuals']){if(wide){want.push(c);subs.push(fs.collection(c).onSnapshot(q=>{data[c]={};q.forEach(d=>data[c][d.id]=d.data());done(c)},err))}
  else mine.forEach(id=>{want.push(c+id);subs.push(fs.collection(c).doc(id).onSnapshot(s=>{if(s.exists)data[c][id]=s.data();else delete data[c][id];done(c+id)},err))})}
 if(wide){want.push('users');subs.push(fs.collection('users').onSnapshot(q=>{data.users={};q.forEach(d=>data.users[d.id]=d.data());done('users')},err))}
 if(wide)subs.push(fs.collection('mail').orderBy('at','desc').limit(30).onSnapshot(q=>{const ms=t=>t&&t.toMillis?t.toMillis():+t||0;data.mail={};q.forEach(d=>{const x=d.data({serverTimestamps:'estimate'});x.at=ms(x.at);if(x.delivery)x.delivery={...x.delivery,endTime:ms(x.delivery.endTime),startTime:ms(x.delivery.startTime)};data.mail[d.id]=x});DB.mailErr=false;hook()},()=>{DB.mailErr=true;hook()}))}
DB.start=(h,f)=>{hook=h;fail=f;au.onAuthStateChanged(async u=>{stop();DB.email=u&&u.email?u.email.toLowerCase():null;DB.state=u?'checking':'out';hook();if(!u)return;
 subs.push(fs.collection('users').doc(DB.email).onSnapshot({includeMetadataChanges:true},s=>{if(s.metadata.hasPendingWrites)return;/* wait for the server: until it has this person, it refuses the rest */if(!s.exists||!s.data().active){DB.me=null;DB.state='none';hook();return}DB.me=s.data();if(!['admin','developer'].includes(DB.me.role))data.users={[DB.email]:DB.me};DB.state='in';listen(DB.me);hook()},()=>{DB.state='none';hook()}))})};
DB.signIn=()=>au.signInWithPopup(new firebase.auth.GoogleAuthProvider().setCustomParameters({prompt:'select_account'})).catch(e=>fail('Sign-in: '+e.message));DB.signOut=()=>au.signOut();
/* first person only: the rules refuse this once meta/setup exists */
DB.setup=async name=>{const b=fs.batch();b.set(fs.doc('users/'+DB.email),{name,role:'developer',pay:true,proj:{},active:true});b.set(fs.doc('meta/setup'),{by:DB.email,at:FV.serverTimestamp()});await b.commit()};
DB.now=()=>FV.serverTimestamp();DB.write=async(ops,a)=>{const b=fs.batch();for(const o of ops){const r=fs.collection(o.c).doc(o.id);if(o.put)b.set(r,o.put);else{const args=[];o.set.forEach(([p,v])=>args.push(new firebase.firestore.FieldPath(...p),v===undefined?FV.delete():v));b.update(r,...args)}}if(a)b.set(fs.collection('audit').doc(),{...a,by:DB.email,at:FV.serverTimestamp()});try{await b.commit()}catch(e){err(e);throw e}};
let tail=null;DB.audit=async more=>{let q=fs.collection('audit').orderBy('at','desc').limit(500);if(more&&tail)q=q.startAfter(tail);const s=await q.get();tail=s.docs.at(-1)||tail;return s.docs.map(d=>{const x=d.data();return{...x,at:x.at?x.at.toMillis():0}})};
})();
