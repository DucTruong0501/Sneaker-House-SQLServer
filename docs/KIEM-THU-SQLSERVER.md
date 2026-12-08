# Phạm vi kiểm thử phiên bản SQL Server
- SQL Server API: chưa chạy, cần instance SQL Server/ODBC thật.
- Không dùng SQLite thay thế để báo PASS.
- Các bài kiểm thử API đã chuyển sang database SQL Server riêng có hậu tố `_test`.
- Kết quả huấn luyện: `ai/models/evaluation.json`; dự đoán test: `ai/models/test_predictions.json`.
- Các báo cáo kiểm thử bản Clean Code/V5 trong tài liệu cũ chỉ áp dụng cho bản SQLite.

## Kết quả chạy cục bộ
- PASS: Python compileall, node --check toàn bộ frontend JS.
- PASS: tests/frontend/test_admin_analytics.js và test render 9 màn hình Admin.
- PASS: huấn luyện Naive Bayes 153 câu duy nhất; Train 117, Test 36, đúng 35/36 (97,22%), macro F1 0,9720.
- BLOCKED: kiểm tra SQL Server (thiếu pyodbc và SQL Server/ODBC Driver trong môi trường này); không khẳng định các API SQL Server đã chạy.
