// Два телефони зі спільною базою, інтернет вмикається/вимикається (netfb.js підміняє fakefb.js). Сервер перегляду на :8766.
const { chromium } = require('playwright');const fs=require('fs');
const STUB=fs.readFileSync(__dirname+'/netfb.js','utf8');
const parts=p=>String(p||'').split('/').filter(Boolean);
let tree={};const cl=v=>JSON.parse(JSON.stringify(v??null));
function putIn(t,p,v){const ks=parts(p);if(!ks.length)return;let o=t;for(let i=0;i<ks.length-1;i++){if(!o[ks[i]]||typeof o[ks[i]]!=='object')o[ks[i]]={};if(Array.isArray(o[ks[i]])&&!/^\d+$/.test(ks[i+1]))o[ks[i]]=Object.assign({},o[ks[i]]);o=o[ks[i]];}const k=ks.at(-1);if(v===null||v===undefined)delete o[k];else o[k]=cl(v);}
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
 // 11 партнер змінив іншу поле того самого запису, поки вікно відкрите: лишаються обидві правки
 await A.evaluate(()=>openEdit('expense','t_6'));await B.evaluate(()=>{state.expenses.find(e=>e.id==='t_6').title='Назва від B';saveToCloud();});await wait(400);
 await A.evaluate(()=>{const m=document.getElementById('edit-modal');m.querySelector('#ed-amount').value='777';m.querySelector('form').requestSubmit();});await wait(800);
 {const v=await B.evaluate(()=>{const e=state.expenses.find(e=>e.id==='t_6');return e.amount+' '+e.title;});res.push((v==='777 Назва від B'?'OK  ':'FAIL')+' 11. обидва правлять один запис | '+v);}
 // 12 запис видалили, поки вікно відкрите: не воскресає, вікно пояснює
 await A.evaluate(()=>openEdit('expense','t_6'));await B.evaluate(()=>deleteExpense('t_6'));await wait(400);
 {const v=await A.evaluate(()=>{const m=document.getElementById('edit-modal');m.querySelector('form').requestSubmit();const t=m.querySelector('#edit-err').textContent;closeEdit();return [t,state.expenses.some(e=>e.id==='t_6')];});res.push((/видалили/.test(v[0])&&!v[1]?'OK  ':'FAIL')+' 12. правка видаленого запису | '+v);}
 // 13 внесок у ціль: видалення зменшує ціль, «Відмінити» повертає; старий внесок без src — теж
 {const v=await A.evaluate(()=>{
   state.goals.push({id:'g_p',title:'Моя',target:9000,current:1000,scope:'p1',history:[]});const c=()=>state.goals.find(g=>g.id==='g_p').current,o=[c()];
   depositToPersonalGoal('p1','g_p',500);o.push(c());const e=state.personalExpenses.at(-1);deletePersonal('personalExpenses',e.id);o.push(c());document.querySelector('#undo-toast button').click();o.push(c());
   deletePersonal('personalExpenses',e.id);state.goals.find(g=>g.id==='g_p').current=1300;state.personalExpenses.push({id:'pexp_goal_1',owner:'p1',date:getTodayString(),title:'Внесок до цілі: Моя',amount:300,category:'Скарбничка',kind:'savings'});saveToCloud();deletePersonal('personalExpenses','pexp_goal_1');o.push(c());
   const s=()=>{const g=state.goals.find(g=>g.id==='g_t');return g.current+'/'+g.history.length;};switchTab('goals');renderAll();o.push(s());document.getElementById('gc-amt-g_t').value='700';contributeGoal('g_t','p1');o.push(s());deletePersonal('personalExpenses',state.personalExpenses.at(-1).id);o.push(s());return o.join(' ');});
  res.push((v==='1000 1500 1000 1500 1000 1000/1 1700/2 1000/1'?'OK  ':'FAIL')+' 13. внесок у ціль: додали, видалили, повернули | '+v);}
 // 14 обидва поповнюють ту саму ціль, A без інтернету з відкритим застосунком (v6.81)
 {const goal=async(p,fn,x)=>p.evaluate(([f,x])=>{const g=state.goals.find(g=>g.id==='g_z');new Function('g','x',f)(g,x);saveToCloud();renderAll();},[fn,x]);
 const plus="g.current+=x[1];g.history=(g.history||[]).concat({src:x[0],date:getTodayString(),partner:'p1',amount:x[1]})",minus="const h=g.history.find(h=>h.src===x);g.history=g.history.filter(y=>y!==h);g.current-=h.amount";
 const see=p=>p.evaluate(()=>{const g=state.goals.find(g=>g.id==='g_z');return g.current+'/'+(g.history||[]).length;});
 const both=async(n,exp)=>{await wait(700);const a=await see(A),bb=await see(B);res.push((a===exp&&bb===exp?'OK  ':'FAIL')+' '+n+' | A='+a+' B='+bb);};
 await A.evaluate(()=>{state.goals.push({id:'g_z',title:'Z',target:90000,current:1000,scope:'shared',history:[]});saveToCloud();});await wait(500);
 await A.evaluate(()=>__setOnline(false));await goal(A,plus,['z1',500]);await goal(B,plus,['z2',300]);await wait(300);await A.evaluate(()=>__setOnline(true));await both('14. обидва поповнили ту саму ціль, A без інтернету','1800/2');
 await A.evaluate(()=>__setOnline(false));await goal(A,minus,'z2');await goal(B,minus,'z2');await wait(300);await A.evaluate(()=>__setOnline(true));await both('14a. обидва видалили той самий внесок','1500/1');
 await A.evaluate(()=>__setOnline(false));await goal(A,plus,['z3',50]);await A.reload();await A.waitForTimeout(1300);await goal(B,plus,['z4',7]);await wait(300);await A.evaluate(()=>__setOnline(true));await both('14b. A ще й перезапустив застосунок','1557/3');
 await A.evaluate(()=>__setOnline(false));await goal(A,"g.current=5000",0);await goal(B,plus,['z5',10]);await wait(300);await A.evaluate(()=>__setOnline(true));await both('14c. A виправив суму вручну, B поповнив','5010/4');}
 console.log(res.join("\n"));failed=res.filter(x=>x.startsWith("FAIL")).length+errs.length;console.log('pageerrors',errs.length,errs.slice(0,3));await b.close();process.exit(failed?1:0);})();
