/** Dedicated login and registration route, no modal for primary authentication. */
function auth(reg = false) {
    if (modal.open)
        modal.close();
    go(reg ? 'register' : 'login');
}
function bindAuth(reg) {
    googleUI();
    $('#authForm').onsubmit = async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button[type="submit"],button.dark');
        btn.disabled = true;
        try {
            const data = Object.fromEntries(new FormData(e.target));
            if (reg && data.password !== data.confirm) throw new Error('Hai mật khẩu chưa khớp.');
            delete data.confirm;
            await api(reg ? 'register' : 'login', data);
            await refresh();
            toast('Xin chào ' + me.name);
            afterAuthentication();
        }
        catch (err) {
            $('#authStatus').textContent = err.message;
        }
        finally {
            btn.disabled = false;
        }
    };
}

let authReturn = '';
function afterAuthentication() {
    const route = me?.role==='ADMIN'?'admin':authReturn||'home';
    authReturn='';go(route);
}
