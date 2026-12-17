# RepairDesk · Tiến độ đến 18/12/2026

**Website · Giao máy và thu tiền** — Đã triển khai 5 trạng thái, nhập cọc, đối chiếu tiền khi giao, mở lại theo quyền, hoàn cọc và thống kê lần giao cuối. Đã sao lưu DB trước khi thêm delivery_payments. Docker web, backend và DB healthy. Build và lint React đạt, 13/13 kiểm thử Node gồm MySQL riêng và Playwright Chrome. Đã thử thu thiếu, giao đồng thời, mở lại, giao lại, phiếu 0 đ, duyệt trực tuyến, hủy và hoàn cọc. Bản in mẫu PDF A5 một trang. Giao diện 1366 và 390 px không tràn ngang, không có lỗi JavaScript. Chưa kiểm máy in, điện thoại thật hay giao dịch ngân hàng.

**Website · Giá dự kiến** — Đã giữ phần báo giá và khôi phục QR theo địa chỉ web hiện tại. Cloudflare chỉ chạy khi bật profile tunnel. Backend 10/10, React build và lint đạt. Playwright với MySQL riêng xác minh khôi phục nháp, chuyển giá dự kiến thành báo giá, ghi cọc, giải mã QR nội bộ và in mẫu hai hạng mục vừa một trang A5 trước và sau duyệt. Chỉ thấy 401 khi kiểm tra phiên trước đăng nhập. Chưa thử máy in vật lý.

**P3c web · 17/12/2026** — Đã cài gói vi-VN cho Chrome QA và chạy Web Speech thật với âm thanh tổng hợp. Không có bản chép lời trong 4 lượt. Nhập tay sau lỗi đạt 4/4. [Cổng P3 chưa đạt](mobile-tasks.md).

**P3b web · 17/12/2026** — Đã kiểm tra luồng nhập giọng nói bằng Playwright với nhận dạng mô phỏng. Chưa đạt cổng P3 vì thiếu số đo với micro thật. [Kết quả và kế hoạch đo](mobile-tasks.md).

**P3a web · 17/12/2026** — Sau khi xác nhận nhập tay khi không dùng OCR và không lưu mã chưa duyệt, đã bổ sung rà soát mô tả tiếng Việt tại thiết bị. [Kết quả và giới hạn](mobile-tasks.md).

**P2c web · 17/12/2026** — Đã kiểm tra phóng to ảnh, cảnh báo ký tự dễ nhầm, kết quả trả trễ và bốn mẫu OCR tổng hợp. [Số liệu và giới hạn](mobile-tasks.md).

**P2b web · 17/12/2026** — Đã bổ sung nhận dạng ảnh cục bộ và biểu mẫu theo [hướng dẫn thiết kế](design.md). Xem [kết quả nghiệm thu và phần còn mở](mobile-tasks.md) cùng [ADR 005](mobile-adr.md).

**P1 web và P2a · 17/12/2026** — Đã kiểm tra giao diện nhận máy bằng Playwright, chuyển sang bước xác nhận thông tin nhãn trên web. [Kết quả và giới hạn](mobile-tasks.md) mới hơn các mốc lịch sử bên dưới.

**P1 · 17/12/2026** — Đã xác minh nhận máy từ Dart qua Express và MySQL thử nghiệm đến dịch vụ React, gồm gửi lại sau mất phản hồi. [Theo dõi kiểm thử Android và máy in](mobile-tasks.md).

**Cập nhật 17/12/2026** — [Lộ trình di động](AI_MOBILE_ROADMAP.md) bổ sung cho các mốc lịch sử bên dưới. Xem [đối chiếu v1.7](mobile-audit.md), [ADR](mobile-adr.md) và [tiêu chí hoàn thành](mobile-tasks.md). Các kết quả nghiệm thu cũ chỉ áp dụng cho phiên bản đã kiểm tra.

Ứng dụng v1.3 chạy trên máy Windows của cửa hàng với Docker Desktop. Cloudflare Tunnel là đường truy cập từ Internet. Phương án này tận dụng máy đang có, tránh chi phí thuê máy chủ. Khi máy ngủ, mất điện, mất mạng hoặc Docker dừng, dịch vụ công khai cũng gián đoạn.

## Trạng thái theo giai đoạn

