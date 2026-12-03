// --- 4.26.0: ОСНОВНАЯ ТЕМА «УРОВНИ» ---
// Главный экран с «запасом» на сегодня, «свободно до конца месяца», раздел «Лимиты» по категориям,
// сравнение с прошлым месяцем в отчёте и «Отменить» после удаления. Лимиты лежат в uiPrefs.catLimits
// (js/layout.js), поэтому синхронизируются с аккаунтом вместе с настройками.
(function () {
    const $ = id => document.getElementById(id);
    const on = () => isLevels();
    const money = v => fmtTenge(v);
    const esc = s => escapeHtml(String(s));
    const today = () => almatyIsoNow().slice(0, 10);
    const daysIn = (y, m) => new Date(y, m, 0).getDate(); // m: 1–12
    const ymd = () => today().split('-').map(Number);
    const spentTx = () => transactions.filter(t => t.type === 'expense' && !t.isSystem);
    const total = list => list.reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const put = (box, html) => { if (box._html !== html) { box.innerHTML = html; box._html = html; } };

    // ---------- подписки впереди ----------
    function upcoming() {
        const [y, m, d] = ymd();
        const month = today().slice(0, 7);
        return subscriptions.filter(s => {
            const due = Math.min(Number(s.day) || 1, daysIn(y, m));
            const paid = transactions.some(t => t.category === `Подписка: ${s.name}` && getTxDateStr(t.date).startsWith(month));
            return due >= d && !paid;
        });
    }
    window.mmUpcomingSubs = upcoming;

    // ---------- лимиты ----------
    let editing = '';
    const limits = () => uiPrefs.catLimits || (uiPrefs.catLimits = {});
    const topOf = c => String(c || '').split(CAT_SEP)[0];

    function renderLimits() {
        const tab = $('limits');
        if (!tab || !on()) return;
        const box = tab.querySelector('.lv-wrap');
        if (editing && box.contains(document.activeElement)) return; // не перерисовывать под набором
        const [y, m, d] = ymd();
        const month = today().slice(0, 7);
        const spent = {};
        spentTx().filter(t => getTxDateStr(t.date).startsWith(month)).forEach(t => {
            const k = topOf(t.category) || 'Без категории';
            spent[k] = (spent[k] || 0) + (Number(t.amount) || 0);
        });
        const names = [...new Set([...catTops().map(c => c.name), ...Object.keys(limits()), ...Object.keys(spent)])]
            .filter(n => !n.startsWith('Подписка'));
        names.sort((a, b) => (limits()[b] ? 1 : 0) - (limits()[a] ? 1 : 0) || (spent[b] || 0) - (spent[a] || 0));
        const pace = d / daysIn(y, m);
        const withLimit = names.filter(n => limits()[n] > 0);
        const sumLimit = withLimit.reduce((s, n) => s + limits()[n], 0);
        const rest = sumLimit - withLimit.reduce((s, n) => s + (spent[n] || 0), 0);
        const p95 = isProps() ? window.mmProps : null;
        const rows = names.map(n => {
            const lim = limits()[n] || 0, v = spent[n] || 0;
            const pct = lim ? v / lim : 0;
            const warn = lim && (pct > 1 || pct > pace * 1.5);
            const note = !lim ? 'Нажмите, чтобы задать лимит на месяц'
                : pct > 1 ? `Лимит превышен на ${money(v - lim)}`
                : `${warn ? 'Тратится быстрее обычного темпа' : 'В пределах темпа'} · ${Math.round(pct * 100)}%`;
            return `<div class="lv-card${warn ? ' lv-warn' : ''}">
                <button type="button" class="lv-row" data-cat="${esc(n)}" aria-expanded="${editing === n}">
                    <div class="lv-split"><b>${esc(n)}</b><span>${money(v)}${lim ? ' из ' + money(lim) : ''}</span></div>
                    ${lim ? `<div class="lv-bar"><i style="width:${Math.min(100, pct * 100).toFixed(1)}%"></i><b style="left:${(pace * 100).toFixed(1)}%"></b></div>` : ''}
                    <div class="lv-note">${note}</div>
                </button>
                ${editing === n ? `<div class="lv-edit"><input type="number" inputmode="numeric" min="0" aria-label="Лимит на месяц" placeholder="Лимит на месяц, ₸" value="${lim || ''}"><button type="button" class="lv-btn" data-save="${esc(n)}">Сохранить</button></div>` : ''}
            </div>`;
        }).join('');
        if (p95) {
            const used = withLimit.reduce((s, n) => s + (spent[n] || 0), 0);
            const legend = names.map(n => {
                const lim = limits()[n] || 0, v = spent[n] || 0;
                const warn = lim && (v / lim > 1 || v / lim > pace * 1.5);
                return `<div class="p95-lim"><button type="button" class="lv-row" data-cat="${esc(n)}" aria-expanded="${editing === n}">${p95.swatch(withLimit, n) || '<i class="p95-sw"></i>'}
                    <span>${esc(n)}${warn ? `<small>${v > lim ? 'лимит превышен' : 'тратится быстрее темпа'}</small>` : ''}</span><b>${lim ? money(v) + ' / ' + money(lim) : money(v)}</b></button>
                    ${editing === n ? `<div class="lv-edit"><input type="number" inputmode="numeric" min="0" aria-label="Лимит на месяц" placeholder="Лимит на месяц, ₸" value="${lim || ''}"><button type="button" class="lv-btn" data-save="${esc(n)}">Сохранить</button></div>` : ''}</div>`;
            }).join('');
            put(box, `${p95.map(withLimit, spent, limits()) || '<p>Нажмите категорию ниже и задайте лимит на месяц.</p>'}${legend}
                ${catTops().length ? '' : '<button type="button" class="lv-btn" data-starter="1">Добавить: Еда, Транспорт, Развлечения, Дом, Здоровье</button>'}
                ${sumLimit ? `<div class="p95-status"><span>Занято ${money(used)} из ${money(sumLimit)} (${Math.round(used / sumLimit * 100)}%)</span></div>` : ''}`);
            return;
        }
        put(box, `
            <div class="lv-top" style="margin-bottom:12px"><div><h2 class="lv-num">Лимиты</h2><small>${d}-й день из ${daysIn(y, m)}</small></div></div>
            ${sumLimit ? `<div class="lv-card"><div class="lv-num">${money(Math.abs(rest))}</div><span class="lv-muted">${rest >= 0 ? 'осталось' : 'перерасход'} при лимитах ${money(sumLimit)}. Чёрная черта: сегодняшний день</span></div>` : ''}
            ${rows}
            ${catTops().length ? '' : '<div class="lv-card"><p class="lv-muted" style="margin-bottom:10px">Своих категорий пока нет.</p><button type="button" class="lv-btn" data-starter="1">Добавить: Еда, Транспорт, Развлечения, Дом, Здоровье</button></div>'}`);
    }

    function bindLimits() {
        const box = document.querySelector('#limits .lv-wrap');
        const save = name => {
            const v = Math.round(Number(box.querySelector('.lv-edit input').value) || 0);
            if (v > 0) limits()[name] = v; else delete limits()[name];
            editing = '';
            document.activeElement.blur();
            commitUiPrefs();
            renderLimits();
        };
        box.addEventListener('click', e => {
            const row = e.target.closest('[data-cat]');
            const s = e.target.closest('[data-save]');
            if (s) save(s.dataset.save);
            else if (row) {
                editing = editing === row.dataset.cat ? '' : row.dataset.cat;
                row.blur();
                renderLimits();
                const input = box.querySelector('.lv-edit input');
                if (input) input.focus();
            } else if (e.target.closest('[data-starter]')) {
                ['Еда', 'Транспорт', 'Развлечения', 'Дом', 'Здоровье'].forEach(n => addCustomCategory(n, { silent: true }));
                updateUI(true);
                renderLimits();
            }
        });
        box.addEventListener('keydown', e => { if (e.key === 'Enter' && editing && e.target.tagName === 'INPUT') save(editing); });
    }

    // ---------- «Отменить» после удаления ----------
    let undoTimer = 0;
    function undoBar(text, restore) {
        let bar = $('lv-undo');
        if (!bar) { bar = document.createElement('div'); bar.id = 'lv-undo'; bar.setAttribute('role', 'status'); document.body.appendChild(bar); }
        bar.innerHTML = `<span>${esc(text)}</span><button type="button">Отменить</button>`;
        bar.classList.add('is-on');
        clearTimeout(undoTimer);
        const hide = () => bar.classList.remove('is-on');
        bar.querySelector('button').onclick = () => { hide(); restore(); updateUI(true); refresh(); };
        undoTimer = setTimeout(hide, 8000);
    }
    const askDeleteTx = window.deleteTx, askDeleteSub = window.deleteSub;
    window.deleteTx = id => {
        if (!on()) return askDeleteTx(id);
        const i = transactions.findIndex(t => t.id === id);
        if (i < 0) return;
        const item = transactions[i];
        transactions = transactions.filter(t => t !== item);
        updateUI(true); refresh();
        undoBar('Запись удалена', () => { if (!transactions.some(t => t.id === item.id)) transactions.splice(i, 0, item); });
    };
    window.deleteSub = id => {
        if (!on()) return askDeleteSub(id);
        const i = subscriptions.findIndex(s => s.id === id);
        if (i < 0) return;
        const item = subscriptions[i];
        subscriptions = subscriptions.filter(s => s !== item);
        updateUI(true); refresh();
        undoBar(`Подписка «${item.name}» удалена`, () => { if (!subscriptions.some(s => s.id === item.id)) subscriptions.splice(i, 0, item); });
    };

    // переименованная категория сохраняет свой лимит
    const rename = window.catRenameEverywhere;
    window.catRenameEverywhere = (a, b) => {
        rename(a, b);
        if (a !== b && limits()[a]) { limits()[b] = limits()[a]; delete limits()[a]; }
    };

    function refresh() { renderLimits(); if (window.mmScreens) window.mmScreens(); }

    let was = false;
    function onTheme() {
        if (typeof renderMenus === 'function') renderMenus();
        if (!on() && document.documentElement.getAttribute('data-tab') === 'limits') showTab('transactions');
        refresh();
        if (on() || was) { renderStatistics(); renderTransactions(); renderSubscriptions(); }
        was = on();
    }
    window.addEventListener('w95-theme', () => setTimeout(onTheme, 0));
    window.addEventListener('DOMContentLoaded', () => {
        bindLimits();
        setTimeout(onTheme, 350);
        setInterval(refresh, 1000);
    });
})();
