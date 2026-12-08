let chatContext = [];
let chatBusy = false;
function openChat() {
    chat.hidden = false;
    $('#question').focus();
}
function resetChat() {
    chatContext=[];
    $('#messages').innerHTML='<p class="bot">Bạn muốn tìm đôi giày nào?</p>';
}
$('#chatForm').onsubmit = async (e) => {
    e.preventDefault();
    if(chatBusy) return;
    const q=$('#question').value.trim();
    if(!q) return;
    chatBusy=true; const button=e.target.querySelector('button');button.disabled=true;
    $('#question').value='';
    const m=$('#messages');
    m.insertAdjacentHTML('beforeend',`<p class="mine">${esc(q)}</p><p class="bot" id="chatPending">Đang tìm sản phẩm…</p>`);
    m.scrollTop=m.scrollHeight;
    try {
        const r=await api('chat',{message:q,context:chatContext,advanced:$('#advancedAI')?.checked===true});
        if(r.intent==='TRACK_ORDER'||r.intent==='RETURN_POLICY') chatContext=[];
        else if(Object.keys(r.filters||{}).length) chatContext=[...chatContext,q].slice(-5);
        $('#chatPending')?.remove();
        m.insertAdjacentHTML('beforeend',`<div class="bot">${esc(r.reply)}${r.products.map(p=>renderTemplate('goi-y-san-pham', [p.id, photo(p), esc(p.brand), esc(p.name), esc(p.category), money(p.price)])).join('')}</div>`);
    }catch(e){$('#chatPending')?.remove();m.insertAdjacentHTML('beforeend',`<p class="bot">${esc(e.message)}</p>`);}
    finally{chatBusy=false;button.disabled=false;m.scrollTop=m.scrollHeight;}
};
function askSample(q) {openChat();$('#question').value=q;$('#chatForm').requestSubmit();}
