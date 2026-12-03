// --- 4.28.0: ЭКРАНЫ ДВУХ ТЕМ КАК В МАКЕТЕ ---
// «Уровни» и «Windows 95: свойства»: свои экраны «Сегодня», «Отчёт», «Подписки» и рамка для «Лимитов».
// Прежнее содержимое разделов не удалено: открывается кнопками «Вся история», «Подробная статистика», «Добавить».
(function () {
    const root = document.documentElement;
    const $ = id => document.getElementById(id);
    const money = v => fmtTenge(v);
    const num = v => Number(v).toLocaleString('ru-RU', { maximumFractionDigits: 0 });
    const esc = s => escapeHtml(String(s));
    const TABS = [['transactions', 'Сегодня'], ['limits', 'Лимиты'], ['statistics', 'Отчёт'], ['subscriptions', 'Подписки']];
    const today = () => almatyIsoNow().slice(0, 10);
    const spentTx = () => transactions.filter(t => t.type === 'expense' && !t.isSystem);
    const total = list => list.reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const ruDate = (iso, o) => new Date(iso + 'T12:00:00').toLocaleDateString('ru-RU', o);
    const daysIn = (y, m) => new Date(y, m, 0).getDate();
    const put = (box, html) => { if (box && box._html !== html) { box.innerHTML = html; box._html = html; } };
    const btn = (act, text, extra = '') => `<button type="button" class="sc-btn ${extra}" data-sc="${act}">${text}</button>`;
    const icon = (act, name, label) => `<button type="button" class="sc-btn sc-icon" data-sc="${act}" aria-label="${label}"><span class="material-icons">${name}</span></button>`;
    let selectedSub = '';

    function info() {
        const day = today(), [y, m, d] = day.split('-').map(Number);
        const month = day.slice(0, 7);
        const spent = total(spentTx().filter(t => getTxDateStr(t.date) === day));
        const limit = manualLimit > 0 ? manualLimit : 0;
        const subs = total(window.mmUpcomingSubs());
        const balance = transactions.reduce((s, t) => s + (t.type === 'income' ? 1 : -1) * (Number(t.amount) || 0), 0);
        return { day, y, m, d, month, spent, limit, over: limit > 0 && spent > limit, subs, balance,
            monthName: ruDate(day, { month: 'long' }),
            spentMonth: total(spentTx().filter(t => getTxDateStr(t.date).startsWith(month) && getTxDateStr(t.date) <= day)),
            end: ruDate(`${month}-${daysIn(y, m)}`, { day: 'numeric', month: 'long' }),
            dateLong: ruDate(day, { weekday: 'long', day: 'numeric', month: 'long' }),
            range: `1–${ruDate(day, { day: 'numeric', month: 'long' })}` };
    }

    // ---------- рамка раздела ----------
    function skeleton(id) {
        const tab = $(id);
        let sc = $('sc-' + id);
        if (sc) return sc;
        sc = document.createElement('div');
        sc.id = 'sc-' + id;
        sc.className = 'sc';
        sc.innerHTML = '<div class="sc-back"></div><div class="sc-head"></div><div class="sc-body"></div><div class="sc-foot"></div>';
        tab.prepend(sc);
        if (id === 'limits') sc.querySelector('.sc-body').appendChild(tab.querySelector('.lv-wrap'));
        sc.addEventListener('click', onClick);
        return sc;
    }
    // заголовок: в «Уровнях» крупный текст, в Windows 95 — строка окна и вкладки
    function head(id, title, sub, right, big) {
        if (!isProps()) {
            if (id === 'limits') return '';
            return `<div class="sc-top"><div><h2>${title}</h2><small>${sub}</small></div><div class="sc-tools">${right}</div></div>${big ? `<div class="sc-total">${big}</div>` : ''}`;
        }
        return `<div class="p95-title"><span>${title}</span><span>${right || icon('tab:transactions', 'close', 'Закрыть')}</span></div>
            <div class="p95-tabs" role="tablist">${TABS.map(([t, name]) => `<button type="button" role="tab" data-sc="tab:${t}" aria-selected="${t === id}">${name}</button>`).join('')}</div>`;
    }

    // «бак» дневного лимита: белая копия текста обрезана по высоте заливки
    function tank(over, part, inner) {
        const h = (part * 100).toFixed(1);
        const white = over ? '' : `<div class="sc-layer is-white" aria-hidden="true" style="clip-path:inset(${(100 - h).toFixed(1)}% 0 0 0)">${inner}</div>`;
        return `<div class="lv-tank${over ? ' is-over' : ''}"><i style="height:${h}%"></i><div class="sc-layer">${inner}</div>${white}</div>`;
    }

    // ---------- «Сегодня» ----------
    function todayScreen(i) {
        const tools = icon('sync', 'sync', 'Синхронизировать') + icon('settings', 'settings', 'Настройки');
        const big = money(i.limit ? Math.abs(i.limit - i.spent) : i.spent);
        const title = !i.limit ? 'Потрачено сегодня' : i.over ? 'Лимит превышен на' : 'Можно потратить сегодня';
        if (isProps()) {
            const free = i.balance - i.subs;
            const all = i.spentMonth + i.subs + Math.max(0, free);
            const row = (c, name, v) => `<div class="p95-row"><i style="background:${c}"></i><span>${name}</span><b>${money(v)}</b></div>`;
            return [head('transactions', 'Свойства: Мои деньги', '', tools), `
                <div class="p95-field p95-center"><div>${title}</div>
                    <div class="p95-big${i.over ? ' is-over' : ''}" style="--len:${big.length}">${big}</div>
                    ${i.limit ? `<small>потрачено ${money(i.spent)} из ${money(i.limit)}</small>` : btn('limit', 'Задать дневной лимит')}</div>
                <hr>${row('#8b2c8f', `Потрачено за ${i.monthName}`, i.spentMonth)}${row('#e0a019', 'Подписки впереди', i.subs)}${row('#2f7fc4', free < 0 ? 'Не хватает' : 'Свободно', Math.abs(free))}<hr>
                <div class="p95-row"><i style="visibility:hidden"></i><span>Всего</span><b>${money(all)}</b></div>
                ${window.mmProps.pie([[i.spentMonth, '#8b2c8f', '#4f1752'], [i.subs, '#e0a019', '#8a600a'], [Math.max(0, free), '#2f7fc4', '#1b4c78']])}
                <div class="p95-center">${i.monthName[0].toUpperCase() + i.monthName.slice(1)} (${i.d} из ${daysIn(i.y, i.m)})</div>
                ${btn('full', 'Вся история и поиск…', 'sc-wide')}`];
        }
        const left = i.limit ? Math.max(0, (i.limit - i.spent) / i.limit) : 0;
        const phrase = !i.limit ? 'Дневной лимит не задан' : i.over ? 'Сегодня уже сверх лимита' : left > .66 ? 'Почти весь дневной лимит впереди' : left > .4 ? 'Осталась примерно половина лимита' : left > .2 ? 'Осталась треть дневного лимита' : 'Дневной лимит почти потрачен';
        const list = transactions.filter(t => !t.isSystem && getTxDateStr(t.date) === i.day).sort((a, b) => String(b.date).localeCompare(String(a.date)));
        const rows = list.map(t => `<button type="button" class="sc-row" data-sc="edit:${esc(t.id)}">
            <span><b>${esc(t.category || 'Без категории')}</b><small>${esc([t.comment, String(t.date).slice(11, 16)].filter(Boolean).join(' · '))}</small></span>
            <em class="${t.type === 'income' ? 'is-income' : ''}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</em></button>`).join('');
        return [head('transactions', 'Мои деньги', esc(i.dateLong), tools), `
            ${tank(i.over, i.over ? 1 : left, `<div><div>${title}</div><div class="lv-big">${big}</div><div class="sc-phrase">${phrase}</div></div>
                <div class="sc-tank-foot">${i.limit ? `<span>Потрачено ${money(i.spent)}</span><span>Лимит ${money(i.limit)}</span>` : btn('limit', 'Задать дневной лимит')}</div>`)}
            <div class="sc-card sc-free"><div><small>Свободно до ${esc(i.end)}</small><b>${money(i.balance - i.subs)}</b></div>
                <small>${i.subs ? `уже вычтены<br>подписки ${money(i.subs)}` : 'подписок впереди<br>нет'}</small></div>
            <div class="sc-card sc-list"><p>Сегодня</p>${rows || '<p>Записей пока нет. Нажмите «+».</p>'}</div>
            ${btn('full', 'Вся история и поиск', 'sc-dashed')}`];
    }

    // ---------- «Отчёт» ----------
    function reportScreen(i) {
        const py = i.m === 1 ? i.y - 1 : i.y, pm = i.m === 1 ? 12 : i.m - 1;
        const pad = n => String(n).padStart(2, '0');
        const from = `${py}-${pad(pm)}-01`, to = `${py}-${pad(pm)}-${pad(Math.min(i.d, daysIn(py, pm)))}`;
        const prev = total(spentTx().filter(t => { const s = getTxDateStr(t.date); return s >= from && s <= to; }));
        const diff = prev ? Math.round((i.spentMonth - prev) / prev * 100) : 0;
        const prevName = ruDate(from, { month: 'long' });
        const note = !prev ? `За те же дни (${prevName}) записей нет` : diff === 0 ? `Столько же, сколько за те же дни (${prevName})`
            : `На ${Math.abs(diff)}% ${diff > 0 ? 'больше' : 'меньше'}, чем за те же дни (${prevName}): ${money(prev)}`;
        const by = {}, days = {};
        spentTx().filter(t => getTxDateStr(t.date).startsWith(i.month) && getTxDateStr(t.date) <= i.day).forEach(t => {
            const c = String(t.category || '').split(CAT_SEP)[0] || 'Без категории';
            const dd = Number(getTxDateStr(t.date).slice(8, 10));
            by[c] = (by[c] || 0) + (Number(t.amount) || 0);
            days[dd] = (days[dd] || 0) + (Number(t.amount) || 0);
        });
        const cats = Object.entries(by).sort((a, b) => b[1] - a[1]);
        const shown = [];
        for (let dd = Math.max(1, i.d - 6); dd <= i.d; dd++) shown.push([dd, days[dd] || 0]);
        const max = Math.max(1, ...shown.map(x => x[1]));
        const share = v => i.spentMonth ? Math.round(v / i.spentMonth * 100) : 0;
        const bars = h => shown.map(([dd, v]) => `<div class="${dd === i.d ? 'today' : ''}"><small>${isProps() && v ? num(v) : ''}</small><i style="height:${(v / max * h).toFixed(1)}px" title="${money(v)}"></i><span>${ruDate(`${i.month}-${pad(dd)}`, { weekday: 'short' })}, ${dd}</span></div>`).join('');
        const exp = `<div class="sc-pair">${btn('xlsx', isProps() ? 'В Excel' : 'Excel')}${btn('pdf', isProps() ? 'В PDF' : 'PDF')}</div>`;
        if (isProps()) {
            return [head('statistics', `Отчёт · ${i.range}`, '', ''), `
                <table class="p95-table"><thead><tr><th>Категория</th><th>Сумма, ₸</th><th>Доля</th></tr></thead><tbody>
                    ${cats.slice(0, 8).map(([n, v]) => `<tr><td>${esc(n)}</td><td>${num(v)}</td><td>${share(v)}%</td></tr>`).join('')}
                    <tr><td><b>Итого</b></td><td><b>${num(i.spentMonth)}</b></td><td><b>${i.spentMonth ? 100 : 0}%</b></td></tr></tbody></table>
                <div class="p95-field p95-chart"><b>По дням, ₸</b><div class="sc-bars">${bars(110)}</div></div>
                <div class="sc-note${diff > 0 ? ' is-warn' : ''}">${note}</div>
                ${exp}${btn('full', 'Подробная статистика…', 'sc-wide')}`];
        }
        return [head('statistics', 'Отчёт', i.range, ''), `
            <div class="sc-card sc-pad"><div class="sc-total">${money(i.spentMonth)}</div><div class="sc-note${diff > 0 ? ' is-warn' : ''}">${note}</div><div class="sc-bars">${bars(110)}</div></div>
            <div class="sc-card sc-list"><p>Куда ушло</p>${cats.map(([n, v]) => `<div class="sc-row"><span><b>${esc(n)}</b><small>${share(v)}%</small></span><em>${money(v)}</em></div>`).join('') || '<p>В этом месяце расходов нет.</p>'}</div>
            ${exp}${btn('full', 'Подробная статистика', 'sc-dashed')}`];
    }

    // ---------- «Подписки» ----------
    function subsScreen(i) {
        const next = s => {
            const d = Math.min(Number(s.day) || 1, daysIn(i.y, i.m));
            if (d >= i.d) return { y: i.y, m: i.m, d, left: d - i.d };
            const m = i.m === 12 ? 1 : i.m + 1, y = i.m === 12 ? i.y + 1 : i.y;
            const nd = Math.min(Number(s.day) || 1, daysIn(y, m));
            return { y, m, d: nd, left: daysIn(i.y, i.m) - i.d + nd };
        };
        const list = subscriptions.map(s => ({ s, n: next(s) })).sort((a, b) => a.n.left - b.n.left);
        if (!list.some(x => x.s.id === selectedSub)) selectedSub = list.length ? list[0].s.id : '';
        const when = (n, o) => new Date(n.y, n.m - 1, n.d).toLocaleDateString('ru-RU', o);
        if (isProps()) {
            return [head('subscriptions', 'Подписки', '', ''), `
                <div class="p95-field p95-folder"><div class="p95-cols"><span>Название</span><span>Когда</span><span>Сумма</span></div>
                    ${list.map(({ s, n }) => `<button type="button" data-sc="pick:${esc(s.id)}" aria-pressed="${s.id === selectedSub}"><span>${esc(s.name)}</span><span>${when(n, { day: 'numeric', month: 'short' }).replace('.', '')}</span><b>${money(s.amount)}</b></button>`).join('') || '<p>Подписок нет</p>'}</div>
                <div class="sc-pair">${btn('pay', 'Списать')}${btn('remind', 'Напомнить')}${btn('del', 'Удалить')}</div>
                ${btn('add', 'Добавить подписку…', 'sc-wide')}
                <div class="p95-status"><span>Объектов: ${list.length}</span><span>Впереди: ${money(i.subs)}</span></div>`];
        }
        const rows = list.map(({ s, n }) => `<div class="sc-card sc-sub">
            <button type="button" class="sc-sub-name" data-sc="pick:${esc(s.id)}" aria-expanded="${s.id === selectedSub}"><b>${esc(s.name)}</b><small>${when(n, { day: 'numeric', month: 'long' })} · ${n.left === 0 ? 'сегодня' : 'через ' + n.left + ' дн.'}</small></button>
            <em>${money(s.amount)}</em>${btn('pay:' + esc(s.id), 'Списать', 'sc-soft')}
            ${s.id === selectedSub ? `<div class="sc-pair">${btn('remind', 'Напоминания')}${btn('del', 'Удалить')}</div>` : ''}</div>`).join('');
        return [head('subscriptions', 'Подписки', `Впереди в ${ruDate(i.day, { month: 'long' }) === 'август' || i.m === 3 ? i.monthName + 'е' : i.monthName.replace(/[ьй]$/, '') + 'е'}`, '', money(i.subs)),
            `${rows || '<div class="sc-card sc-pad">Подписок пока нет.</div>'}${btn('add', 'Добавить подписку', 'sc-dashed')}`];
    }

    // ---------- действия ----------
    function setFull(id, on) {
        const tab = $(id);
        tab.classList.toggle('sc-full', on);
        put(tab.querySelector('.sc-back'), on ? btn('back', '← Назад', 'sc-wide') : '');
        window.scrollTo(0, 0);
        if (on && id === 'statistics') renderStatistics();
    }
    function onClick(e) {
        const el = e.target.closest('[data-sc]');
        if (!el) return;
        const [act, arg] = el.dataset.sc.split(/:(.*)/s);
        const id = e.currentTarget.id.slice(3);
        if (act === 'tab') showTab(arg);
        else if (act === 'sync') syncNowButton();
        else if (act === 'settings') openMenuItem('settings', null);
        else if (act === 'limit') openSettingsCard($('manual-limit').closest('.card').id);
        else if (act === 'edit') editTx(arg);
        else if (act === 'full') setFull(id, true);
        else if (act === 'back') setFull(id, false);
        else if (act === 'new') window.mmOpenEntry('expense');
        else if (act === 'unhide') document.querySelectorAll('#transactions .card.is-private .foot-hide').forEach(b => toggleCardHidden(b));
        else if (act === 'xlsx') exportExcel();
        else if (act === 'pdf') exportPdf();
        else if (act === 'pick') selectedSub = isProps() || selectedSub !== arg ? arg : '';
        else if (act === 'pay') { if (arg || selectedSub) paySub(arg || selectedSub); }
        else if (act === 'remind') { if (selectedSub) openSubReminders(selectedSub); }
        else if (act === 'del') { if (selectedSub) window.deleteSub(selectedSub); }
        else if (act === 'add') {
            setFull(id, true);
            const card = $('sub-name').closest('.card');
            const chip = card && document.querySelector(`#subscriptions .pg-chip[data-card="${card.id}"]`);
            if (chip) chip.click();
        }
        refresh();
    }

    // ---------- подсказка в окне записи ----------
    function entryExtras() {
        const box = $('entry');
        let hint = $('sc-hint');
        if (!hint) {
            hint = document.createElement('p');
            hint.id = 'sc-hint';
            box.querySelector('.entry-amount').after(hint);
            const cancel = document.createElement('button');
            cancel.type = 'button'; cancel.id = 'sc-cancel'; cancel.textContent = 'Отмена';
            cancel.addEventListener('click', () => window.mmCloseEntry());
            box.querySelector('.entry-foot').appendChild(cancel);
            $('amount').addEventListener('input', entryExtras);
        }
        const i = info();
        const v = parseFloat($('amount').value) || 0;
        let text = '';
        if (box.dataset.type !== 'income' && !$('edit-id').value && i.limit && $('tx-currency').value === 'KZT') {
            const left = i.limit - i.spent - v;
            text = left >= 0 ? `После записи на сегодня останется ${money(left)}` : `Дневной лимит будет превышен на ${money(-left)}`;
        }
        if (hint.textContent !== text) hint.textContent = text;
    }

    function refresh() {
        const on = isLevels();
        root.classList.toggle('sc-on', on);
        root.classList.toggle('sc-props', isProps());
        if (!on) return;
        const i = info();
        let [h1, b1] = todayScreen(i);
        // «Скрыть» в истории прячет суммы и на главном экране
        if ($('transactions').classList.contains('is-private')) b1 = `<div class="${isProps() ? 'p95-field p95-center' : 'sc-card sc-pad'}">Суммы скрыты</div>${btn('unhide', 'Показать', 'sc-wide')}`;
        const [h3, b3] = reportScreen(i);
        const [h4, b4] = subsScreen(i);
        // в «Уровнях» на телефоне «+» есть в нижней панели; на компьютере нужна своя кнопка
        const foot = btn('new', isProps() ? '+ Новая запись…' : '+ Новая запись', 'sc-new');
        [['transactions', h1, b1], ['limits', head('limits', `Карта лимитов · ${i.monthName}`, '', ''), null], ['statistics', h3, b3], ['subscriptions', h4, b4]].forEach(([id, h, b]) => {
            const sc = skeleton(id);
            put(sc.querySelector('.sc-head'), h);
            if (b !== null) put(sc.querySelector('.sc-body'), b);
            put(sc.querySelector('.sc-foot'), foot);
        });
        entryExtras();
    }
    window.mmScreens = refresh;

    window.addEventListener('w95-theme', () => setTimeout(refresh, 0));
    window.addEventListener('DOMContentLoaded', () => {
        const orig = window.showTab;
        window.showTab = function (id) {
            TABS.forEach(([t]) => { if ($('sc-' + t) && $(t).classList.contains('sc-full')) setFull(t, false); });
            return orig.apply(this, arguments);
        };
        setTimeout(refresh, 380);
        setInterval(refresh, 1000);
    });
})();
