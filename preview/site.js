/* OSOOL Development — site behaviour */
(function () {
  'use strict';
  var d = document, w = window;
  var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- lead config ---------- */
  // WhatsApp number that receives inquiries (from the Treight Hub brochure, Sales Enquiries).
  var LEAD_WHATSAPP = '201080677706';
  // Optional: set to the Engaz CRM form endpoint to post leads there as well.
  // Leave empty to send everything through WhatsApp.
  var LEAD_ENDPOINT = '';

  /* ---------- language ---------- */
  var store = {
    get: function (k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { w.localStorage.setItem(k, v); } catch (e) {} }
  };
  function langFromUrl() {
    var m = /[?&]lang=(ar|en)/.exec(w.location.search);
    return m ? m[1] : null;
  }
  function applyLang(lang) {
    var html = d.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    var nodes = d.querySelectorAll('[data-ar]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var val = el.getAttribute('data-' + lang);
      if (val === null) continue;
      el.textContent = val;
    }
    var ph = d.querySelectorAll('[data-ar-ph]');
    for (var j = 0; j < ph.length; j++) {
      var v = ph[j].getAttribute('data-' + lang + '-ph');
      if (v) ph[j].setAttribute('placeholder', v);
    }
    var btns = d.querySelectorAll('[data-lang-btn]');
    for (var k = 0; k < btns.length; k++) {
      btns[k].classList.toggle('on', btns[k].getAttribute('data-lang-btn') === lang);
    }
    store.set('osool-lang', lang);
    d.dispatchEvent(new CustomEvent('osool:lang', { detail: lang }));
  }
  function initLang() {
    var lang = langFromUrl() || store.get('osool-lang') || 'ar';
    applyLang(lang);
    var btns = d.querySelectorAll('[data-lang-btn]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        applyLang(this.getAttribute('data-lang-btn'));
        if (langFromUrl()) {
          var u = w.location.href.replace(/([?&])lang=(ar|en)/, '$1lang=' + this.getAttribute('data-lang-btn'));
          try { w.history.replaceState({}, '', u); } catch (e) {}
        }
      });
    }
  }

  /* ---------- header, progress, menu ---------- */
  function initChrome() {
    var header = d.querySelector('.site-header');
    var bar = d.querySelector('.progress');
    var sticky = d.querySelector('.sticky-cta');
    var burger = d.querySelector('.burger');
    var menu = d.querySelector('.mobile-menu');

    function onScroll() {
      var y = w.scrollY || d.documentElement.scrollTop;
      var h = d.documentElement.scrollHeight - w.innerHeight;
      if (bar) bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
      if (header) header.classList.toggle('scrolled', y > 30);
      if (sticky) sticky.classList.toggle('show', y > 520);
      parallax(y);
    }
    w.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if (burger && menu) {
      burger.addEventListener('click', function () {
        var open = menu.classList.toggle('open');
        burger.classList.toggle('open', open);
        d.body.style.overflow = open ? 'hidden' : '';
        var links = menu.querySelectorAll('a');
        for (var i = 0; i < links.length; i++) {
          links[i].style.transitionDelay = open ? (0.06 + i * 0.045) + 's' : '0s';
        }
      });
      menu.addEventListener('click', function (e) {
        if (e.target.tagName === 'A') {
          menu.classList.remove('open');
          burger.classList.remove('open');
          d.body.style.overflow = '';
        }
      });
    }
  }

  /* ---------- parallax / hero day-night ---------- */
  var dnEls = [];
  function collectDayNight() {
    dnEls = [].slice.call(d.querySelectorAll('[data-daynight]'));
  }
  function parallax(y) {
    for (var i = 0; i < dnEls.length; i++) {
      var el = dnEls[i];
      var r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > w.innerHeight + 200) continue;
      var total = el.offsetHeight - w.innerHeight;
      var p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 0;
      var night = el.querySelector('[data-night]');
      var day = el.querySelector('[data-day]');
      var inner = el.querySelector('.dn-bar i');
      // 0 -> 0.55 night fades out to day, then stays day
      var f = Math.min(1, p / 0.62);
      if (night) night.style.opacity = String(1 - f);
      if (day) day.style.opacity = String(f);
      if (inner) inner.style.width = (f * 100) + '%';
      var imgs = el.querySelectorAll('[data-night] img, [data-day] img');
      for (var j = 0; j < imgs.length; j++) {
        imgs[j].style.transform = 'scale(' + (1.05 + p * 0.06) + ') translateY(' + (p * -1.5) + '%)';
      }
    }
  }

  /* ---------- reveals ---------- */
  function initReveal() {
    var items = d.querySelectorAll('.reveal, .wipe, [data-count]');
    if (!('IntersectionObserver' in w) || reduce) {
      for (var i = 0; i < items.length; i++) items[i].classList.add('in');
      var nums = d.querySelectorAll('[data-count]');
      for (var n = 0; n < nums.length; n++) nums[n].textContent = nums[n].getAttribute('data-count');
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        if (en.target.hasAttribute('data-count')) count(en.target);
        io.unobserve(en.target);
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -8% 0px' });
    for (var k = 0; k < items.length; k++) io.observe(items[k]);

    // safety: if IO never fires (older webviews, suspended tabs), reveal what is in view
    var sweep = function () {
      var left = d.querySelectorAll('.reveal:not(.in), .wipe:not(.in), [data-count]:not(.in)');
      for (var s = 0; s < left.length; s++) {
        var r = left[s].getBoundingClientRect();
        if (r.top < (w.innerHeight || 800) * 0.98 && r.bottom > 0) {
          left[s].classList.add('in');
          if (left[s].hasAttribute('data-count')) count(left[s]);
        }
      }
    };
    setTimeout(sweep, 1600);
    var tick = false;
    w.addEventListener('scroll', function () {
      if (tick) return;
      tick = true;
      setTimeout(function () { tick = false; sweep(); }, 250);
    }, { passive: true });

    // stagger children inside grids
    var groups = d.querySelectorAll('[data-stagger]');
    for (var g = 0; g < groups.length; g++) {
      var kids = groups[g].children;
      for (var c = 0; c < kids.length; c++) kids[c].style.setProperty('--d', (c * 0.09) + 's');
    }
  }
  function count(el) {
    if (el.__counted) return;
    el.__counted = 1;
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = (el.getAttribute('data-dec') || '0') | 0;
    var start = null, dur = 1500;
    function step(t) {
      if (!start) start = t;
      var p = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      var val = target * eased;
      el.textContent = dec ? val.toFixed(dec) : Math.round(val).toLocaleString('en-US');
      if (p < 1) w.requestAnimationFrame(step);
      else el.textContent = dec ? target.toFixed(dec) : Math.round(target).toLocaleString('en-US');
    }
    w.requestAnimationFrame(step);
    setTimeout(function () {
      el.textContent = dec ? target.toFixed(dec) : Math.round(target).toLocaleString('en-US');
    }, dur + 150);
  }

  /* ---------- word reveal ---------- */
  function splitWords() {
    var els = d.querySelectorAll('[data-split]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.getAttribute('data-split-done')) continue;
      var words = el.textContent.trim().split(/\s+/);
      el.textContent = '';
      for (var j = 0; j < words.length; j++) {
        var wrap = d.createElement('span');
        wrap.className = 'wr';
        var inner = d.createElement('span');
        inner.textContent = words[j];
        inner.style.setProperty('--d', (0.06 * j + 0.1) + 's');
        wrap.appendChild(inner);
        el.appendChild(wrap);
        if (j < words.length - 1) el.appendChild(d.createTextNode(' '));
      }
      el.setAttribute('data-split-done', '1');
    }
  }
  d.addEventListener('osool:lang', function () { splitWords(); });

  /* ---------- gallery lightbox ---------- */
  function initGallery() {
    var box = d.querySelector('.lightbox');
    if (!box) return;
    var img = box.querySelector('img');
    var items = [].slice.call(d.querySelectorAll('.gallery__item'));
    var idx = 0;
    function show(i) {
      idx = (i + items.length) % items.length;
      var src = items[idx].getAttribute('data-full') || items[idx].querySelector('img').src;
      img.src = src;
      var alt = items[idx].querySelector('img').getAttribute('alt');
      img.alt = alt || '';
    }
    items.forEach(function (it, i) {
      it.addEventListener('click', function () { show(i); box.classList.add('open'); d.body.style.overflow = 'hidden'; });
    });
    box.querySelector('.lb-close').addEventListener('click', close);
    box.querySelector('.lb-prev').addEventListener('click', function (e) { e.stopPropagation(); show(idx - 1); });
    box.querySelector('.lb-next').addEventListener('click', function (e) { e.stopPropagation(); show(idx + 1); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    function close() { box.classList.remove('open'); d.body.style.overflow = ''; }
    d.addEventListener('keydown', function (e) {
      if (!box.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  /* ---------- lead forms ---------- */
  function initForms() {
    var forms = d.querySelectorAll('form[data-lead]');
    for (var i = 0; i < forms.length; i++) {
      (function (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var ok = true;
          var req = form.querySelectorAll('[data-req]');
          for (var r = 0; r < req.length; r++) {
            var f = req[r].closest('.field');
            var v = (req[r].value || '').trim();
            var bad = !v;
            if (!bad && req[r].getAttribute('data-req') === 'phone') {
              bad = !/^(\+?\d{1,3}[\s-]?)?0?\d{9,12}$/.test(v.replace(/[\s-]/g, ''));
            }
            if (f) f.classList.toggle('bad', bad);
            if (bad) ok = false;
          }
          if (!ok) return;

          var lang = d.documentElement.getAttribute('lang') || 'ar';
          var data = {};
          [].forEach.call(form.elements, function (el) {
            if (el.name) data[el.name] = (el.value || '').trim();
          });
          var lines = lang === 'ar'
            ? ['استفسار جديد من موقع أصول',
               'الاسم: ' + (data.name || ''),
               'الموبايل: ' + (data.phone || ''),
               'الاهتمام: ' + (data.interest || ''),
               'المساحة المطلوبة: ' + (data.area || '—'),
               'الصفحة: ' + (data.page || ''),
               data.msg ? 'ملاحظات: ' + data.msg : '']
            : ['New inquiry from the Osool website',
               'Name: ' + (data.name || ''),
               'Mobile: ' + (data.phone || ''),
               'Interest: ' + (data.interest || ''),
               'Preferred area: ' + (data.area || '-'),
               'Page: ' + (data.page || ''),
               data.msg ? 'Notes: ' + data.msg : ''];
          var text = lines.filter(Boolean).join('\n');

          function finish() {
            var sent = form.querySelector('.sent');
            if (sent) sent.classList.add('on');
            w.open('https://wa.me/' + LEAD_WHATSAPP + '?text=' + encodeURIComponent(text), '_blank');
          }
          if (LEAD_ENDPOINT) {
            fetch(LEAD_ENDPOINT, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(data)
            }).then(finish).catch(finish);
          } else {
            finish();
          }
        });
        var inputs = form.querySelectorAll('input,select,textarea');
        for (var k = 0; k < inputs.length; k++) {
          inputs[k].addEventListener('input', function () {
            var f = this.closest('.field');
            if (f) f.classList.remove('bad');
          });
        }
      })(forms[i]);
    }
  }

  /* ---------- cursor + tilt ---------- */
  function initCursor() {
    if (reduce || !w.matchMedia('(pointer:fine)').matches) return;
    var cur = d.createElement('div');
    cur.className = 'cursor';
    d.body.appendChild(cur);
    var x = 0, y = 0, cx = 0, cy = 0;
    d.addEventListener('mousemove', function (e) { x = e.clientX; y = e.clientY; cur.classList.add('on'); });
    (function loop() {
      cx += (x - cx) * 0.18; cy += (y - cy) * 0.18;
      cur.style.transform = 'translate(' + cx + 'px,' + cy + 'px) translate(-50%,-50%)';
      w.requestAnimationFrame(loop);
    })();
    var hot = d.querySelectorAll('a,button,.gallery__item,.card,.floor');
    for (var i = 0; i < hot.length; i++) {
      hot[i].addEventListener('mouseenter', function () { cur.classList.add('hot'); });
      hot[i].addEventListener('mouseleave', function () { cur.classList.remove('hot'); });
    }
  }
  function initTilt() {
    if (reduce || !w.matchMedia('(pointer:fine)').matches) return;
    var cards = d.querySelectorAll('[data-tilt]');
    for (var i = 0; i < cards.length; i++) {
      (function (c) {
        c.addEventListener('mousemove', function (e) {
          var r = c.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width - 0.5;
          var py = (e.clientY - r.top) / r.height - 0.5;
          c.style.transform = 'perspective(900px) rotateY(' + (px * 6) + 'deg) rotateX(' + (-py * 6) + 'deg) translateY(-4px)';
        });
        c.addEventListener('mouseleave', function () { c.style.transform = ''; });
      })(cards[i]);
    }
  }

  /* ---------- boot ---------- */
  d.addEventListener('DOMContentLoaded', function () {
    initLang();
    initChrome();
    collectDayNight();
    splitWords();
    initReveal();
    initGallery();
    initForms();
    initCursor();
    initTilt();
    var page = d.body.getAttribute('data-page');
    if (page) {
      var links = d.querySelectorAll('.nav__links a[data-page], .mobile-menu a[data-page]');
      for (var i = 0; i < links.length; i++) {
        if (links[i].getAttribute('data-page') === page) links[i].classList.add('active');
      }
    }
    w.requestAnimationFrame(function () { d.documentElement.classList.add('loaded'); d.body.classList.add('loaded'); });
    // loader failsafe: CSS fades it; if anything pauses the animation, hide it anyway
    var ld = d.querySelector('.ld');
    if (ld) setTimeout(function () {
      ld.style.display = 'none';
      setTimeout(function () { if (ld.parentNode) ld.parentNode.removeChild(ld); }, 500);
    }, 2300);
  });
})();

/* ---------- fx engine (rAF, cached offsets) ---------- */
(function(){
  var els=[],tops=[],heights=[],vh=800,raf=0;
  function measure(){
    vh=window.innerHeight||800;
    els=[].slice.call(document.querySelectorAll('[data-fx]'));
    var sy=window.pageYOffset||document.documentElement.scrollTop||0;
    tops=[];heights=[];
    for(var i=0;i<els.length;i++){
      var r=els[i].getBoundingClientRect();
      tops.push(r.top+sy); heights.push(r.height||1);
    }
  }
  function paint(){
    raf=0;
    var y=window.pageYOffset||document.documentElement.scrollTop||0;
    for(var i=0;i<els.length;i++){
      var t=tops[i]-y;
      if(t>vh*1.2||t+heights[i]<-vh*0.6) continue;
      var p=1-Math.max(0,Math.min(1,t/(vh*0.85)));
      els[i].style.setProperty('--fx',p.toFixed(3));
      var c=(t+heights[i]*0.5-vh*0.5)/(vh*0.75);
      els[i].style.setProperty('--fxp',Math.max(-1,Math.min(1,c)).toFixed(3));
    }
  }
  function onScroll(){ if(!raf) raf=window.requestAnimationFrame(paint); }
  function start(){ measure(); paint(); }
  window.addEventListener('load',start);
  document.addEventListener('DOMContentLoaded',start);
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',function(){clearTimeout(window.__fxr);window.__fxr=setTimeout(start,120);});
  window.addEventListener('orientationchange',function(){setTimeout(start,350);});
})();

/* ---------- rope hero: wipe edge rides the rope ---------- */
(function(){
  var rp=document.querySelector('.rp'); if(!rp) return;
  var bob=rp.querySelector('.rp__bob'), line=rp.querySelector('.rp__line line');
  var LA=rp.querySelector('.rp__a'), LB=rp.querySelector('.rp__b');
  var N=+rp.getAttribute('data-n')||5;
  function show(L,i){var s=L.children;for(var k=0;k<s.length;k++)s[k].classList.toggle('is-on',k===i);L.setAttribute('data-th',s[i].getAttribute('data-th'));}
  var cur=0, side=1; // overlay B sits on the right (side=1) or left (-1) of the rope edge
  show(LA,0);show(LB,1);
  var W=0,H=0,px=0,py=0,L=200,t=0.9,w=0,drag=false,last=0,lt=0,lw=0,idle=performance.now(),vis=true;
  function size(){W=rp.clientWidth;H=rp.clientHeight;px=W/2;py=-8;L=Math.max(180,Math.min(H*0.62,330));}
  function clip(x,y,th){
    var tn=Math.tan(th), ex=Math.max(0,Math.abs(th)-0.42)*1500*(th*side>0?0:1);
    // edge passes through the bob, parallel to the rope; grows once the swing is wide
    var grow=(th*side<0)?Math.max(0,Math.abs(th)-0.38)*1700:0;
    var x0=x-y*tn, x1=x+(H-y)*tn;
    if(side===1){x0-=grow;x1-=grow;LB.style.clipPath='polygon('+x0.toFixed(1)+'px 0,'+(W+400)+'px 0,'+(W+400)+'px '+H+'px,'+x1.toFixed(1)+'px '+H+'px)';return Math.max(x0,x1)<=0;}
    x0+=grow;x1+=grow;LB.style.clipPath='polygon(-400px 0,'+x0.toFixed(1)+'px 0,'+x1.toFixed(1)+'px '+H+'px,-400px '+H+'px)';return Math.min(x0,x1)>=W;
  }
  function draw(){
    var x=px+L*Math.sin(t),y=py+L*Math.cos(t);
    bob.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) rotate('+(-t).toFixed(3)+'rad)';
    line.setAttribute('x1',px);line.setAttribute('y1',py);line.setAttribute('x2',x.toFixed(1));line.setAttribute('y2',y.toFixed(1));
    if(clip(x,y,t)){ // overlay now covers everything: commit and flip side
      cur=(cur+1)%N; show(LA,cur); side=-side; show(LB,(cur+1)%N);
      LB.style.clipPath=side===1?'polygon(100% 0,100% 0,100% 100%,100% 100%)':'polygon(0 0,0 0,0 100%,0 100%)';
    }
  }
  function pt(e){var r=rp.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
  bob.addEventListener('pointerdown',function(e){drag=true;bob.setPointerCapture(e.pointerId);lt=performance.now();last=t;w=0;idle=lt;e.preventDefault();});
  bob.addEventListener('pointermove',function(e){if(!drag)return;var p=pt(e);var a=Math.atan2(p[0]-px,p[1]-py);t=Math.max(-1.3,Math.min(1.3,a));var n=performance.now();if(n>lt){lw=(t-last)/((n-lt)/1000);lt=n;last=t;}});
  function up(){if(!drag)return;drag=false;w=Math.max(-9,Math.min(9,lw));idle=performance.now();}
  bob.addEventListener('pointerup',up);bob.addEventListener('pointercancel',up);
  var prev=performance.now(), k=3.3, damp=0.2;
  function loop(now){
    var dt=Math.min(.034,(now-prev)/1000);prev=now;
    if(vis&&!drag){
      w+=(-k*Math.sin(t)-damp*w)*dt; t+=w*dt;
      // keep it alive: gentle pump so it keeps wiping like the reel
      if(now-idle>1600){ var e=0.5*w*w+k*(1-Math.cos(t)); if(e<1.6) w+=Math.sign(w||1)*1.6*dt; }
    }
    if(vis)draw();requestAnimationFrame(loop);
  }
  if('IntersectionObserver' in window){new IntersectionObserver(function(en){vis=en[0].isIntersecting;},{threshold:.05}).observe(rp);}
  window.addEventListener('resize',function(){size();});
  size();draw();
  if(!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)) requestAnimationFrame(loop);
})();

/* ---------- window-word scenes ---------- */
(function(){
  var secs=[].slice.call(document.querySelectorAll('[data-hw]')); if(!secs.length) return;
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches; if(reduce) return;
  var S=secs.map(function(el){return{el:el,stick:el.querySelector('.hw__stick'),svg:el.querySelector('.hw__mask'),m1:el.querySelector('.hw__m1'),ov:el.querySelector('.hw__ov'),t:el.querySelector('.hw__t'),
    night:el.querySelector('.hw__night'),lines:[].slice.call(el.querySelectorAll('.hw__l')),eb:el.querySelector('.hw__eb'),cta:el.querySelector('.hw__cta'),hint:el.querySelector('.hw__hint'),W:0,H:0,top:0,len:1,nightOn:el.getAttribute('data-night')==='1'}});
  var raf=0;
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function measure(){S.forEach(function(s){var vh=window.innerHeight,r=s.el.getBoundingClientRect();s.top=r.top+(window.pageYOffset||0);s.len=Math.max(1,s.el.offsetHeight-vh);s.W=s.stick.clientWidth;s.H=vh;
    s.svg.setAttribute('viewBox','0 0 '+s.W+' '+s.H);s.m1.setAttribute('width',s.W);s.m1.setAttribute('height',s.H);s.ov.setAttribute('width',s.W);s.ov.setAttribute('height',s.H);
    s.t.setAttribute('font-size',100);var bw=1;try{bw=s.t.getBBox().width||1;}catch(e){}var fs=Math.min(s.W*0.94*100/bw,s.H*0.5);s.fs=fs;s.t.setAttribute('font-size',fs);s.t.setAttribute('stroke','#000');s.t.setAttribute('stroke-linejoin','round');s.t.setAttribute('stroke-width',(fs*0.075).toFixed(1));});}
  function paint(){raf=0;var y=window.pageYOffset||0;
    S.forEach(function(s){var p=clamp((y-s.top)/s.len,0,1);
      var hasLines=s.lines.length>0, u=clamp(p/(hasLines?0.36:0.6),0,1), e=u*u*(3-2*u);
      var sc=Math.exp(Math.log(26)*Math.pow(e,1.5));
      s.t.setAttribute('transform','translate('+(s.W/2)+','+(s.H*0.52)+') scale('+sc.toFixed(3)+')');
      var fade=1-clamp((u-0.7)/0.3,0,1);
      s.ov.setAttribute('fill-opacity',fade.toFixed(3));
      if(s.eb)s.eb.style.opacity=(1-clamp(u*3,0,1)).toFixed(3);
      if(s.hint)s.hint.style.opacity=(1-clamp(p*8,0,1)).toFixed(3);
      var v=hasLines?clamp((p-0.36)/0.5,0,1):0;
      if(s.night&&s.nightOn)s.night.style.opacity=(1-v).toFixed(3);
      var n=s.lines.length;
      s.lines.forEach(function(l,i){var c=n>1?0.44+i*(0.4/(n-1)):0.7,d=p-c;var op=clamp(1.5-Math.abs(d)/0.055,0,1);
        l.style.opacity=op.toFixed(3);l.style.transform='translate3d(0,'+(-d*180).toFixed(1)+'px,0)';});
      if(s.cta){var co=clamp((p-0.86)/0.1,0,1);s.cta.style.opacity=co.toFixed(3);s.cta.classList.toggle('on',co>0.5);}
    });}
  function on(){if(!raf)raf=requestAnimationFrame(paint);}
  function start(){measure();paint();}
  window.addEventListener('scroll',on,{passive:true});
  window.addEventListener('resize',function(){clearTimeout(window.__hwr);window.__hwr=setTimeout(start,120);});
  window.addEventListener('load',start);document.addEventListener('DOMContentLoaded',start);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(start);
  start();
})();

/* ---------- reel 2: morning-to-night scrub, then framed with phone ---------- */
(function(){
  var el=document.querySelector('[data-dn]'); if(!el) return;
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var st=el.querySelector('.dn__stage'),day=el.querySelector('.dn__day'),dusk=el.querySelector('.dn__dusk'),cap=el.querySelector('.dn__cap'),glow=el.querySelector('.dn__glow'),ph=el.querySelector('.dn__phone'),ls=[].slice.call(el.querySelectorAll('.dn__l'));
  var top=0,len=1,vh=800,raf=0;
  function cl(v,a,b){return Math.max(a,Math.min(b,v));}
  function m(){vh=window.innerHeight;top=el.getBoundingClientRect().top+(window.pageYOffset||0);len=Math.max(1,el.offsetHeight-vh);}
  function paint(){raf=0;var p=cl(((window.pageYOffset||0)-top)/len,0,1);
    var L=cl(p/0.55,0,1);                       // light 0 morning -> 1 night
    day.style.opacity=(1-cl((L-0.25)/0.55,0,1)).toFixed(3);
    dusk.style.opacity=(Math.sin(cl((L-0.1)/0.7,0,1)*Math.PI)*0.9).toFixed(3);
    var n=ls.length;
    ls.forEach(function(l,i){var c=(i+0.5)/n*0.55,d=(p-c)/0.55*n;var op=cl(2.4-Math.abs(d)*3.2,0,1);l.style.opacity=op.toFixed(3);l.style.transform='translate3d(0,'+(d*60).toFixed(1)+'px,0)';});
    var f=cl((p-0.58)/0.14,0,1),e=f*f*(3-2*f);   // shrink into frame
    var W=window.innerWidth,sc=1-e*(W<700?0.4:0.42);
    st.style.transform='translate3d(0,'+(e*vh*(W<700?0.27:0.3)).toFixed(1)+'px,0) scale('+sc.toFixed(3)+')';
    st.style.borderRadius=(e*26/sc).toFixed(1)+'px';
    cap.style.opacity=cl((p-0.6)/0.1,0,1).toFixed(3);
    var q=cl((p-0.76)/0.16,0,1),eq=1-Math.pow(1-q,3);
    ph.style.transform='translate3d(0,'+((1-eq)*130).toFixed(1)+'%,0)';
    if(glow)glow.style.opacity=(0.4+0.6*e).toFixed(3);
  }
  function on(){if(!raf)raf=requestAnimationFrame(paint);}
  function s(){m();paint();}
  window.addEventListener('scroll',on,{passive:true});window.addEventListener('resize',function(){setTimeout(s,100)});window.addEventListener('load',s);s();
})();
