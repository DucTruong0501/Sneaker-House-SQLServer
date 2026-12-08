/** Trạng thái đăng nhập và menu tài khoản. */

async function refresh() {
    const previous = me;
    me = await api('me');
    const nextKey = me ? 'sh-cart-user-'+me.id : 'sh-cart-guest';
    if (typeof cartStorageKey !== 'undefined' && cartStorageKey !== nextKey) {
        const oldCart = cart;
        cart = JSON.parse(localStorage.getItem(nextKey) || '[]');
        if (!previous && me && me.role==='CUSTOMER' && oldCart.length && !cart.length && cartStorageKey==='sh-cart-guest') {
            cart = oldCart; localStorage.removeItem('sh-cart-guest');
        }
        cartStorageKey = nextKey; saveCart();
        if (typeof resetChat==='function') resetChat();
        if (typeof checkoutKey!=='undefined') checkoutKey='';
    }
    wishlist = me ? await api('wishlist') : [];
    $('#account').textContent = me ? me.name : 'Tài khoản';
}

function account() {
    if (!me)
        return auth();
    openModal((
            "<h2>" +
            `${esc(me.name)}` +
            "</h2>" +
            "<p>" +
            `${esc(me.email)}` +
            " • " +
            `${esc(me.role)}` +
            "</p>" +
            "<div class=\"form\">" +
            `${me.role === 'ADMIN' ? '<button class="dark" onclick="modal.close();go(\'admin\')">Quản trị Admin</button>' : '<button class="outline" onclick="modal.close();go(\'orders\')">Đơn hàng</button><button class="outline" onclick="modal.close();go(\'wishlist\')">Sản phẩm yêu thích</button>'}` +
            "<button class=\"outline\" onclick=\"logout()\">Đăng xuất</button>" +
            "</div>"
        ));
}

async function logout() {
    await api('logout', {});
    await refresh();
    modal.close();
    go('home');
}
