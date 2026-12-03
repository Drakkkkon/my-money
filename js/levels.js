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

    // ---------- главный экран ----------
    function renderHero() {
        const tab = $('transactions');
        let box = $('lv-hero');
        if (!on()) { if (box) box.remove(); return; }
        if (!box) {
            box = document.createElement('div');
            box.id = 'lv-hero';
            tab.insertBefore(box, tab.querySelector('.tx-container'));
            box.addEventListener('click', e => {
                const b = e.target.closest('[data-lv]');
                if (!b) return;
                if (b.dataset.lv === 'sync') syncNowButton();
                else if (b.dataset.lv === 'settings') openMenuItem('settings', null);
                else { const i = $('manual-limit'); openSettingsCard(i.closest('.card').id); }
            });
        }
        const spent = total(spentTx().filter(t => getTxDateStr(t.date) === today()));
        const limit = manualLimit > 0 ? manualLimit : 0;
        const over = limit > 0 && spent > limit;
        const left = limit ? Math.max(0, (limit - spent) / limit) : 0;
        const [y, m] = ymd();
        const subs = total(upcoming());
        const balance = transactions.reduce((s, t) => s + (t.type === 'income' ? 1 : -1) * (Number(t.amount) || 0), 0);
        const date = new Date(today() + 'T12:00:00').toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
        const end = new Date(y, m - 1, daysIn(y, m)).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
        if (isProps()) {
            const monthName = new Date(y, m - 1, 1).toLocaleDateString('ru-RU', { month: 'long' });
            const spentMonth = total(spentTx().filter(t => getTxDateStr(t.date).startsWith(today().slice(0, 7))));
            put(box, window.mmProps.hero({ date, monthName, spent, limit, over, spentMonth, subs, balance }));
            return;
        }
        put(box, `
            <div class="lv-top"><div><h2 class="lv-num">Мои деньги</h2><small>${esc(date)}</small></div>
                <div style="display:flex;gap:8px">
                    <button type="button" class="lv-btn" data-lv="sync" aria-label="Синхронизировать"><span class="material-icons">sync</span></button>
                    <button type="button" class="lv-btn" data-lv="settings" aria-label="Настройки"><span class="material-icons">settings</span></button>
                </div></div>
            <div class="lv-tank${over ? ' is-over' : ''}"><i style="height:${over ? 100 : (left * 100).toFixed(1)}%"></i><div>
                <div>${!limit ? 'Потрачено сегодня' : over ? 'Лимит превышен на' : 'Можно потратить сегодня'}</div>
                <div class="lv-big">${money(limit ? Math.abs(limit - spent) : spent)}</div>
                <div class="lv-split">${limit ? `<span>Потрачено ${money(spent)}</span><span>Лимит ${money(limit)}</span>`
                    : '<button type="button" class="lv-btn" data-lv="limit">Задать дневной лимит</button>'}</div>
            </div></div>
            <div class="lv-card" style="margin:0"><span class="lv-muted">Свободно до ${esc(end)}</span>
                <div class="lv-num">${money(balance - subs)}</div>
                <span class="lv-muted">${subs ? `остаток минус подписки впереди: ${money(subs)}` : 'остаток по всем записям, платежей по подпискам впереди нет'}</span></div>`);
    }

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
                    <div class="lv-split"><b>${p95 ? p95.swatch(withLimit, n) : ''}${esc(n)}</b><span>${money(v)}${lim ? ' из ' + money(lim) : ''}</span></div>
                    ${lim ? `<div class="lv-bar"><i style="width:${Math.min(100, pct * 100).toFixed(1)}%"></i><b style="left:${(pace * 100).toFixed(1)}%"></b></div>` : ''}
                    <div class="lv-note">${note}</div>
                </button>
                ${editing === n ? `<div class="lv-edit"><input type="number" inputmode="numeric" min="0" aria-label="Лимит на месяц" placeholder="Лимит на месяц, ₸" value="${lim || ''}"><button type="button" class="lv-btn" data-save="${esc(n)}">Сохранить</button></div>` : ''}
            </div>`;
        }).join('');
        put(box, `
            <div class="lv-top" style="margin-bottom:12px"><div><h2 class="lv-num">Лимиты</h2><small>${d}-й день из ${daysIn(y, m)}</small></div></div>
            ${sumLimit ? `<div class="lv-card"><div class="lv-num">${money(Math.abs(rest))}</div><span class="lv-muted">${rest >= 0 ? 'осталось' : 'перерасход'} при лимитах ${money(sumLimit)}. Чёрная черта: сегодняшний день</span></div>` : ''}
            ${p95 ? p95.map(withLimit, spent, limits()) : ''}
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

    // ---------- отчёт: этот месяц против прошлого ----------
    function renderMonth() {
        const tab = $('statistics');
        let box = $('lv-month');
        if (!on()) { if (box) box.remove(); return; }
        if (!box) { box = document.createElement('div'); box.id = 'lv-month'; tab.prepend(box); }
        const [y, m, d] = ymd();
        const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1;
        const pd = Math.min(d, daysIn(py, pm));
        const pad = n => String(n).padStart(2, '0');
        const range = (from, to) => total(spentTx().filter(t => { const s = getTxDateStr(t.date); return s >= from && s <= to; }));
        const cur = range(today().slice(0, 8) + '01', today());
        const prev = range(`${py}-${pad(pm)}-01`, `${py}-${pad(pm)}-${pad(pd)}`);
        const diff = prev ? Math.round((cur - prev) / prev * 100) : 0;
        const prevName = new Date(py, pm - 1, 1).toLocaleDateString('ru-RU', { month: 'long' });
        const note = !prev ? `За те же дни (${prevName}) записей нет — сравнить не с чем`
            : diff === 0 ? `Столько же, сколько за те же дни (${prevName}): ${money(prev)}`
            : `На ${Math.abs(diff)}% ${diff > 0 ? 'больше' : 'меньше'}, чем за те же дни (${prevName}): ${money(prev)}`;
        put(box, `<div class="lv-card${diff > 0 ? ' lv-warn' : ''}"><span class="lv-muted">Расходы с начала месяца</span>
            <div class="lv-num">${money(cur)}</div><div class="lv-note">${esc(note)}</div></div>${isProps() ? window.mmProps.report({ list: spentTx(), today: today() }) : ''}`);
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

    function refresh() { renderHero(); renderLimits(); renderMonth(); }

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
