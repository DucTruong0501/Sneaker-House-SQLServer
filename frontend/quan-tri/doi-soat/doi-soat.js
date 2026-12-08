/**
 * Màn hình quản trị: payments.
 */
function adBank(id) {
    let o = adData.os.find(x => x.id === id);
    openModal((
            "<h2>Đối soát QR #" +
            `${id}` +
            "</h2>" +
            "<p>Chỉ xác nhận sau khi kiểm tra sao kê ngân hàng thật. Số tiền cần nhận: <b>" +
            `${money(o.total)}` +
            "</b>" +
            "</p>" +
            "<form class=\"form\" id=\"bankForm\">" +
            "<label>Mã giao dịch ngân hàng<input name=\"reference\" required maxlength=\"100\">" +
            "</label>" +
            "<label>Số tiền thực nhận (VND)<input type=\"number\" name=\"amount\" min=\"1\" required>" +
            "</label>" +
            "<label>" +
            "<input type=\"checkbox\" required> Tôi đã kiểm tra tiền thực nhận</label>" +
            "<button class=\"dark\">Xác nhận đối soát</button>" +
            "</form>"
        ));
    $('#bankForm').onsubmit = async (e) => {
        e.preventDefault();
        try {
            await api('admin/bank-confirm', { id, ...Object.fromEntries(new FormData(e.target)) });
            modal.close();
            toast('Đã ghi nhận giao dịch');
            render(false);
        }
        catch (e) {
            toast(e.message);
        }
    };
}
async function renderAdminPayments(ps, os, us, pending, qr) {
    let receipts = await api('admin/receipts');
    return renderTemplate('doi-soat', [
        adTitle('Đối soát thanh toán', 'Kiểm tra sao kê thật trước khi xác nhận tiền chuyển khoản.'),
        stat('QR chờ đối soát', qr.length, money(sum(qr, o => o.total)), '◷'),
        stat('QR đã ghi nhận', receipts.length, money(sum(receipts, r => r.total)), '✓'),
        stat('Thanh toán demo', os.filter(o => o.payment_method === 'DEMO_ONLINE').length, 'Không phải tiền thật', '◇'),
        adPanel('Chuyển khoản đang chờ', table(orderHeaders, orderRows(qr).map(r => r.cells)) + (!qr.length ? '<p class="ad-empty">Không có giao dịch đang chờ.</p>' : '')),
        adPanel('Lịch sử đối soát QR', table(['Đơn', 'Mã giao dịch', 'Số tiền', 'Người xác nhận', 'Thời gian UTC'], receipts.map(r => ['#' + r.order_id, esc(r.reference), money(r.total), esc(r.operator), esc(r.confirmed_at)])))
    ]);
}
