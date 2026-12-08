let renderSeq = 0;
async function render(scroll = true) {
    let seq = ++renderSeq;
    let route = location.hash.slice(1) || 'home';
    selectedSize = null;
    document.body.classList.toggle('home-mode', route === 'home');
    main.dataset.module = route.startsWith('product/') ? 'chi-tiet-san-pham' : ({shop:'san-pham',sale:'san-pham',cart:'gio-hang',checkout:'thanh-toan',orders:'tai-khoan',wishlist:'tai-khoan',login:'xac-thuc',register:'xac-thuc',forgot:'xac-thuc',otp:'xac-thuc'}[route] || 'trang-chu');
    main.dataset.admin = route === 'admin' ? adminTab : ''; 
    document.body.classList.toggle('admin-mode', route === 'admin' && me?.role === 'ADMIN');
    try {
        let html = route === 'forgot' ? forgotPage() : route === 'otp' ? (recoveryEmail ? otpPage() : forgotPage()) : route.startsWith('reset/') ? resetUI(route.slice(6)) : route === 'login' || route === 'register' ? (route === 'register' ? registerPage() : loginPage()) : route === 'home' ? home() : route === 'shop' || route === 'sale' ? shop(route === 'sale') : route.startsWith('product/') ? detail(route.split('/')[1]) : route === 'cart' ? cartPage() : route === 'checkout' ? await checkoutPage() : route.startsWith('success/') ? await orderSuccess(route.slice(8)) : route === 'orders' ? await orders() : route === 'wishlist' ? `<section class="wrap"><h1>YÊU THÍCH</h1>${cards(products.filter(p => wishlist.includes(p.id)))}</section>` : route === 'admin' ? await admin() : home();
        if (seq !== renderSeq)
            return;
        main.innerHTML = html;
        if (route === 'checkout') bindCheckout();
        if (route === 'forgot' || (route === 'otp' && !recoveryEmail)) bindForgot();
        if (route === 'otp' && recoveryEmail) bindOTP();
        if (route === 'login' || route === 'register') bindAuth(route === 'register');
        if (scroll)
            window.scrollTo(0, 0);
        if ($('#filters'))
            $('#filters').onsubmit = e => {
                e.preventDefault();
                filter = Object.fromEntries(new FormData(e.target));
                shopPage = 1;
                render(false);
            };
        if ($('#testAI'))
            $('#testAI').onsubmit = async (e) => {
                e.preventDefault();
                try {
                    let r = await api('chat', { message: e.target.q.value });
                    $('#airesult').textContent = JSON.stringify({ intent: r.intent, confidence: r.confidence, reply: r.reply }, null, 2);
                }
                catch (e) {
                    toast(e.message);
                }
            };
    }
    catch (e) {
        main.innerHTML = `<p class="empty">${esc(e.message)}</p>`;
    }
}
document.addEventListener('click', e => {
    let a = e.target.closest('[data-cat],[data-brand],[data-price]');
    if (!a)
        return;
    e.preventDefault();
    shopPage=1;
    filter = {
        keyword: '', category: a.dataset.cat || '', brand: a.dataset.brand || '', price: a.dataset.price || '', size: '', sort: 'default'
    };
    go('shop');
});
$('#quick').oninput = e => {
    let q = e.target.value.trim().toLowerCase();
    $('#suggest').innerHTML = q ? products.filter(p => [p.name, p.brand, p.category].join(' ').toLowerCase().includes(q)).slice(0, 5).map(p => `<button onclick="$('#suggest').innerHTML='';$('#quick').value='';go('product/${p.id}')">${esc(p.brand)} ${esc(p.name)}</button>`).join('') : '';
};
$('#quick').onkeydown = e => {
    if (e.key === 'Enter') {
        shopPage=1;
        filter.keyword = e.target.value;
        $('#suggest').innerHTML = '';
        go('shop');
    }
};
$('#account').onclick = account;
$('#basket').onclick = () => go('cart');
$('#wish').onclick = () => me ? go('wishlist') : auth();
window.addEventListener('hashchange', () => render());
(async () => {
    try {
        await loadTemplates();
        products = await api('products');
        await refresh();
        await refreshStorefront();
        saveCart();
        render();
    }
    catch (e) {
        main.innerHTML = '<div class="empty">Không kết nối được máy chủ. Chạy python app.py trước.</div>';
    }
})();
