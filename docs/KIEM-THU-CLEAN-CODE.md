# Kiểm thử sau refactor

Lệnh: `python -m tests.run_all` (Python, Pillow, Node.js).

Kết quả: PASS 7 file kiểm thử Python (smoke_test, test_admin_v4, test_admin_v5, test_demo, test_frontend_assets, test_noel, test_v2), kiểm tra cú pháp JS và 2 bài kiểm thử JavaScript (analytics, render đủ 9 màn hình Admin). Các API chạy trên DB tạm; không thực hiện chuyển khoản thật.

Giới hạn: kiểm thử render JS trong VM với dữ liệu fixture, không phải E2E trình duyệt; chưa xác minh Google OAuth, SMTP, Stripe, OpenAI bằng tài khoản thật; PhoBERT chưa fine-tune. Mã nguồn giữ Python/SQLite và SPA JavaScript, chưa chuyển sang Spring Boot hoặc SQL Server. Các file Python/JS/CSS đã được định dạng và chia theo chức năng; một số câu SQL, biểu thức và mẫu HTML vẫn dài.
