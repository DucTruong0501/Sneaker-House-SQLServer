/** Phiếu nhập nhiều dòng, ghi nhận kho và giá mua gần nhất. */
let receiptRows = [];
async function renderReceiving() {
    receiptRows = await api('admin/receiving');
    return renderTemplate('phieu-nhap', [
        adTitle('Phiếu nhập hàng', 'Phiếu đã ghi sổ không sửa trực tiếp. Tồn kho và giá vốn được cập nhật cùng giao dịch.', '<button class="dark" onclick="newReceipt()">+ Lập phiếu nhập</button>'),
        adGrid([
            'Phiếu', 'Nhà cung cấp', 'Ngày nhập', 'Số đôi', 'Tổng giá nhập', ''
        ], receiptRows.map(r => ({ search: r.reference + ' ' + r.supplier, status: 'Đã ghi sổ', cells: [
                esc(r.reference), esc(r.supplier), esc(r.created), sum(r.lines, l => l.qty), money(sum(r.lines, l => l.qty * l.unit_cost)), `<button class="outline" onclick="receiptDetail(${r.id})">Chi tiết</button>`
            ] })), 'Mã phiếu, nhà cung cấp', ['Đã ghi sổ'])
    ]);
}
function receiptDetail(id) {
    const r = receiptRows.find(x => x.id === id);
    if (!r)
        return;
    openModal(("<h2>Phiếu " +
        `${esc(r.reference)}` +
        "</h2>" +
        "<p>" +
        `${esc(r.supplier)}` +
        " • " +
        `${esc(r.created)}` +
        "</p>" +
        `${table(['Sản phẩm', 'Size', 'SL', 'Giá nhập'], r.lines.map(l => [esc(l.name), l.size, l.qty, money(l.unit_cost)]))}` +
        "<p>" +
        `${esc(r.note)}` +
        "</p>"));
}
function receiptLine() {
    return ("<div class=\"receive-line\">" +
        "<select name=\"product_id\" required>" +
        `${adminProducts.map(p => `<option value="${p.id}">${esc(p.brand + ' ' + p.name)}</option>`).join('')}` +
        "</select>" +
        "<select name=\"size\">" +
        `${Array.from({ length: 9 }, (_, i) => `<option>${i + 36}</option>`).join('')}` +
        "</select>" +
        "<input name=\"qty\" aria-label=\"Số lượng\" type=\"number\" min=\"1\" max=\"100000\" value=\"1\" required>" +
        "<input name=\"unit_cost\" aria-label=\"Giá nhập một đôi\" type=\"number\" min=\"0\" placeholder=\"Giá nhập/đôi\" required>" +
        "<button type=\"button\" class=\"outline\" onclick=\"this.closest('.receive-line').remove()\">Xóa</button>" +
        "</div>");
}
async function newReceipt() {
    try {
        const suppliers = (await api('admin/suppliers')).filter(s => s.active);
        if (!suppliers.length)
            return toast('Tạo nhà cung cấp trước khi nhập hàng');
        openModal(("<h2>Phiếu nhập hàng mới</h2>" +
            "<form id=\"receiveForm\" class=\"form\">" +
            "<label>Nhà cung cấp<select name=\"supplier_id\">" +
            `${suppliers.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}` +
            "</select>" +
            "</label>" +
            "<label>Mã phiếu / chứng từ<input name=\"reference\" required maxlength=\"100\">" +
            "</label>" +
            "<label>Ghi chú<input name=\"note\">" +
            "</label>" +
            "<div class=\"receive-head\">Sản phẩm • Size • Số lượng • Giá nhập/đôi</div>" +
            "<div id=\"receiptLines\">" +
            `${receiptLine()}` +
            "</div>" +
            "<button type=\"button\" class=\"outline\" onclick=\"$('#receiptLines').insertAdjacentHTML('beforeend',receiptLine())\">+ Thêm dòng</button>" +
            "<button class=\"dark\">Ghi sổ và nhập kho</button>" +
            "</form>"));
        $('#receiveForm').onsubmit = async (e) => {
            e.preventDefault();
            const f = e.target;
            const lines = [...f.querySelectorAll('.receive-line')].map(r => Object.fromEntries([...r.querySelectorAll('input,select')].map(x => [x.name, x.value])));
            try {
                await api('admin/receiving', { supplier_id: f.supplier_id.value, reference: f.reference.value, note: f.note.value, lines });
                modal.close();
                products = await api('products');
                render(false);
                toast('Đã ghi sổ nhập hàng');
            }
            catch (err) {
                toast(err.message);
            }
        };
    }
    catch (e) {
        toast(e.message);
    }
}
