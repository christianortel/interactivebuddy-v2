// The SWF stays in the player's browser. The server only supplies Ruffle.
const picker = document.querySelector("#file");
const welcome = document.querySelector("main");
const status = document.querySelector("[role=status]");
const runtime = new URL("runtime/", document.baseURI);
window.RufflePlayer = {
  config: {
    publicPath: runtime.href, autoplay: "on", polyfills: false, splashScreen: false,
    preferredRenderer: "canvas", letterbox: "on", quality: "high", contextMenu: "off",
    allowNetworking: "internal", openUrlMode: "deny", allowScriptAccess: false
  }
};

const ready = new Promise((resolve, reject) => {
  const script = document.createElement("script");
  script.onload = resolve;
  script.onerror = () => reject(Error("Could not load the offline player. Rebuild the app and reload."));
  script.src = new URL("ruffle.js", runtime).href;
  document.head.append(script);
});

function localFile(file) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("interactive-buddy-player", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("files", file ? "readwrite" : "readonly");
      const store = tx.objectStore("files");
      const result = file ? store.put(file, "original") : store.get("original");
      tx.oncomplete = () => resolve(result.result);
      tx.onabort = () => reject(tx.error);
      db.close();
    };
  });
}

async function play(file, remember) {
  if (!file || picker.disabled) return;
  picker.disabled = true;
  status.textContent = "Opening game…";
  const player = window.RufflePlayer.newest().createPlayer();
  try {
    if (file.size > 32 * 1024 * 1024 || file.size < 8 ||
        !/^[FCZ]WS$/.test(await file.slice(0, 3).text())) {
      throw Error("Choose a valid .swf file up to 32 MB.");
    }
    welcome.hidden = true;
    document.body.classList.add("playing");
    document.body.append(player);
    await player.ruffle().load({ data: new Uint8Array(await file.arrayBuffer()), swfFileName: "game.swf" });
    player.focus();
    if (remember) await localFile(file).catch(() => console.warn("Browser storage unavailable. Choose the game again next time."));
  } catch (error) {
    player.remove();
    document.body.classList.remove("playing");
    welcome.hidden = false;
    picker.disabled = false;
    picker.value = "";
    status.textContent = error.message || "Could not play this file.";
  }
}

async function start() {
  picker.disabled = true;
  try {
    await ready;
    const saved = await localFile().catch(() => null);
    picker.disabled = false;
    picker.onchange = () => play(picker.files[0], true);
    // Shift during a reload is unreliable across browsers. An explicit query
    // reopens the picker without deleting the old game or the player's saves.
    if (!new URLSearchParams(location.search).has("choose")) await play(saved, false);
  } catch (error) {
    status.textContent = error.message;
  }
}
start();
