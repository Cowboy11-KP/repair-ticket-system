# Kiểm tra giao diện

Mỗi lần sửa giao diện, chạy Playwright trên bản chạy thực tế, kiểm tra luồng vừa sửa, bố cục và lỗi trình duyệt. Với Flutter, kiểm tra bản web ở kích thước điện thoại trước. Dùng dữ liệu giả và môi trường tách biệt. Ghi kết quả, giới hạn mô phỏng và các bước chưa kiểm được trên thiết bị thật.

# Bàn giao từng giai đoạn

Khi hoàn thành một giai đoạn, cập nhật tiến độ và kết quả kiểm thử, chỉ stage các tệp thuộc công việc, commit rồi push lên nhánh đang theo dõi. Kiểm tra mã commit trên remote trước khi chuyển sang giai đoạn kế tiếp theo lộ trình. Giữ nguyên thay đổi riêng của người dùng. Không force push, không đưa bí mật hoặc dữ liệu khách hàng lên Git.
