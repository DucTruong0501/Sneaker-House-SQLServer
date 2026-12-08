/**
 * Menu, trạng thái bộ lọc và các hàm tính toán dùng chung.
 */
const ADM = [
    ['dashboard', '◈', 'Tổng quan'], ['orders', '▤', 'Đơn hàng'], ['payments', '₫', 'Đối soát thanh toán'], ['products', '◇', 'Sản phẩm'], ['inventory', '▦', 'Kho hàng'], ['users', '♙', 'Khách hàng'], ['vouchers', '%', 'Khuyến mãi'], ['reports', '▥', 'Báo cáo'], ['ai', '✦', 'Huấn luyện AI'], ['margin','↗','Lợi nhuận'], ['suppliers','♙','Nhà cung cấp'], ['receiving','▤','Phiếu nhập'], ['categories','▦','Danh mục'], ['brands','◇','Thương hiệu'], ['banners','▧','Banner']
];
let adData = {};
let adQuery = '';
let adStatus = '';
let adPage = 1;
let adRows = [];
let adHeaders = [];
let adExport = [];
const stockOf = p => p.variants.reduce((n, v) => n + v.stock, 0);
const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
const low = p => p.variants.some(v => v.stock <= 2);
const paid = o => o.payment_status === 'PAID' && o.status !== 'Đã hủy';
const delivered = o => o.status === 'Đã giao' && paid(o);
const methodName = m => ({ BANK_QR: 'QR Techcombank', COD: 'COD', DEMO_ONLINE: 'Online DEMO', STRIPE: 'Stripe' }[m] || m);
const payName = m => ({ PAID: 'Đã thanh toán', UNPAID: 'Chưa thanh toán', REFUNDED: 'Đã hoàn tiền', CANCELLED: 'Đã hủy' }[m] || m);
function adSelect(t) {
    adminTab = t;
    adQuery = '';
    adStatus = '';
    adPage = 1;
    render(false);
}
let adminProducts = [];
