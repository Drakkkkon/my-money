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

    let bar, menu, shade, startBtn, itemsBox, lastKey = '';

    function build() {
        if (document.getElementById('task95')) return;
        bar = document.createElement('div');
        bar.id = 'task95';
        bar.setAttribute('role', 'toolbar');
        bar.setAttribute('aria-label', 'Панель задач');
        bar.innerHTML =
            '<button type="button" class="t95-start" id="t95-start" aria-haspopup="true" aria-expanded="false">' +
            '<span class="ic95">' + (icons().flag || '') + '</span><b>Пуск</b></button>' +
            '<span class="t95-sep" aria-hidden="true"></span><div class="t95-items" id="t95-items"></div>';
        shade = document.createElement('div');
        shade.id = 'start95-shade';
        menu = document.createElement('div');
        menu.id = 'start95';
        menu.setAttribute('role', 'menu');
        document.body.appendChild(shade);
        document.body.appendChild(menu);
        document.body.appendChild(bar);
        startBtn = bar.querySelector('#t95-start');
        itemsBox = bar.querySelector('#t95-items');
        startBtn.addEventListener('click', () => (menu.classList.contains('open') ? closeStart() : openStart()));
        shade.addEventListener('click', closeStart);
        document.addEventListener('keydown', e => { if (e.key === 'Escape') closeStart(); });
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

    function init() {
        build();
        const side = document.getElementById('sidebar-nav'), mob = document.getElementById('mobile-nav');
        decorate(side); decorate(mob); render();
        const mo = new MutationObserver(() => { decorate(side); decorate(mob); lastKey = ''; render(); });
        if (side) mo.observe(side, { childList: true });
        if (mob) mo.observe(mob, { childList: true });
        setInterval(sync, 500); // подсветка текущего раздела (раздел может открыться не из меню)
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
