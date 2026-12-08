/** Trang chủ và các khu vực khuyến mãi. */

function home() {
    return renderTemplate('trang-chu', [
        shoe('#f0ede7'),
        ['Sneakers', 'Lifestyle', 'Chạy bộ', 'Bóng rổ'].map((x, i) => `<a class="cat" href="#shop" data-cat="${x}"><span>0${i + 1} / COLLECTION</span>${x}</a>`).join(''),
        cards(products.filter(p => p.old_price > p.price).slice(0, 8))
    ]);
}
