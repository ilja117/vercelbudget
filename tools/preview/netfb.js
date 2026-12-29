try{localStorage.setItem('usbudget_intro','1')}catch(e){}
window.__auth={currentUser:{uid:'U1',email:'o@example.com',getIdToken:async()=>'t'},onAuthStateChanged(cb){setTimeout(()=>cb(this.currentUser),0)},signOut:async()=>{}};
(function(){
 const chk=v=>{if(v&&typeof v==='object')Object.keys(v).forEach(k=>{if(/[.#$\/\[\]]/.test(k)||!k)throw new Error('invalid key '+k);chk(v[k]);});}; // як справжній Firebase SDK
 const cl=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
 const parts=p=>String(p||'').split('/').filter(Boolean);
 const getIn=(t,p)=>parts(p).reduce((o,k)=>o&&typeof o==='object'?o[k]:undefined,t);
 function putIn(t,p,v){const ks=parts(p);if(!ks.length)return;let o=t;for(let i=0;i<ks.length-1;i++){if(!o[ks[i]]||typeof o[ks[i]]!=='object')o[ks[i]]={};if(Array.isArray(o[ks[i]])&&!/^\d+$/.test(ks[i+1]))o[ks[i]]=Object.assign({},o[ks[i]]);o=o[ks[i]];}const k=ks.at(-1);if(v===null||v===undefined)delete o[k];else o[k]=cl(v);}
 function apply(t,op){if(op.t==='set'){if(!parts(op.p).length){Object.keys(t).forEach(k=>delete t[k]);Object.assign(t,cl(op.v)||{});}else putIn(t,op.p,op.v);}else Object.keys(op.v).forEach(k=>putIn(t,op.p+'/'+k,op.v[k]));}
 let server={},pending=[],online=localStorage.getItem('__off')!=='1',L=[],C=[],got=false,flushing=false,waiters=[];
 const view=()=>{const t=cl(server)||{};pending.forEach(op=>apply(t,op));return t;};
 const emit=l=>{const v=cl(getIn(view(),l.p));l.cb({val:()=>v===undefined?null:v});};
 const fire=()=>{if(got)L.forEach(emit);};
 async function flush(){if(!online||flushing)return;flushing=true;while(pending.length&&online){server=await window.__srv(pending[0]);pending.shift();}flushing=false;if(!pending.length){const w=waiters;waiters=[];w.forEach(r=>r());}}
 window.__push=t=>{if(!online)return;server=t;got=true;fire();};
 window.__pending=()=>pending.length;
 window.__setOnline=async on=>{online=on;localStorage.setItem('__off',on?'0':'1');C.forEach(cb=>cb({val:()=>on}));if(on){server=await window.__srv(null);got=true;await flush();fire();}};
 function write(op){pending.push(op);fire();const pr=new Promise(r=>waiters.push(r));flush();return pr;}
 function ref(p){p=p||'';return{
  on(ev,cb){if(p==='.info/connected'){C.push(cb);setTimeout(()=>cb({val:()=>online}),0);return;}const l={p,cb};L.push(l);if(online)window.__srv(null).then(t=>{server=t;got=true;emit(l);});},
  off(){},
  set(v){chk(v);return write({t:'set',p,v:cl(v)});},
  update(u){Object.values(u).forEach(chk);return write({t:'update',p,v:cl(u)});},
  remove(){return write({t:'set',p,v:null});},
  once(){const v=cl(getIn(view(),p));return Promise.resolve({val:()=>v===undefined?null:v});}
 };}
 window.firebase={initializeApp(){},auth(){return window.__auth},database(){return{ref}}};
})();
