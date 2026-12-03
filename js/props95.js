// --- 4.27.0: ТЕМА «WINDOWS 95: СВОЙСТВА» ---
// Тот же набор разделов, что в «Уровнях» (js/levels.js), но в виде окон Windows 95: объёмная круговая
// диаграмма на главном, карта лимитов квадратами, таблица в отчёте. Шрифт цифр — uiPrefs.pixelFont.
(function () {
    const COLORS = ['#8b2c8f', '#c0392b', '#1f8a5b', '#c98a00', '#2f7fc4', '#7a5b2e', '#c2477a', '#4a5a6a'];
    const money = v => fmtTenge(v);
    const esc = s => escapeHtml(String(s));
    const big = (v, cls = '') => `<div class="p95-big ${cls}" style="--len:${money(v).length}">${money(v)}</div>`;
    const row = (color, name, v) => `<div class="p95-row"><i style="background:${color}"></i><span>${name}</span><b>${money(v)}</b></div>`;

    // объёмная круговая диаграмма: parts = [[сумма, цвет верха, цвет боковины]]
    function pie(parts, label) {
        const sum = parts.reduce((s, p) => s + p[0], 0);
        const cx = 160, cy = 74, rx = 140, ry = 60, depth = 22;
        const pt = (a, dy = 0) => `${(cx + rx * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(cy + ry * Math.sin(a * Math.PI / 180) + dy).toFixed(1)}`;
        let a = 20, side = '', top = '';
        parts.filter(p => p[0] > 0).forEach(([v, color, dark]) => {
            const span = Math.min(359.99, v / sum * 360), b = a + span;
            [0, -360].forEach(k => {
                const lo = Math.max(a + k, 0), hi = Math.min(b + k, 180);
                if (hi > lo) side += `<path d="M${pt(lo)} A${rx} ${ry} 0 0 1 ${pt(hi)} L${pt(hi, depth)} A${rx} ${ry} 0 0 0 ${pt(lo, depth)} Z" fill="${dark}" stroke="#000"/>`;
            });
            top += span > 359.9 ? `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}" stroke="#000"/>`
                : `<path d="M${cx} ${cy} L${pt(a)} A${rx} ${ry} 0 ${span > 180 ? 1 : 0} 1 ${pt(b)} Z" fill="${color}" stroke="#000"/>`;
            a = b;
        });
        if (!top) top = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" stroke="#000"/>`;
        return `<svg class="p95-pie" role="img" aria-label="${esc(label)}" viewBox="0 0 320 160">${side}${top}</svg>`;
    }

    function hero({ date, monthName, spent, limit, over, spentMonth, subs, balance }) {
        const free = balance - subs;
        const total = spentMonth + subs + Math.max(0, free);
        const pct = v => total > 0 ? Math.round(v / total * 100) : 0;
        return `<div class="p95-win">
            <div class="p95-title"><span>Свойства: Мои деньги</span>
                <span><button type="button" class="lv-btn" data-lv="sync" aria-label="Синхронизировать"><span class="material-icons">sync</span></button>
                <button type="button" class="lv-btn" data-lv="settings" aria-label="Настройки"><span class="material-icons">settings</span></button></span></div>
            <div class="p95-body">
                <div class="p95-field p95-center"><div>${!limit ? 'Потрачено сегодня' : over ? 'Лимит превышен на' : 'Можно потратить сегодня'}</div>
                    ${big(limit ? Math.abs(limit - spent) : spent, over ? 'is-over' : '')}
                    ${limit ? `<small>потрачено ${money(spent)} из ${money(limit)}</small>` : '<button type="button" class="lv-btn" data-lv="limit">Задать дневной лимит</button>'}</div>
                <hr>
                ${row('#8b2c8f', `Потрачено за ${esc(monthName)}`, spentMonth)}
                ${row('#e0a019', 'Подписки впереди', subs)}
                ${row('#2f7fc4', free < 0 ? 'Не хватает' : 'Свободно', Math.abs(free))}
                <hr>
                <div class="p95-row"><i style="visibility:hidden"></i><span>Всего</span><b>${money(total)}</b></div>
                ${pie([[spentMonth, '#8b2c8f', '#4f1752'], [subs, '#e0a019', '#8a600a'], [Math.max(0, free), '#2f7fc4', '#1b4c78']],
                    `Потрачено ${pct(spentMonth)}%, подписки ${pct(subs)}%, свободно ${pct(Math.max(0, free))}%`)}
                <div class="p95-center">${esc(date)}</div>
            </div></div>`;
    }

    // карта лимитов: один квадрат = step тенге, всего не больше 150 квадратов
    function color(names, n) { return COLORS[names.indexOf(n) % COLORS.length]; }
    function map(names, spent, limits) {
        const total = names.reduce((s, n) => s + limits[n], 0);
        if (!total) return '';
        const step = [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1e6].find(s => total / s <= 150) || Math.ceil(total / 150);
        const count = Math.max(1, Math.ceil(total / step));
        const cells = [];
        names.forEach(n => {
            const v = Math.min(spent[n] || 0, limits[n]);
            const k = v > 0 ? Math.max(1, Math.round(v / step)) : 0;
            for (let i = 0; i < k && cells.length < count; i++) cells.push(color(names, n));
        });
        while (cells.length < count) cells.push('#ffffff');
        return `<div class="lv-card"><p class="lv-muted">Один квадрат = ${money(step)}. Белые ещё свободны.</p>
            <div class="p95-map" role="img" aria-label="Карта лимитов">${cells.map(c => `<i style="background:${c}"></i>`).join('')}</div></div>`;
    }
    const swatch = (names, n) => names.includes(n) ? `<i class="p95-sw" style="background:${color(names, n)}"></i>` : '';

    // таблица категорий и столбики по дням (не больше семи последних дней месяца)
    function report({ list, today }) {
        const month = today.slice(0, 7);
        const mine = list.filter(t => getTxDateStr(t.date).startsWith(month) && getTxDateStr(t.date) <= today);
        const by = {}, days = {};
        mine.forEach(t => {
            const c = String(t.category || '').split(CAT_SEP)[0] || 'Без категории';
            const d = Number(getTxDateStr(t.date).slice(8, 10));
            by[c] = (by[c] || 0) + (Number(t.amount) || 0);
            days[d] = (days[d] || 0) + (Number(t.amount) || 0);
        });
        const sum = Object.values(by).reduce((s, v) => s + v, 0);
        if (!sum) return '';
        const num = v => Number(v).toLocaleString('ru-RU', { maximumFractionDigits: 0 });
        const rows = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 8)
            .map(([n, v]) => `<tr><td>${esc(n)}</td><td>${num(v)}</td><td>${Math.round(v / sum * 100)}%</td></tr>`).join('');
        const last = Number(today.slice(8, 10));
        const shown = [];
        for (let d = Math.max(1, last - 6); d <= last; d++) shown.push([d, days[d] || 0]);
        const max = Math.max(1, ...shown.map(x => x[1]));
        return `<div class="lv-card"><table class="p95-table"><thead><tr><th>Категория</th><th>Сумма, ₸</th><th>Доля</th></tr></thead>
            <tbody>${rows}<tr><td><b>Итого</b></td><td><b>${num(sum)}</b></td><td><b>100%</b></td></tr></tbody></table></div>
            <div class="lv-card"><b>По дням, ₸</b><div class="p95-days">${shown.map(([d, v]) =>
                `<div class="${d === last ? 'today' : ''}"><small>${v ? num(v) : ''}</small><i style="height:${(v / max * 100).toFixed(1)}px"></i><span>${d}</span></div>`).join('')}</div></div>`;
    }

    window.mmProps = { hero, map, swatch, report };

    // ---------- выбор шрифта цифр (Настройки → «Темы оформления») ----------
    const FONTS = [['tiny5', 'Tiny5'], ['ps2p', 'Press Start 2P']];
    function renderFontChoice() {
        const cur = uiPrefs.pixelFont === 'ps2p' ? 'ps2p' : 'tiny5';
        document.documentElement.setAttribute('data-pixel-font', cur);
        const box = document.getElementById('pixel-font-settings');
        if (!box) return;
        box.closest('section').hidden = !isProps();
        box.querySelectorAll('[data-pf]').forEach(b => {
            const on = b.dataset.pf === cur;
            b.classList.toggle('is-on', on);
            b.setAttribute('aria-pressed', String(on));
        });
    }
    window.addEventListener('w95-theme', () => setTimeout(renderFontChoice, 0));
    window.addEventListener('DOMContentLoaded', () => {
        const box = document.getElementById('pixel-font-settings');
        box.innerHTML = FONTS.map(([id, name]) => `<button type="button" data-pf="${id}"><span>${name}</span><b class="pf-${id}">1 700 ₸</b></button>`).join('');
        box.addEventListener('click', e => {
            const b = e.target.closest('[data-pf]');
            if (!b) return;
            uiPrefs.pixelFont = b.dataset.pf;
            commitUiPrefs();
            renderFontChoice();
        });
        setTimeout(renderFontChoice, 360);
        setInterval(renderFontChoice, 1000); // настройка могла прийти из аккаунта
    });
})();
