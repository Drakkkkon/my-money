// --- 4.27.0: ТЕМА «WINDOWS 95: СВОЙСТВА» ---
// Тот же набор разделов, что в «Уровнях» (js/levels.js), но в виде окон Windows 95: объёмная круговая
// диаграмма на главном, карта лимитов квадратами, таблица в отчёте. Шрифт цифр — uiPrefs.pixelFont.
(function () {
    const COLORS = ['#8b2c8f', '#c0392b', '#1f8a5b', '#c98a00', '#2f7fc4', '#7a5b2e', '#c2477a', '#4a5a6a'];
    const money = v => fmtTenge(v);
    const esc = s => escapeHtml(String(s));

    // объёмная круговая диаграмма: parts = [[сумма, цвет верха, цвет боковины]]
    function pie(parts) {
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
        return `<svg class="p95-pie" aria-hidden="true" viewBox="0 0 320 160">${side}${top}</svg>`;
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
        return `<div><p>Один квадрат = ${money(step)}. Белые ещё свободны.</p>
            <div class="p95-map" role="img" aria-label="Карта лимитов">${cells.map(c => `<i style="background:${c}"></i>`).join('')}</div></div>`;
    }
    const swatch = (names, n) => names.includes(n) ? `<i class="p95-sw" style="background:${color(names, n)}"></i>` : '';

    window.mmProps = { pie, map, swatch };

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
