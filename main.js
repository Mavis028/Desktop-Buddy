// Desktop Buddy — a little character that lives on your desktop.
// The window is a transparent, click-through layer over the whole work area;
// the character moves inside it (smooth, in step with the screen refresh).
const { app, BrowserWindow, screen, ipcMain, Menu, Tray, nativeImage, session, desktopCapturer, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

if (!app.requestSingleInstanceLock()) app.quit();
// cartoon sound effects play without waiting for a click
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const SIZES = { small: 0.45, medium: 0.6, large: 0.75 };
const BUILTIN = ['girl'];
// personal characters: nobody can edit them or share copies of them from the app
const LOCKED = ['girl'];
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
const charsDir = () => { const d = path.join(app.getPath('userData'), 'characters'); fs.mkdirSync(d, { recursive: true }); return d; };
function loadSettings() { try { return JSON.parse(fs.readFileSync(settingsFile(), 'utf8')); } catch { return {}; } }
function saveSettings(o) { try { fs.writeFileSync(settingsFile(), JSON.stringify({ ...loadSettings(), ...o })); } catch {} }

const saved = loadSettings();
let sizeName = SIZES[saved.size3] ? saved.size3 : 'small';     // small is the default size
let follow = saved.follow !== false, forceDance = false, sound = saved.sound !== false;
// reminders and focus sessions (changed in the Settings window)
const PREF_DEFAULTS = { focusLabel: 'شغل', focusMin: 25, breakMin: 5, waterOn: true, waterMin: 60, moveOn: true, moveMin: 90 };
let prefs = { ...PREF_DEFAULTS, ...(saved.prefs || {}) };
let focus = { phase: null, endsAt: 0, label: '' };      // reported by the character window
// notes: { id, text, at (time to remind, or null = hold it now), fired }
let notes = Array.isArray(saved.notes) ? saved.notes : [];
let current = saved.character || 'girl';
let win, tray, maker, makerEdit = null, settingsWin, notesWin, ignoring = true;

// ---------------- characters ----------------
function charPath(id) { return BUILTIN.includes(id) ? path.join(__dirname, 'assets', 'chars', id + '.json') : path.join(charsDir(), id + '.json'); }
function readChar(id) { try { return JSON.parse(fs.readFileSync(charPath(id), 'utf8')); } catch { return null; } }
function validChar(c) { return c && c.meta && c.data && c.cfg && c.meta.stand && c.data.stand && Array.isArray(c.cfg.walkR) && Array.isArray(c.cfg.walkL); }
function listChars() {
  const out = BUILTIN.map(id => ({ id, name: { girl: 'البنت' }[id], builtin: true }));
  try {
    for (const f of fs.readdirSync(charsDir())) if (f.endsWith('.json')) {
      try { const c = JSON.parse(fs.readFileSync(path.join(charsDir(), f), 'utf8')); if (validChar(c)) out.push({ id: f.slice(0, -5), name: c.name || 'شخصية' }); } catch {}
    }
  } catch {}
  return out;
}
function sendCharacter() {
  let c = readChar(current);
  if (!validChar(c)) { current = 'girl'; c = readChar('girl'); }
  win.webContents.send('character', c);
}
function selectChar(id) { current = id; saveSettings({ character: id }); sendCharacter(); }
function saveCustom(c) {
  const id = 'c' + Date.now().toString(36);
  c.id = id; delete c.builtin;
  fs.writeFileSync(path.join(charsDir(), id + '.json'), JSON.stringify(c));
  return id;
}
const safeName = s => String(s || 'character').replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 40) || 'character';

