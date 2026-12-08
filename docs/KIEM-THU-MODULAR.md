# Kiểm thử bản sắp xếp lại V5
- 6 bộ test API V5 cũ: PASS, chạy trên database tạm.
- Kiểm tra HTML và 14 URL tài nguyên CSS/JS/QR: HTTP 200.
- Node: kiểm tra cú pháp toàn bộ JavaScript, test analytics: PASS.
- Chromium: render HTML và JS thật, chuyển tiếp yêu cầu API tới server thử nghiệm qua Python, kiểm tra trang chủ, đăng nhập Admin và cả 9 mục Admin: PASS, không có pageerror. Điều hướng HTTP trực tiếp bị môi trường chặn nên chưa phải kiểm thử trình duyệt end-to-end đầy đủ.
- Không kiểm thử tích hợp bên ngoài bằng tài khoản thật. Không có giao dịch ngân hàng thật.
