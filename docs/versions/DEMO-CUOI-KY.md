# Sneaker House - Demo cuối kỳ

## Chạy nhanh (Windows)
1. Giải nén ZIP, mở thư mục sneaker-house.
2. Cài Python 3.11 hoặc 3.12 nếu chưa có. Nhấn RUN-DEMO.bat. Hoặc mở VS Code Terminal và chạy `py app.py`.
3. Truy cập http://127.0.0.1:8000. Không cần API key cho các luồng cơ bản.
4. Nếu cần tải ảnh từ Admin: `py -m pip install Pillow`. Muốn dùng tích hợp thật, cài requirements.txt và cấu hình .env theo README-V2.md.

## Tài khoản mặc định (database mới)
- Admin: admin@sneaker.local / AdminDemo@123
- Customer: demo@sneaker.local / CustomerDemo@123
- Guest: truy cập không đăng nhập.
- Voucher: DEMO10 (10%).

## Kịch bản trình diễn
1. Guest: tìm giày, lọc giá/size, xem chi tiết, hỏi chatbox.
2. Customer: đăng nhập, thêm giày size 40, nhập địa chỉ, dùng DEMO10, chọn thanh toán mô phỏng; xác nhận thanh toán trong Đơn hàng. Không thu tiền thật.
3. Admin: đăng xuất Customer, đăng nhập Admin, xem đơn, xác nhận, chuyển Đang giao, Đã giao; xem doanh thu. Có thể hủy đơn mô phỏng trước khi giao để hoàn tồn kho/voucher.
4. Admin: thêm/sửa sản phẩm, voucher, chỉnh dataset, huấn luyện Naive Bayes, xem chỉ số và kiểm thử AI. PhoBERT có chương trình riêng, cần tải mô hình và cài requirements-ai.txt, chưa được huấn luyện trong bản này.
5. Customer: xem trạng thái đơn và hỏi AI tra cứu đơn hàng.
6. Quên mật khẩu: nhập email Customer; chế độ demo hiển thị liên kết thay email thật. Đặt lại mật khẩu và đăng nhập lại.

## Phạm vi
Chỉ chạy local, DEMO_MODE=1 mặc định. Không đưa lên mạng công cộng. Google OAuth, SMTP, Stripe, OpenAI cần thông tin thật và kiểm thử dịch vụ. Ảnh mặc định SVG minh họa, có chức năng upload ảnh. Không có mô hình PhoBERT đã fine-tune. Giao diện chưa kiểm thử tự động bằng trình duyệt. Python/SQLite, không ghi đè repo Java/SQL Server.

## Kiểm thử
`py smoke_test.py`, `py test_demo.py`, `py test_v2.py` (cần Pillow). Các test dùng database tạm. Muốn làm mới database demo: dừng server, sao lưu rồi đổi tên shop.db; chạy lại. Không xóa dữ liệu khi đang chạy.
