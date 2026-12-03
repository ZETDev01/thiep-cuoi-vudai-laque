(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const observed = new WeakSet();
  let opened = false;
  let petals;
  let lights;
  let controls;
  let floatingUi=[];
  let enabled = true;
  let activeSparks = 0;
  try { enabled = localStorage.getItem('wedding-effects') !== 'off'; } catch {}
  const animate = () => enabled && !reduced.matches && !document.hidden;
  const reveal = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      reveal.unobserve(entry.target);
    }
  }, {threshold:0.08}) : null;

  function startPetals() {
    if (petals || !animate()) return;
    petals = document.createElement('div');petals.id='wedding-petals';petals.setAttribute('aria-hidden','true');
    for (let i=0;i<12;i++) {
      const petal=document.createElement('span');petal.className='wedding-petal';
      petal.style.cssText=`--x:${(i*8.3+3)%100}%;--size:${7+i%4*2}px;--duration:${17+i%5*3}s;--delay:${-i*2.7}s;--drift:${i%2?'-':''}${30+i*7}px`;
      petals.append(petal);
    }
    document.body.append(petals);
  }
  function celebrate() {
    if (!animate()) return;
    const burst=document.createElement('div');burst.id='wedding-burst';burst.setAttribute('aria-hidden','true');
    for (let i=0;i<24;i++) {
      const angle=i*Math.PI/12;
      const spark=document.createElement('span');spark.className='wedding-spark';spark.textContent=i%3?'✦':'♥';
      spark.style.cssText=`--dx:${Math.cos(angle)*(100+i%4*40)}px;--dy:${Math.sin(angle)*(100+i%4*40)}px;--rotation:${i*23}deg;--size:${12+i%3*4}px;--color:${i%2?'#b78439':'#a02232'}`;
      burst.append(spark);
    }
    document.body.append(burst);setTimeout(()=>burst.remove(),2000);
  }
  function startLights() {
    if (lights || !animate()) return;
    lights = document.createElement('div');lights.id='wedding-glow';lights.setAttribute('aria-hidden','true');
    for(let i=0;i<14;i++){
      const light=document.createElement('span');light.className='wedding-light';
      light.style.cssText=`--x:${(i*37)%100}%;--y:${(i*23)%100}%;--size:${20+i%4*14}px;--duration:${5+i%5}s;--delay:${-i*1.7}s`;
      lights.append(light);
    }
    document.body.append(lights);
  }
  function setEffects() {
    document.body.classList.toggle('wedding-effects-off',!enabled);
    if(controls){controls.setAttribute('aria-pressed',String(enabled));controls.textContent=enabled?'✦ Hiệu ứng: bật':'✦ Hiệu ứng: tắt';}
    if(enabled&&opened){startPetals();startLights();}
  }
  function floatingSpark(x,y,heart=false) {
    if(!animate() || activeSparks>=22)return;
    activeSparks++;
    const spark=document.createElement('span');spark.className=heart?'wedding-click-heart':'wedding-cursor-spark';
    spark.setAttribute('aria-hidden','true');spark.textContent=heart?'♥':'✧';
    spark.style.cssText=`left:${x}px;top:${y}px;font-size:${heart?18:11}px;--drift:${Math.round(Math.random()*60-30)}px;--rotation:${Math.round(Math.random()*50-25)}deg`;
    document.body.append(spark);setTimeout(()=>{spark.remove();activeSparks--;},heart?1450:900);
  }
  function sync() {
    // Next.js can recover hydration by replacing the body contents. Restore our
    // independent overlays and their existing event listeners after that recovery.
    for(const element of [...floatingUi,petals,lights]) {
      if(element&&!element.isConnected)document.body.append(element);
    }
    document.body.classList.toggle('wedding-effects-off',!enabled);
    document.body.classList.toggle('wedding-open',opened);
    const template=document.querySelector('[data-testid="song-hy-red-template"]');
    const envelope=document.querySelector('[data-landing-screenshot-id="invite-envelope"]');
    if (template && !envelope && !opened) {
      opened=true;startPetals();startLights();document.body.classList.add('wedding-open');celebrate();
    }
    if (!template || !reveal || reduced.matches) return;
    for (const img of template.querySelectorAll('img[src*="/uploads/"],h2,h3')) {
      if (observed.has(img)) continue;
      observed.add(img);
      // Keep the opening portrait and image-viewer controls immediately visible.
      if (img.closest('header,[role="dialog"]')) {
        if(img.tagName==='IMG'&&img.closest('header'))img.classList.add('wedding-hero-photo');
        continue;
      }
      img.style.setProperty('--reveal-delay',`${Math.min(180,Array.from(img.parentElement.children).indexOf(img)*45)}ms`);
      img.classList.add('wedding-reveal');reveal.observe(img);
    }
  }
  window.addEventListener('DOMContentLoaded',()=>{
    controls=document.createElement('button');controls.id='wedding-effects-toggle';controls.type='button';
    controls.onclick=()=>{enabled=!enabled;try{localStorage.setItem('wedding-effects',enabled?'on':'off');}catch{}setEffects();};
    const progress=document.createElement('div');progress.id='wedding-scroll-progress';progress.setAttribute('aria-hidden','true');
    const top=document.createElement('button');top.id='wedding-back-top';top.type='button';top.textContent='↑';top.setAttribute('aria-label','Về đầu thiệp');
    top.onclick=()=>window.scrollTo({top:0,behavior:animate()?'smooth':'instant'});
    document.body.append(controls,progress,top);setEffects();
    floatingUi=[controls,progress,top];
    let scrollQueued=false;
    const updateScroll=()=>{
      const height=document.documentElement.scrollHeight-window.innerHeight;
      progress.style.setProperty('--progress',String(height>0?Math.min(1,Math.max(0,window.scrollY/height)):0));
      top.classList.toggle('is-visible',opened&&window.scrollY>650);
    };
    window.addEventListener('scroll',()=>{if(scrollQueued)return;scrollQueued=true;requestAnimationFrame(()=>{scrollQueued=false;updateScroll();});},{passive:true});
    window.addEventListener('resize',updateScroll,{passive:true});updateScroll();
    const finePointer=window.matchMedia('(hover: hover) and (pointer: fine)');
    let lastSpark=0;
    document.addEventListener('pointermove',event=>{
      if(!opened||!finePointer.matches||event.pointerType==='touch'||event.timeStamp-lastSpark<100)return;
      lastSpark=event.timeStamp;floatingSpark(event.clientX,event.clientY);
    },{passive:true});
    document.addEventListener('click',event=>{
      if(!opened||event.target.closest('a,button,input,textarea,select,[role="dialog"],#offline-info'))return;
      for(let i=0;i<3;i++)floatingSpark(event.clientX+(i-1)*12,event.clientY,true);
    });
    let queued=false;
    const observer=new MutationObserver(()=>{
      if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;sync();});
    });
    observer.observe(document.documentElement,{childList:true,subtree:true});sync();
    document.addEventListener('visibilitychange',()=>{
      document.body.classList.toggle('wedding-page-hidden',document.hidden);
    });
    reduced.addEventListener('change',()=>{
      if(reduced.matches) document.querySelectorAll('.wedding-reveal').forEach(el=>el.classList.add('is-visible'));
      else if(opened){startPetals();startLights();}
    });
  });
})();
