# Sneaker House – bản demo full-stack độc lập

## Chạy trên Windows (PowerShell hoặc CMD)
1. Giải nén ZIP, mở thư mục sneaker-house bằng VS Code.
2. Cần Python 3.10+ (SQLite có hỗ trợ unixepoch, SQLite 3.38+). Không cần pip, Node, Maven hoặc SQL Server để chạy demo.
3. Mở terminal tại thư mục chứa app.py, chạy `python app.py` (hoặc `py app.py`).
4. Mở http://127.0.0.1:8000. Không mở index.html trực tiếp bằng Live Server.

Admin demo: `admin@sneaker.local` / `AdminDemo@123`. Chỉ sử dụng cục bộ. Để đổi mật khẩu admin khởi tạo, trước lần chạy đầu tiên đặt biến môi trường ADMIN_PASSWORD. Khách hàng tự đăng ký. Khách vãng lai không cần tài khoản.

## Chức năng
- Trang chủ, danh mục, trang sale, lọc khi nhấn Áp dụng, tìm kiếm gợi ý, chi tiết, size/tồn kho, yêu thích, đã xem gần đây.
- Giỏ lưu trong trình duyệt; đặt hàng COD sau đăng nhập, giá và tồn kho xác thực tại server; theo dõi đơn hàng cá nhân.
- Admin: tổng quan, thêm/sửa/ẩn sản phẩm, đặt tồn kho cho các size, xem khách hàng, cập nhật trạng thái đơn hàng, huấn luyện AI.
- AI phân loại 6 ý định bằng Multinomial Naive Bayes, đọc dữ liệu sản phẩm và đơn hàng từ backend. Chỉnh CSV và huấn luyện lại ngay trên Admin hoặc chạy `python ai/model.py`.

## Kiểm thử
`python smoke_test.py` chạy kiểm thử API với database tạm, không đụng database mua sắm. `node --check static/app.js` kiểm tra cú pháp JS nếu có Node.

Dataset 156 câu gồm 36 câu khởi tạo và 120 câu sinh theo mẫu. Kết quả holdout 120 train / 36 test; số liệu dễ lạc quan vì câu cùng mẫu có thể nằm ở cả hai tập. Cần tập test độc lập từ người dùng thật. Model cuối được fit lại trên toàn bộ dataset sau đánh giá. Không có OpenAI API hoặc PhoBERT trong phiên bản này.

## Giới hạn
Đây là MVP độc lập dùng Python HTTP server + SQLite, chưa kết nối Spring Boot/SQL Server hay repository Sneaker-House hiện tại. Ảnh mặc định là SVG minh họa, Admin có thể nhập URL ảnh HTTPS. Chưa có Google OAuth, quên mật khẩu, thanh toán online, voucher, đánh giá, đổi trả, ảnh riêng theo phối màu, quản lý banner và danh mục/thương hiệu riêng, quản lý phiên bản AI hoặc triển khai production. Tồn kho admin cập nhật đồng loạt theo size. Không dùng tài khoản demo hoặc HTTP server này trên Internet. Chưa kiểm thử GUI tự động. Database shop.db được tạo khi chạy lần đầu.
