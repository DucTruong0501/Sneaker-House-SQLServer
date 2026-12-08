/** Chọn size, giỏ hàng và yêu thích. */

function chooseSize(el, s) {
    selectedSize = s;
    document.querySelectorAll('.size').forEach(x => x.classList.remove('active'));
    el.classList.add('active');
}

function addCart(id) {
    if (!selectedSize)
        return toast('Vui lòng chọn size');
    let p = find(id);
    let v = p.variants.find(x => x.size === selectedSize);
    let line = cart.find(x => x.id === id && x.size === selectedSize);
    if ((line?.qty || 0) >= v.stock)
        return toast('Không đủ tồn kho');
    if (line)
        line.qty++;
    else
        cart.push({ id, size: selectedSize, qty: 1 });
    saveCart();
    toast('Đã thêm vào giỏ hàng');
}

async function toggleWish(id) {
    if (!me)
        return auth();
    try {
        wishlist = await api('wishlist', { id });
        toast(wishlist.includes(id) ? 'Đã lưu yêu thích' : 'Đã bỏ yêu thích');
        if (!location.hash.startsWith('#product/'))
            render(false);
    }
    catch (e) {
        toast(e.message);
    }
}
