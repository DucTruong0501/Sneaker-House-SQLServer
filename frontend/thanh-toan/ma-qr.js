/** Thanh toán QR và thanh toán demo. */

async function demoPay(id, action) {
    try {
        await api('demo/payment', { id, action });
        products = await api('products');
        toast(action === 'pay' ? 'Thanh toán mô phỏng thành công' : 'Đã hủy đơn và hoàn tồn kho');
        render(false);
    }
    catch (e) {
        toast(e.message);
    }
}

async function bankQR(id, total) {
    openModal(`<h2>Thanh toán đơn #SH-${id}</h2><p>Đang tạo mã QR…</p>`);
    try {
        const r = await api('orders/qr',{id});
        if (!modal.open) return;
        openModal(`<h2>Chuyển khoản ngân hàng</h2><div class="bankbox"><img src="${esc(r.image)}" alt="VietQR theo đơn hàng"><p>Techcombank · NGUYEN THI PHUONG THAO</p><p>STK: 79798386699</p><h2>${money(r.total)}</h2><p>Nội dung: <b>${esc(r.reference)}</b></p><button class="outline" onclick="navigator.clipboard.writeText('SH${id}').then(()=>toast('Đã sao chép'))">Sao chép nội dung</button></div><p>Kiểm tra người nhận và số tiền trên ứng dụng ngân hàng. Admin đối soát thủ công; không chuyển tiền khi chỉ demo.</p><button class="outline full" onclick="modal.close()">Đóng</button>`);
    } catch(e) { if(modal.open) openModal(`<h2>Không tạo được QR</h2><p>${esc(e.message)}</p><button class="outline" onclick="modal.close()">Đóng</button>`); }
}
