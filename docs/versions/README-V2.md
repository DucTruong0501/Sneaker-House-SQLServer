# Sneaker House V2
Nâng cấp bản Python/SQLite độc lập, không ghi đè repository Java/Spring Boot.

## Chạy trên Windows PowerShell (VS Code)
```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe app.py
```
Mở http://127.0.0.1:8000. Admin: admin@sneaker.local, mật khẩu ADMIN_PASSWORD trong .env lúc tạo DB lần đầu. Không dùng tài khoản mặc định trong production. Khởi động lại sau khi sửa .env.

## Google Identity Services
Tạo OAuth Client ID loại Web application tại Google Cloud Console, cấu hình consent screen và Authorized JavaScript origins: http://127.0.0.1:8000 (hoặc localhost với APP_URL tương ứng). Điền GOOGLE_CLIENT_ID. Nút Google xuất hiện khi đã cấu hình. Backend dùng google-auth xác minh token và email_verified, tạo CUSTOMER; không tự gộp email đã tồn tại. Tài khoản test phải được cho phép nếu app còn testing.

## SMTP
Điền SMTP_FROM, SMTP_USER, SMTP_PASSWORD; với Gmail dùng app password nếu tài khoản hỗ trợ, SMTP_HOST=smtp.gmail.com, port 587 STARTTLS. APP_URL phải là URL người nhận truy cập được. Reset token băm SHA-256, 15 phút, dùng một lần, thu hồi session sau khi đổi mật khẩu. Không có SMTP thì trả lỗi cấu hình. Cần thêm chống abuse theo IP và queue gửi email trước production.

## Stripe Checkout (sandbox/test mode)
Điền STRIPE_SECRET_KEY (sk_test_...), chạy Stripe CLI đăng nhập rồi `stripe listen --forward-to http://127.0.0.1:8000/api/stripe/webhook`; copy whsec_... vào STRIPE_WEBHOOK_SECRET và restart. Chọn Stripe trong giỏ hàng, sử dụng thẻ test 4242 4242 4242 4242, ngày tương lai, CVC bất kỳ 3 chữ số. Không dùng thẻ thật. Backend chỉ đánh dấu PAID khi webhook có chữ ký hợp lệ, session và số tiền VND khớp. Không xác nhận đơn online chưa trả tiền. Stripe phụ thuộc quốc gia đăng ký merchant; chưa đảm bảo tài khoản doanh nghiệp Việt Nam đủ điều kiện. Hủy/hoàn tiền online và giải phóng tồn kho đơn bỏ dở chưa tự động hóa; cần hoàn thiện trước production. COD vẫn hoạt động.

## Voucher và ảnh
Admin > Voucher: tạo mã phần trăm hoặc số tiền, hạn UTC, giá trị đơn tối thiểu, số lượt; áp dụng khi checkout. Backend kiểm tra và tính lại, không tin giá FE. Admin > Sản phẩm & kho > Sửa/Thêm: upload ảnh JPEG/PNG tối đa 4 MB hoặc URL HTTPS rồi Lưu. Ảnh upload lưu static/uploads, có thể backup. Ảnh seed hiện là SVG minh họa, tên mẫu là demo; dùng ảnh thật có quyền sử dụng và cập nhật đúng SKU trước bán hàng. Chưa có bộ ảnh thương mại được cấp phép.

## PhoBERT
```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements-ai.txt
.\.venv\Scripts\python.exe -m ai.phobert train
```
Hoặc Admin > Huấn luyện AI > Huấn luyện PhoBERT. Cần internet tải vinai/phobert-base-v2, máy đủ RAM (GPU hữu ích). Underthesea phân đoạn từ tiếng Việt (khác RDRSegmenter được tác giả khuyến nghị), chia train/test stratified, fine-tune 3 epochs, lưu mô hình/tokenizer/metrics vào ai/phobert-model. Bấm cập nhật trạng thái xem log. Chat sử dụng PhoBERT nếu tải thành công, fallback Naive Bayes nếu chưa có hoặc lỗi. Chưa chạy fine-tuning PhoBERT trong môi trường tạo ZIP; không có trọng số hay kết quả giả lập. Dataset nhỏ nên không đại diện thực tế.

## OpenAI
Điền OPENAI_API_KEY và OPENAI_MODEL (mặc định gpt-4o-mini, có thể đổi theo quyền tài khoản). Chatbox chọn Tư vấn nâng cao hoặc tự fallback khi độ tin cậy thấp. Responses API nhận câu hỏi và catalog rút gọn, không gửi đơn hàng cá nhân từ DB; không gọi OpenAI cho ý định TRACK_ORDER. Không đưa khóa vào FE. Câu hỏi do người dùng nhập có thể chứa dữ liệu cá nhân, cần cảnh báo/ẩn dữ liệu trước production; thiết lập giới hạn chi phí và rate limit. Lỗi dịch vụ fallback câu trả lời cục bộ.

## Kiểm thử
`python smoke_test.py` và `python test_v2.py` (cài requirements trước). Các test chạy DB tạm, không gửi email thật hoặc thanh toán thật. Kiểm thử browser, Google, SMTP, Stripe và OpenAI cần thông tin xác thực riêng. Đây là bản tích hợp phát triển, chưa đủ điều kiện production. Cần HTTPS, cookies Secure, rate limiting, giám sát, backup, xử lý hủy/hoàn tiền và đối soát, kiểm thử end-to-end. Không commit .env.
