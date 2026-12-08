/**
 * Điều hướng đến từng màn hình quản trị.
 */
async function adContent() {
    let { ps, os, us } = adData;
    let pending = os.filter(o => o.status === 'Chờ xác nhận');
    let qr = os.filter(o => o.payment_method === 'BANK_QR' && o.payment_status === 'UNPAID' && o.status === 'Chờ xác nhận');
    switch (adminTab) {
        case 'dashboard':
            return renderAdminDashboard(ps, os, us, pending, qr);
        case 'orders':
            return renderAdminOrders(ps, os, us, pending, qr);
        case 'payments':
            return renderAdminPayments(ps, os, us, pending, qr);
        case 'products':
            return renderAdminProducts(ps, os, us, pending, qr);
        case 'inventory':
            return renderAdminInventory(ps, os, us, pending, qr);
        case 'users':
            return renderAdminCustomers(ps, os, us, pending, qr);
        case 'reports':
            return renderAdminReports(ps, os, us, pending, qr);
        case 'vouchers':
            return renderAdminVouchers(ps, os, us, pending, qr);
        case 'margin': return renderMargin();
        case 'receiving': return renderReceiving();
        case 'categories':
        case 'brands':
        case 'banners':
        case 'suppliers': return renderMaster(adminTab);
        default:
            return renderAdminAi();
    }
}
