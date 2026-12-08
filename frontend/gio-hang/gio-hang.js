/** Cart is checked against the current catalog; checkout checks again on SQL Server. */
function cartStock(line) {
    return find(line.id)?.variants.find(v => v.size === Number(line.size))?.stock || 0;
}
function cartTotal() {
    return cart.reduce((total, line) => total + (find(line.id)?.price || 0) * line.qty, 0);
}
function cartValid() {
    return cart.length > 0 && cart.every(line => Number.isInteger(line.qty) && line.qty > 0 && line.qty <= Math.min(99, cartStock(line)));
}
function cartPage() {
    return renderTemplate('gio-hang', [
        cart.map((line, index) => {
            const p = find(line.id), stock = cartStock(line);
            return `<article class="flow-line"><a class="flow-photo" href="#product/${line.id}">${p ? photo(p) : 'Không còn bán'}</a>
                <div><small>${esc(p?.brand || '')}</small><h3>${esc(p?.name || 'Sản phẩm không còn bán')}</h3><p>EU ${line.size} · ${money(p?.price || 0)}</p>
                <small class="${stock < line.qty ? 'flow-error' : ''}">${stock < line.qty ? 'Cần giảm số lượng hoặc xóa sản phẩm' : `Còn ${stock} đôi`}</small></div>
                <div class="flow-qty"><button onclick="changeQty(${index},${line.qty-1})" aria-label="Giảm">−</button><input aria-label="Số lượng" type="number" min="1" max="${Math.min(stock,99)}" value="${line.qty}" onchange="changeQty(${index},this.value)"><button onclick="changeQty(${index},${line.qty+1})" aria-label="Tăng" ${line.qty >= stock ? 'disabled' : ''}>+</button></div>
                <div><b>${money((p?.price || 0)*line.qty)}</b><br><button class="outline" onclick="removeCart(${index})">Xóa</button></div></article>`;
        }).join('') || '<div class="empty">Giỏ hàng trống.</div>',
        money(cartTotal()),
        cartValid() ? '' : 'disabled'
    ]);
}
function changeQty(i, value) {
    if (!cart[i]) return;
    const max = Math.min(99, cartStock(cart[i]));
    if (!max) return toast('Sản phẩm đã hết hàng, vui lòng xóa khỏi giỏ.');
    const requested = Math.floor(Number(value) || 1);
    cart[i].qty = Math.max(1, Math.min(max, requested));
    if (requested > max) toast('Chỉ còn ' + max + ' đôi trong kho');
    saveCart();
    render(false);
}
function removeCart(i) {
    cart.splice(i, 1);
    saveCart();
    render(false);
}
