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
  let game, suspended=false, releaseTouch=null;
  function activity(hidden) {
    suspended=hidden;
    if(!game)return;
    if(hidden) {
      releaseTouch?.();
      game.suspend();
    }
    else game.resume();
  }
  window.addEventListener('buddy:background',()=>activity(true));
  window.addEventListener('buddy:foreground',()=>activity(false));
  window.addEventListener('resize',()=>releaseTouch?.());
  window.addEventListener('blur',()=>releaseTouch?.());
  document.addEventListener('visibilitychange',()=>activity(document.hidden));
  const error = err => {
    console.error(err);
    const status=document.querySelector('[role=status]');
    status.textContent='Could not load the game. Check the local SWF and reopen the player.';
    status.hidden=false;
  };
  // Flash drop-downs wait for mouse rollover. Keep a virtual mouse over the
  // last tapped row after the finger lifts so its submenu remains reachable.
  function touchMouse(player) {
    const shadow = player.shadowRoot;
    if (!shadow) return;
    let down = null, started = 0, releaseTimer;
    function relay(event) {
      if(event.pointerType !== 'touch' || event.target.tagName !== 'CANVAS')return;
      event.stopImmediatePropagation();
      if(!event.isPrimary)return;
      const {pointerId,clientX,clientY,target,type}=event;
      const send=(name,buttons) => target.dispatchEvent(new PointerEvent(name,{
        pointerType:'mouse',pointerId,clientX,clientY,isPrimary:true,buttons,
        button:name==='pointermove'?-1:0,bubbles:true,cancelable:true,composed:true
      }));
      const lift=() => {
        clearTimeout(releaseTimer);
        down=null;
        releaseTouch=null;
        send('pointerup',0);
        send('pointermove',0);
      };
      if(type==='pointerdown') {
        releaseTouch?.();
        down=pointerId;
        started=performance.now();
        releaseTouch=lift;
        send('pointermove',0);
        send('pointerdown',1);
      } else if(down===pointerId && type==='pointermove') {
        started=-Infinity;
        releaseTouch=lift;
        send('pointermove',1);
      } else if(down===pointerId && type==='pointerup') {
        // The movie polls the mouse at 40 fps. A very short tap can otherwise
        // begin and end between ticks. Never delay a drag or an interruption.
        const remaining=60-(performance.now()-started);
        if(remaining>0) releaseTimer=setTimeout(lift,remaining);
        else lift();
      } else if(down===pointerId && type==='pointercancel') {
        lift();
      }
    }
    for(const type of ['pointerdown','pointermove','pointerup','pointercancel','pointerout','pointerleave']) {
      shadow.addEventListener(type,relay,true);
    }
  }
  async function play(data) {
    const player=window.RufflePlayer.newest().createPlayer();
    document.querySelector('#stage').replaceChildren(player);
    touchMouse(player);
    game=player.ruffle();
    await game.load({data,swfFileName:'game.swf'});
    document.querySelector('[role=status]').hidden=true;
    if(suspended)game.suspend();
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
