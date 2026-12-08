/** Ảnh và thẻ sản phẩm. */

function shoe(color = '#b51a32') {
    return (
            "<svg viewBox=\"0 0 480 300\" xmlns=\"http://www.w3.org/2000/svg\" role=\"img\" aria-label=\"Minh họa giày sneaker\">" +
            "<ellipse cx=\"242\" cy=\"247\" rx=\"192\" ry=\"19\" fill=\"#000\" opacity=\".10\"/>" +
            "<path d=\"M48 207 Q49 177 74 148 L112 98 Q123 85 143 103 L183 133 Q213 143 241 117 L263 105 Q274 103 283 119 L320 166 Q359 183 413 194 Q442 200 443 220 L435 236 60 236 Q39 232 48 207Z\" fill=\"" +
            `${esc(color)}` +
            "\" stroke=\"#222\" stroke-width=\"2\"/>" +
            "<path d=\"M53 216 Q122 226 204 217 Q315 214 437 213 L445 225 Q446 240 429 246 L72 246 Q43 244 46 229Z\" fill=\"#f0ece4\" stroke=\"#333\" stroke-width=\"2\"/>" +
            "<path d=\"M66 241 L432 241 421 249 79 250Z\" fill=\"#252525\"/>" +
            "<path d=\"M103 111 L145 150 182 153 215 137 244 126 281 169 253 180 193 164 149 177 91 168Z\" fill=\"#fff\" opacity=\".32\"/>" +
            "<path d=\"M98 173 Q149 190 204 177 L269 151 302 179 Q223 210 142 208 L77 191Z\" fill=\"#fff\" opacity=\".85\"/>" +
            "<path d=\"M65 159 L89 138 115 166 104 204 53 209Z\" fill=\"#151515\" opacity=\".25\"/>" +
            "<path d=\"M291 144 Q332 179 382 192 L420 207 343 208 310 190Z\" fill=\"#fff\" opacity=\".20\"/>" +
            "<g stroke=\"#f5f5f5\" stroke-width=\"6\" stroke-linecap=\"round\">" +
            "<path d=\"M211 132 L258 143 M205 144 L269 155 M204 158 L281 170 M216 173 L291 182\"/>" +
            "</g>" +
            "<path d=\"M74 224 Q195 233 422 222\" stroke=\"#777\" fill=\"none\" opacity=\".5\"/>" +
            "<path d=\"M126 102 Q144 88 163 111 L191 134 Q165 153 142 134Z\" fill=\"#202020\" opacity=\".75\"/>" +
            "</svg>"
        );
}

function photo(p) {
    return p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}">` : shoe(p.color);
}

function card(p) {
    return renderTemplate('the-san-pham', [
        p.id,
        photo(p),
        p.old_price > p.price ? `<span class="discount">-${Math.round(100 * (1 - p.price / p.old_price))}%</span>` : '',
        p.id,
        wishlist.includes(p.id) ? '♥' : '♡',
        esc(p.brand),
        esc(p.category),
        p.id,
        esc(p.name),
        money(p.price),
        p.old_price > p.price ? `<span class="old">${money(p.old_price)}</span>` : '',
        p.old_price > p.price ? 'MEGA SALE • Ưu đãi nổi bật' : 'Khám phá bộ sưu tập'
    ]);
}

function cards(list) {
    return `<div class="cards">${list.map(card).join('')}</div>${!list.length ? '<div class="empty">Không tìm thấy sản phẩm phù hợp.</div>' : ''}`;
}
