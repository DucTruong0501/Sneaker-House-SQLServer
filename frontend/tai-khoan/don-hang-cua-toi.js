async function orders() {
    if (!me) {
        auth();
        return '<div class="empty">Vui lòng đăng nhập để xem đơn hàng.</div>';
    }
    let rows = await api('orders');
    return renderTemplate('don-hang-cua-toi', [
        rows.map(r => (
                "<div class=\"order\">" +
                "<h3>Đơn #" +
                `${r.id}` +
                " • " +
                `${esc(r.status)}` +
                "</h3>" +
                "<p>Thanh toán: " +
                `${esc(r.payment_method || 'COD')}` +
                " / " +
                `${esc(r.payment_status || 'UNPAID')}` +
                " · Giảm " +
                `${money(r.discount || 0)}` +
                "</p>" +
                "<p>" +
                `${esc(r.recipient||'')} ${esc(r.phone||'')} · ${esc(r.address)}` +
                "</p>" +
                `<p>Vận chuyển: ${esc(r.carrier||'Chưa cập nhật')} · ${esc(r.tracking_code||'Chưa có mã vận đơn')}</p>${r.cancel_reason?`<p>Lý do hủy: ${esc(r.cancel_reason)}</p>`:''}` +
                `${r.items.map(x => `<p>${esc(x.name)} • Size ${x.size} × ${x.qty}</p>`).join('')}` +
                "<b>" +
                `${money(r.total)}` +
                "</b>" +
                `${r.payment_method === 'BANK_QR' && r.payment_status === 'UNPAID' && r.status === 'Chờ xác nhận' ? `<button class="primary" onclick="bankQR(${r.id},${r.total})">Xem mã QR thanh toán</button><p>Chờ Admin đối soát giao dịch.</p>` : ''}` +
                `${r.payment_method === 'DEMO_ONLINE' && r.payment_status === 'UNPAID' && r.status === 'Chờ xác nhận' ? (
                    "<p>Giao dịch mô phỏng, không thu tiền thật.</p>" +
                    "<button class=\"dark\" onclick=\"demoPay(" +
                    `${r.id}` +
                    ",'pay')\">Xác nhận thanh toán DEMO</button> <button class=\"outline\" onclick=\"demoPay(" +
                    `${r.id}` +
                    ",'cancel')\">Hủy thanh toán</button>"
                ) : ''}` +
                "</div>"
            )).join('') || '<div class="empty">Chưa có đơn hàng.</div>'
    ]);
}
