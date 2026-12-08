/** Hiển thị chi tiết sản phẩm. */

function detail(id) {
    const p = find(id);
    if (!p)
        return '<div class="empty">Sản phẩm không tồn tại.</div>';
    if (!recent.includes(p.id)) {
        recent.unshift(p.id);
        recent = recent.slice(0, 8);
        localStorage.setItem('sh-recent', JSON.stringify(recent));
    }
    const images = [...new Set([p.image,...(p.images||[])].filter(Boolean))];
    const group = products.filter(x=>x.brand===p.brand && x.name.split(' – ')[0]===p.name.split(' – ')[0]);
    return renderTemplate('chi-tiet-san-pham', [
        esc(p.name),
        photo(p),
        images.length?`<div class="flow-thumbs">${images.map((url,i)=>`<button class="outline" data-gallery-index="${i}" onclick="showDetailImage(${p.id},${i})"><img src="${esc(url)}" alt="Góc ${i+1}"></button>`).join('')}</div>`:'',
        esc(p.brand),
        esc(p.category),
        esc(p.name),
        money(p.price),
        money(p.old_price),
        esc(p.color),
        group.map(x=>`<a href="#product/${x.id}" aria-label="${esc(x.name)}" class="${x.id===p.id?'chosen':''}">${photo(x)}<small>${esc(x.name.split(' – ').pop())}</small></a>`).join(''),
        p.variants.map(v => `<button class="size" ${!v.stock ? 'disabled title="Hết hàng"' : ''} onclick="chooseSize(this,${v.size})">${v.size}</button>`).join(''),
        p.id,
        p.id,
        esc(p.description.slice(0, 130)),
        cards(recent.filter(i => i !== p.id).map(find).filter(Boolean)),
        esc(p.description)
    ]);
}

function showDetailImage(id,index) { const p=find(id);const imgs=[...new Set([p.image,...(p.images||[])].filter(Boolean))];if(imgs[index]) $('#detailPhoto').innerHTML=`<img src="${esc(imgs[index])}" alt="${esc(p.name)}">`; }
function sizeGuide() {openModal('<h2>Hướng dẫn chọn size</h2><p>Đo chiều dài bàn chân từ gót đến ngón dài nhất, khi đang đứng. Đối chiếu bảng size chính thức của từng hãng. Size EU có thể khác nhau giữa mẫu giày; không nên dùng một bảng quy đổi chung cho mọi hãng.</p>');}