| Mốc | Công việc | Kết quả |
|---|---|---|
| 01–07/12 | Nền tảng | Hoàn thành đăng nhập, phân quyền, phiếu và tra cứu |
| 08–14/12 | Nghiệp vụ | Hoàn thành quản lý nhân viên, thống kê và in phiếu |
| 15–16/12 | v1.1 đến v1.3 | Đã chạy Docker và nâng cấp từ ba bảng lên bốn bảng |
| 16–21/12 | Vận hành Windows và Cloudflare | Lịch Windows đã chạy, chờ xác nhận đường công khai |
| 22–28/12 | Giám sát và khôi phục | Đã có kiểm tra nội bộ, cần kiểm tra từ bên ngoài và bản sao ngoài máy |
| 29–30/12 | Nghiệm thu thực tế | Chờ thử máy in, điện thoại và cập nhật hồ sơ cá nhân |

## Đã đối chiếu với mã và chạy thử

- [x] Không còn cookies.txt ở gốc dự án. Git bỏ qua cookies*.txt, .env và backups/.
- [x] Tài khoản chủ tiệm và nhân viên, quản lý nhân viên, phân quyền, tra cứu mã phiếu với bốn số cuối điện thoại.
- [x] v1.1 bổ sung thông tin thiết bị, ảnh nội bộ, ghi chú, phân công, lịch hẹn, ưu tiên và lọc quá hạn.
- [x] v1.2 bổ sung báo giá nhiều phiên bản, tiền cọc, phản hồi của khách, kiểm tra sau sửa và bàn giao.
- [x] v1.3 bổ sung hồ sơ khách theo tên và điện thoại, nhóm máy theo serial, nhận lại thiết bị, in phiếu, tem và báo giá. Đã kiểm tra bản xem trước và điền mã bằng URL.
- [x] MySQL 8.4 trong Docker lưu users, tickets, ticket_history, quotes. Khi nâng cấp v1.3 số phiếu trước và sau đều là 5.
- [x] Khôi phục thử bản sao dữ liệu mẫu, khớp số dòng ở 4 bảng gồm 2 người dùng, 2 phiếu, 17 dòng lịch sử và 3 báo giá. Chưa đối chiếu từng trường.
- [x] Playwright và MySQL riêng kiểm tra thống kê của chủ tiệm, 9 trạng thái và 8 tuần. [Ảnh minh họa](../README.md#ảnh-giao-diện) dùng dữ liệu mẫu.
- [x] Chủ tiệm tự đổi mật khẩu tại Tài khoản. Đổi, đặt lại mật khẩu hoặc khóa tài khoản tăng phiên bản đăng nhập. Đã thử đổi, đặt lại và đăng nhập lại bằng tài khoản mẫu.

## Vận hành và các việc còn lại

- [x] Cấu hình Compose cho Cloudflare Tunnel qua profile tunnel, ghim cloudflared 2026.12.0 và bổ sung mẫu biến môi trường.
- [x] Bổ sung giới hạn tần suất tại Nginx cho đăng nhập và tra cứu. Healthcheck web gọi qua Nginx đến API và MySQL.
- [x] Windows Task Scheduler đã đăng ký RepairDesk-Backup lúc 19 giờ và RepairDesk-Check mỗi 5 phút. Cả hai trả mã 0 ngày 16/12. Đã chạy thử sao lưu bằng Task Scheduler và xác nhận lượt giám sát tự động lúc 19:14. Cả ba dịch vụ Docker đều healthy. Xem [runbook](runbook.md).
- [ ] Xác nhận tên miền HTTPS, đường dẫn /track, /api/health và quét QR từ điện thoại dùng mạng di động. Kiểm tra cách chuyển IP trên connector đang dùng. Nhiều khách có thể dùng chung hạn mức nếu ứng dụng chỉ thấy IP của connector.
- [ ] Đối chiếu bản sao sau lượt 19 giờ ngày 17/12. Thử lại sau khi khởi động Windows và Docker Desktop.
- [ ] Chủ tiệm chọn nơi lưu ngoài máy và người nhận cảnh báo. Diễn tập khôi phục ở môi trường riêng, đối chiếu ảnh, lịch sử và số tiền.
- [ ] Bổ sung giám sát từ một thiết bị độc lập để phát hiện máy cửa hàng mất điện hoặc mất mạng. Chưa cài thêm dịch vụ giám sát trả phí.
- [ ] In thử trên giấy A5 và tem thật. Chủ dự án quyết định cập nhật CV và nộp hồ sơ.

## Tóm tắt dự án dùng cho CV

Phát triển RepairDesk cho quy trình tiếp nhận, báo giá, theo dõi sửa chữa và bàn giao thiết bị bằng React, Express và MySQL. Đóng gói bằng Docker Compose với Nginx, tự động hóa sao lưu và giám sát nội bộ trên Windows. Kiểm thử luồng nghiệp vụ bằng Playwright và diễn tập khôi phục dữ liệu mẫu.

## Mô hình đang sử dụng

```mermaid
flowchart LR
  Client[Điện thoại hoặc trình duyệt] -->|HTTPS| CF[Cloudflare]
  CF --> Tunnel[cloudflared]
  Tunnel --> Web[Nginx và React]
  Local[localhost 8080] --> Web
  Web -->|/api| API[Express]
  API --> DB[(MySQL 8.4)]
  Job[Windows Task Scheduler] -->|Kiểm tra| Web
  Job -->|Sao lưu| DB
```

Sơ đồ thể hiện hai đường vào cùng ứng dụng. Connector có thể chạy trên Windows hoặc trong Docker. [Runbook](runbook.md) phân biệt địa chỉ đích cho từng trường hợp.

## Sự cố và cách xử lý

### Lỗi `caching_sha2_password` khi backend kết nối MySQL

- Triệu chứng: server báo cần khóa RSA công khai, `mysql2` từ chối lấy khóa qua kết nối không mã hóa.
- Nguyên nhân: MySQL 8.4 dùng `caching_sha2_password`, `mysql2` bản mới tắt mặc định việc lấy khóa khi không có TLS.
- Cách xử lý: thêm `allowPublicKeyRetrieval` vào `pool.js`, bật bằng `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` trong `.env` (chỉ cho kết nối nội bộ).
- Bài học: không bật cờ kiểu này một cách mù quáng, phải hiểu rủi ro.

### Cookie đăng nhập không được `curl` gửi lại

- Triệu chứng: `/api/me` báo `Chua dang nhap`.
- Nguyên nhân: `NODE_ENV=production` trong `.env` khi chạy local làm cookie có cờ `Secure`, mà `http://localhost` không có HTTPS. Ngoài ra, mở `/api/me` bằng trình duyệt cũng báo chưa đăng nhập vì cookie nằm trong `cookies.txt` của curl.
- Cách xử lý: đặt `NODE_ENV=development` khi code, khởi động lại backend (dotenv chỉ đọc lúc khởi động), xóa `cookies.txt` rồi đăng nhập lại.
- Bài học: khi triển khai thật phải đặt `NODE_ENV=production`, vì Express chỉ ẩn stack trace và đường dẫn file khi có giá trị này.

### Lỗi 500 `Cannot access 'token' before initialization`

- Nguyên nhân: dòng `console.log` debug dùng biến `token` đặt trước dòng `const token = ...`.
- Cách xử lý: xóa dòng debug.
- Bài học: khi thêm dòng debug, đặt sau chỗ biến được khai báo, và xóa ngay sau khi xong.

### Giờ hiển thị chậm hơn giờ Việt Nam 7 tiếng

- Triệu chứng: phiếu tạo lúc 16:58 hiển thị 09:58.
- Nguyên nhân: MySQL lưu giờ UTC, nhưng `mysql2` mặc định đọc cột `DATETIME` như giờ địa phương của máy chạy Node. Máy ở múi giờ +7 nên mỗi giờ bị hiểu sai 7 tiếng, rồi trình duyệt đổi sang giờ VN thành ra hiện đúng giờ UTC.
- Cách xử lý: đặt `timezone: 'Z'` trong `pool.js` (đọc theo UTC), cố định MySQL ở `--default-time-zone=+00:00` trong `docker-compose.yml`, và hiển thị theo giờ địa phương của trình duyệt ở frontend. Dữ liệu cũ vẫn đúng, không cần sửa.
- Bài học: luôn lưu giờ UTC, chuyển sang giờ địa phương ở lớp hiển thị, và đặt múi giờ tường minh ở mọi tầng thay vì dựa vào mặc định.

### Dữ liệu tiếng Việt bị lưu sai mã hóa khi nạp bằng client mặc định

- Phát hiện khi kiểm thử backup: dump hiện chuỗi lỗi kiểu `Nguyá»…n` thay vì `Nguyễn`.
- Nguyên nhân: client `mysql` dùng bộ mã hóa mặc định `latin1`, dữ liệu UTF-8 bị hiểu sai rồi lưu lại. Đọc ra bằng cùng client thì vẫn trông đúng, nên rất khó thấy nếu không nhìn nội dung dump.
- Cách xử lý: luôn đặt `--default-character-set=utf8mb4` khi nạp hoặc đọc dữ liệu bằng client `mysql`. Script khôi phục và pool kết nối của ứng dụng đều đã đặt `utf8mb4`.
- Bài học: kiểm tra mã hóa ở nơi dữ liệu thực sự nằm (file dump), không chỉ ở nơi hiển thị.
