# RepairDesk · Yêu cầu và tiêu chí nghiệm thu

Hệ thống ghi nhận tiếp nhận máy, sửa chữa, kho, bảo hành và giao máy tại cửa hàng. Mỗi phiếu liên kết với người tạo. Lịch sử lưu thời điểm, người thao tác, trạng thái trước và sau, ghi chú và phạm vi hiển thị.

| Mã | Người dùng | Kết quả cần đạt |
|---|---|---|
| NV01 | Nhân viên và chủ tiệm | Tạo phiếu từ tên, điện thoại, thiết bị và mô tả. Sinh mã riêng, trạng thái Đã nhận và một dòng lịch sử. |
| NV02 | Nhân viên và chủ tiệm | Lọc theo trạng thái, tìm tên hoặc mã, phân trang. Giữ điều kiện khi mở phiếu rồi quay lại. |
| NV03 | Nhân viên và chủ tiệm | Chọn trực tiếp trạng thái. Mỗi lần đổi ghi một dòng lịch sử. Khi dữ liệu thay đổi đồng thời, tải lại trước khi chọn tiếp. Chỉ chủ tiệm được mở lại phiếu đã giao. |
| NV04 | Khách | Tra cứu bằng mã và bốn chữ số cuối. Thấy tên đã che, thiết bị, tiến độ và ghi chú công khai. Không hiển thị số điện thoại, người thao tác hoặc nội dung nội bộ. |
| NV05 | Nhân viên và chủ tiệm | Phiếu nhận máy A5 ghi thông tin bàn giao, cách tra cứu và chỗ ký. Khi in phải ẩn các điều khiển. |
| NV06 | Chủ tiệm | Tạo, khóa, mở khóa và đặt lại mật khẩu nhân viên. Khóa tài khoản không làm mất lịch sử phiếu. Chủ tiệm tự đổi mật khẩu. Đổi, đặt lại mật khẩu hoặc khóa tài khoản khiến các phiên cũ bị từ chối ở lần gọi API cần đăng nhập tiếp theo. |
| NV07 | Chủ tiệm | Thống kê theo trạng thái và tám tuần kể cả tuần hiện tại. Mỗi tuần bắt đầu lúc 0 giờ thứ Hai tại Việt Nam. Tuần trống ghi 0. |
| NV08 | Nhân viên và chủ tiệm | Tìm theo serial, lọc người phụ trách và quá hạn theo ngày Việt Nam. Ghi nhận thay đổi phân công và ảnh nội bộ. |
| NV09 | Nhân viên và chủ tiệm | Lập và in từng phiên bản báo giá. Chỉ quyết định trên bản đang chờ. Tiền cọc lũy kế không vượt tổng sau giảm giá. |
| NV10 | Nhân viên và chủ tiệm | Mở Khách hàng, tìm tên, điện thoại hoặc serial. Nhận lại thiết bị mà không sao chép lỗi, ảnh, phụ kiện và tiền cọc của lần trước. |
| NV11 | Khách và nhân viên | QR trên phiếu điền mã tra cứu và yêu cầu bốn số cuối. Tem QR nội bộ mở chi tiết sau khi đăng nhập. |
| NV12 | Nhân viên và chủ tiệm | Lưu giá và cọc khi tiếp nhận. Phiếu in dùng phiên bản mới nhất hoặc giá dự kiến. Giao máy phải có giá và xác nhận thu đủ. |

## Quy trình đang chạy

- Chọn trực tiếp Đã nhận, Đang kiểm tra, Đã xong, Đã giao hoặc Đã hủy. Giữ mã lịch sử cũ trong DB. Bộ lọc và báo cáo gộp chờ linh kiện, chờ duyệt, đang sửa, kiểm tra sau sửa vào Đang kiểm tra.
- Cọc không vượt tổng sau giảm. Có thể lập nhiều phiên bản giá và gửi khách duyệt hoặc xác nhận tại quầy. Khi giao theo giá dự kiến hoặc báo giá đang chờ, nhân viên xác nhận luôn sự đồng ý của khách. Dịch vụ miễn phí cần dòng giá 0 đ.
- Khi giao, gửi `from`, `revision` từ chi tiết và `payment` gồm `confirmed: true`, `quote_id` (null khi dùng giá dự kiến), `total`, `deposit`, `cash`, `transfer`. Tiền đồng nguyên, không âm. Tiền mặt cộng chuyển khoản phải bằng tổng trừ cọc. Ghi nhận do nhân viên xác nhận, không kết nối ngân hàng.
- Phiếu đã giao khóa giá, chi phí và thay đổi kho. Khi mở lại, giữ lịch sử thanh toán, ngừng tính doanh thu và bảo hành của lần trước. Đối chiếu số đã thu trước khi xác nhận lại. Chỉ tính lần giao cuối của phiếu đang ở Đã giao. Phiếu cũ chưa có bản ghi thanh toán dùng báo giá đã duyệt cho báo cáo và không tự đóng dấu đã thanh toán.
- Khi hủy, kiểm tra linh kiện và xác nhận hoàn cọc sau khi thực trả. Mở lại hoặc hủy phiếu không tự chuyển tiền.

Hồ sơ được tổng hợp từ các phiếu trùng tên và số điện thoại. Trong một hồ sơ, máy trùng serial dùng chung lịch sử, máy thiếu serial hiển thị riêng. Mỗi lần tiếp nhận hoặc ghi chú có thể đính kèm một ảnh JPEG, PNG hoặc WebP tối đa 10 MB. Trình duyệt nén thành JPEG tối đa 600 KB. Ảnh luôn dành cho nội bộ.

## Yêu cầu bảo vệ dữ liệu

- Chủ tiệm duyệt danh sách người có quyền theo từng nhiệm vụ. Khi nhân viên nghỉ việc, đối chiếu danh sách và ghi lại quyết định thu hồi quyền.
- Ghi chú cho khách chỉ chứa thông tin tiến độ cần thiết. Thông tin kỹ thuật nội bộ phải được đánh dấu trước khi lưu. Không dùng dữ liệu khách thật trong ảnh minh họa, log kiểm thử hoặc tài liệu công khai.
- Tách thời hạn lưu phiếu, lịch sử, nhật ký và bản sao. Chủ tiệm duyệt mục đích lưu, thời hạn, nơi lưu và người xử lý yêu cầu sửa hoặc xóa dữ liệu. Chưa đặt lịch xóa hồ sơ tự động.
- Ghi nhận thời gian gián đoạn cho phép và mức mất dữ liệu chấp nhận được. Đối chiếu với [báo cáo](audit/README.md) và [hướng dẫn vận hành](runbook.md).
