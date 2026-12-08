/**
 * Màn hình quản trị: vouchers.
 */
function editVoucher(i) {
    let r = window.voucherRows?.[i] || {};
    openModal((
            "<h2>Voucher</h2>" +
            "<form id=\"voucherForm\" class=\"form\">" +
            "<label>Mã<input name=\"code\" value=\"" +
            `${esc(r.code || '')}` +
            "\" required " +
            `${r.code ? 'readonly' : ''}` +
            ">" +
            "</label>" +
            "<label>Loại<select name=\"kind\">" +
            "<option value=\"PERCENT\" " +
            `${r.kind === 'PERCENT' ? 'selected' : ''}` +
            ">Phần trăm</option>" +
            "<option value=\"FIXED\" " +
            `${r.kind === 'FIXED' ? 'selected' : ''}` +
            ">Số tiền VND</option>" +
            "</select>" +
            "</label>" +
            `${[['value', 'Giá trị', 10], ['min_total', 'Đơn tối thiểu', 0], ['max_uses', 'Số lượt tối đa', 100]].map(([k, l, v]) => `<label>${l}<input name="${k}" type="number" min="0" required value="${r[k] ?? v}"></label>`).join('')}` +
            "<label>Hết hạn UTC<input name=\"expires\" type=\"datetime-local\" required value=\"" +
            `${esc((r.expires || '').slice(0, 16))}` +
            "\">" +
            "</label>" +
            "<label>Hoạt động<select name=\"active\">" +
            "<option value=\"1\" " +
            `${r.active !== 0 ? 'selected' : ''}` +
            ">Bật</option>" +
            "<option value=\"0\" " +
            `${r.active === 0 ? 'selected' : ''}` +
            ">Tắt</option>" +
            "</select>" +
            "</label>" +
            "<button class=\"dark\">Lưu</button>" +
            "</form>"
        ));
    $('#voucherForm').onsubmit = async (e) => {
        e.preventDefault();
        let d = Object.fromEntries(new FormData(e.target));
        d.active = d.active === '1';
        try {
            await api('admin/vouchers', d);
            modal.close();
            render(false);
        }
        catch (e) {
            toast(e.message);
        }
    };
}
async function renderAdminVouchers(ps, os, us, pending, qr) {
    let vs = await api('admin/vouchers');
    window.voucherRows = vs;
    return renderTemplate('khuyen-mai', [
        adTitle('Khuyến mãi & voucher', 'Quản lý ưu đãi, giới hạn sử dụng và thời hạn.', '<button class="dark" onclick="editVoucher()">+ Tạo voucher</button>'),
        adGrid([
        'Mã', 'Giá trị', 'Đơn tối thiểu', 'Đã dùng', 'Hết hạn UTC', 'Trạng thái', ''
    ], vs.map((v, i) => ({ search: v.code, status: v.active ? 'Bật' : 'Tắt', cells: [
            `<b>${esc(v.code)}</b>`, v.kind === 'PERCENT' ? v.value + '%' : money(v.value), money(v.min_total), v.used + '/' + v.max_uses, esc(v.expires), pill(v.active ? 'Bật' : 'Tắt', v.active ? 'green' : ''), `<button class="outline" onclick="editVoucher(${i})">Sửa</button>`
        ] })), 'Mã voucher...', ['Bật', 'Tắt'])
    ]);
}
