(() => {
  const data = window.OFFLINE_DATA;
  const originalFetch = window.fetch.bind(window);
  const prefix = 'wedding-offline-vudai-laque:';
  const read = key => { try { return JSON.parse(localStorage.getItem(prefix + key) || '[]'); } catch { return []; } };
  const save = (key, value) => localStorage.setItem(prefix + key, JSON.stringify(value));
  const reply = value => Promise.resolve(new Response(JSON.stringify(value), {status:200, headers:{'Content-Type':'application/json'}}));
  const diagnostics = {errors:[], blocked:[], audio:[], brokenImages:[]};
  window.addEventListener('error', event => diagnostics.errors.push(String(event.message || event.target?.src || 'resource error')), true);
  window.addEventListener('unhandledrejection', event => diagnostics.errors.push(String(event.reason)));
  window.fetch = (input, options = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    const method = (options.method || input.method || 'GET').toUpperCase();
    const path = url.pathname;
    if (path.includes('/api/music-tracks')) return reply(path.endsWith('romantic-013') ? {success:true,track:data.track} : {tracks:[data.track]});
    if (path.endsWith('/comments')) {
      if (method === 'POST') {
        const value = {...JSON.parse(options.body || '{}'), id:'offline-'+Date.now(), timestamp:new Date().toISOString()};
        save('comments',[...read('comments'),value]);
        return reply({comment:value,stored:true,offline:true});
      }
      return reply({comments:[...read('comments').slice().reverse(),...data.comments]});
    }
    if (path.endsWith('/rsvp') && method === 'POST') {
      save('rsvp',[...read('rsvp'),{...JSON.parse(options.body || '{}'),timestamp:new Date().toISOString()}]);
      return reply({success:true,offline:true});
    }
    if (path.includes('/api/invite/')) return reply({invitation:data.invitation,viewLimitExceeded:false,trialExpired:false});
    if (data.assets[url.href]) return originalFetch(data.assets[url.href],options);
    if (url.origin !== location.origin || path.includes('/api/')) {
      diagnostics.blocked.push(url.href);
      return reply({success:true,offline:true});
    }
    return originalFetch(input,options);
  };
  // External telemetry never leaves this local copy.
  navigator.sendBeacon = () => true;
  const report = () => {
    if (!["localhost","127.0.0.1"].includes(location.hostname)) return;
    diagnostics.audio = [...document.querySelectorAll('audio')].map(a => ({src:a.currentSrc||a.src,readyState:a.readyState,duration:Number.isFinite(a.duration)?a.duration:null,paused:a.paused,error:a.error?.message}));
    diagnostics.brokenImages = [...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src);
    diagnostics.heading = document.title;
    diagnostics.charset = document.characterSet;
    diagnostics.fonts = ['Wedding Serif','Wedding Display','Wedding Script'].map(name=>({name,loaded:document.fonts.check(`16px "${name}"`)}));
    diagnostics.images = document.images.length;
    originalFetch('/__offline_diagnostics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(diagnostics)}).catch(()=>{});
  };
  window.addEventListener('DOMContentLoaded', () => {
    const panel = document.createElement('details');
    panel.id = 'offline-info';
    panel.style.cssText = 'position:fixed;bottom:10px;left:10px;z-index:9999;max-width:300px;background:#fff7eb;color:#600;padding:8px 12px;border:1px solid #c9a259;border-radius:12px;font:14px/1.5 sans-serif;box-shadow:0 2px 12px #0002';
    panel.innerHTML = '<summary style="cursor:pointer">Thông tin thiệp</summary><p>Chúc bạn có những khoảnh khắc thật đẹp cùng chúng mình. Lời chúc và RSVP chỉ lưu trong trình duyệt này, không gửi cho cô dâu chú rể. Bản đồ cần Internet.</p><button type="button" style="text-decoration:underline">Xuất lời chúc và RSVP</button>';
    panel.querySelector('button').onclick = () => {
      const blob = new Blob([JSON.stringify({comments:read('comments'),rsvp:read('rsvp')},null,2)],{type:'application/json'});
      const link = document.createElement('a');link.href=URL.createObjectURL(blob);link.download='loi-chuc-rsvp-offline.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
    };
    document.body.append(panel);
    setTimeout(report,4000);
    setInterval(report,15000);
  });
})();