async function shareCurrent() {
  if (LOCKED.includes(current)) return;
  const c = readChar(current); if (!c) return;
  const dir = app.getPath('desktop'); fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, safeName(c.name) + '.buddy');
  delete c.builtin;
  fs.writeFileSync(file, JSON.stringify(c));
  if (process.env.BUDDY_TEST) { console.log('SHARED ' + file); return; }
  shell.showItemInFolder(file);
  dialog.showMessageBox({ type: 'info', title: 'Desktop Buddy', buttons: ['تمام'],
    message: 'اتحفظت الشخصية على سطح المكتب ✅',
    detail: `${path.basename(file)}\n\nابعت الملف ده لصاحبك، وهو يفتح البرنامج ويختار: الشخصية ← استورد شخصية.` });
}
async function importChar(given) {
  let file = given;
  if (!file) {
    const r = await dialog.showOpenDialog({ title: 'استورد شخصية', properties: ['openFile'], filters: [{ name: 'Desktop Buddy character', extensions: ['buddy', 'json'] }] });
    if (r.canceled || !r.filePaths[0]) return;
    file = r.filePaths[0];
  }
  try {
    const c = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!validChar(c)) throw new Error('invalid');
    selectChar(saveCustom(c));
  } catch { dialog.showMessageBox({ type: 'error', title: 'Desktop Buddy', message: 'الملف ده مش شخصية صالحة 😕', buttons: ['تمام'] }); }
}
async function deleteCurrent() {
  if (BUILTIN.includes(current)) return;
  const c = readChar(current);
  const r = await dialog.showMessageBox({ type: 'warning', title: 'Desktop Buddy', buttons: ['امسح', 'لأ'], defaultId: 1, cancelId: 1,
    message: `تمسح الشخصية "${c ? c.name : ''}"؟`, detail: 'مش هتقدر ترجّعها تاني إلا لو عندك ملف .buddy بتاعها.' });
  if (r.response !== 0) return;
  try { fs.unlinkSync(charPath(current)); } catch {}
  selectChar('girl');
}
function openMaker(editId = null) {
  if (editId && LOCKED.includes(editId)) return;
  if (maker && !maker.isDestroyed()) { if (makerEdit === editId) { maker.focus(); return; } maker.destroy(); }
  makerEdit = editId;
  maker = new BrowserWindow({ width: 1080, height: 800, minWidth: 900, minHeight: 600, title: 'اعمل شخصيتك – Desktop Buddy', autoHideMenuBar: true,
    icon: path.join(__dirname, 'assets', 'icon.png'), backgroundColor: '#14161c',
    webPreferences: { preload: path.join(__dirname, 'maker-preload.js') } });
  maker.loadFile('maker.html');
}

// ---------------- background-removal model (runs here, in the main process) ----------------
let bgSession = null;
async function getBgSession() {
  if (!bgSession) {
    const ort = require('onnxruntime-node');
    const model = fs.readFileSync(path.join(__dirname, 'vendor', 'u2netp.onnx'));
    bgSession = await ort.InferenceSession.create(model);
  }
  return bgSession;
}
ipcMain.handle('bg-mask', async (_e, input) => {
  try {
    const ort = require('onnxruntime-node');
    const s = await getBgSession();
    const t = new ort.Tensor('float32', Float32Array.from(input), [1, 3, 320, 320]);
    const out = await s.run({ [s.inputNames[0]]: t });
    const d = out[s.outputNames[0]].data;
    let mn = Infinity, mx = -Infinity; for (const v of d) { if (v < mn) mn = v; if (v > mx) mx = v; }
    const r = new Float32Array(d.length); for (let i = 0; i < d.length; i++) r[i] = (d[i] - mn) / (mx - mn || 1);
    return Array.from(r);
  } catch (e) { console.error(e); return null; }
});

ipcMain.handle('maker-get', () => {
  if (!makerEdit) return null;
  const c = readChar(makerEdit);
  return c ? { char: c, editId: makerEdit, builtin: BUILTIN.includes(makerEdit) } : null;
});
ipcMain.handle('maker-save', (_e, c, editId) => {
  if (!validChar(c)) return { ok: false };
  let id;
  if (editId && !BUILTIN.includes(editId) && fs.existsSync(charPath(editId))) {
    // editing one of your own characters: overwrite it in place
    c.id = editId; delete c.builtin;
    fs.writeFileSync(charPath(editId), JSON.stringify(c)); id = editId;
  } else id = saveCustom(c);            // new character, or a copy of a built-in one
  selectChar(id);
  setTimeout(() => { if (maker && !maker.isDestroyed()) maker.close(); }, 1500);
  return { ok: true };
});

