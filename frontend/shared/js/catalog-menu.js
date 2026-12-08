/** Only change menu entries after Admin edits data; the approved layout stays intact. */
let storefrontData = null;
async function refreshStorefront() {
    try {
        const data = await api('storefront');
        storefrontData = data;
        const groups = document.querySelectorAll('.mega > div');
        if (groups.length < 3) return;
        const originalCats = ['Sneakers','Lifestyle','Chạy bộ','Bóng rổ'];
        const originalBrands = ['Nike','Adidas','PUMA','New Balance','Asics'];
        const ordered = (rows, original) => [...original.filter(x=>rows.some(r=>r.name===x)),...rows.map(r=>r.name).filter(x=>!original.includes(x))];
        groups[0].innerHTML = '<b>KHÁM PHÁ</b><a data-cat="" href="#shop">Tất cả sản phẩm</a>' + ordered(data.categories,originalCats).map(x=>`<a data-cat="${esc(x)}" href="#shop">${esc(x)}</a>`).join('');
        groups[1].innerHTML = '<b>THƯƠNG HIỆU</b>' + ordered(data.brands,originalBrands).map(x=>`<a data-brand="${esc(x)}" href="#shop">${esc(x.toUpperCase())}</a>`).join('');
    } catch (err) { console.warn('Menu data:',err.message); }
}
function saleBanner() {
    // The approved homepage hero is intentionally independent of Admin banners.
    const b=storefrontData?.banners?.[0];
    return b?`<section class="flow-sale-banner"><img src="${esc(b.image)}" alt="${esc(b.title)}"><div><h2>${esc(b.title)}</h2><p>${esc(b.subtitle)}</p></div></section>`:'';
}
