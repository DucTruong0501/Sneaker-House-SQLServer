/** Danh sách, bộ lọc và sắp xếp sản phẩm. */

let shopPage = 1;
const shopPageSize = 24;
function setShopPage(page){shopPage=page;render();}
function shop(sale = false) {
    let list = products.filter(p => (!sale || p.old_price > p.price) && (!filter.keyword || [p.name, p.brand, p.category].join(' ').toLowerCase().includes(filter.keyword.toLowerCase())) && (!filter.category || p.category === filter.category) && (!filter.brand || p.brand === filter.brand) && (!filter.price || p.price <= Number(filter.price)) && (!filter.color || p.color === filter.color) && (!filter.size || p.variants.some(v => v.size === Number(filter.size) && v.stock > 0)));
    if (filter.sort === 'asc')
        list.sort((a, b) => a.price - b.price);
    if (filter.sort === 'desc')
        list.sort((a, b) => b.price - a.price);
    const pageCount=Math.max(1,Math.ceil(list.length/shopPageSize));
    shopPage=Math.min(pageCount,Math.max(1,shopPage));
    const shown=list.slice((shopPage-1)*shopPageSize,shopPage*shopPageSize);
    const opts = (values, v) => values.map(x => `<option ${String(x) === String(v) ? 'selected' : ''}>${esc(x)}</option>`).join('');
    return renderTemplate('danh-sach-san-pham', [
        sale ? saleBanner() : '',
        sale ? 'Mega Sale' : 'Sản phẩm',
        sale ? 'SNEAKER HOUSE MEGA SALE' : 'TẤT CẢ SẢN PHẨM',
        list.length,
        esc(filter.keyword),
        opts([...new Set(products.map(p => p.category))], filter.category),
        opts([...new Set(products.map(p => p.brand))], filter.brand),
        [1000000, 1500000, 2000000, 3000000].map(x => `<option value="${x}" ${String(x) === filter.price ? 'selected' : ''}>Dưới ${money(x)}</option>`).join(''),
        opts([
        36, 37, 38, 39, 40, 41, 42, 43, 44
    ], filter.size),
        [...new Set(products.map(p=>p.color))].map(c=>`<option value="${esc(c)}" ${filter.color===c?'selected':''}>${esc(products.find(p=>p.color===c).name.split(' – ').pop())}</option>`).join(''),
        filter.sort === 'asc' ? 'selected' : '',
        filter.sort === 'desc' ? 'selected' : '',
        cards(shown),
        shopPage-1,
        shopPage===1?'disabled':'',
        shopPage,
        pageCount,
        shopPage+1,
        shopPage===pageCount?'disabled':''
    ]);
}

function resetFilters() {
    shopPage=1;
    filter = {
        keyword: '', category: '', brand: '', price: '', size: '', sort: 'default'
    };
    render(false);
}
