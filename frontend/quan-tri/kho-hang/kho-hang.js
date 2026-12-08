/**
 * Màn hình quản trị: inventory.
 */
function adStock(id) {
    let p = adminProducts.find(x => x.id === id);
    openModal((
            "<h2>Điều chỉnh kho</h2>" +
            "<p>" +
            `${esc(p.name)}` +
            " · " +
            `${esc(p.brand)}` +
            "</p>" +
            "<form class=\"form\" id=\"stockForm\">" +
            "<label>Size<select name=\"size\">" +
            `${p.variants.map(v => `<option value="${v.size}">${v.size} (hiện còn ${v.stock})</option>`).join('')}` +
            "</select>" +
            "</label>" +
            "<label>Số lượng thay đổi (+ nhập, − xuất)<input name=\"delta\" type=\"number\" required>" +
            "</label>" +
            "<label>Lý do<textarea name=\"reason\" required maxlength=\"300\" placeholder=\"Nhập lô hàng, kiểm kê chênh lệch...\">" +
            "</textarea>" +
            "</label>" +
            "<button class=\"dark\">Lưu điều chỉnh</button>" +
            "</form>"
        ));
    $('#stockForm').onsubmit = async (e) => {
        e.preventDefault();
        try {
            await api('admin/inventory', { id, ...Object.fromEntries(new FormData(e.target)) });
            products = await api('products');
            modal.close();
            toast('Đã cập nhật tồn kho');
            render(false);
        }
        catch (e) {
            toast(e.message);
        }
    };
}
function adInventoryOverview(ps) {
    let active = ps.filter(p => p.active);
    let variants = active.flatMap(p => p.variants);
    let counts = [variants.filter(v => v.stock === 0).length, variants.filter(v => v.stock > 0 && v.stock <= 2).length, variants.filter(v => v.stock > 2).length];
    let brands = [...new Set(active.map(p => p.brand))];
    return (
            "<div class=\"ad-split\">" +
            `${adPanel('Sức khỏe tồn kho (sản phẩm đang bán)', adDonut(['Hết hàng', 'Sắp hết (1–2)', 'Đủ hàng'].map((label, i) => ({ label, value: counts[i], color: ['#c52246', '#e8a029', '#0e937c'][i] })), 'biến thể'))}` +
            `${adPanel('Tồn theo thương hiệu', adBars(brands.map(label => ({ label, value: sum(active.filter(p => p.brand === label), stockOf) })).sort((a, b) => b.value - a.value)))}` +
            "</div>"
        );
}
async function renderAdminInventory(ps, os, us, pending, qr) {
    let logs = await api('admin/inventory');
    return renderTemplate('kho-hang', [
        adTitle('Kho hàng & biến thể', 'Nhập hàng, điều chỉnh chênh lệch theo size và lưu lý do.'),
        stat('Tổng tồn', sum(ps, stockOf), 'Đôi giày trong kho', '▦'),
        stat('Size sắp hết', sum(ps, p => p.variants.filter(v => v.stock <= 2 && v.stock > 0).length), 'Tồn 1–2 đôi', '!'),
        stat('Size hết hàng', sum(ps, p => p.variants.filter(v => !v.stock).length), 'Tồn bằng 0', '×'),
        adInventoryOverview(ps),
        adGrid(['Sản phẩm', 'Tồn tổng', 'Tồn theo size', ''], ps.map(p => ({ search: `${p.id} ${p.name} ${p.brand}`, status: low(p) ? 'Cần nhập hàng' : 'Đủ hàng', cells: [`<b>${esc(p.name)}</b><small>${esc(p.brand)} · SKU-${p.id}</small>`, stockOf(p), `<div class="ad-sizes">${p.variants.map(v => `<span class="${v.stock <= 2 ? 'warn' : ''}">${v.size}<b>${v.stock}</b></span>`).join('')}</div>`, `<button class="outline" onclick="adStock(${p.id})">Điều chỉnh</button>`] })), 'Tên sản phẩm, SKU...', ['Cần nhập hàng', 'Đủ hàng']),
        adPanel('Nhật ký điều chỉnh gần đây', table([
        'Sản phẩm', 'Size', 'Trước → Sau', 'Lý do', 'Người thực hiện', 'Thời gian UTC'
    ], logs.map(r => [
        esc(r.name), r.size, `${r.before_qty} → ${r.after_qty}`, esc(r.reason), esc(r.operator), esc(r.created)
    ])))
    ]);
}
