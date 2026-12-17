(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  /* ---------- Tema ---------- */
  var root = document.documentElement, themeBtn = $('#themeBtn');
  function setTheme(t) {
    root.setAttribute('data-theme', t);
    themeBtn.textContent = t === 'dark' ? '☀️' : '🌙';
  }
  var saved = store.get('theme');
  setTheme(saved || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  themeBtn.addEventListener('click', function () {
    var t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    setTheme(t); store.set('theme', t);
  });

  /* ---------- Menu mobile ---------- */
  var sidebar = $('#sidebar'), scrim = $('#scrim'), menuBtn = $('#menuBtn');
  function toggleMenu(open) {
    sidebar.classList.toggle('open', open);
    scrim.classList.toggle('show', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  }
  menuBtn.addEventListener('click', function () { toggleMenu(!sidebar.classList.contains('open')); });
  scrim.addEventListener('click', function () { toggleMenu(false); });
  $$('#toc a').forEach(function (a) { a.addEventListener('click', function () { toggleMenu(false); }); });

  /* ---------- Progress, to-top, scrollspy ---------- */
  var progress = $('#progress'), toTop = $('#toTop');
  var sections = $$('main .sec'), links = $$('#toc a');
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    progress.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + '%';
    toTop.classList.toggle('show', h.scrollTop > 600);
    var cur = null, y = h.scrollTop + 120;
    sections.forEach(function (s) { if (s.offsetTop <= y) cur = s.id; });
    links.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + cur); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ---------- Accordion ---------- */
  $$('[data-expand]').forEach(function (b) {
    b.addEventListener('click', function () {
      var open = b.getAttribute('data-expand') === 'all';
      $$('.acc').forEach(function (d) { d.open = open; });
    });
  });

  /* ---------- Langkah pembelajaran ---------- */
  var segs = $$('#timebar .seg'), steps = $$('#steps .step'), cur = 0;
  function showStep(i) {
    cur = Math.max(0, Math.min(steps.length - 1, i));
    segs.forEach(function (s, k) { s.classList.toggle('active', k === cur); s.setAttribute('aria-selected', k === cur); });
    steps.forEach(function (s, k) { s.classList.toggle('show', k === cur); });
    $('#prevStep').disabled = cur === 0;
    $('#nextStep').disabled = cur === steps.length - 1;
    $('#prevStep').style.opacity = cur === 0 ? .5 : 1;
    $('#nextStep').style.opacity = cur === steps.length - 1 ? .5 : 1;
  }
  segs.forEach(function (s) { s.addEventListener('click', function () { showStep(+s.dataset.step); }); });
  $('#prevStep').addEventListener('click', function () { showStep(cur - 1); });
  $('#nextStep').addEventListener('click', function () { showStep(cur + 1); });
  segs.forEach(function (s, k) { s.title = steps[k].querySelector('h3').textContent; });
  showStep(0);

  /* ---------- Tab generik ---------- */
  function tabs(barSel, panelSel) {
    var btns = $$(barSel + ' button'), panels = $$(panelSel);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.dataset.tab;
        btns.forEach(function (x) { x.classList.toggle('active', x === b); x.setAttribute('aria-selected', x === b); });
        panels.forEach(function (p, k) { p.classList.toggle('show', k === i); });
        if (barSel === '#tabs') updateRubric();
      });
    });
  }
  tabs('#tabs', '.tabpanel');
  tabs('#rtabs', '.rpanel');

  /* ---------- Konversi waktu WIB/WITA/WIT ---------- */
  var wibInput = $('#wibInput');
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function convert() {
    var v = wibInput.value; if (!v) return;
    var p = v.split(':'), h = +p[0], m = +p[1];
    $('#outWib').textContent = pad(h) + '.' + pad(m);
    $('#outWita').textContent = pad((h + 1) % 24) + '.' + pad(m);
    $('#outWit').textContent = pad((h + 2) % 24) + '.' + pad(m);
  }
  wibInput.addEventListener('input', convert);

  /* ---------- Tahun kabisat ---------- */
  function leap() {
    var y = parseInt($('#yearInput').value, 10), out = $('#leapOut');
    if (!y || y < 1) { out.textContent = 'Masukkan tahun yang valid.'; out.className = 'leap-out'; return; }
    var isLeap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
    out.className = 'leap-out ' + (isLeap ? 'yes' : 'no');
    out.textContent = isLeap
      ? y + ' adalah tahun kabisat: 366 hari, Februari 29 hari. ✅'
      : y + ' bukan tahun kabisat: 365 hari, Februari 28 hari. ❌';
  }
  $('#leapBtn').addEventListener('click', leap);
  $('#yearInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') leap(); });
  leap();

  /* ---------- Kunci jawaban ---------- */
  $('#keyBtn').addEventListener('click', function () {
    var box = $('#keyBox'), show = box.hidden;
    box.hidden = !show;
    this.setAttribute('aria-expanded', String(show));
    this.textContent = show ? '🔒 Sembunyikan kunci jawaban' : '🔑 Tampilkan kunci jawaban';
  });

  /* ---------- Rubrik penilaian (klik sel untuk skor) ---------- */
  var scoreVals = [4, 3, 2, 1];
  $$('[data-rubric]').forEach(function (t) {
    $$('tbody tr', t).forEach(function (tr) {
      for (var i = 0; i < 4; i++) {
        var td = document.createElement('td');
        td.dataset.score = scoreVals[i];
        tr.appendChild(td);
      }
    });
    t.addEventListener('click', function (e) {
      var td = e.target.closest('td[data-score]'); if (!td) return;
      var already = td.classList.contains('sel');
      $$('td.sel', td.parentNode).forEach(function (x) { x.classList.remove('sel'); });
      if (!already) td.classList.add('sel');
      updateRubric();
    });
  });
  function updateRubric() {
    var panel = $('.tabpanel.show'), box = $('#rubricSummary');
    var t = $('[data-rubric]', panel);
    if (!t) { box.hidden = true; return; }
    var rows = $$('tbody tr', t), got = 0, filled = 0;
    rows.forEach(function (r) {
      var s = $('td.sel', r);
      if (s) { got += +s.dataset.score; filled++; }
    });
    if (!filled) { box.hidden = true; return; }
    var max = rows.length * 4;
    $('#rsText').textContent = 'skor ' + got + ' dari ' + max + ' → nilai ' + Math.round(got / max * 100) +
      (filled < rows.length ? ' (baru ' + filled + ' dari ' + rows.length + ' butir terisi)' : '');
    box.hidden = false;
  }

  /* ---------- Refleksi guru & peserta didik ---------- */
  var items = [
    'Saya menyiapkan media interaktif dan alat peraga (senter, bola) sebelum pembelajaran dimulai',
    'Saya membuka pembelajaran dengan teka-teki pemantik dan mengajak peserta didik membuat dugaan',
    'Saya memberi kesempatan kepada semua peserta didik untuk berpendapat dalam diskusi kelompok',
    'Saya menyediakan kegiatan pendampingan dan pengayaan sesuai kemampuan peserta didik',
    'Saya mengamati reaksi peserta didik dan menyesuaikan kecepatan kegiatan dengan minat dan rentang perhatian mereka',
    'Saya memastikan perangkat digital digunakan secara bergantian dan tertib oleh seluruh anggota kelompok',
    'Saya meluruskan salah paham (misalnya Matahari mengelilingi Bumi) dengan bukti dari simulasi dan percobaan',
    'Saya mengumpulkan hasil kerja (LKPD dan Rapor Petualangan) sebagai asesmen formatif',
    'Saya mengajak peserta didik merefleksikan pemahaman dan keterampilan mereka di akhir pembelajaran'
  ];
  var opts = ['Selalu', 'Kadang-kadang', 'Tidak pernah'];
  $$('.rpanel').forEach(function (p) {
    var key = p.dataset.key;
    var saved = {};
    try { saved = JSON.parse(store.get('ref_' + key) || '{}'); } catch (e) {}
    var h = '<div class="table-wrap"><table class="data"><thead><tr><th>No.</th><th>Pendekatan/strategi</th>' +
      opts.map(function (o) { return '<th>' + o + '</th>'; }).join('') + '</tr></thead><tbody>';
    items.forEach(function (t, i) {
      h += '<tr><td>' + (i + 1) + '.</td><td>' + t + '</td>';
      opts.forEach(function (o, j) {
        h += '<td><input type="radio" name="' + key + i + '" value="' + j + '"' + (saved[i] == j ? ' checked' : '') +
          ' aria-label="' + o + ', butir ' + (i + 1) + '"></td>';
      });
      h += '</tr>';
    });
    p.innerHTML = h + '</tbody></table></div>';
    p.addEventListener('change', function (e) {
      if (e.target.type !== 'radio') return;
      var i = e.target.name.replace(key, '');
      saved[i] = e.target.value;
      store.set('ref_' + key, JSON.stringify(saved));
    });
  });
  $('#resetRef').addEventListener('click', function () {
    var p = $('.rpanel.show');
    $$('input', p).forEach(function (r) { r.checked = false; });
    store.del('ref_' + p.dataset.key);
  });

  /* ---------- Lightbox ---------- */
  var lb = $('#lightbox'), lbImg = $('img', lb);
  document.addEventListener('click', function (e) {
    var img = e.target.closest('img.zoomable');
    if (img) { lbImg.src = img.src; lbImg.alt = img.alt; lb.hidden = false; return; }
    if (e.target.closest('#lightbox')) lb.hidden = true;
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { lb.hidden = true; toggleMenu(false); } });
})();
