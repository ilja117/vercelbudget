// Дані й синхронізація UsBudget (v6.44.2): Firebase і база, стан `state`, локальна копія,
// запис у базу окремими шляхами (`flattenState`/`diffFlat`/`saveToCloud`), офлайн-зміни (`usbudget_base`, `safePending`),
// вхід (`AUTH_REQUIRED`, `initAuthGate`), сповіщення партнеру про нову витрату.
// Звичайний скрипт перед головним: усе тут глобальне, як і раніше в index.html. На старті лише створює `db` і `state`;
// решту (renderAll, міграції, вікна) бере з головного скрипта під час виклику. Перевірка: tools/preview/sync.cjs.

const firebaseConfig = {
  apiKey: "AIzaSyC4OrPZ1sq2jNlHMg-sBCz-WySdcCPxeAE",
  authDomain: "ourbudget-73f05.firebaseapp.com",
  databaseURL: "https://ourbudget-73f05-default-rtdb.firebaseio.com",
  projectId: "ourbudget-73f05",
  storageBucket: "ourbudget-73f05.firebasestorage.app",
  messagingSenderId: "630309961011",
  appId: "1:630309961011:web:0c5cfa53ed68a77a399246"
};

let db = null;
try {
  firebase.initializeApp(firebaseConfig);
  db = firebase.database();
} catch (e) {
  console.error("Помилка ініціалізації Firebase:", e);
}

const defaultSettings = {
  partner1: 'Партнер 1',
  partner2: 'Партнер 2',
  partner1Avatar: '👩',
  partner2Avatar: '👨',
  partner1Color: '#3B5BDB',
  partner2Color: '#8FD3FF',
  partner1Bday: '',
  partner2Bday: '',
  anniversaryDate: '',
  currency: '₴',
  categories: ['Оренда', 'Комунальні', 'Продукти', 'Ресторани', 'Розваги', 'Транспорт', 'Здоровʼя', 'Інше'],
  defaultSplit: '50-50',
  categoryLimits: {}
};

let state = {
  settings: Object.assign({}, defaultSettings),
  incomes: [
    { id: '1', date: '2026-02-01', partner: 'Партнер 1', source: 'Основний дохід', amount: 35000 },
    { id: '2', date: '2026-02-01', partner: 'Партнер 2', source: 'Основний дохід', amount: 28000 }
  ],
  expenses: [
    { id: '1', date: '2026-02-05', title: 'Оренда квартири', category: 'Оренда', payer: 'Партнер 1', amount: 14000, split: 'proportional' },
    { id: '2', date: '2026-02-08', title: 'Продукти', category: 'Продукти', payer: 'Партнер 2', amount: 3200, split: '50-50' }
  ],
  fixedExpenses: [],
  goals: [
    { id: '1', title: 'Спільна відпустка', target: 60000, current: 25000, scope: 'shared', deadline: '2027-08-31', history: [{date: '2026-02-01', partner: 'Партнер 1', amount: 15000}, {date: '2026-02-10', partner: 'Партнер 2', amount: 10000}] }
  ],
  personalIncomes: [],
  personalExpenses: [],
  personalModes: { p1: 'integrated', p2: 'integrated' },
  personalAnchor: {},
  personalGoals: { p1: [], p2: [] },
  personalFixed: { p1: [], p2: [] },
  personalCategories: { 
    p1: ['Хобі', 'Косметика/Догляд', 'Книги', 'Одежа'], 
    p2: ['Ґаджети', 'Авто/Спорт', 'Ігри/Підписки', 'Одежа'] 
  },
  personalCategoryLimits: { p1: {}, p2: {} },
  personalLimitKind: { p1: {}, p2: {} },
  limitMoves: []
};

state.settlements = [];
state.incomes = []; state.expenses = []; state.goals = []; state.contributions = [];

