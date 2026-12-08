/**
 * Màn hình quản trị: orders.
 */
function customer(o) {
    return adData.us.find(u => u.id === o.user_id) || { name: 'Khách #' + o.user_id, email: '' };
}
function orderRows(os) {
    return os.map(o => ({ search: `${o.id} ${customer(o).name} ${customer(o).email} ${o.address} ${o.status} ${methodName(o.payment_method)}`, status: o.status, cells: [
            `<b>#SH-${o.id}</b><small>${esc(o.created)}</small>`, `<b>${esc(customer(o).name)}</b><small>${esc(customer(o).email)}</small>`, money(o.total), esc(methodName(o.payment_method)), pill(payName(o.payment_status), paid(o) ? 'green' : 'amber'), pill(o.status, o.status === 'Đã giao' ? 'green' : o.status === 'Đã hủy' ? 'red' : 'blue'), `<button class="outline" onclick="adOrder(${o.id})">Chi tiết →</button>`
        ] }));
}
function orderExport(os) {
    return [[
            'Mã', 'Khách hàng', 'Tổng VND', 'Thanh toán', 'Trạng thái', 'Ngày'
        ], ...os.map(o => [
            o.id, customer(o).name, o.total, o.payment_method + ' ' + o.payment_status, o.status, o.created
        ])];
}
async function adOrder(id) {
    let o = adData.os.find(x => x.id === id);
    if (!o)
        return;
    let states = { 'Chờ xác nhận': ['Đã xác nhận', 'Đã hủy'], 'Đã xác nhận': ['Đang giao', 'Đã hủy'], 'Đang giao': ['Đã giao'] };
    let next = (states[o.status] || []).filter(s => !(s === 'Đã xác nhận' && o.payment_method !== 'COD' && !paid(o)) && !(s === 'Đã hủy' && (o.payment_method === 'STRIPE' || o.payment_method === 'BANK_QR' && paid(o))));
    let history;
    try {
        history = await api('admin/order-history/' + id);
    }
    catch (e) {
        toast(e.message);
        return;
    }
    const container = document.querySelector('.ad-main') || document.querySelector('.ad-content');
    const html = `<section class="flow-admin-order"><button class="outline" onclick="adSelect('orders')">← Danh sách đơn hàng</button>
        <h1>Đơn hàng #SH-${o.id}</h1><p>${pill(o.status,'blue')} ${pill(payName(o.payment_status),paid(o)?'green':'amber')} · ${esc(o.created)}</p>
        <div class="flow-grid"><div class="flow-panel"><h2>Sản phẩm</h2>${table(['Sản phẩm','Size','SL','Đơn giá'],o.items.map(i=>[`<div class="flow-mini"><div class="flow-photo">${photo(i)}</div><b>${esc(i.name)}</b></div>`,i.size,i.qty,money(i.price)]))}
        <div class="flow-row"><span>Tiền hàng</span><b>${money(o.total+(o.discount||0)-(o.shipping_fee||0))}</b></div><div class="flow-row"><span>Phí vận chuyển</span><b>${money(o.shipping_fee||0)}</b></div><div class="flow-row"><span>Giảm giá</span><b>${money(o.discount||0)}</b></div><div class="flow-row flow-total"><b>Tổng thanh toán</b><b>${money(o.total)}</b></div>
        ${adTimeline(history)}</div><aside class="flow-panel"><h2>Thông tin giao hàng</h2><p><b>${esc(o.recipient||customer(o).name)}</b></p><p>${esc(customer(o).email)}</p><p>Điện thoại: ${esc(o.phone||'Chưa lưu')}</p><p>${esc(o.address)}</p><p>Ghi chú: ${esc(o.note||'—')}</p><hr><h2>Vận chuyển</h2><p>${esc(o.carrier||'Chưa chọn')} · ${esc(o.tracking_code||'Chưa có mã vận đơn')}</p><p>${esc(o.admin_note||'')}</p>${!['Đã giao','Đã hủy'].includes(o.status)?`<button class="outline" onclick="editShipping(${id})">Cập nhật vận chuyển</button>`:''}<hr><h2>Thanh toán & xử lý</h2><p>${esc(methodName(o.payment_method))}</p><p>${esc(payName(o.payment_status))}</p>${o.payment_method==='BANK_QR'&&!paid(o)&&o.status==='Chờ xác nhận'?`<button class="dark" onclick="adBank(${id})">Đối soát QR</button>`:''}<div class="ad-actions">${next.map(s=>`<button class="outline" onclick="adChange(${id},'${s}')">${s}</button>`).join('')}</div><button class="outline" onclick="window.print()">In chi tiết đơn hàng</button><p class="muted">Bản in thông tin đơn hàng, không phải hóa đơn thuế.</p></aside></div></section>`;
    const target = document.querySelector('.ad-content') || container;
    if (target) { const top=target.querySelector('.ad-top')?.outerHTML || ''; target.innerHTML=top+html; window.scrollTo(0,0); }
    else openModal(html);
}
async function adChange(id, status) {
    if (!confirm('Chuyển đơn #' + id + ' sang ' + status + '?'))
        return;
    try {
        const reason = status==='Đã hủy' ? prompt('Lý do hủy đơn:', '') : '';
        if(reason===null) return;
        await api('admin/orders', { id, status, reason });
        products = await api('products');
        modal.close();
        toast('Đã cập nhật đơn hàng');
        render(false);
    }
    catch (e) {
        toast(e.message);
    }
}
const orderHeaders = [
    'Đơn hàng', 'Khách hàng', 'Tổng tiền', 'Phương thức', 'Thanh toán', 'Vận chuyển', ''
];
function adOrderOverview(os) {
    return `<div class="ad-kpis">${adStatuses.map((s, i) => stat(s, os.filter(o => o.status === s).length, 'Tổng đơn theo trạng thái', ['◷', '✓', '↗', '✓', '×'][i])).join('')}</div>`;
}
function adTimeline(rows) {
    return (
            "<section class=\"ad-history\">" +
            "<h3>Nhật ký đơn hàng</h3>" +
            "<p class=\"ad-note\">Thời gian Việt Nam (UTC+7). Chỉ ghi nhận sự kiện kể từ khi bật nhật ký V5.</p>" +
            `${rows.length ? rows.map(r => (
                "<div>" +
                "<i>" +
                "</i>" +
                "<section>" +
                "<b>" +
                `${r.event === 'CREATED' ? 'Tạo đơn hàng' : r.event === 'STATUS' ? 'Cập nhật vận chuyển' : 'Cập nhật thanh toán'}` +
                "</b>" +
                "<p>" +
                `${r.old_value ? esc(r.event === 'PAYMENT' ? payName(r.old_value) : r.old_value) + ' → ' : ''}` +
                `${esc(r.event === 'PAYMENT' ? payName(r.new_value) : r.new_value)}` +
                "</p>" +
                "<small>" +
                `${esc(new Date(r.created.replace(' ', 'T') + 'Z').toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }))}` +
                "</small>" +
                "</section>" +
                "</div>"
            )).join('') : '<p>Chưa có sự kiện được ghi nhận.</p>'}` +
            "</section>"
        );
}
async function renderAdminOrders(ps, os, us, pending, qr) {
    return renderTemplate('don-hang', [
        adTitle('Quản lý đơn hàng', 'Kiểm tra sản phẩm, người nhận, thanh toán và tiến trình giao hàng.'),
        adOrderOverview(os),
        adGrid(orderHeaders, orderRows(os), 'Mã đơn, khách hàng, địa chỉ...', ['Chờ xác nhận', 'Đã xác nhận', 'Đang giao', 'Đã giao', 'Đã hủy'], orderExport(os))
    ]);
}

function editShipping(id){
    const o=adData.os.find(x=>x.id===id);if(!o)return;
    openModal(`<h2>Thông tin vận chuyển #SH-${id}</h2><form class="form" id="shippingForm"><label>Đơn vị giao hàng<input name="carrier" maxlength="100" value="${esc(o.carrier||'')}"></label><label>Mã vận đơn<input name="tracking_code" maxlength="100" value="${esc(o.tracking_code||'')}"></label><label>Ghi chú nội bộ<textarea name="admin_note" maxlength="500">${esc(o.admin_note||'')}</textarea></label><button class="dark">Lưu</button></form>`);
    $('#shippingForm').onsubmit=async e=>{e.preventDefault();try{await api('admin/order-shipping',{id,...Object.fromEntries(new FormData(e.target))});modal.close();await render(false);adOrder(id);}catch(err){toast(err.message);}};
}
