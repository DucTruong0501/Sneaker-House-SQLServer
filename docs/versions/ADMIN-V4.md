# Sneaker House Admin Studio V4

Giữ website Noel V3, 100 sản phẩm mẫu, chat AI, QR Techcombank và các cấu hình tích hợp. Admin có giao diện riêng tại http://127.0.0.1:8000/#admin sau khi đăng nhập. Chạy `py app.py` hoặc RUN-DEMO.bat trên Windows. Tài khoản mặc định nếu chưa cấu hình mật khẩu khác: admin@sneaker.local / AdminDemo@123.

## Chức năng mới
- Dashboard tính từ dữ liệu đơn thực tế, doanh thu chỉ tính đơn đã giao và đã thu tiền; biểu đồ theo ngày tạo đơn UTC (7 ngày), không tạo số liệu doanh thu giả. Đơn thanh toán demo được tính trong báo cáo demo, không phải tiền thật.
- Danh sách đơn hàng, lọc trạng thái, tìm kiếm, chi tiết sản phẩm, khách hàng và địa chỉ; thao tác chuyển trạng thái theo quy tắc backend.
- Đối soát QR: chỉ Admin xác nhận số tiền thực nhận và mã giao dịch duy nhất sau khi kiểm tra sao kê; lịch sử đối soát. Không kết nối ngân hàng tự động.
- Sản phẩm: ảnh, mã nội bộ SKU theo ID, tìm kiếm, lọc hiển thị, phân trang, chỉnh sửa, xuất CSV toàn bộ danh sách.
- Kho hàng: tổng tồn và từng size, cảnh báo tồn <=2, điều chỉnh tăng/giảm theo size, lý do bắt buộc, lưu người thao tác và trước/sau. Nhật ký chỉ ghi điều chỉnh thủ công mới, không phải toàn bộ biến động bán hàng lịch sử. Tồn ban đầu được đặt khi tạo sản phẩm.
- Khách hàng: tìm kiếm, hồ sơ, lịch sử đơn và tổng giá trị đơn hoàn tất.
- Voucher, báo cáo, quản lý AI giữ tính năng cũ. CSV báo cáo gồm toàn bộ đơn đã giao và đã thu tiền; CSV danh sách không giới hạn theo bộ lọc.

## Dữ liệu và cấu hình
Giải nén vào thư mục mới. Nếu muốn giữ dữ liệu cũ, dừng cả hai server, sao lưu shop.db, .env, static/uploads và ai/dataset.csv, ai/model.json (và mô hình PhoBERT nếu có), rồi chuyển sang thư mục mới. Backend tự tạo bảng inventory_log khi khởi động. Không ghi đè dữ liệu đang chạy. Nếu dùng DB cũ không đủ 100 sản phẩm, hệ thống không tự chèn bổ sung. Không chia sẻ .env chứa khóa bí mật.

## Kiểm thử
`py test_admin_v4.py`, `py test_noel.py`, `py smoke_test.py`, `py test_demo.py`, `py test_v2.py` (Pillow cần cho test upload). Tất cả đã chạy thành công trong môi trường kiểm thử. Cú pháp JS/Python đã kiểm tra. Chromium bị chặn truy cập trong môi trường kiểm thử, chưa xác minh giao diện bằng trình duyệt. Google, SMTP, Stripe, OpenAI cần cấu hình thật; PhoBERT chưa fine-tune. Không hỗ trợ hoàn tiền QR tự động, quản lý nhà cung cấp, phân quyền nhiều loại nhân viên, báo cáo lợi nhuận hoặc vận đơn tích hợp.
