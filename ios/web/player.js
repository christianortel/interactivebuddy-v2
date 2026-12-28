'use strict';
(() => {
  const runtime = new URL('runtime/', document.baseURI);
  const fetchResource = window.fetch.bind(window);
  const bytes = data => {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(data);
    const raw = atob(data);
    const result = new Uint8Array(raw.length);
    for (let i=0; i<raw.length; ++i) result[i]=raw.charCodeAt(i);
    return result;
  };
  // WebKit permits local scripts but cannot fetch a file: URL as a WASM module.
  // Restrict the adapter to Ruffle's selected module and then restore normal fetch.
  window.fetch = (input, options) => {
    const url = new URL(input instanceof Request ? input.url : input, document.baseURI);
    if (!url.href.startsWith(runtime.href) || !/\/ruffle_web[\w.-]+\.wasm$/.test(url.pathname)) {
      return fetchResource(input, options);
    }
    window.fetch = fetchResource;
    return new Promise((resolve,reject) => {
      const script = document.createElement('script');
      const finish = () => { delete window.classicModule; script.remove(); };
      window.classicModule = encoded => {
        finish();
        const module = bytes(encoded);
        resolve(new Response(module,{headers:{'Content-Type':'application/wasm','Content-Length':String(module.length)}}));
      };
      script.onerror = () => { finish(); reject(Error('Missing Ruffle module')); };
      script.src = url.href + '.js';
      document.head.append(script);
    });
  };

  window.RufflePlayer = {
    config: {
      publicPath:runtime.href, autoplay:'on', polyfills:false, splashScreen:false,
      unmuteOverlay:'hidden', contextMenu:'off', logLevel:'error', letterbox:'on', quality:'high',
      preferredRenderer:'canvas', openUrlMode:'deny', allowNetworking:'internal', allowScriptAccess:false
    }
  };
  let game, suspended=false;
  function activity(hidden) {
    suspended=hidden;
    if(!game)return;
    if(hidden) game.pause();
    else game.play();
  }
  window.addEventListener('buddy:background',()=>activity(true));
  window.addEventListener('buddy:foreground',()=>activity(false));
  document.addEventListener('visibilitychange',()=>activity(document.hidden));
  const error = err => {
    console.error(err);
    const status=document.querySelector('[role=status]');
    status.textContent='Could not load the game. Check the local SWF and reopen the player.';
    status.hidden=false;
  };
  async function play(data) {
    const player=window.RufflePlayer.newest().createPlayer();
    document.querySelector('#stage').replaceChildren(player);
    game=player.ruffle();
    await game.load({data,swfFileName:'game.swf'});
    document.querySelector('[role=status]').hidden=true;
    if(suspended)game.pause();
  }
  // A local file opened by the native app arrives directly from the document picker.
  window.playMovie = base64 => play(bytes(base64));
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    document.addEventListener('DOMContentLoaded',async () => {
      try {
        const response=await fetchResource('game.swf');
        if(!response.ok)throw Error('Game unavailable');
        await play(new Uint8Array(await response.arrayBuffer()));
      } catch(err) { error(err); }
    });
  }
})();
