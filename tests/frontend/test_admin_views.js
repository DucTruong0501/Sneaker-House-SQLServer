/** Render every Admin page with controlled fixture data, without a browser. */
const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const ctx = vm.createContext({
    console,
    me: { id: 1, name: 'Admin', role: 'ADMIN' },
    adminTab: 'dashboard',
    window: {},
    esc: s => String(s ?? '').replace(/[&<>"']/g, x => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x])),
    money: n => Number(n).toLocaleString('vi-VN') + ' ₫',
    table: (h, rows) => '<table>' + rows.map(r => '<tr>' + r.map(x => '<td>' + x + '</td>').join('') + '</tr>').join('') + '</table>',
    photo: p => '<img alt="' + p.name + '">',
    api: async p => {
        if (p === 'admin/products') return [{id: 1, name: 'Test shoe', brand: 'Nike', category: 'Lifestyle', active: 1, price: 1000, old_price: 2000, variants: [{size:40,stock:2}]}];
        if (p === 'admin/users') return [{id:2,name:'Customer',email:'test@example.invalid',role:'CUSTOMER'}];
        if (p === 'admin/orders') return [{id: 1,user_id:2,status:'Chờ xác nhận',payment_status:'UNPAID',payment_method:'BANK_QR',address:'Test',total:1000,discount:0,created:new Date().toISOString().slice(0,10)+' 00:00:00',items:[{product_id:1,name:'Test shoe',qty:1,size:40,price:1000}]}];
        if (p === 'admin/model') return {model:'Naive Bayes',samples:156,accuracy:1,macro_f1:1,train:120,test:36,per_label:{}};
        if (p === 'admin/dataset') return {csv:'text,label\nhello,SEARCH_PRODUCT'};
        if (p === 'admin/phobert') return {running:false,metrics:null,log:''};
        if (['admin/receipts','admin/inventory','admin/vouchers','admin/margin','admin/receiving','admin/suppliers','admin/categories','admin/brands','admin/banners'].includes(p)) return [];
        throw new Error('Unexpected endpoint: '+p);
    }
});
vm.runInContext(fs.readFileSync('frontend/shared/js/mau-html.js','utf8'),ctx);
const paths=vm.runInContext('TEMPLATE_PATHS',ctx);
for(const [key,url] of Object.entries(paths)){ctx.templateKey=key;ctx.templateValue=fs.readFileSync('frontend'+url,'utf8');vm.runInContext('templateCache[templateKey]=templateValue',ctx);}
const html = fs.readFileSync('frontend/index.html','utf8');
for (const m of html.matchAll(/<script src="(\/quan-tri\/[^\"]+)"/g)) vm.runInContext(fs.readFileSync('frontend'+m[1],'utf8'),ctx);
(async () => {
    const pages = {dashboard:'Trung tâm điều hành',orders:'Quản lý đơn hàng',payments:'Đối soát thanh toán',products:'Danh mục sản phẩm',inventory:'Kho hàng',users:'Khách hàng',vouchers:'Khuyến mãi',reports:'Phân tích kinh doanh',ai:'Trung tâm AI',margin:'Lợi nhuận',receiving:'Phiếu nhập hàng',suppliers:'Nhà cung cấp',categories:'Danh mục',brands:'Thương hiệu',banners:'Banner'};
    for (const [tab,title] of Object.entries(pages)) {
        ctx.adminTab = tab;
        const result = await vm.runInContext('admin()',ctx);
        assert.ok(result.includes(title),tab);
        assert.ok(result.includes('ad-shell'),tab);
        assert.ok(!result.includes('NaN'),tab);
    }
    ctx.me = {role:'CUSTOMER'};
    assert.ok((await vm.runInContext('admin()',ctx)).includes('Không có quyền'));
    console.log('PASS all 15 Admin page renderers and unauthorized view');
})().catch(e => {console.error(e);process.exitCode=1;});
