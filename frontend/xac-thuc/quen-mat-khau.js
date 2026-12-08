/** Khôi phục mật khẩu bằng mã OTP gửi tới email đăng ký. */
let recoveryEmail = '';
let resendAt = 0;
function forgotUI() {
    if (modal.open) modal.close();
    go('forgot');
}
function forgotPage() {
    return renderTemplate('quen-mat-khau', [esc(recoveryEmail)]);
}
function bindForgot() {
    const form = $('#forgotForm');
    form.onsubmit = async (event) => {
        event.preventDefault();
        const button = form.querySelector('button[type="submit"]');
        button.disabled = true;
        try {
            recoveryEmail = form.elements.email.value.trim();
            await api('forgot', { email: recoveryEmail });
            resendAt = Date.now() + 60000;
            go('otp');
        } catch (error) {
            $('#recoveryStatus').textContent = error.message;
        } finally {
            button.disabled = false;
        }
    };
}
