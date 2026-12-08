# Sneaker House – Bổ sung Google OAuth, OTP và module tiếng Việt

## Cài đặt bản nâng cấp
1. Dừng Backend cũ bằng Ctrl+C. Sao lưu `SneakerHouseDemo` trong SSMS (Tasks > Back Up). Giải nén ZIP vào thư mục riêng.
2. Mở chính thư mục có `app.py`, `requirements.txt` bằng VS Code. Sao chép `.env` cũ và ảnh upload của bạn nếu có (không commit chúng).
3. Tạo môi trường riêng: `py -m venv .venv`. Cài thư viện: `.\.venv\Scripts\python.exe -m pip install -r requirements.txt`.
4. Kiểm tra: `.\.venv\Scripts\python.exe -m scripts.check_sql_server`.
5. Chạy `.\.venv\Scripts\python.exe app.py`. Truy cập http://127.0.0.1:8000 và Ctrl+F5. Migration bổ sung bảng `password_otps` nếu thiếu; tổng 21 bảng dự kiến với DB bản nâng cấp.
6. Không cần seed lại dữ liệu. Không chạy test phá hủy trên database thật.

## Google đăng nhập
- Tạo hoặc sử dụng project Google Cloud SneakerHouse, cấu hình Branding/Audience, tạo OAuth Client loại Web application.
- Authorized JavaScript origins: `http://localhost`, `http://localhost:8000`, `http://127.0.0.1:8000` (dùng chính xác origin bạn truy cập). Nếu ở Testing, cấu hình người dùng thử khi Google yêu cầu. Không cần redirect URI cho callback GIS hiện tại.
- Điền `GOOGLE_CLIENT_ID=...apps.googleusercontent.com` vào `.env` (không đưa client secret vào frontend). Khởi động lại backend và kiểm thử Google từ trang đăng nhập.
- Backend kiểm tra ID token, email_verified, Google sub. Email đã đăng ký bằng mật khẩu nhưng chưa liên kết Google sẽ bị từ chối liên kết tự động; dùng mật khẩu/OTP. Không tự nâng quyền Admin.
- Tài liệu: https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid?hl=vi

## Email OTP thật
- Dùng Gmail cửa hàng, bật xác minh hai bước, tạo App Password tại https://myaccount.google.com/apppasswords (nếu tài khoản được hỗ trợ). Không dùng mật khẩu Gmail thông thường. Tài liệu: https://support.google.com/mail/answer/185833
- Điền các dòng dưới đây vào `.env`:
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_FROM=EMAIL_CUA_HANG
SMTP_USER=EMAIL_CUA_HANG
SMTP_PASSWORD=APP_PASSWORD_CUA_GMAIL
```
- Khởi động lại Backend. Đăng ký tài khoản với email có thật mà bạn kiểm soát. Đăng xuất, nhấn Quên mật khẩu, nhập chính email đăng ký. Kiểm tra Inbox/Spam. Nhập mã 6 chữ số và mật khẩu mới hai lần. Mã hết hạn sau 10 phút, sai 5 lần thì phải yêu cầu mã mới, gửi lại sau 60 giây, mã chỉ dùng một lần và phiên cũ bị thu hồi. OTP không hiện ở giao diện, API hay log, kể cả DEMO_MODE=1. Nếu gửi thất bại, xem log server và kiểm tra cấu hình SMTP; phản hồi không tiết lộ email có tồn tại.
- Tài khoản demo `@sneaker.local` không phải hộp thư thật; không dùng để thử gửi OTP thật.

## Kiểm thử
- `python -m unittest discover -s tests/unit`: kiểm thử logic OTP bằng fixture cô lập và các workflow cũ, không gửi email thật, không thay thế SQL Server lúc chạy app.
- `node tests/frontend/test_admin_views.js`, `node tests/frontend/test_admin_analytics.js`, `node tests/frontend/test_cart_upgrade.js`: kiểm thử độc lập JS.
- Google OAuth/SMTP thật cần cấu hình và kiểm thử trên máy người dùng. SQL Server/ODBC không có ở môi trường xây dựng. Chưa kiểm thử giao dịch thật hay fine-tune PhoBERT; ảnh giày vẫn như bản gốc.
- Các trang chia HTML/CSS/JS nhưng kiến trúc SPA vẫn giữ. Trang chủ giữ nguyên markup kết xuất và CSS gốc; font Segoe UI dùng ngoài trang chủ, không tải font bên ngoài. Hiệu ứng/spacing thay đổi giới hạn ngoài trang chủ.
