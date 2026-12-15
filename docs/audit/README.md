# RepairDesk · Đánh giá nghiệp vụ và yêu cầu bảo vệ dữ liệu

Ngày 15/12/2026. Mốc mã ứng dụng `8e1a155`. Chạy Chrome với Vite, Express và MySQL 8.4 riêng, không giả lập API trong bộ nghiệm thu mới. Không truy cập dữ liệu cửa hàng. Đây là kiểm tra nghiệp vụ và yêu cầu bảo vệ dữ liệu, chưa chứng nhận tuân thủ pháp luật.

## Kết quả nghiệm thu độc lập

Chạy lại theo [hướng dẫn](../runbook.md). Bộ test nằm ở [tests/acceptance.mjs](../../tests/acceptance.mjs). Các số liệu dưới đây chỉ áp dụng cho bộ dữ liệu thử.

| Phạm vi | Bằng chứng |
|---|---|
| Quy tắc backend | 39/39 bài đạt gồm 37 bài trạng thái bên dưới, mốc Chủ nhật sang thứ Hai theo UTC+7 và 8 tuần qua năm mới có tuần trống |
| Nhân viên và chủ tiệm | Chủ tiệm tạo nhân viên. Cả hai đăng nhập bình thường. Menu nhân viên không hiện quản lý tài khoản và thống kê. |
| Quản lý nhân viên | Nhân viên đăng xuất. Chủ tiệm khóa, mở khóa và gửi form đặt lại mật khẩu thành công. Chưa kiểm tra đăng nhập lại sau khi thay đổi. |
| Tìm kiếm | Kết hợp tên “Kiểm Thử” và trạng thái Đã hủy trả 3 phiếu trên API và giao diện. |
| Tiếp nhận và cập nhật | 4 phiếu, 14 lần đổi trạng thái bao phủ 10 nhánh hợp lệ. Mỗi lần đổi thêm một dòng lịch sử có người thực hiện. Phiếu đã giao và đã hủy dừng hiển thị form cập nhật. |
| In và tra cứu | Mã trên phiếu in trùng mã đã tạo. Thanh thao tác ẩn ở chế độ in. Khách thấy ghi chú công khai. Trong kết quả hiển thị không có tên đầy đủ, số điện thoại, tên nhân viên hay ghi chú nội bộ của mẫu thử. |
| Thống kê | 4 phiếu, 0 đang xử lý, 8 tuần có tổng 4 phiếu. |
| Diễn tập khôi phục | Script tạo tệp nén và nạp vào database tạm. Hai phía đều có 2 tài khoản, 4 phiếu, 18 dòng lịch sử. Chưa so sánh nội dung từng trường. |

## Việc cần ưu tiên

1. **Trước khi dùng dữ liệu khách thật** — Chốt người chịu trách nhiệm sao lưu, thời hạn lưu từng loại dữ liệu và cách xác nhận khôi phục thành công. README dòng 144–160 mô tả lưu bản sao 7 ngày theo mặc định. Dòng 236–237 ghi nhận chưa có lịch trên máy chủ thật, bản sao ngoài máy và giám sát. Đây là trạng thái theo tài liệu. Cần biên bản chạy thực tế để xác nhận.
2. **Chốt quy trình với chủ tiệm** — Backend cho phép đi thẳng từ Chờ linh kiện sang Đã xong. Đã bổ sung mô tả vào README. Cần xác nhận có bắt buộc kiểm tra lại sau khi nhận linh kiện hay không.
3. **Duyệt tiêu chí nghiệm thu** — Đã viết [yêu cầu](../requirements.md) và [quy trình vận hành](../runbook.md). Cần ghi người duyệt và thời hạn lưu theo loại dữ liệu.

## Kết quả kiểm thử

Chạy `node --test tests/status-flow.test.cjs` từ thư mục gốc. Đạt 37/37 trên hàm thật trong `backend/src/utils/statusFlow.js`. Bao phủ 6 trạng thái, 10 cặp được phép và 26 cặp bị từ chối, kể cả chuyển về chính trạng thái hiện tại. Kết quả ghi nhận hành vi hiện hành, chưa chứng minh tất cả quy tắc đều đúng với cửa hàng.

