/**
 * Bảng dữ liệu: tìm kiếm, phân trang, lọc trạng thái, xuất CSV.
 */
function adGrid(headers, rows, search = '', statuses = [], exportRows = []) {
    adHeaders = headers;
    adRows = rows;
    adExport = exportRows;
    return (
            "<div class=\"ad-panel\">" +
            "<div class=\"ad-toolbar\">" +
            "<input aria-label=\"Tìm kiếm\" placeholder=\"" +
            `${esc(search || 'Tìm kiếm...')}` +
            "\" value=\"" +
            `${esc(adQuery)}` +
            "\" oninput=\"adQuery=this.value;adPage=1;adPaint()\">" +
            `${statuses.length ? (
                "<select aria-label=\"Bộ lọc\" onchange=\"adStatus=this.value;adPage=1;adPaint()\">" +
                "<option value=\"\">Tất cả</option>" +
                `${statuses.map(x => `<option ${adStatus === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}` +
                "</select>"
            ) : ''}` +
            `${exportRows.length ? '<button class="outline" onclick="adCSV()">↓ Xuất CSV</button>' : ''}` +
            "</div>" +
            "<div id=\"adTable\">" +
            `${adTable()}` +
            "</div>" +
            "</div>"
        );
}
function adFiltered() {
    let q = adQuery.trim().toLowerCase();
    return adRows.filter(r => (!q || r.search.toLowerCase().includes(q)) && (!adStatus || r.status === adStatus));
}
function adTable() {
    let r = adFiltered();
    let max = Math.max(1, Math.ceil(r.length / 12));
    adPage = Math.min(adPage, max);
    return table(adHeaders, r.slice((adPage - 1) * 12, adPage * 12).map(x => x.cells)) + (!r.length ? '<p class="ad-empty">Không có dữ liệu phù hợp.</p>' : '') + (
            "<div class=\"ad-pages\">" +
            "<span>" +
            `${r.length}` +
            " kết quả • Trang " +
            `${adPage}` +
            "/" +
            `${max}` +
            "</span>" +
            "<button onclick=\"adPage--;adPaint()\" " +
            `${adPage <= 1 ? 'disabled' : ''}` +
            ">‹ Trước</button>" +
            "<button onclick=\"adPage++;adPaint()\" " +
            `${adPage >= max ? 'disabled' : ''}` +
            ">Sau ›</button>" +
            "</div>"
        );
}
function adPaint() {
    let el = $('#adTable');
    if (el)
        el.innerHTML = adTable();
}
function adCSV() {
    let data = adExport;
    let cell = v => '"' + String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""') + '"';
    let blob = new Blob(['\ufeff' + data.map(r => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    let a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'sneaker-' + adminTab + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
