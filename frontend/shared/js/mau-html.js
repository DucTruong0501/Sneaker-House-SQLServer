/** Tải HTML riêng, thay vị trí dữ liệu đã được escape; không dùng eval. */
const TEMPLATE_PATHS = {
    "trang-chu": "/trang-chu/trang-chu.html",
    "danh-sach-san-pham": "/san-pham/danh-sach-san-pham.html",
    "the-san-pham": "/san-pham/the-san-pham.html",
    "chi-tiet-san-pham": "/chi-tiet-san-pham/chi-tiet-san-pham.html",
    "gio-hang": "/gio-hang/gio-hang.html",
    "thanh-toan": "/thanh-toan/thanh-toan.html",
    "dat-hang-thanh-cong": "/thanh-toan/dat-hang-thanh-cong.html",
    "don-hang-cua-toi": "/tai-khoan/don-hang-cua-toi.html",
    "khung-quan-tri": "/quan-tri/khung-quan-tri.html",
    "tong-quan": "/quan-tri/tong-quan/tong-quan.html",
    "don-hang": "/quan-tri/don-hang/don-hang.html",
    "doi-soat": "/quan-tri/doi-soat/doi-soat.html",
    "san-pham-quan-tri": "/quan-tri/san-pham/san-pham-quan-tri.html",
    "kho-hang": "/quan-tri/kho-hang/kho-hang.html",
    "khach-hang": "/quan-tri/khach-hang/khach-hang.html",
    "khuyen-mai": "/quan-tri/khuyen-mai/khuyen-mai.html",
    "bao-cao": "/quan-tri/bao-cao/bao-cao.html",
    "huan-luyen-ai": "/quan-tri/huan-luyen-ai/huan-luyen-ai.html",
    "bang-huan-luyen": "/quan-tri/huan-luyen-ai/bang-huan-luyen.html",
    "loi-nhuan": "/quan-tri/loi-nhuan/loi-nhuan.html",
    "phieu-nhap": "/quan-tri/phieu-nhap/phieu-nhap.html",
    "dang-nhap": "/xac-thuc/dang-nhap.html",
    "dang-ky": "/xac-thuc/dang-ky.html",
    "danh-muc": "/quan-tri/danh-muc/danh-muc.html",
    "thuong-hieu": "/quan-tri/thuong-hieu/thuong-hieu.html",
    "nha-cung-cap": "/quan-tri/nha-cung-cap/nha-cung-cap.html",
    "banner": "/quan-tri/banner/banner.html",
    "quen-mat-khau": "/xac-thuc/quen-mat-khau.html",
    "khoi-phuc-mat-khau": "/xac-thuc/khoi-phuc-mat-khau.html",
    "goi-y-san-pham": "/tro-ly-ai/goi-y-san-pham.html"
};
const templateCache = Object.create(null);
async function loadTemplates() {
    await Promise.all(Object.entries(TEMPLATE_PATHS).map(async ([key,url]) => {
        const response = await fetch(url);
        if (!response.ok) throw new Error('Không tải được giao diện: '+key);
        templateCache[key] = await response.text();
    }));
}
function renderTemplate(key, values = []) {
    if (!(key in templateCache)) throw new Error('Thiếu mẫu HTML: '+key);
    return templateCache[key].replace(/\{\{(\d+)\}\}/g, (_, i) => String(values[Number(i)] ?? ''));
}
