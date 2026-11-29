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

    // stagger children inside grids
    var groups = d.querySelectorAll('[data-stagger]');
    for (var g = 0; g < groups.length; g++) {
      var kids = groups[g].children;
      for (var c = 0; c < kids.length; c++) kids[c].style.setProperty('--d', (c * 0.09) + 's');
    }
  }
  function count(el) {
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

/* ---------- rope hero ---------- */
(function(){
  var rp=document.querySelector('.rp'); if(!rp) return;
  var bob=rp.querySelector('.rp__bob'), line=rp.querySelector('.rp__line line'), wipe=rp.querySelector('.rp__wipe');
  var slides=[].slice.call(rp.querySelectorAll('.rp__s')), dots=[].slice.call(rp.querySelectorAll('.rp__dots i'));
  var th={amber:'#C4852B',dark:'#08080a',cream:'#F4EFE6'};
  var W=0,H=0,px=0,py=0,L=200,t=0,w=0,drag=false,last=0,lt=0,lw=0,idle=performance.now(),cur=0,busy=false,cool=0,vis=true;
  function size(){var r=rp.getBoundingClientRect();W=r.width;H=r.height;px=W/2;py=-6;L=Math.max(150,Math.min(H*0.55,300));}
  function draw(){var x=px+L*Math.sin(t),y=py+L*Math.cos(t);
    bob.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) rotate('+(-t).toFixed(3)+'rad)';
    line.setAttribute('x1',px);line.setAttribute('y1',py);line.setAttribute('x2',x.toFixed(1));line.setAttribute('y2',y.toFixed(1));}
  function go(dir){
    if(busy)return; busy=true; var n=(cur+1)%slides.length, to=slides[n].getAttribute('data-th');
    wipe.style.background=th[to];
    var from=dir>0?'-140%':'40%', mid=dir>0?'0%':'-100%', end=dir>0?'40%':'-140%';
    var a=wipe.animate([{transform:'translate3d('+from+',0,0) skewX(-14deg)'},{transform:'translate3d('+end+',0,0) skewX(-14deg)'}],{duration:760,easing:'cubic-bezier(.7,0,.2,1)'});
    setTimeout(function(){slides[cur].classList.remove('is-on');slides[n].classList.add('is-on');dots[cur].classList.remove('on');dots[n].classList.add('on');rp.setAttribute('data-th',to);cur=n;},330);
    a.onfinish=function(){busy=false;a.cancel();};
  }
  function pt(e){var r=rp.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];}
  bob.addEventListener('pointerdown',function(e){drag=true;bob.setPointerCapture(e.pointerId);lt=performance.now();last=t;w=0;idle=lt;e.preventDefault();});
  bob.addEventListener('pointermove',function(e){if(!drag)return;var p=pt(e);var a=Math.atan2(p[0]-px,p[1]-py);t=Math.max(-1.25,Math.min(1.25,a));var n=performance.now();if(n>lt){lw=(t-last)/((n-lt)/1000);lt=n;last=t;}});
  function up(){if(!drag)return;drag=false;w=Math.max(-9,Math.min(9,lw));idle=performance.now();if(Math.abs(t)<0.05&&Math.abs(w)<0.5){w=3.2;}}
  bob.addEventListener('pointerup',up);bob.addEventListener('pointercancel',up);
  var prev=performance.now(), k=4.8, damp=0.55;
  function loop(now){
    var dt=Math.min(.034,(now-prev)/1000);prev=now;
    if(vis&&!drag){
      var pt0=t; w+=(-k*Math.sin(t)-damp*w)*dt; t+=w*dt;
      if(pt0*t<0&&Math.abs(w)>0.9&&now>cool){cool=now+1100;go(w>0?1:-1);}
      if(now-idle>3800&&Math.abs(w)<0.25&&Math.abs(t)<0.08){w=3.4;idle=now;}
    }
    draw();requestAnimationFrame(loop);
  }
  if('IntersectionObserver' in window){new IntersectionObserver(function(en){vis=en[0].isIntersecting;},{threshold:.1}).observe(rp);}
  window.addEventListener('resize',function(){size();});
  size();t=0.9;draw();
  if(!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)) requestAnimationFrame(loop); else {bob.addEventListener('click',function(){go(1);});}
})();
