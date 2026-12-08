# Sneaker House — SQL Server & AI Edition

Bản nâng cấp từ Clean Code: giữ nguyên SPA khách hàng, hiệu ứng Noel, 100 sản phẩm mẫu, Admin V5, QR đối soát thủ công và AI. Backend Python được chuyển sang Microsoft SQL Server thật qua pyodbc; không có SQLite hoặc mock fallback. Không phải bản Java Spring Boot và không ghi đè repository của nhóm.

## 1. Chuẩn bị Windows
- SQL Server Database Engine 2019 trở lên (Express/Developer đều phù hợp), SSMS, Microsoft ODBC Driver 18 for SQL Server, Python 3.11–3.13 (AI nâng cao có thể cần phiên bản tương thích riêng). SSMS chỉ là công cụ quản lý; cần có SQL Server đang chạy.
- Mở SSMS và kết nối instance. Chạy `database/create_database.sql` để tạo DB `SneakerHouseDemo` mới. Nếu DB trùng tên với dự án cũ, dùng tên khác, ví dụ `SneakerHouseDemo2`, và sửa SQL_DATABASE tương ứng. Không dùng schema không tương thích của dự án cũ.
- Mở thư mục này bằng VS Code. Terminal PowerShell:
  ```powershell
  py -m pip install -r requirements.txt
  Copy-Item .env.example .env
  ```
  Nếu đã có `.env`, không ghi đè; bổ sung các biến SQL_* từ `.env.example`.
- Sửa `SQL_SERVER` bằng tên instance giống SSMS (ví dụ `localhost`, `.\SQLEXPRESS`, hoặc `DESKTOP-XXX\SQLEXPRESS`). Windows Authentication: `SQL_AUTH=windows`. SQL Server Authentication: `SQL_AUTH=sql`, điền SQL_USER và SQL_PASSWORD. Không chia sẻ mật khẩu. `SQL_TRUST_CERT=1` chỉ dành cho local/demo, production cần chứng chỉ hợp lệ.
- Kiểm tra kết nối SQL thật: `py -m scripts.check_sql_server`.
- Chạy `py app.py` (hoặc RUN-DEMO.bat). Tự tạo hoặc nâng cấp 21 bảng, index, trigger và 100 sản phẩm nếu catalog rỗng. Truy cập http://127.0.0.1:8000.
- Trong SSMS chạy `database/inspect.sql` (sửa USE nếu dùng tên khác). Đăng ký tài khoản hoặc đặt hàng rồi query users/orders để chứng minh lưu dữ liệu thật. Admin: admin@sneaker.local / AdminDemo@123 (DB mới; nếu đổi ADMIN_PASSWORD dùng mật khẩu mới). Customer: demo@sneaker.local / CustomerDemo@123.
- Tùy chọn: dừng server, chạy `py seed_admin_demo.py`, nhập DEMO, rồi khởi động lại để có dữ liệu biểu đồ. Dữ liệu này là giả lập lưu trong SQL Server, không phải doanh thu thật.

## 2. AI tự huấn luyện
- `py -m ai.model`: huấn luyện lại Multinomial Naive Bayes bằng dữ liệu tiếng Việt, không cần Internet/API Key. Tập test được tách trước khi huấn luyện; câu trùng chính xác được loại bỏ. `ai/models/model.json` là mô hình dùng cho chat; `evaluation.json` và `test_predictions.json` là kết quả đánh giá.
- Admin > Huấn luyện AI: xem/sửa dataset, huấn luyện và kiểm thử câu hỏi. AI truy vấn sản phẩm/đơn hàng qua SQL Server; chỉ khách đã đăng nhập mới được tra cứu đơn của mình.
- PhoBERT: `py -m pip install -r requirements-ai.txt`, sau đó `py -m ai.phobert train` hoặc nút huấn luyện trong Admin. Cần Internet để tải `vinai/phobert-base-v2`, RAM/dung lượng phù hợp; GPU hữu ích. Chưa đóng gói checkpoint đã fine-tune. Khi mô hình có sẵn, chat ưu tiên PhoBERT, nếu lỗi thì dùng Naive Bayes.
- OpenAI: cấu hình OPENAI_API_KEY trong .env nếu muốn tư vấn nâng cao. Google OAuth và SMTP cũng cần cấu hình thật. Thanh toán QR đối soát thủ công; không dùng tiền thật khi demo.

## 3. Kiểm thử SQL Server (chỉ DB riêng)
Chạy `database/create_test_database.sql` trong SSMS, tạo DB riêng có hậu tố `_test`. Sau đó tại PowerShell:
```powershell
$env:SNEAKER_SQL_TEST='1'
$env:SQL_TEST_DATABASE='SneakerHouseDemo_test'
py -m tests.run_all
```
Các bài kiểm thử sẽ xóa và khởi tạo lại các bảng trong DB test trước mỗi bài. Không sử dụng DB kinh doanh. Cần Node.js để chạy kiểm thử JavaScript. Chỉ số AI dựa trên tập dữ liệu nhỏ có câu sinh theo mẫu, không đại diện cho hiệu năng ngoài thực tế.

## 4. Cấu trúc
`frontend/`: các module khách hàng và 15 màn hình Admin; `backend/controllers/routes/`: REST API theo nghiệp vụ; `backend/services/`: xử lý kho, audit, tích hợp; `backend/repositories/`: truy vấn, seed; `database/`: T-SQL, kết nối ODBC, khởi tạo; `ai/`: dataset, training, mô hình, đánh giá; `tests/`: kiểm thử; `scripts/`: kiểm tra kết nối và tạo dữ liệu demo.

## 5. Giới hạn kiểm thử
Môi trường tạo mã nguồn không có SQL Server Database Engine/ODBC Driver, nên chưa chạy được các API trên SQL Server thật. Đã chuyển truy vấn sang T-SQL, kiểm tra cú pháp Python/JS, huấn luyện AI thực tế và chạy test frontend độc lập. Cần thực hiện kiểm tra kết nối và bộ test SQL Server trên máy bạn trước khi nghiệm thu. Không tự chuyển dữ liệu SQLite cũ; bản này khởi tạo DB mới. Giữ riêng .env và ảnh upload nếu cần di chuyển thủ công. Tài liệu `docs/versions` mô tả bản cũ, không phải hướng dẫn hiện tại.

## Bản chính — nâng cấp nghiệp vụ mua hàng
Đọc [docs/AUTH-OTP-VA-MODULE.md](docs/AUTH-OTP-VA-MODULE.md) trước khi chạy. [docs/NANG-CAP-BAN-CHINH.md](docs/NANG-CAP-BAN-CHINH.md) mô tả đợt nâng cấp trước. Bản nâng cấp vẫn giữ nguyên trang chủ Noel gốc, dùng SQL Server và tự bổ sung bảng/cột. Sao lưu DB trước; không chạy các test reset trên DB đang dùng.
