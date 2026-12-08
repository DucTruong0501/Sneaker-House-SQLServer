let adPeriod = 30;
let adIncludeDemo = true;
let adMetric = 'revenue';
const adColors = [
    '#c52246', '#287cbd', '#0e937c', '#e8a029', '#7886a0', '#8c65c9'
];
const adStatuses = ['Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Đã giao', 'Đã hủy'];
function adDay(s) {
    return new Date(new Date(String(s).replace(' ', 'T') + (String(s).endsWith('Z') ? '' : 'Z')).getTime() + 7 * 3600000).toISOString().slice(0, 10);
}
function adDate(offset = 0) {
    return new Date(Date.now() + 7 * 3600000 + offset * 86400000).toISOString().slice(0, 10);
}
function adScope(os, period = adPeriod, offset = 0, include = adIncludeDemo) {
    let from = adDate(-period + 1 - offset);
    let to = adDate(-offset);
    return os.filter(o => (include || o.payment_method !== 'DEMO_ONLINE') && adDay(o.created) >= from && adDay(o.created) <= to);
}
function adTotals(os) {
    let done = os.filter(delivered);
    return {
        revenue: sum(done, o => o.total), orders: os.length, units: sum(done, o => sum(o.items, i => i.qty)), done: done.length, aov: done.length ? Math.round(sum(done, o => o.total) / done.length) : 0, discount: sum(done, o => o.discount || 0)
    };
}
function adTrend(now, prev) {
    if (!prev)
        return now ? '<span class="ad-trend neutral">Có dữ liệu mới</span>' : '<span class="ad-trend neutral">Chưa có biến động</span>';
    let n = (now - prev) / prev * 100;
    return `<span class="ad-trend ${n >= 0 ? 'up' : 'down'}">${n > 0 ? '↑ ' : n < 0 ? '↓ ' : ''}${Math.abs(n).toFixed(1)}% ${n < 0 ? 'giảm' : n > 0 ? 'tăng' : 'không đổi'}</span>`;
}
function adKpi(t, v, note, icon, now, prev) {
    return `<div class="ad-stat"><div><span>${t}</span><i>${icon}</i></div><strong>${v}</strong><small>${note}</small>${adTrend(now, prev)}</div>`;
}
function adScopeControls() {
    return (
            "<div class=\"ad-range\">" +
            "<div class=\"ad-segment\" aria-label=\"Khoảng thời gian\">" +
            `${[7, 30, 90].map(n => `<button aria-pressed="${adPeriod === n}" class="${adPeriod === n ? 'selected' : ''}" onclick="adPeriod=${n};render(false)">${n} ngày</button>`).join('')}` +
            "</div>" +
            "<label class=\"ad-check\">" +
            "<input type=\"checkbox\" " +
            `${adIncludeDemo ? 'checked' : ''}` +
            " onchange=\"adIncludeDemo=this.checked;render(false)\"> Bao gồm thanh toán DEMO</label>" +
            "</div>"
        );
}
function adCompact(n) {
    return n >= 1000000 ? (n / 1000000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + 'tr' : n >= 1000 ? (n / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + 'k' : String(n);
}
function adLine(os) {
    let step = adPeriod === 90 ? 7 : adPeriod === 30 ? 3 : 1;
    let bins = [];
    for (let j = adPeriod - 1; j >= 0; j -= step) {
        let start = adDate(-j);
        let end = adDate(-Math.max(0, j - step + 1));
        let scope = os.filter(o => adDay(o.created) >= start && adDay(o.created) <= end);
        let tot = adTotals(scope);
        bins.push({ start, end, value: tot[adMetric] });
    }
    let W = 690;
    let H = 240;
    let L = 53;
    let R = 16;
    let T = 15;
    let B = 35;
    let max = Math.max(1, ...bins.map(b => b.value));
    let scale = adMetric === 'revenue' ? Math.max(1000, Math.ceil(max / 100000) * 100000) : Math.max(4, Math.ceil(max / 4) * 4);
    let x = i => L + i * (W - L - R) / Math.max(1, bins.length - 1);
    let y = n => H - B - n * (H - B - T) / scale;
    let pts = bins.map((b, i) => `${x(i)},${y(b.value)}`).join(' ');
    let area = `${L},${H - B} ${pts} ${x(bins.length - 1)},${H - B}`;
    return (
            "<div class=\"ad-chart-tools\">" +
            "<div>" +
            "<b>" +
            `${adMetric === 'revenue' ? money(adTotals(os).revenue) : adTotals(os).orders + ' đơn'}` +
            "</b>" +
            "<small>" +
            `${adMetric === 'revenue' ? 'Doanh thu hoàn tất' : 'Tổng đơn được tạo'}` +
            " trong kỳ</small>" +
            "</div>" +
            "<select aria-label=\"Chỉ số biểu đồ\" onchange=\"adMetric=this.value;render(false)\">" +
            "<option value=\"revenue\" " +
            `${adMetric === 'revenue' ? 'selected' : ''}` +
            ">Doanh thu</option>" +
            "<option value=\"orders\" " +
            `${adMetric === 'orders' ? 'selected' : ''}` +
            ">Đơn hàng</option>" +
            "</select>" +
            "</div>" +
            "<svg class=\"ad-line\" viewBox=\"0 0 " +
            `${W}` +
            " " +
            `${H}` +
            "\" role=\"img\" aria-label=\"Biểu đồ " +
            `${adMetric === 'revenue' ? 'doanh thu' : 'đơn hàng'}` +
            " theo thời gian\">" +
            "<defs>" +
            "<linearGradient id=\"revGrad\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\">" +
            "<stop offset=\"0\" stop-color=\"#c52246\" stop-opacity=\".23\"/>" +
            "<stop offset=\"1\" stop-color=\"#c52246\" stop-opacity=\".015\"/>" +
            "</linearGradient>" +
            "</defs>" +
            `${[0, .25, .5, .75, 1].map(f => (
                "<line x1=\"" +
                `${L}` +
                "\" y1=\"" +
                `${y(scale * f)}` +
                "\" x2=\"" +
                `${W - R}` +
                "\" y2=\"" +
                `${y(scale * f)}` +
                "\" stroke=\"#e6eaf1\" stroke-dasharray=\"4 4\"/>" +
                "<text x=\"" +
                `${L - 8}` +
                "\" y=\"" +
                `${y(scale * f) + 4}` +
                "\" text-anchor=\"end\">" +
                `${adCompact(Math.round(scale * f))}` +
                "</text>"
            )).join('')}` +
            "<polygon points=\"" +
            `${area}` +
            "\" fill=\"url(#revGrad)\"/>" +
            "<polyline points=\"" +
            `${pts}` +
            "\" stroke=\"#c52246\" stroke-width=\"2.8\" fill=\"none\" stroke-linejoin=\"round\"/>" +
            `${bins.map((b, i) => (
                "<circle cx=\"" +
                `${x(i)}` +
                "\" cy=\"" +
                `${y(b.value)}` +
                "\" r=\"4\" fill=\"#fff\" stroke=\"#c52246\" stroke-width=\"2\">" +
                "<title>" +
                `${b.start}` +
                " – " +
                `${b.end}` +
                ": " +
                `${adMetric === 'revenue' ? money(b.value) : b.value + ' đơn'}` +
                "</title>" +
                "</circle>" +
                `${i % Math.max(1, Math.ceil(bins.length / 7)) === 0 || i === bins.length - 1 ? `<text x="${x(i)}" y="${H - 11}" text-anchor="middle">${b.start.slice(8)}/${b.start.slice(5, 7)}</text>` : ''}`
            )).join('')}` +
            "</svg>" +
            "<p class=\"ad-note\">Ngày tạo đơn, múi giờ Việt Nam. " +
            `${step > 1 ? 'Mỗi điểm tổng hợp tối đa ' + step + ' ngày.' : ''}` +
            "</p>"
        );
}
function adDonut(items, label) {
    let total = sum(items, x => x.value);
    let start = 0;
    let slices = items.filter(x => x.value > 0).map(x => {
        let a = start;
        start += 100 * x.value / total;
        return `${x.color} ${a}% ${start}%`;
    });
    return (
            "<div class=\"ad-donut-wrap\">" +
            "<div class=\"ad-donut\" style=\"background:" +
            `${total ? 'conic-gradient(' + slices.join(',') + ')' : '#e8edf3'}` +
            "\">" +
            "<div>" +
            "<b>" +
            `${total}` +
            "</b>" +
            "<small>" +
            `${label}` +
            "</small>" +
            "</div>" +
            "</div>" +
            "<div class=\"ad-legend\">" +
            `${items.map(x => `<div><i style="background:${x.color}"></i><span>${esc(x.label)}</span><b>${x.value}</b></div>`).join('')}` +
            "</div>" +
            "</div>"
        );
}
function adBars(rows, unit = 'đôi') {
    let max = Math.max(1, ...rows.map(x => x.value));
    return rows.length ? (
            "<div class=\"ad-bars\">" +
            `${rows.map((r, i) => `<div><span>${esc(r.label)}</span><b>${r.value} ${unit}</b><div><i style="width:${r.value / max * 100}%;background:${adColors[i % adColors.length]}"></i></div></div>`).join('')}` +
            "</div>"
        ) : '<div class="ad-empty">Chưa có dữ liệu trong kỳ.</div>';
}
function adSales(os, ps, key) {
    let m = new Map();
    let byId = new Map(ps.map(p => [p.id, p]));
    for (let o of os.filter(delivered))
        for (let i of o.items) {
            let name = key === 'product' ? i.name : byId.get(i.product_id)?.[key] || 'Khác';
            m.set(name, (m.get(name) || 0) + i.qty);
        }
    return [...m].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}
function adAlertRows(ps) {
    return ps.filter(p => p.active && low(p)).flatMap(p => p.variants.filter(v => v.stock <= 2).map(v => ({ p, v }))).sort((a, b) => a.v.stock - b.v.stock || a.p.id - b.p.id);
}
