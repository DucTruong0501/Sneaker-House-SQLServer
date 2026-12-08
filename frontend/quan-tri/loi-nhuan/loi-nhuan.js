/** Giá vốn chụp tại thời điểm bán; không suy diễn giá vốn lịch sử. */
let marginDays = 30;
async function renderMargin() {
    const all = await api('admin/margin');
    const cut = Date.now() - marginDays * 86400000;
    const rows = all.filter(r => Date.parse(r.created.replace(' ', 'T') + 'Z') >= cut);
    const known = rows.filter(r => !r.unknown_lines);
    const revenue = sum(known, r => r.total);
    const cost = sum(known, r => r.cost);
    const profit = revenue - cost;
    const daily = {};
    for (const r of known) {
        const day = r.created.slice(0, 10);
        daily[day] = (daily[day] || 0) + r.total - r.cost;
    }
    const points = Object.entries(daily).sort(([a], [b]) => a.localeCompare(b));
    const max = Math.max(1, ...points.map(x => Math.abs(x[1])));
    const chart = points.length ? ("<div class=\"margin-chart\">" +
        `${points.map(([day, n]) => `<div class="margin-bar-row"><span>${esc(day)}</span><div><i style="width:${Math.abs(n) / max * 100}%;background:${n < 0 ? '#ba243c' : '#21845d'}"></i></div><b>${money(n)}</b></div>`).join('')}` +
        "</div>") : '<p class="ad-empty">Chưa có đơn hoàn tất đủ giá vốn trong kỳ.</p>';
    return renderTemplate('loi-nhuan', [
        adTitle('Lợi nhuận & giá vốn', 'Lợi nhuận gộp trên đơn đã giao, đã thu tiền và đủ giá vốn. Không gồm giao dịch DEMO hoặc chi phí vận hành.', ("<select onchange=\"marginDays=Number(this.value);render(false)\">" +
        `${[7, 30, 90, 365].map(d => `<option value="${d}" ${d === marginDays ? 'selected' : ''}>${d} ngày</option>`).join('')}` +
        "</select>")),
        stat('Doanh thu đủ giá vốn', money(revenue), `${known.length} đơn`, '₫'),
        stat('Giá vốn', money(cost), 'Chụp tại thời điểm bán', '▦'),
        stat('Lợi nhuận gộp', money(profit), 'Doanh thu sau voucher − giá vốn', '↗'),
        stat('Biên lợi nhuận', revenue ? (profit / revenue * 100).toFixed(1) + '%' : '—', 'Chỉ đơn đủ dữ liệu', '%'),
        adPanel('Lợi nhuận gộp theo ngày', chart),
        adPanel('Độ bao phủ giá vốn', ("<p>" +
            `${known.length}` +
            "/" +
            `${rows.length}` +
            " đơn đủ giá vốn. " +
            `${rows.length - known.length}` +
            " đơn chưa đủ giá vốn; doanh thu chưa tính lợi nhuận: " +
            `${money(sum(rows.filter(r => r.unknown_lines), r => r.total))}` +
            ".</p>")),
        adPanel('Chi tiết theo đơn', table(['Đơn', 'Ngày', 'Doanh thu', 'Giá vốn', 'Lợi nhuận'], rows.map(r => ['#' + r.id, esc(r.created), money(r.total), r.unknown_lines ? 'Chưa biết' : money(r.cost), r.unknown_lines ? '—' : money(r.total - r.cost)])))
    ]);
}