| Trạng thái hiện tại | Có thể chuyển đến |
|---|---|
| Đã nhận | Đang kiểm tra, Đã hủy |
| Đang kiểm tra | Chờ linh kiện, Đã xong, Đã hủy |
| Chờ linh kiện | Đang kiểm tra, Đã xong, Đã hủy |
| Đã xong | Đang kiểm tra, Đã giao |
| Đã giao, Đã hủy | Kết thúc |

### Đợt kiểm tra giao diện trước đó qua Playwright MCP

API được giả lập trong trình duyệt. Các ca độc lập dùng dữ liệu mẫu, không đối chiếu cùng một bản ghi xuyên suốt.

| Thao tác | Quan sát |
|---|---|
| Tạo phiếu với số 123, sau đó sửa thành 10 chữ số | Hiện yêu cầu 8–15 chữ số, sau đó mở trang chi tiết |
| Cập nhật nhận HTTP 409, sau đó thử lại thành công | Hiện thông báo xung đột, tải lại và hiển thị Đang kiểm tra |
| Nhập RT, chọn Chờ linh kiện, chuyển trang 2, mở phiếu, xem bản in và quay lại | Truy vấn có đủ ba tham số, giao diện giữ RT, Chờ linh kiện và trang 2/2. Thanh điều khiển ẩn trong chế độ in |
| Tra cứu với dữ liệu đã che tên | Giao diện tra cứu hiển thị tên mẫu đã che, thiết bị và tiến độ. Chưa xác minh cách backend tạo phản hồi |
| Mở form đặt lại mật khẩu tại 320 px và đổi giao diện | Không tràn ngang, chế độ tối còn sau khi tải lại. Không gửi yêu cầu đổi mật khẩu |

## Ma trận nghiệm thu phân quyền

Đây là yêu cầu theo README dòng 11–20, chưa xác minh đầy đủ việc thực thi quyền trên máy chủ.

| Nghiệp vụ | Khách | Nhân viên | Chủ tiệm |
|---|---|---|---|
| Tra cứu công khai | Có | Có | Có |
| Danh sách, tạo, cập nhật, in phiếu | Không | Có | Có |
| Đọc ghi chú nội bộ trong khu vực quản lý | Không | Có | Có |
| Thống kê, quản lý nhân viên | Không | Không | Có |

## Kế hoạch nghiệm thu tiếp theo

| Loại | Mục tiêu và ví dụ | Bằng chứng cần có |
|---|---|---|
| Tích hợp nghiệp vụ | Đã chạy 10 nhánh. Bổ sung nghiệm thu cập nhật đồng thời trên hai màn hình với dữ liệu thử | Phiếu và lịch sử trong môi trường thử |
| Tích hợp thống kê | Bổ sung dữ liệu tích hợp tại ranh giới tuần, gồm Chủ nhật 23 giờ 59 và thứ Hai 0 giờ theo giờ Việt Nam | Bảng đối chiếu cả 8 tuần |
| Nghiệm thu theo vai trò | Đối chiếu từng ô trong ma trận với người phụ trách, ghi nhận quyền dự kiến và quyền đã phê duyệt | Biên bản cho cả 3 vai trò |
| Quyền riêng tư | Chỉ hiển thị thông tin cần thiết ở từng đầu ra. Tra cứu dùng tên che, không có số điện thoại và ghi chú nội bộ. Bản in chỉ có thông tin bàn giao. Dùng dữ liệu tổng hợp trong ảnh và log thử nghiệm | Mẫu tra cứu, phiếu in và danh mục dữ liệu được duyệt |
| Vận hành | Chủ tiệm chốt thời hạn lưu phiếu, lịch sử, nhật ký và bản sao riêng biệt. Xác định ai được truy cập, ai nhận cảnh báo, mức mất dữ liệu và thời gian gián đoạn chấp nhận được | Nhật ký sao lưu, bản sao ngoài máy, lần khôi phục thử trên môi trường tách biệt có đối chiếu số liệu và thời gian |
