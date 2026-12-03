// --- 4.25.0: ТЕМЫ «НОВЫЙ ВИД» ---
// Своя шапка главного экрана и список подписок вперёд. Работает только при темах из папки «Новый вид»;
// при остальных темах всё добавленное скрыто и страницы не меняются.
(function () {
    const root = document.documentElement;
    const $ = id => document.getElementById(id);
    const variant = () => root.getAttribute('data-w95-variant');
    const money = v => fmtTenge(v);
    const sum = day => transactions
        .filter(t => t.type === 'expense' && !t.isSystem && getTxDateStr(t.date) === day)
        .reduce((s, t) => s + (Number(t.amount) || 0), 0);

    function heroHtml() {
        const spent = sum(almatyIsoNow().slice(0, 10));
        const limit = manualLimit > 0 ? manualLimit : 0;
        const over = limit && spent > limit;
        const title = !limit ? 'Потрачено сегодня' : over ? 'Лимит превышен на' : 'Можно потратить сегодня';
        const big = money(!limit ? spent : Math.abs(limit - spent));
        const under = limit ? `<span>Потрачено ${money(spent)}</span><span>Лимит ${money(limit)}</span>`
            : '<span>Дневной лимит не задан</span><button type="button" class="nt-link btn-secondary" data-nt="limit">Задать лимит</button>';
        const sync = '<button type="button" class="nt-link btn-secondary" data-nt="sync">Синхронизировать</button>';
        const v = variant();
        if (v === 'receipt') {
            const date = new Date(almatyIsoNow().slice(0, 10) + 'T12:00:00').toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
            return `<p><b>MY MONEY</b></p><p>${date}</p><p>${title}</p><p class="nt-big">${big}</p>
                <p>${limit ? `потрачено ${money(spent)} из ${money(limit)}` : 'дневной лимит не задан'}</p>
                <div class="nt-row" style="justify-content:center">${limit ? '' : '<button type="button" class="nt-link" data-nt="limit">Задать лимит</button>'}${sync}</div>`;
        }
        const head = `<div class="nt-row"><p>${title}</p>${sync}</div><p class="nt-big">${big}</p>`;
        if (v === 'week') {
            const days = [];
            for (let i = 6; i >= 0; i--) {
                const day = almatyIsoNow(-i).slice(0, 10);
                days.push({ day, v: sum(day), name: new Date(day + 'T12:00:00').toLocaleDateString('ru-RU', { weekday: 'short' }), today: i === 0 });
            }
            const max = Math.max(limit, ...days.map(d => d.v), 1);
            const worst = days.filter(d => limit && d.v > limit).sort((a, b) => b.v - a.v)[0];
            const cols = days.map(d => `<div class="nt-col${d.today ? ' today' : ''}${limit && d.v > limit ? ' over' : ''}" role="img" aria-label="${d.name}: ${money(d.v)}" title="${money(d.v)}">
                <div class="nt-bar"><i style="height:${(d.v / max * 100).toFixed(1)}%"></i></div><span>${d.name}</span></div>`).join('');
            return `<div class="nt-top">${head}<div class="nt-row">${under}</div></div>
                <div class="nt-card"><b>Расходы за 7 дней</b><div class="nt-week">${cols}</div>
                ${worst ? `<p style="color:var(--w95-expense);font-size:13px;margin-top:8px">${worst.name}: выше лимита на ${money(worst.v - limit)}</p>` : ''}</div>`;
        }
        const filled = limit ? Math.min(20, Math.round(spent / limit * 20)) : 0;
        const blocks = limit ? `<div class="nt-blocks" aria-hidden="true">${Array.from({ length: 20 }, (_, i) => `<i class="${i < filled ? 'on' : ''}"></i>`).join('')}</div>` : '';
        return `${head}${blocks}<div class="nt-row">${under}</div>`;
    }

    let lastHero = '';
    function renderHero() {
        const tab = $('transactions');
        if (!tab) return;
        let box = $('nt-hero');
        if (!newLook() || isLevels()) { if (box) box.remove(); lastHero = ''; return; }
        if (!box) {
            box = document.createElement('div');
            box.id = 'nt-hero';
            const wrap = tab.querySelector('.tx-container');
            tab.insertBefore(box, wrap);
            box.addEventListener('click', e => {
                const b = e.target.closest('[data-nt]');
                if (!b) return;
                if (b.dataset.nt === 'sync') syncNowButton();
                else openSettingsCard(limitCardId());
            });
            lastHero = '';
        }
        const html = heroHtml();
        box.classList.toggle('nt-over', manualLimit > 0 && sum(almatyIsoNow().slice(0, 10)) > manualLimit);
        if (html !== lastHero) { box.innerHTML = html; lastHero = html; }
    }

    function limitCardId() {
        const input = $('manual-limit') || document.querySelector('#settings input[id*="limit"]');
        const card = input && input.closest('.card');
        return card && card.id ? card.id : 'limit-card';
    }

    // Подписки: сначала список и сумма за месяц, форма открывается кнопкой (вкладки страницы — js/pages.js)
    function renderSubsHead() {
        const tab = $('subscriptions');
        if (!tab) return;
        let box = $('nt-subs');
        if (!newLook()) { if (box) box.remove(); return; }
        const list = $('subs-list');
        const card = list && list.closest('.card');
        if (!card) return;
        if (!box) {
            box = document.createElement('div');
            box.id = 'nt-subs';
            card.insertBefore(box, list);
        }
        const total = subscriptions.reduce((s, x) => s + (Number(x.amount) || 0), 0);
        const html = isLevels()
            ? `<div class="lv-card" style="margin:0"><span class="lv-muted">Впереди в этом месяце</span><div class="lv-num">${money(window.mmUpcomingSubs().reduce((s, x) => s + (Number(x.amount) || 0), 0))}</div></div>`
            : `<div class="nt-row"><span>В месяц уходит</span><b>${money(total)}</b></div>`;
        if (box.innerHTML !== html) box.innerHTML = html;
    }

    // Открыть вкладку «Активные подписки» при заходе в раздел
    function showSubsList() {
        if (!newLook()) return;
        const list = $('subs-list');
        const card = list && list.closest('.card');
        if (!card || !card.id) return;
        const chip = document.querySelector(`#subscriptions .pg-chip[data-card="${card.id}"]`);
        if (chip && chip.getAttribute('aria-selected') !== 'true') chip.click();
    }

    function syncPlus() {
        const plus = $('exp-nav-add');
        const nav = $('exp-nav');
        root.classList.toggle('nt-hasplus', !!(plus && nav && getComputedStyle(nav).display !== 'none'));
    }

    function refresh() { syncPlus(); renderHero(); renderSubsHead(); }

    let was = false;
    function onTheme() {
        refresh();
        // суммы и названия дней в списках зависят от темы
        if (newLook() || was) { renderTransactions(); renderSubscriptions(); }
        was = newLook();
    }

    window.addEventListener('w95-theme', () => setTimeout(onTheme, 0));
    window.addEventListener('resize', syncPlus);
    window.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => { onTheme(); showSubsList(); }, 400);
        setInterval(refresh, 1000);
        new MutationObserver(() => {
            if (root.getAttribute('data-tab') === 'subscriptions') setTimeout(showSubsList, 150);
            setTimeout(refresh, 0);
        }).observe(root, { attributes: true, attributeFilter: ['data-tab'] });
    });
})();
