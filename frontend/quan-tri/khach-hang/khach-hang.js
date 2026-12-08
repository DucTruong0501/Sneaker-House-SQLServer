/**
 * Màn hình quản trị: customers.
 */
function adCustomer(id) {
    let u = adData.us.find(x => x.id === id);
    let os = adData.os.filter(o => o.user_id === id);
    openModal((
            "<h2>" +
            `${esc(u.name)}` +
            "</h2>" +
            "<p>" +
            `${esc(u.email)}` +
            " · Khách hàng #" +
            `${u.id}` +
            "</p>" +
            "<h3>Lịch sử đơn hàng (" +
            `${os.length}` +
            ")</h3>" +
            `${table(['Đơn', 'Tổng', 'Trạng thái'], os.map(o => [`#${o.id}`, money(o.total), esc(o.status)]))}`
        ));
}
async function renderAdminCustomers(ps, os, us, pending, qr) {
    return renderTemplate('khach-hang', [
        adTitle('Khách hàng', 'Xem hồ sơ và lịch sử mua hàng, không hiển thị mật khẩu.'),
        adGrid(['Khách hàng', 'Email', 'Đơn hàng', 'Tổng đã mua', ''], us.filter(u => u.role === 'CUSTOMER').map(u => {
        let orders = os.filter(o => o.user_id === u.id);
        return { search: u.name + ' ' + u.email, status: '', cells: [`<b>${esc(u.name)}</b><small>#${u.id}</small>`, esc(u.email), orders.length, money(sum(orders.filter(delivered), o => o.total)), `<button class="outline" onclick="adCustomer(${u.id})">Hồ sơ</button>`] };
    }), 'Tên, email...')
    ]);
}
