/** Quản lý danh mục, thương hiệu, banner và nhà cung cấp. */
const masterConfigs = {};
const masterTemplates = {};
let masterRows = [];
async function renderMaster(kind) {
    const [title, fields] = masterConfigs[kind];
    masterRows = await api('admin/' + kind);
    return renderTemplate(masterTemplates[kind], [
        adTitle(title, 'Quản lý dữ liệu và trạng thái hiển thị. Banner chỉ xuất hiện ở trang Mega Sale; trang chủ được giữ nguyên.', `<button class="dark" onclick="editMaster('${kind}')">+ Thêm mới</button>`),
        adGrid([...fields.map(f => f[1]), 'Trạng thái', 'Thao tác'], masterRows.map(r => ({
            search: fields.map(f => r[f[0]]).join(' '), status: r.active ? 'Hoạt động' : 'Tạm ẩn',
            cells: [...fields.map(f => f[0] === 'image' ? `<img class="banner-thumb" src="${esc(r.image)}" alt="Banner">` : esc(r[f[0]])), pill(r.active ? 'Hoạt động' : 'Tạm ẩn', r.active ? 'green' : ''), `<button class="outline" onclick="editMaster('${kind}',${r.id})">Chỉnh sửa</button>`]
        })), 'Tìm kiếm...', ['Hoạt động', 'Tạm ẩn'])
    ]);
}
function editMaster(kind, id) {
    const [title, fields] = masterConfigs[kind];
    const row = masterRows.find(x => x.id === id) || {};
    openModal(("<h2>" +
        `${title}` +
        "</h2>" +
        "<form id=\"masterForm\" class=\"form\">" +
        `${fields.map(([key, label]) => ("<label>" +
            `${label}` +
            "<input name=\"" +
            `${key}` +
            "\" value=\"" +
            `${esc(row[key] ?? (key === 'priority' ? 0 : ''))}` +
            "\" " +
            `${['name', 'title', 'image'].includes(key) ? 'required' : ''}` +
            " " +
            `${key === 'priority' ? 'type="number"' : ''}` +
            ">" +
            "</label>")).join('')}` +
        "\n        " +
        `${kind === 'banners' ? '<label>Tải ảnh banner<input type="file" accept="image/*" onchange="uploadMasterImage(this)"></label>' : ''}` +
        "\n        <label>Trạng thái<select name=\"active\">" +
        "<option value=\"1\">Hoạt động</option>" +
        "<option value=\"0\" " +
        `${row.active === false || row.active === 0 ? 'selected' : ''}` +
        ">Tạm ẩn</option>" +
        "</select>" +
        "</label>" +
        "<button class=\"dark\">Lưu thay đổi</button>" +
        "</form>"));
    $('#masterForm').onsubmit = async (e) => {
        e.preventDefault();
        const d = Object.fromEntries(new FormData(e.target));
        d.active = d.active === '1';
        if (id)
            d.id = id;
        try {
            await api('admin/' + kind, d);
            await refreshStorefront();
            products = await api('products');
            modal.close();
            render(false);
            toast('Đã lưu');
        }
        catch (err) {
            toast(err.message);
        }
    };
}
async function uploadMasterImage(input) {
    const f = input.files[0];
    if (!f || f.size > 4000000)
        return toast('Ảnh tối đa 4 MB');
    const reader = new FileReader();
    reader.onload = async () => {
        try {
            const r = await api('admin/upload', { data: reader.result.split(',')[1] });
            $('#masterForm').image.value = r.url;
        }
        catch (e) {
            toast(e.message);
        }
    };
    reader.readAsDataURL(f);
}
