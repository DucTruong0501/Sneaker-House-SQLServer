# Cấu trúc mã nguồn hiện hành

Tên thư mục và file Frontend bằng tiếng Việt không dấu (kebab-case), tránh lỗi đường dẫn Windows. Mỗi nhóm màn hình có HTML, CSS và JS. HTML là mẫu giao diện thật được nạp bằng `shared/js/mau-html.js`, không phải trang HTML độc lập; truy cập qua `app.py` và đường dẫn `#...`. Dữ liệu động vẫn được dựng bằng JS và gọi API. Không mở trực tiếp bằng Live Server.

| Module khách hàng | Nội dung |
|---|---|
| `trang-chu/` | Trang chủ Noel gốc, HTML và JS tách riêng |
| `san-pham/` | Danh sách, bộ lọc, thẻ sản phẩm |
| `chi-tiet-san-pham/` | Album, phối màu, size, thao tác |
| `xac-thuc/` | Đăng nhập, đăng ký, Google OAuth, OTP, phiên đăng nhập |
| `gio-hang/` | Giỏ hàng, kiểm tra tồn kho |
| `thanh-toan/` | Checkout, QR, đặt hàng thành công |
| `tai-khoan/` | Theo dõi đơn hàng |
| `tro-ly-ai/` | Chat, thẻ gợi ý ảnh và giá |
| `quan-tri/` | 15 thư mục nghiệp vụ riêng, cùng `dung-chung/` chứa sidebar, bảng, biểu đồ |
| `shared/` | CSS gốc, template loader, router, API helper, tài nguyên |

Các màn hình Admin chia theo `tong-quan`, `don-hang`, `doi-soat`, `san-pham`, `kho-hang`, `khach-hang`, `khuyen-mai`, `bao-cao`, `huan-luyen-ai`, `loi-nhuan`, `nha-cung-cap`, `phieu-nhap`, `danh-muc`, `thuong-hieu`, `banner`. Một số bảng và form tái sử dụng hàm dựng HTML động; CSS dùng chung vẫn được tái sử dụng thay vì sao chép.

Backend giữ tên module Python và API cũ để tránh phá tích hợp. `backend/services/password_otp.py` là nghiệp vụ gửi và kiểm tra OTP; `database/password_otp.sql` bổ sung bảng mới. AI nằm trong `ai/`, không đổi dataset hay mô hình đã lưu.