function loadLocalCache() {
  try {
    const cached = localStorage.getItem('usbudget_state');
    // v6.58: перший запуск на пристрої (копії ще немає) — поки дані йдуть з бази, головна показує сірі заготовки, а не «порожньо»
    if (!cached) { document.documentElement.classList.add('g-loading'); setTimeout(() => document.documentElement.classList.remove('g-loading'), 12000); }
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && typeof parsed === 'object') {
        state.settings = Object.assign({}, defaultSettings, parsed.settings || {});
        if (Array.isArray(parsed.incomes)) state.incomes = parsed.incomes;
        if (Array.isArray(parsed.expenses)) state.expenses = parsed.expenses;
        if (Array.isArray(parsed.fixedExpenses)) state.fixedExpenses = parsed.fixedExpenses;
        if (Array.isArray(parsed.goals)) state.goals = parsed.goals;
        if (Array.isArray(parsed.settlements)) state.settlements = parsed.settlements;
        if (Array.isArray(parsed.personalIncomes)) state.personalIncomes = parsed.personalIncomes;
        if (Array.isArray(parsed.personalExpenses)) state.personalExpenses = parsed.personalExpenses;
        if (parsed.personalModes) state.personalModes = parsed.personalModes;
        if (parsed.personalGoals) state.personalGoals = parsed.personalGoals;
        if (parsed.personalFixed) state.personalFixed = parsed.personalFixed;
        if (parsed.personalCategories) state.personalCategories = parsed.personalCategories;
        if (parsed.personalCategoryLimits) state.personalCategoryLimits = parsed.personalCategoryLimits;
        // Усі синхронізовані колекції (зокрема внески) відновлюються з копії повністю
        COLL.forEach(k => { if (Array.isArray(parsed[k])) state[k] = parsed[k]; });
        OWNER_COLL.concat(BLOB_OWNER).forEach(k => { if (parsed[k] && typeof parsed[k] === 'object') state[k] = parsed[k]; });
      }
    }
  } catch (e) { console.error("Помилка читання localStorage:", e); }
}

    // ==== SYNC CORE START ====
    // v4.3: синхронізація окремих записів. Колекції зберігаються в базі за id, тож
    // одночасні правки двох партнерів не затирають одна одну, а змінюються лише потрібні шляхи.
    const DB_ROOT = 'shared_budget_data';
    const COLL = ['incomes', 'expenses', 'fixedExpenses', 'goals', 'personalIncomes', 'personalExpenses', 'settlements', 'contributions', 'shopping', 'wishes', 'coupons', 'limitMoves'];
    const OWNER_COLL = ['personalGoals', 'personalFixed'];
    const BLOB_OWNER = ['personalCategories', 'personalCategoryLimits', 'personalModes', 'personalAnchor', 'personalLimitKind'];
    // v6.70: ключі цих мап — назви категорій («Кафе/ресторани»), у базі закодовані encKey
    const ENC_BLOB = ['personalCategoryLimits', 'personalLimitKind'], ENC_SET = ['categoryLimits', 'limitKind'];
    const DEFAULT_PCATS = { p1: ['Хобі', 'Косметика/Догляд', 'Книги', 'Одежа'], p2: ['Ґаджети', 'Авто/Спорт', 'Ігри/Підписки', 'Одежа'] };

    const safeKey = id => String(id).replace(/[.#$\/\[\]]/g, '_');
    const encKey = k => String(k).replace(/[.$#\[\]\/%]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0'));
    const decKey = k => String(k).replace(/%([0-9A-F]{2})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
    const encMap = o => { const r = {}; Object.keys(o || {}).forEach(k => { r[encKey(k)] = o[k]; }); return r; };
    const decMap = o => { const r = {}; Object.keys(o || {}).forEach(k => { r[decKey(k)] = o[k]; }); return r; };
    const clean = v => JSON.parse(JSON.stringify(v));
    const toArr = v => Array.isArray(v) ? v.filter(Boolean) : Object.keys(v || {}).map(k => v[k]).filter(Boolean);

    function flattenState(st) {
      const f = {};
      COLL.forEach(c => (st[c] || []).forEach(r => { if (r && r.id != null) f[c + '/' + safeKey(r.id)] = r; }));
      OWNER_COLL.forEach(c => ['p1', 'p2'].forEach(k => ((st[c] || {})[k] || []).forEach(r => { if (r && r.id != null) f[c + '/' + k + '/' + safeKey(r.id)] = r; })));
      BLOB_OWNER.forEach(c => ['p1', 'p2'].forEach(k => {
        if (st[c] && st[c][k] !== undefined) f[c + '/' + k] = ENC_BLOB.includes(c) ? encMap(st[c][k]) : st[c][k];
      }));
      const s = st.settings || {};
      Object.keys(s).forEach(k => {
        if (k === 'pins') Object.keys(s.pins || {}).forEach(o => { f['settings/pins/' + o] = s.pins[o]; });
        else f['settings/' + k] = ENC_SET.includes(k) ? encMap(s[k]) : s[k];
      });
      return f;
    }

    function diffFlat(a, b) {
      const u = {};
      new Set(Object.keys(a).concat(Object.keys(b))).forEach(k => {
        if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) u[k] = b[k] === undefined ? null : clean(b[k]);
      });
      return u;
    }

    function toTree(flat, withMeta) {
      const root = withMeta ? { meta: { schema: 2 } } : {};
      Object.keys(flat).forEach(path => {
        const p = path.split('/'); let o = root;
        for (let i = 0; i < p.length - 1; i++) o = (o[p[i]] = o[p[i]] || {});
        o[p[p.length - 1]] = clean(flat[path]);
      });
      return root;
    }

    // Читання з бази: підтримує і новий формат (за id), і старий (масиви)
    function fromRemote(val) {
      const st = { settings: Object.assign({}, defaultSettings, val.settings || {}) };
      if (!Array.isArray(st.settings.categories)) st.settings.categories = toArr(st.settings.categories);
      st.settings.categoryLimits = decMap(st.settings.categoryLimits);
      if (st.settings.limitKind) st.settings.limitKind = decMap(st.settings.limitKind);
      COLL.forEach(c => { st[c] = toArr(val[c]); });
      OWNER_COLL.forEach(c => { st[c] = { p1: toArr((val[c] || {}).p1), p2: toArr((val[c] || {}).p2) }; });
      st.personalModes = Object.assign({ p1: 'integrated', p2: 'integrated' }, val.personalModes || {});
      st.personalAnchor = Object.assign({}, val.personalAnchor || {});
      st.personalCategories = Object.assign({}, DEFAULT_PCATS, val.personalCategories || {});
      const pl = val.personalCategoryLimits || {};
      st.personalCategoryLimits = { p1: decMap(pl.p1), p2: decMap(pl.p2) };
      const lk = val.personalLimitKind || {};
      st.personalLimitKind = { p1: decMap(lk.p1), p2: decMap(lk.p2) };
      return st;
    }

    // Повертає у стан вказані шляхи (для «Відмінити»): значення undefined означає видалення
    function applyFlatToState(st, flat) {
      Object.keys(flat).forEach(path => {
        const p = path.split('/'), v = flat[path] === undefined || flat[path] === null ? undefined : clone(flat[path]);
        if (COLL.indexOf(p[0]) >= 0) {
          st[p[0]] = (st[p[0]] || []).filter(r => safeKey(r.id) !== p[1]);
          if (v !== undefined) st[p[0]].push(v);
        } else if (OWNER_COLL.indexOf(p[0]) >= 0) {
          st[p[0]] = st[p[0]] || { p1: [], p2: [] };
          st[p[0]][p[1]] = (st[p[0]][p[1]] || []).filter(r => safeKey(r.id) !== p[2]);
          if (v !== undefined) st[p[0]][p[1]].push(v);
        } else if (BLOB_OWNER.indexOf(p[0]) >= 0) {
          st[p[0]] = st[p[0]] || {};
          if (v === undefined) delete st[p[0]][p[1]]; else st[p[0]][p[1]] = ENC_BLOB.includes(p[0]) ? decMap(v) : v;
        } else if (p[0] === 'settings') {
          st.settings = st.settings || {};
          if (p[1] === 'pins') { st.settings.pins = st.settings.pins || {}; if (v === undefined) delete st.settings.pins[p[2]]; else st.settings.pins[p[2]] = v; }
          else if (v === undefined) delete st.settings[p[1]];
          else st.settings[p[1]] = ENC_SET.includes(p[1]) ? decMap(v) : v;
        }
      });
    }
    const clone = v => JSON.parse(JSON.stringify(v));

    // Підтверджені розрахунки зменшують борг за період, для якого їх зроблено

const snapshotFlat = st => clone(flattenState(st));

// Офлайн-зміни для повторної відправки. Видалення враховуються лише для тих видів записів,
    // які в локальній копії взагалі є: інакше відсутність виду — це неповна копія, а не видалення
    function safePending(base, local) {
      const d = diffFlat(base, local);
      const prefixOf = path => { const s = path.split('/'); return OWNER_COLL.indexOf(s[0]) >= 0 ? s[0] + '/' + s[1] : s[0]; };
      const localHas = {};
      Object.keys(local).forEach(path => { localHas[prefixOf(path)] = true; });
      Object.keys(d).forEach(path => { if (d[path] === null && !localHas[prefixOf(path)]) delete d[path]; });
      return d;
    }
// ==== SYNC CORE END ====

let lastSynced = {}, syncReady = false;
let netOnline = false, pendingWrites = 0, startBase = {}, startupPending = null, offlineMerged = false;
// «База» — останній стан, підтверджений сервером. Різниця між нею й локальною копією — зміни, які ще не дійшли до бази
function readBase() { try { return JSON.parse(localStorage.getItem('usbudget_base') || 'null'); } catch (e) { return null; } }
function writeBase(flat) { try { localStorage.setItem('usbudget_base', JSON.stringify(flat)); } catch (e) {} }

function initSync() {
  loadLocalCache();
  migrateGoals();
  migrateToV4();
  migrateV41();
  migrateColorsV5();
  startBase = readBase() || snapshotFlat(state); // від чого рахувати зміни, яких база ще не бачила
  updatePeriodUI();
  renderAll();

  if (!db) { updateSyncBadge(true); return; }
  db.ref('.info/connected').on('value', s => {
    netOnline = !!s.val();
    updateSyncBadge(netOnline);
    if (netOnline && pendingWrites === 0 && syncReady) writeBase(lastSynced);
  });
  // v6.15.3: відмову на старті (вхід ще не підтверджено) повторюємо з оновленим входом, а не здаємося
  let mainTries = 0;
  const attachMain = () => db.ref(DB_ROOT).on('value', (snapshot) => {
    mainTries = 0;
    document.documentElement.classList.remove('g-loading');
    const val = snapshot.val();
    if (!val) {  // база порожня: засіваємо поточним станом
      startupPending = null;
      syncReady = true;
      lastSynced = snapshotFlat(state);
      db.ref(DB_ROOT).set(toTree(lastSynced, true)).catch(err => console.error('Firebase err:', err));
      updateSyncBadge(true);
      return;
    }
    const legacy = !(val.meta && val.meta.schema >= 2);
    // v6.79: рахуємо в мить першої відповіді бази, а не на старті — інакше записане між ними зникало
    if (!syncReady) startupPending = safePending(startBase, flattenState(state));
    state = fromRemote(val);
    lastSynced = snapshotFlat(state);
    // Повертаємо зміни, зроблені без інтернету й не надіслані до закриття застосунку
    if (startupPending && Object.keys(startupPending).length) {
      const f = {};
      Object.keys(startupPending).forEach(k => { f[k] = startupPending[k] === null ? undefined : startupPending[k]; });
      applyFlatToState(state, f);
      offlineMerged = true;
    }
    startupPending = null;
    syncReady = true;
    if (legacy) db.ref(DB_ROOT).set(toTree(lastSynced, true)).catch(err => console.error('Firebase err:', err));  // одноразова міграція
    const mg = migrateGoals(), m4 = migrateToV4(), m41 = migrateV41(), nd = normalizeDates(), mc = migrateColorsV5(), lk = typeof migrateLimitKinds === 'function' && migrateLimitKinds(), gl = dropGhostLimits(state);
    if (mg || m4 || m41 || nd || mc || lk || gl || offlineMerged) saveToCloud();
    offlineMerged = false;
    if (netOnline && pendingWrites === 0) writeBase(lastSynced);
    makeDailyBackup();
    try { localStorage.setItem('usbudget_state', JSON.stringify(state)); } catch (e) {}
    updatePeriodUI();
    renderAll();
    updateSyncBadge(true);
  }, (error) => {
    updateSyncBadge(false);
    if (!/permission/i.test(String((error && (error.code || error.message)) || ''))) return;
    if (mainTries < 3) {
      const u = authApi() && authApi().currentUser, wait = [1000, 3000, 8000][mainTries++];
      Promise.resolve(u && u.getIdToken(true)).catch(() => {}).then(() => setTimeout(attachMain, wait));
      return;
    }
    showAccessDenied();
  });
  attachMain();
}

// ==== AUTH ====
// Синхронізація стартує лише після входу. Без Firebase Auth (наприклад, SDK не завантажився) працюємо з локальною копією.
const authApi = () => (window.firebase && firebase.auth) ? firebase.auth() : null;
// Вхід увімкнено (v6.6): база доступна лише учасникам зі списку members (database.rules.json).
// Вимкнути вхід: false тут і відкриті правила в базі — лише за прямим проханням власника.
const AUTH_REQUIRED = true;
function initAuthGate() {
  const auth = db && authApi();
  if (!AUTH_REQUIRED || !auth) {
    const card = document.getElementById('g-account-card'); if (card) card.classList.add('hidden');
    initSync(); return;
  }
  let started = false;
  auth.onAuthStateChanged(user => {
    const gate = document.getElementById('auth-gate');
    if (user) {
      if (gate) gate.classList.add('hidden');
      const em = document.getElementById('auth-email'); if (em) em.textContent = user.email || user.uid;
      if (!started) { started = true; initSync(); }
    } else {
      if (started) { location.reload(); return; }
      if (gate) gate.classList.remove('hidden');
      setTimeout(() => { const i = document.getElementById('auth-email-input'); if (i) i.focus(); }, 50);
    }
  });
}

const AUTH_ERRORS = {
  'auth/invalid-email': 'Неправильний формат email.',
  'auth/user-not-found': 'Невірний email або пароль.',
  'auth/wrong-password': 'Невірний email або пароль.',
  'auth/invalid-credential': 'Невірний email або пароль.',
  'auth/invalid-login-credentials': 'Невірний email або пароль.',
  'auth/too-many-requests': 'Забагато спроб. Зачекайте кілька хвилин.',
  'auth/network-request-failed': 'Немає інтернету. Для першого входу потрібна мережа.',
  'auth/user-disabled': 'Цей акаунт вимкнено.'
};
function authError(msg) { const el = document.getElementById('auth-error'); if (!el) return; el.textContent = msg; el.classList.toggle('hidden', !msg); }

async function authSignIn(e) {
  if (e) e.preventDefault();
  const auth = authApi(), btn = document.getElementById('auth-submit');
  if (!auth) return;
  authError(''); if (btn) btn.disabled = true;
  try {
    await auth.signInWithEmailAndPassword(document.getElementById('auth-email-input').value.trim(), document.getElementById('auth-pass-input').value);
    document.getElementById('auth-pass-input').value = '';
  } catch (err) {
    authError(AUTH_ERRORS[err && err.code] || ('Не вдалося увійти. Спробуйте ще раз.' + (err && err.code ? ' (' + err.code + ')' : '')));
  } finally { if (btn) btn.disabled = false; }
}

async function authResetPassword() {
  const auth = authApi(), email = document.getElementById('auth-email-input').value.trim();
  if (!auth) return;
  if (!email) { authError('Введіть email, і ми надішлемо посилання для зміни пароля.'); return; }
  try { await auth.sendPasswordResetEmail(email); } catch (e) {}
  authError('');
  showModal('Перевірте пошту', 'Якщо такий акаунт існує, на нього надіслано посилання для зміни пароля.');
}

function authSignOut() {
  const unsynced = !syncReady || pendingWrites > 0 || !netOnline;
  showConfirmModal('Вийти з акаунта?', (unsynced ? 'Частина змін ще не дійшла до бази й буде втрачена. ' : '') + 'Локальна копія даних на цьому пристрої буде видалена.', async () => {
    ['usbudget_state', 'usbudget_base'].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
    try { sessionStorage.removeItem('usbudget_unlocked'); } catch (e) {}
    try { await authApi().signOut(); } catch (e) {}
    location.reload();
  }, 'Вийти', true);
}

// v6.15.2: пояснення з причиною (повтори — у attachMain)
async function showAccessDenied() {
  const u = authApi() && authApi().currentUser;
  const notListed = () => showModal('Немає доступу до бази', 'Цей акаунт ще не має доступу до ваших даних. Той, хто налаштовував застосунок, має додати його: Firebase Console → Realtime Database → Data → members/' + (u ? u.uid : '<UID>') + ' = true.');
  if (!u) return notListed();
  const code = e => String((e && (e.code || e.message)) || e);
  try { await u.getIdToken(true); }
  catch (e) { return showModal('Немає доступу до бази', 'Не вдалося оновити вхід (' + code(e) + '). Перевірте інтернет і відкрийте застосунок ще раз.'); }
  let member;
  try { member = (await db.ref('members/' + u.uid).once('value')).val(); }
  catch (e) { return showModal('Немає доступу до бази', 'База не прийняла вхід (' + code(e) + '). Закрийте застосунок повністю й відкрийте знову.'); }
  if (member !== true) return notListed();
  showModal('Немає доступу до бази', 'Акаунт є у списку дозволених, але бюджет не відкривається. Перевірте правила бази (Rules) — вони мають збігатися з database.rules.json.');
}

async function authHeader() {
  const u = authApi() && authApi().currentUser;
  if (!u) return {};
  try { return { Authorization: 'Bearer ' + await u.getIdToken() }; } catch (e) { return {}; }
}

// v6.38: нові спільні витрати цього телефона (свіжі, не імпорт пачкою) → сповіщення партнеру
function newMineFor(updates, prev) {
  let me = ''; try { me = localStorage.getItem('usbudget_push_owner') || ''; } catch (e) {}
  if (me !== 'p1' && me !== 'p2') return [];
  const lo = new Date(Date.now() - 2 * 864e5), from = toLocalISO(lo);
  const ids = Object.keys(updates).filter(k => /^expenses\/[^/]+$/.test(k) && !prev[k]).map(k => updates[k])
    .filter(r => r && r.by === me && Number(r.amount) > 0 && String(r.date || '') >= from).map(r => r.id);
  return ids.length <= 3 ? ids : [];
}
// v6.64: нові особисті витрати власника телефона — для попереджень про особисті ліміти (лише йому)
function newMinePersonal(updates, prev) {
  let me = ''; try { me = localStorage.getItem('usbudget_push_owner') || ''; } catch (e) {}
  if (me !== 'p1' && me !== 'p2') return [];
  const from = toLocalISO(new Date(Date.now() - 2 * 864e5));
  const ids = Object.keys(updates).filter(k => /^personalExpenses\/[^/]+$/.test(k) && !prev[k]).map(k => updates[k])
    .filter(r => r && r.owner === me && r.kind !== 'savings' && Number(r.amount) > 0 && String(r.date || '') >= from).map(r => r.id);
  return ids.length <= 3 ? ids : [];
}
// v6.71: нові перекидання спільних лімітів з цього телефона — партнеру: 'm:<id>' (limitMoves), 'e:<id>' (у ціль, запис-відкладання з mby)
function newMineMoves(updates, prev) {
  let me = ''; try { me = localStorage.getItem('usbudget_push_owner') || ''; } catch (e) {}
  if (me !== 'p1' && me !== 'p2') return [];
  const from = toLocalISO(new Date(Date.now() - 2 * 864e5)), fresh = re => Object.keys(updates).filter(k => re.test(k) && !prev[k]).map(k => updates[k]);
  const ids = fresh(/^limitMoves\/[^/]+$/).filter(r => r && (r.scope || 'shared') === 'shared' && r.by === me && String(r.date || '') >= from).map(r => 'm:' + r.id)
    .concat(fresh(/^expenses\/[^/]+$/).filter(r => r && r.kind === 'savings' && r.mby === me && r.cats && String(r.paidOn || r.date || '') >= from).map(r => 'e:' + r.id));
  return ids.length <= 3 ? ids : [];
}
async function notifyPartner(ids, pids, mids) {
  try { await fetch('/api/notify', { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, await authHeader()), body: JSON.stringify({ ids, pids: pids || [], mids: mids || [] }) }); } catch (e) {}
}
function saveToCloud() {
  try { localStorage.setItem('usbudget_state', JSON.stringify(state)); } catch (e) {}
  if (!db || !syncReady) return;
  const flat = flattenState(state), updates = diffFlat(lastSynced, flat);
  if (!Object.keys(updates).length) return;
  const fresh = newMineFor(updates, lastSynced), freshP = newMinePersonal(updates, lastSynced), freshM = newMineMoves(updates, lastSynced);
  lastSynced = clone(flat);
  pendingWrites++;
  db.ref(DB_ROOT).update(updates)
    .then(() => { pendingWrites--; if (netOnline && pendingWrites === 0) writeBase(lastSynced); if (fresh.length || freshP.length || freshM.length) notifyPartner(fresh, freshP, freshM); })
    .catch(err => { pendingWrites--; console.error('Firebase err:', err); updateSyncBadge(false); });
}