// ---------------- settings window ----------------
function openSettings() {
  if (settingsWin && !settingsWin.isDestroyed()) { settingsWin.focus(); return; }
  settingsWin = new BrowserWindow({ width: 620, height: 600, resizable: true, title: 'الإعدادات – Desktop Buddy', autoHideMenuBar: true,
    icon: path.join(__dirname, 'assets', 'icon.png'), backgroundColor: '#14161c',
    webPreferences: { preload: path.join(__dirname, 'settings-preload.js') } });
  settingsWin.loadFile('settings.html');
}
ipcMain.handle('prefs-get', () => prefs);
ipcMain.handle('prefs-save', (_e, p) => {
  prefs = { ...PREF_DEFAULTS, ...p }; saveSettings({ prefs });
  win.webContents.send('settings', { scale: SIZES[sizeName], follow, sound, prefs });
  return true;
});
ipcMain.on('prefs-test', () => cmd('remind', 'water'));
ipcMain.on('focus-state', (_e, f) => { focus = f; updateTray(); });
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function updateTray() {
  if (!tray) return;
  tray.setToolTip(focus.phase ? `Desktop Buddy – ${focus.phase === 'focus' ? focus.label : 'بريك'} ${mmss(focus.endsAt - Date.now())}` : 'Desktop Buddy');
}

// ---------------- notes & reminders ----------------
function notesChanged() {
  saveSettings({ notes });
  if (win) win.webContents.send('notes', notes);
  if (notesWin && !notesWin.isDestroyed()) notesWin.webContents.send('notes-changed');
}
function openNotes() {
  if (notesWin && !notesWin.isDestroyed()) { notesWin.focus(); return; }
  notesWin = new BrowserWindow({ width: 520, height: 600, title: 'ملاحظة / تذكير – Desktop Buddy', autoHideMenuBar: true,
    icon: path.join(__dirname, 'assets', 'icon.png'), backgroundColor: '#14161c',
    webPreferences: { preload: path.join(__dirname, 'note-preload.js') } });
  notesWin.loadFile('note.html');
}
ipcMain.handle('notes-list', () => notes);
ipcMain.handle('notes-add', (_e, n) => {
  const text = String(n && n.text || '').trim().slice(0, 120); if (!text) return false;
  const at = n.at && Number.isFinite(+n.at) ? +n.at : null;
  notes.push({ id: 'n' + Date.now().toString(36), text, at, fired: false });
  notesChanged(); return true;
});
ipcMain.handle('notes-remove', (_e, id) => { notes = notes.filter(n => n.id !== id); notesChanged(); return true; });
ipcMain.on('note-fired', (_e, id) => { const n = notes.find(x => x.id === id); if (n && !n.fired) { n.fired = true; notesChanged(); } });
ipcMain.on('note-done', (_e, id) => { notes = notes.filter(n => n.id !== id); notesChanged(); });

