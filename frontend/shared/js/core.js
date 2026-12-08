const $ = s => document.querySelector(s);
const main = $('#main');
const modal = $('#modal');
const chat = $('#chat');
let products = [];
let me = null;
let wishlist = [];
let cartStorageKey = 'sh-cart-guest';
let cart = JSON.parse(localStorage.getItem(cartStorageKey) || '[]');
let recent = JSON.parse(localStorage.getItem('sh-recent') || '[]');
let filter = {
    keyword: '', category: '', brand: '', price: '', size: '', sort: 'default'
};
let selectedSize = null;
let adminTab = 'dashboard';
const money = n => Number(n).toLocaleString('vi-VN') + ' ₫';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));
const find = id => products.find(p => p.id === Number(id));
async function api(url, body) {
    let res = await fetch('/api/' + url, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    let data = await res.json();
    if (!res.ok)
        throw Error(data.error || 'Lỗi API');
    return data;
}
function toast(t) {
    let e = $('#toast');
    e.textContent = t;
    e.style.display = 'block';
    clearTimeout(window.tt);
    window.tt = setTimeout(() => e.style.display = 'none', 3500);
}
function go(x) {
    if (location.hash === '#' + x)
        render();
    else
        location.hash = x;
}
function saveCart() {
    localStorage.setItem(cartStorageKey, JSON.stringify(cart));
    $('#count').textContent = cart.reduce((s, x) => s + x.qty, 0);
}
function openModal(html) {
    $('#modalbody').innerHTML = html;
    if (!modal.open)
        modal.showModal();
}
function table(headers, rows) {
    return (
            "<div class=\"tablebox\">" +
            "<table>" +
            "<thead>" +
            "<tr>" +
            `${headers.map(h => `<th>${esc(h)}</th>`).join('')}` +
            "</tr>" +
            "</thead>" +
            "<tbody>" +
            `${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}` +
            "</tbody>" +
            "</table>" +
            "</div>"
        );
}
