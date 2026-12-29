// The game from its page in a window of its own: always the newest version, and the page keeps a copy for playing without internet.
const { app, BrowserWindow, Menu, session, shell, dialog } = require('electron'), path = require('path');
const GAME = process.env.LIPUNY_URL || 'https://lexayasinskiy2016-afk.github.io/lipuny/', mine = u => { try { const a = new URL(u), b = new URL(GAME); return a.origin === b.origin && a.pathname.startsWith(b.pathname); } catch { return false; } };
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('force_high_performance_gpu');
if (!app.requestSingleInstanceLock()) app.quit();
let win;
function open() {
  win = new BrowserWindow({ width: 1280, height: 760, minWidth: 640, minHeight: 400, backgroundColor: '#0c0b0a', title: 'Липуны', icon: path.join(__dirname, 'icon.png'), show: false, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false } });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  const c = win.webContents;
  // only our game opens here, any other link goes to the normal browser
  c.on('will-navigate', (e, u) => { if (!mine(u)) { e.preventDefault(); if (/^https:/.test(u)) shell.openExternal(u); } });
  c.setWindowOpenHandler(({ url }) => { if (/^https:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  c.on('did-fail-load', (e, code, d, u, main) => { if (main && code !== -3) win.loadFile(path.join(__dirname, 'offline.html'), { query: { to: GAME } }); });
  c.on('before-input-event', (e, i) => { if (i.type !== 'keyDown') return; if (i.key === 'F11') { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  // Ctrl+W, Ctrl+R and a held W must not close a running game: there is no menu, so no such shortcuts
  win.on('page-title-updated', e => e.preventDefault());
  win.loadURL(GAME);
}
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const ok = ['media', 'pointerLock', 'fullscreen', 'clipboard-sanitized-write'];
  session.defaultSession.setPermissionRequestHandler((c, p, cb, d) => cb(ok.includes(p) && mine(d.requestingUrl || c.getURL()) && !(d.mediaTypes || []).includes('video')));
  session.defaultSession.setPermissionCheckHandler((c, p, origin) => ok.includes(p) && (!origin || new URL(origin).origin === new URL(GAME).origin));
  open();
});
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
