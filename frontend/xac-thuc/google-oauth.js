/** Google Identity Services. */

async function googleUI() {
    try {
        let c = await api('config');
        if (!c.google) {
            let el = $('#googleButton');
            if (el)
                el.textContent = 'Google OAuth: cần cấu hình Client ID thật.';
            return;
        }
        let el = $('#googleButton');
        if (!el)
            return;
        function init() {
            if (!el.isConnected)
                return;
            google.accounts.id.initialize({ client_id: c.google, callback: async (r) => {
                    try {
                        await api('google', { credential: r.credential });
                        await refresh();
                        if (modal.open) modal.close();
                        afterAuthentication();
                    }
                    catch (e) {
                        toast(e.message);
                    }
                } });
            google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', text: 'continue_with', locale: 'vi', width: Math.min(320, el.clientWidth || 300) });
        }
        if (window.google?.accounts?.id)
            init();
        else {
            let script = document.createElement('script');
            script.src = 'https://accounts.google.com/gsi/client';
            script.async = true;
            script.onload = init;
            script.onerror = () => { if (el.isConnected) el.textContent = 'Không tải được Google. Kiểm tra Internet rồi thử lại.'; };
            document.head.append(script);
        }
    }
    catch (e) {
        toast(e.message);
    }
}
