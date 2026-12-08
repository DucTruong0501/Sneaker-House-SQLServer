/**
 * Quản lý tập dữ liệu, huấn luyện và kiểm thử AI.
 */
async function adAiOverview() {
    let [r, p] = await Promise.all([api('admin/model'), api('admin/phobert')]);
    let metrics = Object.entries(r.per_label || {}).map(([label, m]) => ({ label, value: Math.round(m.f1 * 100) }));
    return ("<div class=\"ad-kpis ad-kpis-four\">" +
        `${stat('Dataset đã huấn luyện', r.samples, 'Mẫu tiếng Việt', '▤')}` +
        `${stat('Accuracy', (r.accuracy * 100).toFixed(1) + '%', 'Tập kiểm thử', '✓')}` +
        `${stat('Macro F1', (r.macro_f1 * 100).toFixed(1) + '%', 'Trung bình các nhãn', '↗')}` +
        `${stat('PhoBERT', p.running ? 'Đang chạy' : p.metrics ? 'Có kết quả' : 'Chưa huấn luyện', 'Trạng thái thực tế', '✦')}` +
        "</div>" +
        "<div class=\"ad-split\">" +
        `${adPanel('F1-score theo ý định', adBars(metrics, '%'))}` +
        `${adPanel('Phân chia dữ liệu', adDonut([{ label: 'Train', value: r.train, color: '#c52246' }, { label: 'Test', value: r.test, color: '#287cbd' }], 'mẫu') + '<p class="ad-note">Chỉ số từ tập dữ liệu mẫu, không đại diện độ chính xác thực tế ngoài tập kiểm thử.</p>')}` +
        "</div>");
}
async function saveDataset() {
    try {
        await api('admin/dataset', { csv: $('#dataset').value });
        toast('Đã lưu dataset. Cần huấn luyện lại để áp dụng.');
    }
    catch (e) {
        toast(e.message);
    }
}
async function trainModel() {
    try {
        let r = await api('admin/train', {});
        toast('Huấn luyện xong: ' + (r.accuracy * 100).toFixed(1) + '% accuracy');
        render(false);
    }
    catch (e) {
        toast(e.message);
    }
}
async function phobertStatus() {
    try {
        let r = await api('admin/phobert');
        $('#phobertLog').textContent = (r.running ? 'Đang chạy' : 'Không chạy') + '\n' + JSON.stringify(r.metrics, null, 2) + '\n' + r.log;
    }
    catch (e) {
        toast(e.message);
    }
}
async function phobertStart() {
    try {
        await api('admin/phobert', {});
        phobertStatus();
    }
    catch (e) {
        toast(e.message);
    }
}
async function renderAdminAi() {
    return renderTemplate('huan-luyen-ai', [
        adTitle('Trung tâm AI', 'Theo dõi mô hình, quản lý dataset và đánh giá kết quả.'),
        await adAiOverview(),
        await renderMatrix(),
        await renderTrainingPanel()
    ]);
}
async function renderTrainingPanel() {
    let [m, d] = await Promise.all([api('admin/model'), api('admin/dataset')]);
    return renderTemplate('bang-huan-luyen', [
        esc(m.model),
        m.samples,
        (100 * m.accuracy).toFixed(1),
        (100 * m.macro_f1).toFixed(1),
        m.train,
        m.test,
        esc(m.trained_at),
        table(['Nhãn', 'Precision', 'Recall', 'F1'], Object.entries(m.per_label).map(([k, v]) => [esc(k), v.precision.toFixed(2), v.recall.toFixed(2), v.f1.toFixed(2)])),
        esc(d.csv)
    ]);
}
async function renderMatrix() {
    const m = await api('admin/model');
    const labels = m.labels || [];
    const matrix = m.confusion_matrix || [];
    if (!matrix.length)
        return '';
    const names = {
        CHECK_STOCK: 'Tồn kho', FIND_PROMOTION: 'Ưu đãi', RECOMMEND_PRODUCT: 'Tư vấn', RETURN_POLICY: 'Đổi trả', SEARCH_PRODUCT: 'Tìm giày', TRACK_ORDER: 'Đơn hàng'
    };
    const max = Math.max(1, ...matrix.flat());
    return adPanel('Ma trận nhầm lẫn — Naive Bayes', ("<p class=\"ad-note\">Hàng: nhãn thực tế · Cột: dự đoán. Đường chéo là dự đoán đúng. Tổng " +
        `${m.test}` +
        " mẫu kiểm thử.</p>" +
        "<div class=\"matrix-wrap\">" +
        "<table class=\"confusion\">" +
        "<thead>" +
        "<tr>" +
        "<th>Thực tế ↓ / Dự đoán →</th>" +
        `${labels.map(x => `<th>${esc(names[x] || x)}</th>`).join('')}` +
        "</tr>" +
        "</thead>" +
        "<tbody>" +
        `${matrix.map((row, i) => ("<tr>" +
            "<th>" +
            `${esc(names[labels[i]] || labels[i])}` +
            "</th>" +
            `${row.map((v, j) => `<td style="background:${i === j ? 'rgba(22,101,52,' : 'rgba(185,28,28,'}${v / max * .75 + .04});color:${v / max > .6 ? 'white' : 'inherit'}">${v}</td>`).join('')}` +
            "</tr>")).join('')}` +
        "</tbody>" +
        "</table>" +
        "</div>"));
}
