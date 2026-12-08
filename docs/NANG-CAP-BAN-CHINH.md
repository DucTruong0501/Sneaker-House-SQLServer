# Nâng cấp bản chính Sneaker-House-SQLServer

## Phạm vi
Bản này dựa trực tiếp trên Sneaker-House-SQLServer-Ban-Chinh.zip. File `frontend/fe-home/js/homepage.js`, `frontend/shared/css/style.css`, `frontend/fe-home/js/product-card.js` và QR gốc giữ nguyên từng byte. Header, bố cục mega-menu, banner Noel SVG và tuyết giữ nguyên. Danh mục/thương hiệu trong menu lấy từ SQL Server; banner do Admin quản lý chỉ hiện ở trang Mega Sale, không đổi hero trang chủ.

## Cài đặt an toàn (Windows)
1. Dừng máy chủ cũ bằng Ctrl+C. Trong SSMS, sao lưu `SneakerHouseDemo` (Databases > chuột phải > Tasks > Back Up). Giữ bản cũ và bản backup.
2. Giải nén vào thư mục riêng, mở thư mục gốc chứa app.py bằng VS Code. Sao chép `.env` từ bản đang chạy; không đưa mật khẩu lên GitHub.
3. Tạo môi trường mới hoặc dùng Python cũ. `py -m venv .venv` rồi `.\.venv\Scripts\python.exe -m pip install -r requirements.txt`. Có thư viện qrcode mới.
4. `.\.venv\Scripts\python.exe -m scripts.check_sql_server`, rồi `.\.venv\Scripts\python.exe app.py`. Không cần chạy schema bằng tay, không tạo lại DB. `initialize.py` chạy `schema.sql`, `commerce.sql`, `checkout.sql` trong giao dịch. Mở http://127.0.0.1:8000 và Ctrl+F5.
5. Không chạy lại seed_admin_demo.py nếu đã có 90 đơn mẫu. Tài khoản cũ, mật khẩu cũ, kho và đơn cũ được giữ bởi các migration thêm cột/bảng. Không có fallback mock hoặc SQLite. Giỏ cũ lưu `sh-cart` ở trình duyệt không tự chuyển vì không xác định được chủ; hãy chọn lại sản phẩm. Giỏ mới tách theo tài khoản trên cùng trình duyệt.

## Quy trình kiểm thử mới
- Khách hàng: đăng nhập, chọn sản phẩm còn hàng, tăng số lượng vượt tồn (phải bị giới hạn), đặt hàng COD với thông tin giao hàng, áp dụng DEMO10, kiểm tra tổng tiền tại trang xác nhận.
- Phí giao hàng demo được cấu hình trong checkout.py: 30.000đ, miễn phí từ 1.500.000đ trước giảm giá. Chưa tính theo API hãng giao hàng.
- QR: tạo đơn BANK_QR, xem QR có số tiền và nội dung SH<id>. QR sử dụng tài khoản Techcombank thật đã cung cấp, không chuyển tiền khi demo. Không tự xác nhận, không tự hủy QR quá hạn vì có thể khách đã chuyển nhưng chưa được đối soát. Admin đối chiếu sao kê trước khi cập nhật.
- Admin: mở đơn riêng, cập nhật đơn vị/mã vận đơn và ghi chú nội bộ, chuyển trạng thái đúng thứ tự; kiểm tra nhật ký, in chi tiết (không phải hóa đơn điện tử/thuế).
- Nhập kho: tạo nhà cung cấp, lập phiếu nhiều dòng, giá mua mới nhất làm giá vốn hiện hành, lưu giá vốn khi bán. Không tính giao dịch DEMO và đơn thiếu giá vốn trong lợi nhuận gộp. Không phải FIFO/bình quân gia quyền hay lợi nhuận ròng.
- AI: nhập câu hỏi “Nike trên 1 triệu”, “Tìm Pegasus”, “Nike dưới 2 triệu”, sau đó “Đi học, size 42”; Chat có ảnh và giá nếu dữ liệu ảnh đã được nhập. Nút cuộc trò chuyện mới xóa ngữ cảnh. Không dùng ngữ cảnh đó để tra cứu đơn người khác.
- AI huấn luyện: `python -m ai.model` hoặc Admin > Huấn luyện AI. Dataset 153 mẫu duy nhất, 117 train/36 test; accuracy 35/36, Macro F1 0.972027972. Kết quả nhỏ, dữ liệu theo mẫu. PhoBERT có script nhưng chưa fine-tune; OpenAI và Google cần cấu hình.

## Kiểm thử
Đã chạy: `python -m unittest tests.unit.test_workflows` (7 test), `node tests/frontend/test_cart_upgrade.js`, `node tests/frontend/test_admin_analytics.js`, `node tests/frontend/test_admin_views.js` (15 màn hình bằng fixture), compileall, node --check. Kiểm thử fixture không thay thế SQL Server thật. Chromium chặn navigation trong môi trường tạo gói. Chưa kiểm thử API SQL Server thật, Google, SMTP, OpenAI, Stripe hay app ngân hàng.

Có bài `tests/api/test_checkout_upgrade.py` để chạy trên DB test riêng (được phép xóa bảng trong DB test). Không chạy với DB chính. Tạo DB mới **SneakerHouseUpgrade_test**, cấp quyền trong DB test cho sneaker_app như trước. Trong PowerShell đặt `$env:SNEAKER_SQL_TEST='1'`, `$env:SQL_TEST_DATABASE='SneakerHouseUpgrade_test'` rồi chạy `python -m tests.run_all`. Tuyệt đối không dùng database của dự án nhóm đang có dữ liệu.

## Còn thiếu
Ảnh chụp thật 100 mẫu, bảng size riêng từng hãng, phân trang SQL (hiện chia trang phía FE), đồng bộ giỏ hàng đa thiết bị, sổ địa chỉ, hồ sơ khách hàng, đánh giá, đổi/trả và hoàn tiền hoàn chỉnh, giữ/hết hạn đơn online có quy trình đối soát, nhân viên/phân quyền chi tiết, hóa đơn điện tử, giao hàng tự động, email xác nhận đơn, kiểm thử hiệu năng/bảo mật toàn diện. Không coi bản này là đã đủ điều kiện bán hàng thật. Phần ảnh có CSV nhập hàng loạt, chưa kèm 100 ảnh. PhoBERT cần chạy huấn luyện thật. Các tích hợp dịch vụ ngoài cần tài khoản/key.
