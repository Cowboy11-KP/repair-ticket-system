# RepairDesk · Yêu cầu và tiêu chí nghiệm thu

Phạm vi hiện tại là tiếp nhận máy, theo dõi sửa chữa và bàn giao tại một cửa hàng. Phiếu ghi nhận tiền cọc. Thanh toán cuối cùng, tồn kho và bảo hành nằm ngoài phạm vi v1.3. Mỗi phiếu liên kết với người tạo và các lần cập nhật. Mỗi dòng lịch sử ghi người thực hiện, thời điểm, trạng thái trước và sau, ghi chú và phạm vi hiển thị.

| Mã | Người dùng | Kết quả cần đạt |
|---|---|---|
| NV01 | Nhân viên và chủ tiệm | Tạo phiếu từ tên, điện thoại, thiết bị và mô tả. Sinh mã riêng, trạng thái Đã nhận và một dòng lịch sử. |
| NV02 | Nhân viên và chủ tiệm | Lọc theo trạng thái, tìm tên hoặc mã, phân trang. Giữ điều kiện khi mở phiếu rồi quay lại. |
| NV03 | Nhân viên và chủ tiệm | Chỉ chọn được bước tiếp theo được phép. Mỗi lần lưu thành công thêm đúng một dòng lịch sử. Khi dữ liệu thay đổi đồng thời, thông báo và tải lại trước khi chọn tiếp. |
| NV04 | Khách | Tra cứu bằng mã và bốn chữ số cuối. Thấy tên đã che, thiết bị, tiến độ và ghi chú công khai. Không hiển thị số điện thoại, người thao tác hoặc nội dung nội bộ. |
| NV05 | Nhân viên và chủ tiệm | Phiếu nhận máy A5 ghi thông tin bàn giao, cách tra cứu và chỗ ký. Khi in phải ẩn các điều khiển. |
| NV06 | Chủ tiệm | Tạo, khóa, mở khóa và đặt lại mật khẩu nhân viên. Khóa tài khoản không làm mất lịch sử phiếu. Chủ tiệm tự đổi mật khẩu. Đổi, đặt lại mật khẩu hoặc khóa tài khoản khiến các phiên cũ bị từ chối ở lần gọi API cần đăng nhập tiếp theo. |
| NV07 | Chủ tiệm | Thống kê theo trạng thái và tám tuần kể cả tuần hiện tại. Mỗi tuần bắt đầu lúc 0 giờ thứ Hai tại Việt Nam. Tuần trống ghi 0. |
| NV08 | Nhân viên và chủ tiệm | Tìm theo serial, lọc người phụ trách và quá hạn theo ngày Việt Nam. Ghi nhận thay đổi phân công và ảnh nội bộ. |
| NV09 | Nhân viên và chủ tiệm | Lập và in từng phiên bản báo giá. Chỉ quyết định trên bản đang chờ. Tiền cọc lũy kế không vượt tổng sau giảm giá. |
| NV10 | Nhân viên và chủ tiệm | Mở Khách hàng, tìm tên, điện thoại hoặc serial. Nhận lại thiết bị mà không sao chép lỗi, ảnh, phụ kiện và tiền cọc của lần trước. |
| NV11 | Khách và nhân viên | QR trên phiếu điền mã tra cứu và yêu cầu bốn số cuối. Tem QR nội bộ mở chi tiết sau khi đăng nhập. |
| NV12 | Nhân viên và chủ tiệm | Có thể lưu giá dự kiến ngay khi nhận máy. Phiếu vẫn ở trạng thái Đã nhận. Báo giá chính thức cần kiểm tra và duyệt riêng. Phiếu in dùng báo giá mới nhất nếu có, nếu chưa có thì in giá dự kiến. |

## Quy trình đang chạy

| Hiện tại | Được chuyển đến |
|---|---|
| Đã nhận | Đang kiểm tra, Đã hủy |
| Đang kiểm tra | Chờ duyệt giá khi lập báo giá, hoặc Đã hủy |
| Chờ duyệt giá | Đang sửa khi đồng ý, Đã hủy khi từ chối |
| Đang sửa | Chờ linh kiện, Kiểm tra sau sửa, Đã hủy |
| Chờ linh kiện | Đang sửa, Đã hủy |
| Kiểm tra sau sửa | Đang sửa, Chờ nhận máy |
| Chờ nhận máy | Đã giao, Đang kiểm tra |
| Đã giao hoặc Đã hủy | Kết thúc |

Đang xử lý gồm mọi phiếu chưa giao và chưa hủy. Báo giá lại sau khi kiểm tra lại phải đủ bù số cọc đã nhận. Khi từ chối, việc hoàn cọc được xử lý bên ngoài ứng dụng.

Hồ sơ được tổng hợp từ các phiếu trùng tên và số điện thoại. Trong một hồ sơ, máy trùng serial dùng chung lịch sử, máy thiếu serial hiển thị riêng. Mỗi lần tiếp nhận hoặc ghi chú có thể đính kèm một ảnh JPEG, PNG hoặc WebP tối đa 10 MB. Trình duyệt nén thành JPEG tối đa 600 KB. Ảnh luôn dành cho nội bộ.

## Yêu cầu bảo vệ dữ liệu

- Chủ tiệm duyệt danh sách người có quyền theo từng nhiệm vụ. Khi nhân viên nghỉ việc, đối chiếu danh sách và ghi lại quyết định thu hồi quyền.
- Ghi chú cho khách chỉ chứa thông tin tiến độ cần thiết. Thông tin kỹ thuật nội bộ phải được đánh dấu trước khi lưu. Không dùng dữ liệu khách thật trong ảnh minh họa, log kiểm thử hoặc tài liệu công khai.
- Tách thời hạn lưu phiếu, lịch sử, nhật ký và bản sao. Chủ tiệm duyệt mục đích lưu, thời hạn, nơi lưu và người xử lý yêu cầu sửa hoặc xóa dữ liệu. Chưa đặt lịch xóa hồ sơ tự động.
- Ghi nhận thời gian gián đoạn cho phép và mức mất dữ liệu chấp nhận được. Đối chiếu với [báo cáo](audit/README.md) và [hướng dẫn vận hành](runbook.md).
