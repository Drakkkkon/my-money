// --- 4.30.0: ОБНОВЛЁННЫЙ ВИД WINDOWS 95 (тема «Windows (стандартная)») ---
// 1) Пиксельные значки (js/icons95.js) в меню слева (ПК) и в «Пуске».
// 2) На телефоне нижнее меню — панель задач: кнопка «Пуск» (меню со всеми разделами) и три частых раздела.
// Работает только при html[data-w95="standard"] и обычном нижнем меню; остальные темы и режимы меню (сверху, слева,
// гамбургер) не затрагиваются: панель скрыта стилями css/v47.css. Разделы открываются теми же функциями, что и раньше.
(function () {
    'use strict';
    const QUICK = ['transactions', 'statistics', 'wishlist'];
    const icons = () => window.ICONS95 || {};
    const esc = (s) => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

    function iconHtml(it) {
        const svg = icons()[it.id];
        return svg ? '<span class="ic95">' + svg + '</span>' : '<span class="material-icons">' + esc(it.icon || 'folder') + '</span>';
    }

    // ---------- значки в боковом и нижнем меню ----------
    function decorate(nav) {
        if (!nav) return;
        nav.querySelectorAll('button[data-tab]').forEach(btn => {
            if (btn.querySelector('.ic95')) return;
            const svg = icons()[btn.dataset.tab];
            if (!svg) return;
            const s = document.createElement('span');
            s.className = 'ic95';
            s.innerHTML = svg;
            btn.insertBefore(s, btn.firstChild);
        });
    }

    // ---------- панель задач и «Пуск» ----------
    function visibleItems() {
        try { return (typeof menuNavItems === 'function' ? menuNavItems() : []) || []; } catch (e) { return []; }
    }
    function activeId() {
        try { return typeof currentNavId !== 'undefined' ? currentNavId : ''; } catch (e) { return ''; }
    }
    function openItem(id) {
        closeStart();
        try { if (typeof openMenuItem === 'function') openMenuItem(id, null); } catch (e) { console.error(e); }
        sync();
    }

    let bar, menu, shade, startBtn, itemsBox, winBox, clockBox, lastKey = '';

    function build() {
        if (document.getElementById('task95')) return;
        bar = document.createElement('div');
        bar.id = 'task95';
        bar.setAttribute('role', 'toolbar');
        bar.setAttribute('aria-label', 'Панель задач');
        bar.innerHTML =
            '<button type="button" class="t95-start" id="t95-start" aria-haspopup="true" aria-expanded="false">' +
            '<span class="ic95">' + (icons().flag || '') + '</span><b>Пуск</b></button>' +
            '<span class="t95-sep" aria-hidden="true"></span><div class="t95-items" id="t95-items"></div>' +
            '<div class="t95-win" id="t95-win"></div><div class="t95-clock" id="t95-clock" aria-label="Время"><span class="ic95">' + (icons().coin || '') + '</span><b>--:--</b></div>';
        shade = document.createElement('div');
        shade.id = 'start95-shade';
        menu = document.createElement('div');
        menu.id = 'start95';
        menu.setAttribute('role', 'menu');
        document.body.appendChild(shade);
        document.body.appendChild(menu);
        document.body.appendChild(bar);
        startBtn = bar.querySelector('#t95-start');
        itemsBox = bar.querySelector('#t95-items'); winBox = bar.querySelector('#t95-win'); clockBox = bar.querySelector('#t95-clock b');
        startBtn.addEventListener('click', () => (menu.classList.contains('open') ? closeStart() : openStart()));
        shade.addEventListener('click', closeStart);
        document.addEventListener('keydown', e => { if (e.key === 'Escape') closeStart(); });
        winBox.addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b) openItem(b.dataset.id); });
        itemsBox.addEventListener('click', e => { const b = e.target.closest('button[data-id]'); if (b) openItem(b.dataset.id); });
        menu.addEventListener('click', e => {
            const b = e.target.closest('button[data-id]');
            if (b) { openItem(b.dataset.id); return; }
            if (e.target.closest('[data-act="lock"]')) { closeStart(); location.reload(); }
        });
    }

    function render() {
        if (!bar) return;
        const items = visibleItems();
        const byId = {}; items.forEach(i => { byId[i.id] = i; });
        let quick = QUICK.filter(id => byId[id]).map(id => byId[id]);
        if (quick.length < 3) items.filter(i => !i.page && i.id !== 'settings' && !quick.includes(i)).forEach(i => { if (quick.length < 3) quick.push(i); });
        const act = activeId();
        const key = quick.map(i => i.id).join(',') + '|' + items.map(i => i.id).join(',') + '|' + act;
        if (key === lastKey) return;
        lastKey = key;
        const cur = byId[act] || items.find(i => i.id === act);
        winBox.innerHTML = '<button type="button" class="active" data-id="' + esc(act) + '">' + (cur ? iconHtml(cur) : '') + '<span class="t95-label">My Money — ' + esc(cur ? cur.label : 'Записи') + '</span></button>';
        itemsBox.innerHTML = quick.map(it =>
            '<button type="button" data-id="' + esc(it.id) + '" class="' + (it.id === act ? 'active' : '') + '">' + iconHtml(it) +
            '<span class="t95-label">' + esc(it.label) + '</span></button>').join('');
        const main = items.filter(i => i.id !== 'settings');
        const settings = items.find(i => i.id === 'settings');
        let pinSet = false;
        try { pinSet = !!localStorage.getItem('finance_pin'); } catch (e) {}
        menu.innerHTML =
            '<div class="s95-strip" aria-hidden="true"><span>My Money <b>95</b></span></div><div class="s95-list">' +
            main.map(it => '<button type="button" role="menuitem" data-id="' + esc(it.id) + '" class="' + (it.id === act ? 'active' : '') + '">' + iconHtml(it) + '<span>' + esc(it.label) + '</span></button>').join('') +
            (settings ? '<hr>' + '<button type="button" role="menuitem" data-id="settings" class="' + (act === 'settings' ? 'active' : '') + '">' + iconHtml(settings) + '<span>Настройки</span></button>' : '') +
            (pinSet ? '<hr><button type="button" role="menuitem" data-act="lock"><span class="ic95">' + (icons().lock || '') + '</span><span>Заблокировать</span></button>' : '') +
            '</div>';
    }

    function openStart() { lastKey = ''; render(); menu.classList.add('open'); shade.classList.add('open'); startBtn.setAttribute('aria-expanded', 'true'); startBtn.classList.add('open'); }
    function closeStart() { if (!menu) return; menu.classList.remove('open'); shade.classList.remove('open'); startBtn.setAttribute('aria-expanded', 'false'); startBtn.classList.remove('open'); }
    function sync() { render(); }

    // ---------- светодиодная сводка в «Записях» ----------
    const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/\u00a0|\u202f/g, '\u2009');
    function ensureSummary() {
        const tab = document.getElementById('transactions');
        if (!tab) return null;
        let box = document.getElementById('sum95');
        if (box) return box;
        box = document.createElement('section');
        box.id = 'sum95';
        box.innerHTML =
            '<div class="s95-title"><span class="ic95">' + (icons().coin || '') + '</span><span>Сводка</span></div>' +
            '<div class="s95-grid">' +
            '<div class="led"><small>Баланс</small><output data-k="bal">0 ₸</output></div>' +
            '<div class="led exp"><small>Потрачено сегодня</small><output data-k="today">0 ₸</output></div>' +
            '<div class="led exp"><small>Расход за месяц</small><output data-k="mexp">0 ₸</output></div>' +
            '<div class="led"><small>Доход за месяц</small><output data-k="minc">0 ₸</output></div></div>';
        tab.insertBefore(box, tab.firstChild);
        return box;
    }
    function updateSummary() {
        const box = ensureSummary();
        if (!box) return;
        const set = (k, v) => { const o = box.querySelector('[data-k="' + k + '"]'); if (o && o.textContent !== v) o.textContent = v; };
        const txt = id => { const e = document.getElementById(id); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
        set('bal', (txt('balance') || '0 ₸').replace(/\s?₸/, '\u2009₸'));
        set('today', (txt('today-spent') || '0 ₸').replace(/\s?₸/, '\u2009₸'));
        let inc = 0, exp = 0;
        try {
            const ym = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Almaty' }).slice(0, 7);
            (typeof transactions !== 'undefined' ? transactions : []).forEach(t => {
                if (t.isSystem || !t.date || String(t.date).slice(0, 7) !== ym) return;
                if (t.type === 'income') inc += Number(t.amount) || 0; else exp += Number(t.amount) || 0;
            });
        } catch (e) {}
        set('mexp', fmt(exp) + '\u2009₸');
        set('minc', fmt(inc) + '\u2009₸');
    }
    // ---------- оформление чисел и заголовков дней в истории ----------
    const THIN = '\u2009';
    const grp = t => t.replace(/(?<![\d.,])\d{4,}(?![\d])/g, m => m.replace(/\B(?=(\d{3})+(?!\d))/g, THIN));
    const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
    function fixText(root) {
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let n; const list = [];
        while ((n = w.nextNode())) list.push(n);
        list.forEach(t => { const v = grp(t.nodeValue); if (v !== t.nodeValue) t.nodeValue = v; });
    }
    function dayLabel(txt) {
        const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(txt.trim());
        if (!m) return null;
        const iso = m[3] + '-' + m[2] + '-' + m[1];
        const now = new Date();
        const ymd = d => d.toLocaleDateString('sv-SE', { timeZone: 'Asia/Almaty' });
        const today = ymd(now), yest = ymd(new Date(now.getTime() - 864e5));
        const base = parseInt(m[1], 10) + ' ' + MON[parseInt(m[2], 10) - 1] + (m[3] !== today.slice(0, 4) ? ' ' + m[3] : '');
        return iso === today ? 'Сегодня, ' + base : (iso === yest ? 'Вчера, ' + base : base);
    }
    function fixHistory() {
        const list = document.getElementById('tx-list');
        if (!list) return;
        list.querySelectorAll('.date-group-header:not([data-f95])').forEach(h => {
            h.dataset.f95 = '1';
            const h4 = h.querySelector('h4'), p = h.querySelector('p');
            if (h4) { const lab = dayLabel(h4.textContent); if (lab) h4.textContent = lab; }
            if (p) {
                const sp = p.querySelectorAll(':scope > span');
                const num = e => parseFloat(String(e ? e.textContent : '0').replace(/[^\d.\-]/g, '')) || 0;
                const net = num(sp[0]) + num(sp[1]);
                const fin = sp[2] ? sp[2].textContent.replace(/\s+/g, ' ').trim() : '';
                p.innerHTML = '<b class="net ' + (net < 0 ? 'neg' : 'pos') + '">' + (net < 0 ? '\u2212' : '+') + Math.abs(Math.round(net)).toLocaleString('ru-RU').replace(/\u00a0|\u202f/g, THIN) + THIN + '₸</b>';
                p.title = fin;
            }
        });
        list.querySelectorAll('.tx-amount').forEach(a => {
            fixText(a);
            const t = a.firstChild;
            if (t && t.nodeType === 3 && t.nodeValue.charAt(0) === '-') t.nodeValue = '\u2212' + t.nodeValue.slice(1);
        });
    }
    function fixNumbers() {
        ['balance', 'today-spent', 'savings'].forEach(id => { const e = document.getElementById(id); if (e) fixText(e); });
        fixHistory();
    }

    function tick() {
        fixNumbers();
        if (clockBox) clockBox.textContent = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Almaty' });
        updateSummary();
    }

    function init() {
        build();
        const side = document.getElementById('sidebar-nav'), mob = document.getElementById('mobile-nav');
        decorate(side); decorate(mob); render();
        const mo = new MutationObserver(() => { decorate(side); decorate(mob); lastKey = ''; render(); });
        if (side) mo.observe(side, { childList: true });
        if (mob) mo.observe(mob, { childList: true });
        setInterval(sync, 500); tick(); setInterval(tick, 1000); // подсветка текущего раздела (раздел может открыться не из меню)
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
