function otpPage() {
    return renderTemplate('khoi-phuc-mat-khau', [esc(recoveryEmail)]);
}
function bindOTP() {
    const form = $('#otpForm');
    const resend = $('#resendOtp');
    function updateResend() {
        if (!resend.isConnected) return;
        const remaining = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
        resend.disabled = remaining > 0;
        resend.textContent = remaining ? `Gửi lại sau ${remaining}s` : 'Gửi lại mã';
        if (remaining) setTimeout(updateResend, 1000);
    }
    updateResend();
    resend.onclick = async () => {
        resend.disabled = true;
        try {
            await api('forgot', { email: recoveryEmail });
            resendAt = Date.now() + 60000;
            $('#otpStatus').textContent = 'Nếu email đã đăng ký, mã mới sẽ được gửi.';
        } catch (error) {
            $('#otpStatus').textContent = error.message;
        } finally { updateResend(); }
    };
    form.onsubmit = async event => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        if (data.password !== data.confirm) {
            $('#otpStatus').textContent = 'Hai mật khẩu chưa khớp.';
            return;
        }
        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        try {
            await api('reset-otp', {email: recoveryEmail, code: data.code, password: data.password});
            recoveryEmail = '';
            await refresh();
            toast('Đổi mật khẩu thành công. Hãy đăng nhập lại.');
            go('login');
        } catch (error) {
            $('#otpStatus').textContent = error.message;
        } finally { button.disabled = false; }
    };
}
// Hỗ trợ các liên kết được phát hành trước khi nâng cấp.
function resetUI(token) {
    setTimeout(() => {
        openModal(`<h2>Đặt lại mật khẩu</h2><form id="resetForm" class="form"><label>Mật khẩu mới<input name="password" type="password" minlength="8" required></label><button class="dark">Đổi mật khẩu</button></form>`);
        $('#resetForm').onsubmit = async e => {
            e.preventDefault();
            try { await api('reset', {token,password:e.target.password.value}); modal.close(); await refresh(); go('login'); }
            catch (error) { toast(error.message); }
        };
    }, 0);
    return '<section class="wrap"><h1>Đặt lại mật khẩu</h1></section>';
}
