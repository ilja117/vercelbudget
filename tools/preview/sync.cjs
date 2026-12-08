// Два телефони зі спільною базою, інтернет вмикається/вимикається (netfb.js підміняє fakefb.js). Сервер перегляду на :8766.
const { chromium } = require('playwright');const fs=require('fs');
const STUB=fs.readFileSync(__dirname+'/netfb.js','utf8');
const parts=p=>String(p||'').split('/').filter(Boolean);
let tree={};const cl=v=>JSON.parse(JSON.stringify(v??null));
function putIn(t,p,v){const ks=parts(p);if(!ks.length)return;let o=t;for(let i=0;i<ks.length-1;i++){if(!o[ks[i]]||typeof o[ks[i]]!=='object')o[ks[i]]={};o=o[ks[i]];}const k=ks.at(-1);if(v===null||v===undefined)delete o[k];else o[k]=cl(v);}
function apply(op){if(op.t==='set'){if(!parts(op.p).length)tree=cl(op.v)||{};else putIn(tree,op.p,op.v);}else Object.keys(op.v).forEach(k=>putIn(tree,op.p+'/'+k,op.v[k]));}
(async()=>{const b=await chromium.launch();const pages=[];const errs=[];let failed=0;
 const mk=async name=>{const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await c.route('**/fakefb.js',r=>r.fulfill({contentType:'application/javascript',body:STUB}));
  await c.exposeBinding('__srv',async(src,op)=>{if(op){apply(op);for(const p of pages)if(p!==src.page)p.evaluate(t=>window.__push&&window.__push(t),tree).catch(()=>{});}return tree;});
  const p=await c.newPage();p.on('pageerror',e=>errs.push(name+': '+e.message));pages.push(p);await p.goto('http://localhost:8766/');await p.waitForTimeout(1200);return p;};
 const A=await mk('A'),B=await mk('B');
 const add=(p,id,title)=>p.evaluate(([id,title])=>{state.expenses.push({id,date:getTodayString(),title,amount:100,category:'Продукти',payer:'card',scope:'shared'});saveToCloud();renderAll();},[id,title]);
 const ids=p=>p.evaluate(()=>state.expenses.map(e=>e.id).filter(x=>x.startsWith('t_')).sort().join(','));
 const srv=()=>Object.values((tree.shared_budget_data||{}).expenses||{}).map(e=>e.id).filter(x=>String(x).startsWith('t_')).sort().join(',');
 const wait=ms=>new Promise(r=>setTimeout(r,ms));const res=[];const check=async(name,exp)=>{await wait(800);const a=await ids(A),bb=await ids(B),s=srv();res.push((a===exp&&bb===exp&&s===exp?'OK  ':'FAIL')+' '+name+' | A='+a+' B='+bb+' S='+s);};
 // 1 обидва онлайн
 await add(A,'t_1','A online');await check('1. A додав онлайн — B бачить','t_1');
 await add(B,'t_2','B online');await check('2. B додав онлайн — A бачить','t_1,t_2');
 // 3 одночасно
 await Promise.all([add(A,'t_3','A same time'),add(B,'t_4','B same time')]);await check('3. обидва водночас','t_1,t_2,t_3,t_4');
 // 4 A без інтернету, B онлайн
 await A.evaluate(()=>__setOnline(false));await add(A,'t_5','A offline');await add(B,'t_6','B online while A off');await wait(500);
 await A.evaluate(()=>__setOnline(true));await check('4. A без інтернету, B онлайн, A повернувся','t_1,t_2,t_3,t_4,t_5,t_6');
 // 5 A без інтернету, закрив і відкрив застосунок без інтернету, потім інтернет
 await A.evaluate(()=>__setOnline(false));await add(A,'t_7','A offline then reload');await A.reload();await A.waitForTimeout(1500);
 res.push('     5a. після перезапуску без інтернету A бачить: '+await ids(A));
 await add(B,'t_8','B meanwhile');await wait(300);
 await A.evaluate(()=>__setOnline(true));await check('5. A закрив/відкрив без інтернету, потім інтернет','t_1,t_2,t_3,t_4,t_5,t_6,t_7,t_8');
 // 6 видалення без інтернету
 await A.evaluate(()=>__setOnline(false));await A.evaluate(()=>{state.expenses=state.expenses.filter(e=>e.id!=='t_1');saveToCloud();renderAll();});await add(B,'t_9','B');await wait(300);
 await A.evaluate(()=>__setOnline(true));await check('6. A видалив без інтернету','t_2,t_3,t_4,t_5,t_6,t_7,t_8,t_9');
 // 7 правка одного запису обома без інтернету в A
 await A.evaluate(()=>__setOnline(false));await A.evaluate(()=>{state.expenses.find(e=>e.id==='t_2').amount=555;saveToCloud();});await B.evaluate(()=>{state.expenses.find(e=>e.id==='t_3').amount=777;saveToCloud();});await wait(300);
 await A.evaluate(()=>__setOnline(true));await wait(800);
 res.push((await A.evaluate(()=>state.expenses.find(e=>e.id==='t_2').amount+'/'+state.expenses.find(e=>e.id==='t_3').amount))==='555/777'&&(await B.evaluate(()=>state.expenses.find(e=>e.id==='t_2').amount+'/'+state.expenses.find(e=>e.id==='t_3').amount))==='555/777'?'OK   7. правки різних записів не губляться':'FAIL 7. правки');
 console.log(res.join("\n"));failed=res.filter(x=>x.startsWith("FAIL")).length+errs.length;console.log('pageerrors',errs.length,errs.slice(0,3));await b.close();process.exit(failed?1:0);})();
