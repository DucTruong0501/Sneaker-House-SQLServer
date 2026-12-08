/**
 * Khung quản trị, kiểm tra quyền, điều hướng và thẻ KPI.
 */
function pill(t, kind = '') {
    return `<span class="ad-pill ${kind}">${esc(t)}</span>`;
}
function stat(label, value, note, icon) {
    return `<div class="ad-stat"><div><span>${esc(label)}</span><i>${icon}</i></div><strong>${value}</strong><small>${esc(note)}</small></div>`;
}
function adPanel(title, content, extra = '') {
    return `<section class="ad-panel"><div class="ad-panel-head"><h3>${title}</h3>${extra}</div>${content}</section>`;
}
async function admin() {
    if (me?.role !== 'ADMIN')
        return '<div class="empty">Không có quyền truy cập.</div>';
    let [ps, os, us] = await Promise.all(['products', 'orders', 'users'].map(x => api('admin/' + x)));
    os.sort((a, b) => b.created.localeCompare(a.created) || b.id - a.id);
    adData = { ps, os, us };
    adminProducts = ps;
    let content = await adContent();
    return renderTemplate('khung-quan-tri', [
        ADM.map(([id, ico, t]) => (
                "<button class=\"" +
                `${adminTab === id ? 'on' : ''}` +
                "\" onclick=\"adSelect('" +
                `${id}` +
                "')\">" +
                "<i>" +
                `${ico}` +
                "</i>" +
                `${t}` +
                `${id === 'orders' && os.some(o => o.status === 'Chờ xác nhận') ? `<b>${os.filter(o => o.status === 'Chờ xác nhận').length}</b>` : ''}` +
                "</button>"
            )).join(''),
        esc(ADM.find(a => a[0] === adminTab)?.[2] || 'Tổng quan'),
        esc(me.name),
        content
    ]);
}
async function adLogout() {
    await api('logout', {});
    await refresh();
    go('home');
}
function adTitle(t, d, action = '') {
    return `<div class="ad-title"><div><h1>${t}</h1><p>${d}</p></div>${action}</div>`;
}
