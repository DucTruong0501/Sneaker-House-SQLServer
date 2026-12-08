/**
 * Màn hình quản trị: dashboard.
 */
function adDashboard(report = false) {
    let { ps, os, us } = adData;
    let scope = adScope(os);
    let prev = adScope(os, adPeriod, adPeriod);
    let t = adTotals(scope);
    let old = adTotals(prev);
    let alerts = adAlertRows(ps);
    let active = ps.filter(p => p.active);
    let pending = os.filter(o => o.status === 'Chờ xác nhận');
    let qr = pending.filter(o => o.payment_method === 'BANK_QR' && o.payment_status === 'UNPAID');
    let states = adStatuses.map((label, i) => ({ label, value: scope.filter(o => o.status === label).length, color: ['#e8a029', '#287cbd', '#8c65c9', '#0e937c', '#7886a0'][i] }));
    adExport = orderExport(scope.filter(delivered));
    return renderTemplate('tong-quan', [
        adTitle(report ? 'Phân tích kinh doanh' : 'Trung tâm điều hành', report ? 'Báo cáo bán hàng theo kỳ, không tính đơn chưa hoàn tất.' : 'Chào ' + esc(me.name) + '! Theo dõi hiệu quả bán hàng và công việc cần xử lý.', report ? '<button class="dark" onclick="adCSV()">↓ Xuất báo cáo CSV</button>' : '<button class="dark" onclick="editProduct()">＋ Thêm sản phẩm</button>'),
        report ? 'Hiệu quả kinh doanh' : 'SNEAKER HOUSE / OPERATIONS',
        adDate(-adPeriod + 1),
        adDate(),
        adIncludeDemo ? 'Bao gồm giao dịch mô phỏng' : 'Không tính thanh toán DEMO_ONLINE',
        adScopeControls(),
        adKpi('Doanh thu hoàn tất', money(t.revenue), 'Đã giao và đã thanh toán', '₫', t.revenue, old.revenue),
        adKpi('Đơn hàng trong kỳ', t.orders, 'Mọi trạng thái', '▤', t.orders, old.orders),
        adKpi('Số đôi đã bán', t.units, 'Đơn đã hoàn tất', '◇', t.units, old.units),
        adKpi('Giá trị đơn trung bình', money(t.aov), 'Trên đơn hoàn tất', '↗', t.aov, old.aov),
        adPanel('Xu hướng kinh doanh', adLine(scope), '<span class="ad-tag">KPI so với kỳ trước</span>'),
        adPanel('Trạng thái đơn hàng', adDonut(states, 'đơn hàng')),
        adPanel('Sản phẩm bán chạy', adBars(adSales(scope, ps, 'product').slice(0, 6))),
        adPanel('Bán hàng theo thương hiệu', adBars(adSales(scope, ps, 'brand').slice(0, 7))),
        report ? (
                "<div class=\"ad-split\">" +
                `${adPanel('Phân bổ phương thức thanh toán', adDonut([...new Set(scope.map(o => o.payment_method))].map((m, i) => ({ label: methodName(m), value: scope.filter(o => o.payment_method === m).length, color: adColors[i % adColors.length] })), 'đơn'))}` +
                `${adPanel('Chỉ số kỳ báo cáo', (
                    "<div class=\"ad-tasks\">" +
                    "<div>Đơn hoàn tất <b>" +
                    `${t.done}` +
                    "</b>" +
                    "</div>" +
                    "<div>Giá trị giảm giá <b>" +
                    `${money(t.discount)}` +
                    "</b>" +
                    "</div>" +
                    "<div>Tỷ lệ hoàn tất <b>" +
                    `${t.orders ? (100 * t.done / t.orders).toFixed(1) : 0}` +
                    "%</b>" +
                    "</div>" +
                    "</div>"
                ))}` +
                "</div>" +
                `${adPanel('Đơn hàng hoàn tất trong kỳ', table(orderHeaders, orderRows(scope.filter(delivered)).map(r => r.cells)))}`
            ) : (
                "<div class=\"ad-split\">" +
                `${adPanel('Hàng cần nhập', table(['Sản phẩm', 'Size', 'Tồn', ''], alerts.slice(0, 5).map(({ p, v }) => [esc(p.name), v.size, pill(String(v.stock), v.stock ? 'amber' : 'red'), `<button class="outline" onclick="adStock(${p.id})">Nhập</button>`])) + (!alerts.length ? '<p class="ad-empty">Không có size sắp hết hàng.</p>' : ''), '<button class="outline" onclick="adSelect(\'inventory\')">Xem kho</button>')}` +
                `${adPanel('Công việc cần xử lý', (
                    "<div class=\"ad-tasks\">" +
                    "<button onclick=\"adSelect('orders')\">" +
                    "<span>Đơn chờ xác nhận</span>" +
                    "<b>" +
                    `${pending.length}` +
                    "</b>" +
                    "</button>" +
                    "<button onclick=\"adSelect('payments')\">" +
                    "<span>QR chờ đối soát</span>" +
                    "<b>" +
                    `${qr.length}` +
                    "</b>" +
                    "</button>" +
                    "<button onclick=\"adSelect('inventory')\">" +
                    "<span>Size cần nhập hàng</span>" +
                    "<b>" +
                    `${alerts.length}` +
                    "</b>" +
                    "</button>" +
                    "<button onclick=\"adSelect('products')\">" +
                    "<span>Sản phẩm đang bán</span>" +
                    "<b>" +
                    `${active.length}` +
                    "</b>" +
                    "</button>" +
                    "<button onclick=\"adSelect('users')\">" +
                    "<span>Khách hàng</span>" +
                    "<b>" +
                    `${us.filter(u => u.role === 'CUSTOMER').length}` +
                    "</b>" +
                    "</button>" +
                    "</div>" +
                    "<p class=\"ad-note\">Công việc hiện tại, không giới hạn bởi kỳ báo cáo.</p>"
                ))}` +
                "</div>" +
                `${adPanel('Đơn hàng gần đây', table(orderHeaders, orderRows(scope.slice(0, 6)).map(r => r.cells)) + (!scope.length ? '<p class="ad-empty">Chưa có đơn hàng trong kỳ.</p>' : ''), '<button class="outline" onclick="adSelect(\'orders\')">Xem tất cả</button>')}`
            )
    ]);
}
async function renderAdminDashboard(ps, os, us, pending, qr) {
    return adDashboard();
}
