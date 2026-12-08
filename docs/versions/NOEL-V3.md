# Sneaker House – Christmas 2026
Giải nén vào thư mục mới. Không ghi đè .env hoặc shop.db cũ. Chạy RUN-DEMO.bat hoặc py app.py, truy cập http://127.0.0.1:8000. Database mới tạo 100 sản phẩm mẫu (25 dòng × 4 màu). Nếu mang database cũ sang, hệ thống giữ nguyên dữ liệu, không tự seed thêm.

QR Techcombank là ảnh thật người dùng cung cấp, không phải QR demo. Chỉ chia sẻ website cho người được phép xem thông tin tài khoản. Không chuyển tiền khi trình diễn. Khách đặt hàng chọn BANK_QR, vào đơn hàng và nhấn Xem mã QR; nhập số tiền và nội dung SH<mã đơn> thủ công. Admin kiểm tra sao kê thật, đối chiếu số tiền, nội dung, mã giao dịch rồi nhấn Đối soát QR. Không tự động kết nối ngân hàng. Đơn QR đã thanh toán không được hủy tự động, cần xử lý hoàn tiền thủ công ngoài hệ thống.

AI nhận diện ý định, lọc theo hãng/màu/size/ngân sách/nhu cầu và tồn kho, hỗ trợ OpenAI nếu cấu hình API key. Không phải mô hình ngôn ngữ mới đã huấn luyện. PhoBERT cần cài thư viện và huấn luyện. Google OAuth dùng Client ID trong .env. Giữ cấu hình cũ riêng tư.

Giá, phối màu, tồn kho đều là dữ liệu mẫu; hình giày SVG minh họa. Không phải hàng chính hãng đã xác minh. Kiểm thử: py test_noel.py và py test_demo.py. Giao diện chưa kiểm thử trình duyệt đầy đủ.