// ---------------- window ----------------
const area = () => screen.getPrimaryDisplay().workArea;
function createWindow() {
  const wa = area();
  win = new BrowserWindow({
    x: wa.x, y: wa.y, width: wa.width, height: wa.height,
    transparent: true, frame: false, resizable: false, movable: false, hasShadow: false, skipTaskbar: true,
    alwaysOnTop: true, focusable: false, backgroundColor: '#00000000', show: false, enableLargerThanScreen: true,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile('index.html');
  win.webContents.on('did-finish-load', () => { win.webContents.send('settings', { scale: SIZES[sizeName], follow, sound, prefs }); sendCharacter(); win.webContents.send('notes', notes); });
  win.once('ready-to-show', () => win.showInactive());
  const fit = () => { const a = area(); win.setBounds({ x: a.x, y: a.y, width: a.width, height: a.height }); };
  screen.on('display-metrics-changed', fit); screen.on('display-added', fit); screen.on('display-removed', fit);
}

const cmd = (type, value) => win && win.webContents.send('cmd', { type, value });
function setSize(name) { sizeName = name; saveSettings({ size3: name }); win.webContents.send('settings', { scale: SIZES[name], follow, sound, prefs }); }

// mouse goes through the window everywhere except over the character
ipcMain.on('hover', (_e, over) => {
  if (over === !ignoring) return;
  ignoring = !over; win.setIgnoreMouseEvents(ignoring, { forward: true });
});
ipcMain.on('menu', () => buildMenu().popup({ window: win }));

function buildMenu() {
  const login = app.getLoginItemSettings().openAtLogin;
  const chars = listChars();
  return Menu.buildFromTemplate([
    { label: 'الشخصية  (Character)', submenu: [
      ...chars.map(c => ({ label: c.name, type: 'radio', checked: c.id === current, click: () => selectChar(c.id) })),
      { type: 'separator' },
      { label: '➕ اعمل شخصية جديدة  (Make a character)', click: () => openMaker() },
      { label: LOCKED.includes(current) ? '🔒 عدّل الشخصية دي  (Edit)' : '✏️ عدّل الشخصية دي  (Edit)', enabled: !LOCKED.includes(current), click: () => openMaker(current) },
      { label: LOCKED.includes(current) ? '🔒 شارك الشخصية دي  (Share)' : '📤 شارك الشخصية دي  (Share)', enabled: !LOCKED.includes(current), click: shareCurrent },
      { label: '📥 استورد شخصية  (Import)', click: importChar },
      { label: '🗑️ امسح الشخصية دي  (Delete)', enabled: !BUILTIN.includes(current), click: deleteCurrent },
    ] },
    { type: 'separator' },
    { label: 'المشي ورا الماوس  (Follow mouse)', type: 'checkbox', checked: follow, click: (i) => { follow = i.checked; saveSettings({ follow }); cmd('follow', follow); } },
    focus.phase
      ? { label: `⏹️ وقّف الجلسة  (${focus.phase === 'focus' ? focus.label : 'بريك'} – فاضل ${mmss(focus.endsAt - Date.now())})`, click: () => cmd('focus-stop') }
      : { label: `⏱️ ابدأ جلسة ${prefs.focusLabel}  (${prefs.focusMin} د)`, click: () => cmd('focus-start') },
    { label: '📝 ملاحظة / تذكير  (Note)', click: openNotes },
    { label: '⚙️ الإعدادات  (Settings)', click: openSettings },
    { type: 'separator' },
    { label: '🔊 أصوات  (Sounds)', type: 'checkbox', checked: sound, click: (i) => { sound = i.checked; saveSettings({ sound }); cmd('sound', sound); } },
    { label: 'رقص  (Dance)', type: 'checkbox', checked: forceDance, click: (i) => { forceDance = i.checked; cmd('dance', forceDance); } },
    { label: 'نط  (Jump)', click: () => cmd('jump') },
    { label: 'راحة  (Rest)', click: () => cmd('sit') },
    { label: 'نوم  (Sleep)', click: () => cmd('sleep') },
    { type: 'separator' },
    { label: 'الحجم  (Size)', submenu: Object.keys(SIZES).map(n => ({
      label: { small: 'صغير', medium: 'متوسط', large: 'كبير' }[n], type: 'radio', checked: n === sizeName, click: () => setSize(n) })) },
    { label: 'يشتغل مع الويندوز  (Start with Windows)', type: 'checkbox', checked: login, click: (i) => app.setLoginItemSettings({ openAtLogin: i.checked }) },
    { type: 'separator' },
    { label: 'خروج  (Quit)', click: () => app.quit() },
  ]);
}

app.whenReady().then(() => {
  // let the page listen to the computer's sound (to dance with music)
  session.defaultSession.setDisplayMediaRequestHandler((_req, cb) => {
    desktopCapturer.getSources({ types: ['screen'] }).then(s => cb({ video: s[0], audio: 'loopback' })).catch(() => cb({}));
  });
  createWindow();
  if (process.env.BUDDY_TEST_MAKER) openMaker(process.env.BUDDY_TEST_EDIT || null);
  if (process.env.BUDDY_TEST_SETTINGS) openSettings();
  if (process.env.BUDDY_TEST_NOTES) openNotes();
  if (process.env.BUDDY_TEST_SHARE) setTimeout(shareCurrent, 1500);
  if (process.env.BUDDY_TEST_IMPORT) setTimeout(() => importChar(process.env.BUDDY_TEST_IMPORT).then(() => console.log('IMPORTED ' + current)), 1500);
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'assets', 'tray.png')));
  tray.setToolTip('Desktop Buddy');
  tray.on('click', () => buildMenu().popup());
  tray.setContextMenu(buildMenu());
  setInterval(() => { tray.setContextMenu(buildMenu()); updateTray(); }, 3000);
});
app.on('window-all-closed', () => app.quit());
