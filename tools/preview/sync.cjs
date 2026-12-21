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
 // 8 перезапуск без інтернету, запис ПІСЛЯ перезапуску (база ще не відповіла), потім інтернет
 await A.evaluate(()=>__setOnline(false));await A.reload();await A.waitForTimeout(1500);await add(A,'t_91','A після перезапуску');
 await A.evaluate(()=>{state.expenses.find(e=>e.id==='t_5').amount=321;saveToCloud();});await wait(200);
 await A.evaluate(()=>__setOnline(true));await check('8. запис до першої відповіді бази','t_2,t_3,t_4,t_5,t_6,t_7,t_8,t_9,t_91');
 res.push((await B.evaluate(()=>state.expenses.find(e=>e.id==='t_5').amount))===321?'OK   8a. правка до першої відповіді бази':'FAIL 8a. правка до першої відповіді бази');
 // 9к контроль: та сама правка, коли ніхто не заважає
 await A.evaluate(()=>{openEdit('expense','t_6');const m=document.getElementById('edit-modal');m.querySelector('#ed-amount').value='555';m.querySelector('form').requestSubmit();});await wait(800);
 {const a=await A.evaluate(()=>(state.expenses.find(e=>e.id==='t_6')||{}).amount);res.push((a===555?'OK  ':'FAIL')+' 9к. правка без перешкод | A='+a);}
 // 9 вікно редагування відкрите, а тим часом партнер щось записав (state — новий об'єкт)
 const amtOf=(p,id)=>p.evaluate(id=>(state.expenses.find(e=>e.id===id)||{}).amount,id);
 await A.evaluate(()=>openEdit('expense','t_6'));await add(B,'t_92','B поки A редагує');await wait(400);
 await A.evaluate(()=>{const m=document.getElementById('edit-modal');m.querySelector('#ed-amount').value='654';m.querySelector('form').requestSubmit();});await wait(800);
 {const a=await amtOf(A,'t_6'),bb=await amtOf(B,'t_6');res.push((a===654&&bb===654?'OK  ':'FAIL')+' 9. правка, поки партнер записує | A='+a+' B='+bb);}
 // 10 те саме з «Перекинути в ціль»: витрата й сума цілі мають змінитися разом
 const gCur=p=>p.evaluate(()=>(state.goals.find(g=>!g.scope||g.scope==='shared')||{}).current);
 await A.evaluate(()=>{state.settings.categoryLimits={'Розваги':5000};state.settings.limitKind={'Розваги':'want'};state.goals.push({id:'g_t',title:'Т',target:50000,current:0,scope:'shared',history:[]});state.contributions.push({id:'ct_t',date:getTodayString(),from:'p1',amount:90000,note:''});saveToCloud();renderAll();});await wait(500);
 const g0=await gCur(A);await A.evaluate(()=>openLimitMove('shared','Розваги','goal'));await add(B,'t_93','B поки A перекидає');await wait(400);
 await A.evaluate(()=>{const m=document.getElementById('edit-modal');m.querySelector('#lm-amount').value='1000';m.querySelector('[data-go]').click();});await wait(800);
 {const d=(await gCur(A))-g0,n=await A.evaluate(()=>state.expenses.filter(e=>String(e.id).startsWith('lm_')).length);res.push((d===1000&&n===1?'OK  ':'FAIL')+' 10. перекидання в ціль, поки партнер записує | ціль +'+d+', записів '+n);}
 console.log(res.join("\n"));failed=res.filter(x=>x.startsWith("FAIL")).length+errs.length;console.log('pageerrors',errs.length,errs.slice(0,3));await b.close();process.exit(failed?1:0);})();
