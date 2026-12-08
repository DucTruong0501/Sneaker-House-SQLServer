# Sneaker House V5 — Business Studio

Bản nâng cấp trực tiếp từ Admin V4 (Python/SQLite), giữ nguyên cửa hàng Noel, 100 sản phẩm, AI và QR Techcombank. Không phải bản Spring Boot/SQL Server của repository nhóm.

## Chạy demo Windows
1. Giải nén vào thư mục riêng, mở `sneaker-house` bằng VS Code. Dừng server cũ bằng Ctrl+C.
2. Mở Terminal và chạy `py app.py` (hoặc nhấn RUN-DEMO.bat). Nếu cần cấu hình tích hợp thật, cài `py -m pip install -r requirements.txt` và cấu hình `.env` theo README-V2.md.
3. Truy cập http://127.0.0.1:8000. Đăng nhập `admin@sneaker.local` / `AdminDemo@123` (mặc định DB mới, nếu `.env` đặt mật khẩu khác thì dùng mật khẩu đó).
4. Chọn Tài khoản → Quản trị Admin hoặc http://127.0.0.1:8000/#admin.

## Dashboard demo có dữ liệu (tùy chọn)
Dừng server, chạy `py seed_admin_demo.py`, nhập `DEMO` rồi chạy lại server. Chỉ dùng trên DB demo mới, không dùng trên dữ liệu kinh doanh thật. Script tạo các đơn DEMO_ONLINE tổng hợp, khách hàng giả lập (email example.invalid), điều chỉnh tồn kho tương ứng, không tạo đối soát QR thật. Không tạo trùng nếu đã chạy. Không tự động chạy khi khởi động website. Có thể bỏ chọn “Bao gồm thanh toán DEMO” trên Dashboard/Báo cáo để loại các đơn thanh toán DEMO_ONLINE khỏi thống kê theo kỳ. Các bộ đếm công việc hiện tại không bị giới hạn bởi kỳ hoặc checkbox. Tồn kho và khách hàng bao gồm dữ liệu mẫu nếu đã seed; để bỏ hoàn toàn, dùng DB demo riêng. Không nhập giao dịch ngân hàng giả vào phân hệ QR.

## Nâng cấp
- Tổng quan và Báo cáo: 7/30/90 ngày, so với kỳ liền trước, lọc giao dịch DEMO_ONLINE, biểu đồ doanh thu/đơn hàng theo ngày tạo đơn (UTC+7), trạng thái đơn hàng, số đôi bán theo hãng/sản phẩm, giá trị đơn trung bình, xuất CSV theo kỳ.
- Doanh thu hoàn tất = tổng tiền sau voucher của đơn đã giao và đã thanh toán, không phải lợi nhuận hay số dư ngân hàng; thống kê theo ngày tạo đơn chứ không phải ngày thu tiền. Thanh toán COD chỉ ghi PAID sau khi đã giao. Doanh thu DEMO không phải tiền thật.
- Kho: biểu đồ tình trạng biến thể đang bán (0, 1–2, >2 đôi), tồn theo hãng, cảnh báo và truy cập điều chỉnh kho; lịch sử điều chỉnh thủ công từ V4.
- Đơn hàng: KPI theo trạng thái và timeline tạo đơn, chuyển trạng thái, thay đổi thanh toán. Trigger SQLite lưu cùng transaction, chỉ Admin truy cập. Không tạo lịch sử giả cho đơn cũ trước V5. Timeline chưa ghi người thực hiện từng sự kiện; đối soát QR và điều chỉnh kho đã có người thao tác riêng.
- AI: F1-score theo nhãn, train/test, trạng thái PhoBERT, dataset, huấn luyện lại và kiểm thử của V4. Chỉ số Naive Bayes trên dataset mẫu, không chứng minh độ chính xác thực tế. PhoBERT chưa huấn luyện hoàn chỉnh, Google/OpenAI/SMTP/Stripe cần cấu hình.
- Dashboard không cần thư viện biểu đồ online, sử dụng SVG/CSS.

## Các file trọng tâm
`static/admin.js` (menu, danh sách, thao tác), `static/admin-analytics.js` (thống kê, biểu đồ, timeline), `static/admin.css` (giao diện), `admin_audit.py` (migration và API timeline), `admin_ops.py` (kho/đối soát), `app.py` (API), `seed_admin_demo.py` (tạo dữ liệu DEMO tùy chọn), `test_admin_v5.py`, `test_admin_analytics.js`.

## Kiểm thử thực hiện
- smoke_test.py, test_v2.py, test_demo.py, test_noel.py, test_admin_v4.py, test_admin_v5.py: PASS.
- node test_admin_analytics.js: PASS (kỳ báo cáo, loại demo, doanh thu, cảnh báo, biểu đồ và dữ liệu rỗng).
- seed_admin_demo.py: chạy thử trên DB tạm, 90 đơn DEMO, không tạo QR, tồn kho không âm, ngăn tạo trùng.
- Render ảnh HTML/CSS dashboard bằng Chromium với dữ liệu seed từ DB tạm. Truy cập HTTP trực tiếp của Chromium bị môi trường chặn, nên chưa kiểm thử đầy đủ luồng giao diện thực tế.

## Bảo mật
Giữ `.env` riêng, không đưa bí mật vào Git. Sao lưu `shop.db` trước migration. Mã QR nhận tiền thật chỉ xác nhận khi kiểm tra sao kê. Chưa tích hợp đối soát ngân hàng tự động. Không dùng mật khẩu demo để triển khai Internet. Không bao gồm DB đã seed, API key hoặc tài khoản bên ngoài trong ZIP.
