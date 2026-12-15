# RepairDesk · Yêu cầu và tiêu chí nghiệm thu

Phạm vi hiện tại là tiếp nhận máy, theo dõi sửa chữa và bàn giao tại một cửa hàng. Hệ thống không ghi nhận thanh toán, tồn kho hay bảo hành. Mỗi phiếu liên kết với người tạo và các lần cập nhật. Mỗi dòng lịch sử ghi người thực hiện, thời điểm, trạng thái trước và sau, ghi chú và phạm vi hiển thị.

| Mã | Người dùng | Kết quả cần đạt |
|---|---|---|
| NV01 | Nhân viên và chủ tiệm | Tạo phiếu từ tên, điện thoại, thiết bị và mô tả. Sinh mã riêng, trạng thái Đã nhận và một dòng lịch sử. |
| NV02 | Nhân viên và chủ tiệm | Lọc theo trạng thái, tìm tên hoặc mã, phân trang. Giữ điều kiện khi mở phiếu rồi quay lại. |
| NV03 | Nhân viên và chủ tiệm | Chỉ chọn được bước tiếp theo được phép. Mỗi lần lưu thành công thêm đúng một dòng lịch sử. Khi dữ liệu thay đổi đồng thời, thông báo và tải lại trước khi chọn tiếp. |
| NV04 | Khách | Tra cứu bằng mã và bốn chữ số cuối. Thấy tên đã che, thiết bị, tiến độ và ghi chú công khai. Không hiển thị số điện thoại, người thao tác hoặc nội dung nội bộ. |
| NV05 | Nhân viên và chủ tiệm | Phiếu nhận máy A5 ghi thông tin bàn giao, cách tra cứu và chỗ ký. Khi in phải ẩn các điều khiển. |
| NV06 | Chủ tiệm | Tạo, khóa, mở khóa và đặt lại mật khẩu nhân viên. Khóa tài khoản không làm mất lịch sử phiếu. |
| NV07 | Chủ tiệm | Thống kê theo trạng thái và tám tuần kể cả tuần hiện tại. Mỗi tuần bắt đầu lúc 0 giờ thứ Hai tại Việt Nam. Tuần trống ghi 0. |

## Quy trình đang chạy

| Hiện tại | Được chuyển đến |
|---|---|
| Đã nhận | Đang kiểm tra, Đã hủy |
| Đang kiểm tra | Chờ linh kiện, Đã xong, Đã hủy |
| Chờ linh kiện | Đang kiểm tra, Đã xong, Đã hủy |
| Đã xong | Đã giao, Đang kiểm tra |
| Đã giao hoặc Đã hủy | Kết thúc |

Đang xử lý gồm mọi phiếu chưa giao và chưa hủy, kể cả phiếu đã sửa xong. Cần chủ tiệm xác nhận việc chuyển thẳng từ Chờ linh kiện sang Đã xong. Bảng mô tả hành vi hiện tại, chưa ghi nhận phê duyệt của cửa hàng.

## Yêu cầu bảo vệ dữ liệu

- Chủ tiệm duyệt danh sách người có quyền theo từng nhiệm vụ. Khi nhân viên nghỉ việc, đối chiếu danh sách và ghi lại quyết định thu hồi quyền.
- Ghi chú cho khách chỉ chứa thông tin tiến độ cần thiết. Thông tin kỹ thuật nội bộ phải được đánh dấu trước khi lưu. Không dùng dữ liệu khách thật trong ảnh minh họa, log kiểm thử hoặc tài liệu công khai.
- Tách thời hạn lưu phiếu, lịch sử, nhật ký và bản sao. Chủ tiệm duyệt mục đích lưu, thời hạn, nơi lưu và người xử lý yêu cầu sửa hoặc xóa dữ liệu. Chưa đặt lịch xóa hồ sơ tự động.
- Trước khi triển khai, ghi nhận yêu cầu về phiên sau khi khóa hoặc đổi mật khẩu, thời gian gián đoạn cho phép và mức mất dữ liệu chấp nhận được. Đối chiếu với [báo cáo](audit/README.md) và [hướng dẫn vận hành](runbook.md).
