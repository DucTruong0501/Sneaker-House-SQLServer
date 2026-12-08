/** Dedicated checkout with authoritative quotes and retry-safe request identity. */
let checkoutBusy = false;
let checkoutQuote = null;
let checkoutKey = '';
function checkoutStorageKey(){return 'sh-checkout-key-'+me.id;}
async function checkout() {
    if (!me) {authReturn='cart'; return auth();}
    if (me.role !== 'CUSTOMER') return toast('Vui lòng đăng nhập tài khoản khách hàng');
    try {
        products = await api('products');
        if (!cartValid()) { render(false); return toast('Vui lòng kiểm tra lại tồn kho'); }
        go('checkout');
    } catch (e) { toast(e.message); }
}
async function checkoutPage() {
    if (!me || me.role !== 'CUSTOMER' || !cartValid()) return '<section class="wrap empty">Kiểm tra tài khoản và giỏ hàng. <a href="#cart">Về giỏ hàng</a></section>';
    const cfg = await api('config');
    checkoutQuote = null;
    return renderTemplate('thanh-toan', [
        esc(me.name),
        [['COD','Thanh toán khi nhận hàng'],['BANK_QR','Chuyển khoản QR Techcombank'],...(cfg.stripe?[['STRIPE','Thanh toán thẻ Stripe']]:[]),...(cfg.demo?[['DEMO_ONLINE','Thanh toán mô phỏng (DEMO)']]:[])].map(([v,t],i)=>`<label class="flow-pay"><input type="radio" name="payment_method" value="${v}" ${!i?'checked':''}> ${t}</label>`).join(''),
        cart.map(x=>{const p=find(x.id);return `<div class="flow-mini"><div class="flow-photo">${photo(p)}</div><span>${esc(p.name)}<small>EU ${x.size} × ${x.qty}</small></span><b>${money(p.price*x.qty)}</b></div>`;}).join('')
    ]);
}
function bindCheckout() {
    const form = $('#orderForm');
    if (!form) return;
    const btn = $('#placeOrder'), voucher = $('#voucherInput'), apply = $('#quoteButton');
    let seq = 0;
    async function refreshQuote() {
        const n = ++seq;
        btn.disabled = true; checkoutQuote = null; apply.disabled = true;
        try {
            const q = await api('orders/quote', {items:cart, voucher:voucher.value});
            if (n !== seq) return;
            checkoutQuote = q;
            $('#quoteSummary').innerHTML = `<div class="flow-row"><span>Tạm tính</span><b>${money(q.subtotal)}</b></div><div class="flow-row"><span>Vận chuyển</span><b>${money(q.shipping_fee)}</b></div><div class="flow-row"><span>Giảm giá</span><b>−${money(q.discount)}</b></div><div class="flow-row flow-total"><b>Tổng thanh toán</b><b>${money(q.total)}</b></div>`;
            $('#quoteStatus').textContent = q.voucher ? 'Đã áp dụng ' + q.voucher : 'Đã cập nhật tổng tiền';
            btn.disabled = checkoutBusy;
        } catch(e) { if(n===seq) $('#quoteStatus').textContent=e.message; }
        finally { if(n===seq) apply.disabled=false; }
    }
    voucher.oninput = () => { ++seq; checkoutQuote=null; btn.disabled=true; apply.disabled=false; $('#quoteStatus').textContent='Nhấn Áp dụng để tính lại'; };
    apply.onclick=refreshQuote;
    form.onsubmit=async e=>{
        e.preventDefault();
        if(checkoutBusy || !checkoutQuote) return;
        checkoutBusy=true; btn.disabled=true;
        if(!checkoutKey) { checkoutKey=sessionStorage.getItem(checkoutStorageKey()) || crypto.randomUUID(); sessionStorage.setItem(checkoutStorageKey(),checkoutKey); }
        try {
            const data=Object.fromEntries(new FormData(form));
            const r=await api('orders',{...data,items:cart,voucher:checkoutQuote.voucher,expected_total:checkoutQuote.total,request_key:checkoutKey});
            checkoutKey=''; sessionStorage.removeItem(checkoutStorageKey());
            cart=[]; saveCart();
            if(data.payment_method==='STRIPE'&&r.payment_url){location.href=r.payment_url;return;}
            go('success/'+r.id);
            try { products=await api('products'); } catch(_) { /* Order has already been accepted. */ }
        } catch(err) { if($('#checkoutError')) $('#checkoutError').textContent=err.message; }
        finally { checkoutBusy=false; btn.disabled=!checkoutQuote; }
    };
    refreshQuote();
}
async function orderSuccess(id) {
    const order=(await api('orders')).find(o=>o.id===Number(id));
    if(!order) return '<section class="wrap empty">Không tìm thấy đơn hàng của bạn.</section>';
    return renderTemplate('dat-hang-thanh-cong', [
        order.id,
        esc(order.status),
        money(order.total),
        esc(order.address),
        order.payment_method==='BANK_QR'&&order.payment_status==='UNPAID'?`<button class="dark" onclick="bankQR(${order.id},${order.total})">Xem QR thanh toán</button>`:''
    ]);
}
