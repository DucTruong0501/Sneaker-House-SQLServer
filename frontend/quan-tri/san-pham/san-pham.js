/**
 * Màn hình quản trị: products.
 */
function editProduct(id) {
    let p = adminProducts.find(x => x.id === id) || {
        name: '', brand: '', category: '', price: 0, old_price: 0, color: '#333333', description: '', active: 1, image: ''
    };
    openModal((
            "<h2>" +
            `${id ? 'Sửa' : 'Thêm'}` +
            " sản phẩm</h2>" +
            "<form id=\"productForm\" class=\"form\">" +
            "<div class=\"formgrid\">" +
            `${[
        ['name', 'Tên', 'text'], ['brand', 'Thương hiệu', 'text'], ['category', 'Danh mục', 'text'], ['price', 'Giá bán', 'number'], ['old_price', 'Giá gốc', 'number'], ['color', 'Màu', 'color'], ...(!id ? [['stock', 'Tồn kho ban đầu mỗi size', 'number']] : []), ['image', 'URL ảnh HTTPS', 'url']
    ].map(([k, l, t]) => `<label>${l}<input name="${k}" type="${k === 'image' ? 'text' : t}" value="${esc(p[k] ?? '')}" ${['stock', 'image'].includes(k) ? '' : 'required'}></label>`).join('')}` +
            "</div>" +
            "<label>Tải ảnh thật (JPEG/PNG)<input type=\"file\" accept=\"image/*\" onchange=\"uploadPhoto(this)\">" +
            "</label>" +
            `<label>Album ảnh (mỗi dòng một URL HTTPS hoặc URL upload)<textarea name="images">${esc((p.images||[]).join('\n'))}</textarea></label>` +
            "<label>Mô tả<textarea name=\"description\">" +
            `${esc(p.description)}` +
            "</textarea>" +
            "</label>" +
            "<label>" +
            "<select name=\"active\">" +
            "<option value=\"1\" " +
            `${p.active ? 'selected' : ''}` +
            ">Hiển thị</option>" +
            "<option value=\"0\" " +
            `${!p.active ? 'selected' : ''}` +
            ">Ẩn</option>" +
            "</select>" +
            "</label>" +
            "<button class=\"dark\">Lưu</button>" +
            "</form>"
        ));
    $('#productForm').onsubmit = async (e) => {
        e.preventDefault();
        let d = Object.fromEntries(new FormData(e.target));
        d.active = d.active === '1';
        d.images = d.images.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
        if (d.stock === '')
            delete d.stock;
        if (!id && d.stock === undefined)
            d.stock = 0;
        if (id)
            d.id = id;
        try {
            await api('admin/products', d);
            products = await api('products');
            modal.close();
            render(false);
            toast('Đã lưu sản phẩm');
        }
        catch (e) {
            toast(e.message);
        }
    };
}
async function uploadPhoto(input) {
    let file = input.files[0];
    if (!file)
        return;
    if (file.size > 4000000)
        return toast('Ảnh tối đa 4 MB');
    let reader = new FileReader();
    reader.onload = async () => {
        try {
            let r = await api('admin/upload', { data: reader.result.split(',')[1] });
            $('#productForm').image.value = r.url;
            toast('Đã tải ảnh, hãy lưu sản phẩm');
        }
        catch (e) {
            toast(e.message);
        }
    };
    reader.readAsDataURL(file);
}
async function renderAdminProducts(ps, os, us, pending, qr) {
    return renderTemplate('san-pham-quan-tri', [
        adTitle('Danh mục sản phẩm', 'Quản lý thông tin, giá, hình ảnh và trạng thái hiển thị.', '<button class="dark" onclick="editProduct()">+ Thêm sản phẩm</button>'),
        adGrid([
        'Sản phẩm', 'Hãng / Danh mục', 'Giá bán', 'Tồn kho', 'Hiển thị', ''
    ], ps.map(p => ({ search: `${p.id} ${p.name} ${p.brand} ${p.category}`, status: p.active ? 'Đang bán' : 'Đã ẩn', cells: [
            `<div class="ad-product"><div>${photo(p)}</div><span><b>${esc(p.name)}</b><small>SKU-${p.id}</small></span></div>`, esc(p.brand) + '<small>' + esc(p.category) + '</small>', money(p.price), stockOf(p), pill(p.active ? 'Đang bán' : 'Đã ẩn', p.active ? 'green' : ''), `<button class="outline" onclick="editProduct(${p.id})">Chỉnh sửa</button>`
        ] })), 'Tên, SKU, hãng...', ['Đang bán', 'Đã ẩn'], [[
            'ID', 'Tên', 'Hãng', 'Danh mục', 'Giá', 'Tồn'
        ], ...ps.map(p => [
            p.id, p.name, p.brand, p.category, p.price, stockOf(p)
        ])])
    ]);
}
