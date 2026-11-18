const { app, BrowserWindow, dialog, ipcMain, screen } = require("electron");
const http = require("http");
const fs = require("fs");
const path = require("path");
const { createStorage } = require("./storage");

app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

// one fixed data folder, whether run with `npm start` or as the packaged Pomodoro.app
app.setPath("userData", path.join(app.getPath("appData"), "Pomodoro"));

const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css" };

// YouTube's player needs a real http origin, so serve index.html ourselves.
function serve() {
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const f = req.url.split("?")[0] === "/" ? "index.html" : "";
      if (!f) { res.writeHead(404).end(); return; }
      res.writeHead(200, { "content-type": TYPES[path.extname(f)] });
      fs.createReadStream(path.join(ROOT, f)).pipe(res);
    });
    srv.listen(0, "127.0.0.1", () => resolve(srv.address().port));
  });
}

let main, overlay, bgOpacity = 0.6, overlayOn = true;

function createOverlay() {
  const { workArea } = screen.getPrimaryDisplay();
  const w = 230, h = 92;
  overlay = new BrowserWindow({
    width: w, height: h, x: workArea.x + workArea.width - w - 16, y: workArea.y + workArea.height - h - 16,
    frame: false, resizable: false, show: false, skipTaskbar: true, hasShadow: false, transparent: true, backgroundColor: "#00000000",
    webPreferences: { preload: path.join(__dirname, "preload.js"), backgroundThrottling: false },
  });
  overlay.setAlwaysOnTop(true, "screen-saver");
  overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlay.webContents.on("did-finish-load", () => overlay.webContents.send("opacity", bgOpacity));
  overlay.loadFile(path.join(__dirname, "overlay.html"));
}

// show the overlay only when the main window is out of sight
function syncOverlay() {
  if (!overlay || overlay.isDestroyed() || main.isDestroyed()) return;
  if (!overlayOn) { overlay.hide(); return; }
  const away = !main.isFocused() || main.isMinimized() || !main.isVisible();
  if (away) overlay.showInactive(); else overlay.hide();
}

app.whenReady().then(async () => {
  const storage = createStorage(app.getPath("userData"));
  ipcMain.on("data-load", e => { try { e.returnValue = storage.load(); } catch (err) { console.error("load failed", err); e.returnValue = null; } });
  ipcMain.on("data-save", (e, d) => {
    try { storage.save(d); } catch (err) { console.error("save failed", err); }
    e.returnValue = true;
  });
  const port = await serve();
  main = new BrowserWindow({
    width: 1100, height: 760, backgroundColor: "#000",
    webPreferences: { preload: path.join(__dirname, "preload.js"), backgroundThrottling: false },
  });
  main.loadURL(`http://127.0.0.1:${port}/`);
  // the very first launch comes up in front of whatever app was active; later launches open normally
  const launchedFlag = path.join(app.getPath("userData"), ".launched");
  if (!fs.existsSync(launchedFlag)) {
    main.once("ready-to-show", () => { main.show(); app.focus({ steal: true }); main.focus(); });
    try { fs.mkdirSync(path.dirname(launchedFlag), { recursive: true }); fs.writeFileSync(launchedFlag, ""); }
    catch (err) { console.error("could not write launch flag", err); }
  }
  createOverlay();

  // closing with a session in progress: ask whether to save it (the page reports its length, -1 = none)
  let sessionMin = -1, closing = false, asking = false;
  ipcMain.on("session-active", (_e, m) => { sessionMin = m; });
  main.on("close", async e => {
    if (closing || sessionMin < 0) return;
    e.preventDefault();
    if (asking) return;
    asking = true;
    const { response } = await dialog.showMessageBox(main, {
      type: "question", buttons: ["Save", "Don't save", "Cancel"], defaultId: 0, cancelId: 2,
      message: "Save the session in progress?",
      detail: sessionMin ? `${sessionMin} min of focus so far.` : "Less than a minute of focus so far.",
    });
    asking = false;
    if (response === 2) return;
    try { await main.webContents.executeJavaScript(response === 0 ? "__saveSession()" : "__discardSession()"); }
    catch (err) { console.error("session close failed", err); }
    closing = true;
    main.close();
  });
  ["focus", "blur", "minimize", "restore", "show", "hide"].forEach(e => main.on(e, syncOverlay));
  main.on("closed", () => app.quit());

  // windows can be destroyed while IPC messages are still arriving (e.g. on quit)
  const alive = w => w && !w.isDestroyed();
  ipcMain.on("state", (_e, s) => { if (alive(overlay)) overlay.webContents.send("state", s); });
  ipcMain.on("overlay-opacity", (_e, v) => { bgOpacity = v; if (alive(overlay)) overlay.webContents.send("opacity", v); });
  ipcMain.on("overlay-protect", (_e, v) => { if (alive(overlay)) overlay.setContentProtection(!!v); });
  ipcMain.on("overlay-enabled", (_e, v) => { overlayOn = v; syncOverlay(); });
  ipcMain.on("toggle", () => { if (alive(main)) main.webContents.send("toggle"); });
  ipcMain.on("skip", () => { if (alive(main)) main.webContents.send("skip"); });
  ipcMain.on("show-main", () => { if (alive(main)) { main.show(); main.focus(); } });
});

app.on("window-all-closed", () => app.quit());
