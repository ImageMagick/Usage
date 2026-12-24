/* ImageMagick Examples: theme switch, contents panel, copy buttons, search and filter. */
(function () {
  'use strict';
  var root = document.body.dataset.root || '/';
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };

  /* ---- Theme ---- */
  var media = window.matchMedia('(prefers-color-scheme: dark)');
  function savedTheme() { try { return localStorage.getItem('theme') || 'auto'; } catch (e) { return 'auto'; } }
  function applyTheme(t) {
    var dark = t === 'dark' || (t === 'auto' && media.matches);
    document.documentElement.setAttribute('data-bs-theme', dark ? 'dark' : 'light');
    $$('[data-theme]').forEach(function (b) { b.classList.toggle('active', b.dataset.theme === t); });
  }
  $$('[data-theme]').forEach(function (b) {
    b.addEventListener('click', function () {
      try { localStorage.setItem('theme', b.dataset.theme); } catch (e) {}
      applyTheme(b.dataset.theme);
    });
  });
  media.addEventListener('change', function () { applyTheme(savedTheme()); });
  applyTheme(savedTheme());

  /* ---- Contents panel: collapsed on small screens, follows the reader on large ones ---- */
  var toc = $('.im-toc');
  if (toc) {
    if (window.innerWidth < 992) toc.open = false;
    var links = {};
    $$('a', toc).forEach(function (a) {
      links[decodeURIComponent(a.hash.slice(1))] = a;
      a.addEventListener('click', function () { if (window.innerWidth < 992) toc.open = false; });
    });
    var heads = $$('.im-main-content h2[id], .im-main-content h3[id]').filter(function (h) { return links[h.id]; });
    var active = null, queued = false;
    var follow = function () {
      queued = false;
      var now = null;
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top < 120) now = heads[i]; else break;
      }
      var link = now && links[now.id];
      if (link === active) return;
      if (active) { active.classList.remove('active'); active.removeAttribute('aria-current'); }
      active = link;
      if (active) {
        active.classList.add('active');
        active.setAttribute('aria-current', 'true');
        var box = $('nav', toc);
        var y = active.getBoundingClientRect().top - box.getBoundingClientRect().top;
        if (y < 0 || y > box.clientHeight - 40) box.scrollTop += y - box.clientHeight / 3;
      }
    };
    window.addEventListener('scroll', function () {
      if (!queued) { queued = true; requestAnimationFrame(follow); }
    }, { passive: true });
    follow();
  }

  /* ---- Heading links ---- */
  $$('.im-main-content h2[id], .im-main-content h3[id], .im-main-content h4[id]').forEach(function (h) {
    var a = document.createElement('a');
    a.className = 'im-heading-link';
    a.href = '#' + h.id;
    a.setAttribute('aria-label', 'Link to this section');
    a.textContent = '#';
    h.appendChild(a);
  });

  /* ---- Code blocks: dim shell comments, add a copy button ---- */
  $$('pre.im-code').forEach(function (pre) {
    var code = $('code', pre), text = code.textContent;
    if (!code.children.length && /^\s*#/m.test(text)) {
      code.textContent = '';
      text.split('\n').forEach(function (line, i) {
        if (i) code.appendChild(document.createTextNode('\n'));
        if (/^\s*#/.test(line)) {
          var s = document.createElement('span');
          s.className = 'im-comment';
          s.textContent = line;
          code.appendChild(s);
        } else code.appendChild(document.createTextNode(line));
      });
    }
    if (!navigator.clipboard) return;
    var wrap = document.createElement('div');
    wrap.className = 'im-code-wrap';
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'im-copy';
    btn.innerHTML = '<i class="bi bi-clipboard" aria-hidden="true"></i>';
    btn.setAttribute('aria-label', 'Copy command');
    btn.addEventListener('click', function () {
      navigator.clipboard.writeText(text.trim()).then(function () {
        btn.innerHTML = '<i class="bi bi-check2" aria-hidden="true"></i>';
        btn.setAttribute('aria-label', 'Copied');
        setTimeout(function () {
          btn.innerHTML = '<i class="bi bi-clipboard" aria-hidden="true"></i>';
          btn.setAttribute('aria-label', 'Copy command');
        }, 1500);
      });
    });
    wrap.appendChild(btn);
  });

  /* ---- Search page and section titles ---- */
  var form = $('#imSearch'), input = $('#imSearchInput'), out = $('#imSearchResults'), index = null;
  function load() {
    if (!index) {
      index = fetch(root + 'search.json').then(function (r) { if (!r.ok) throw r; return r.json(); });
      index.catch(function () { index = null; });
    }
    return index;
  }
  function decode(s) { var t = document.createElement('textarea'); t.innerHTML = s; return t.value; }
  function search() {
    var words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) { out.hidden = true; return; }
    load().then(function (pages) {
      var hits = [];
      pages.forEach(function (p) {
        var title = p.t.toLowerCase();
        /* own: extra text (the page description) that belongs to this entry */
        var add = function (label, url, where, own) {
          var l = label.toLowerCase(), all = l + ' ' + title + ' ' + own, score = 0;
          for (var i = 0; i < words.length; i++) {
            if (all.indexOf(words[i]) < 0) return;
            if (l.indexOf(words[i]) < 0) score += (' ' + own).indexOf(' ' + words[i]) >= 0 ? 1 : 0;
            else score += l.indexOf(words[i]) === 0 ? 3 : 2;
          }
          if (score) hits.push({ label: label, url: url, where: where, score: score + (own && score > 1 ? 1 : 0) - label.length / 200 - (url.indexOf('bugs/') === 0 ? 4 : 0) });
        };
        add(decode(p.t), p.u, 'Page', p.d.toLowerCase());
        p.s.forEach(function (s) { add(decode(s[1]), p.u + '#' + s[0], decode(p.t), ''); });
      });
      hits.sort(function (a, b) { return b.score - a.score; });
      out.textContent = '';
      hits.slice(0, 12).forEach(function (h) {
        var a = document.createElement('a');
        a.href = root + h.url;
        a.textContent = h.label;
        var s = document.createElement('small');
        s.textContent = h.where;
        a.appendChild(s);
        out.appendChild(a);
      });
      if (!hits.length) out.textContent = 'No matching pages or sections.';
      out.hidden = false;
    }).catch(function () { out.textContent = 'Search is unavailable right now.'; out.hidden = false; });
  }
  if (form) {
    input.addEventListener('focus', load);
    input.addEventListener('input', search);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = $('a', out);
      if (first && !out.hidden) location.href = first.href; else search();
    });
    form.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { out.hidden = true; input.focus(); return; }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var items = $$('a', out), at = items.indexOf(document.activeElement);
      if (!items.length) return;
      e.preventDefault();
      at += e.key === 'ArrowDown' ? 1 : -1;
      (items[at] || (at < 0 ? input : items[items.length - 1])).focus();
    });
    document.addEventListener('click', function (e) { if (!form.contains(e.target)) out.hidden = true; });
  }

  /* ---- Home page: filter the example cards ---- */
  var filter = $('#exampleFilter');
  if (filter) {
    filter.addEventListener('input', function () {
      var q = filter.value.trim().toLowerCase(), shown = 0;
      $$('.im-group').forEach(function (g) {
        var any = false;
        $$('.im-example-item', g).forEach(function (c) {
          var hit = c.textContent.toLowerCase().indexOf(q) >= 0;
          c.hidden = !hit;
          if (hit) { any = true; shown++; }
        });
        g.hidden = !any;
      });
      $('#exampleNone').hidden = shown > 0;
    });
  }

  /* ---- Back to top ---- */
  var top = $('#backToTopBtn');
  var toggle = function () { top.classList.toggle('show', window.scrollY > 320); };
  window.addEventListener('scroll', toggle, { passive: true });
  toggle();
  top.addEventListener('click', function () { window.scrollTo({ top: 0 }); });
})();
