# Nhật ký tiến trình: repair-ticket-system

Cập nhật lần cuối: 04/12/2026

Cách dùng: cuối mỗi buổi làm, đánh dấu `[x]` cho việc đã xong, ghi thêm vào mục "Sự cố và cách xử lý" nếu gặp lỗi, rồi commit file này cùng code.

## Tổng quan 30 ngày (01/12 đến 30/12)

| Giai đoạn | Thời gian | Nội dung chính | Trạng thái |
|---|---|---|---|
| 1. Nền tảng | 01 đến 07/12 | Code web chạy local, đăng nhập, tạo phiếu, đổi trạng thái | Đang làm (đi trước lịch) |
| 2. Chức năng | 08 đến 14/12 | Phân quyền, tra cứu của khách, in phiếu. Mốc: bắt đầu nộp hồ sơ | Đang làm (đi trước lịch) |
| 3. Vận hành | 15 đến 21/12 | Deploy lên VM, HTTPS, backup, thử khôi phục, Docker Compose | Đang làm (đi trước lịch) |
| 4. Giám sát | 22 đến 28/12 | Uptime Kuma, runbook, sơ đồ, thống kê, README đầy đủ | Chưa bắt đầu |
| 5. Dự phòng | 29 đến 30/12 | Sửa lỗi, cập nhật CV bản cuối | Chưa bắt đầu |

Ghi chú: thứ tự thực tế là code trước, chạy thử ở máy cá nhân, rồi mới đưa lên server.

## Nhật ký theo ngày

### 01/12: Phân tích và khởi tạo

- [x] Viết file phân tích yêu cầu (chức năng, phi chức năng, dữ liệu, API, rủi ro)
- [x] Chốt tên dự án: `repair-ticket-system`
- [x] Tạo cấu trúc thư mục và `git init`
- [x] Viết `db/schema.sql` (3 bảng: `users`, `tickets`, `ticket_history`)
- [x] Tách thư mục `backend` và `frontend`
- [x] Khởi tạo frontend bằng Vite + React, backend bằng `npm init`
- [x] Dọn `node_modules` thừa ở thư mục gốc

### 02/12: Docker, MySQL, backend, đăng nhập

- [x] `docker-compose.yml` cho MySQL (tự nạp `schema.sql`)
- [x] `backend/src/db/pool.js` và `backend/src/server.js`
- [x] `/api/health` trả về `{"status":"ok","db":"connected"}`
- [x] Script `backend/scripts/create-owner.js` (bcrypt, nhập mật khẩu ẩn)
- [x] `POST /api/login`, `POST /api/logout`, `GET /api/me`
- [x] Middleware `requireAuth` và `requireRole`, rate limit đăng nhập
- [x] Kiểm tra `/api/me` bằng curl trả về tên và vai trò
- [ ] Xóa `cookies.txt`, thêm vào `.gitignore`, commit

### 02/12 (tiếp): API phiếu sửa chữa

Đã chạy thử đủ 4 route với database thật.

- [x] `POST /api/tickets`: tạo phiếu, mã `RT-XXXXXXXX` khó đoán, ghi lịch sử đầu tiên
- [x] `GET /api/tickets`: danh sách, lọc theo trạng thái, tìm kiếm, phân trang
- [x] `GET /api/tickets/:id`: chi tiết và lịch sử
- [x] `PATCH /api/tickets/:id/status`: đổi trạng thái theo quy trình, trả 409 nếu không hợp lệ
- [x] Chạy thử đủ 4 route bằng curl hoặc Thunder Client

### 03 đến 05/12: Giao diện React

- [x] Khung frontend: proxy, router, AuthProvider, ProtectedRoute, Layout
- [x] Tách lớp: `services`, `hooks`, `context`, `components`, `pages`, `utils`
- [x] Màn hình Đăng nhập
- [x] Màn hình Danh sách phiếu (lọc, tìm kiếm)
- [x] Màn hình Tạo phiếu
- [x] Màn hình Chi tiết phiếu, đổi trạng thái chỉ hiện trạng thái hợp lệ
- [x] Backend trả thêm `allowed_next` trong `GET /api/tickets/:id`

### 06 đến 07/12: Chốt giai đoạn 1 (kế hoạch)

- [ ] API `POST /api/track`: khớp mã phiếu và 4 số cuối, giới hạn 20 lần mỗi 15 phút, che tên, ẩn ghi chú nội bộ (đã viết, chưa chạy thử)
- [ ] Màn hình Tra cứu của khách `/track` (đã viết, chưa chạy thử)
- [x] Viết README hoàn chỉnh (còn thiếu ảnh chụp màn hình, thêm vào `docs/images/`)
- [ ] Commit, đẩy lên GitHub, đánh dấu mốc `v0.1`

### 08 đến 14/12: Giai đoạn 2, chức năng cho chủ tiệm (kế hoạch)

- [x] Quản lý tài khoản nhân viên (chỉ `owner`): tạo, khóa, đặt lại mật khẩu
- [ ] Thống kê cho `owner`: API `/api/stats` đã chạy thử với DB giả lập 15/15 đạt, màn hình `/stats` đã viết, chưa chạy thử với MySQL thật và trình duyệt
- [ ] In phiếu nhận máy: trang `/tickets/:id/print` khổ A5, component `TicketSlip` đã kiểm tra render, chưa chạy thử trên trình duyệt và máy in
- [ ] Thêm ảnh chụp màn hình vào README
- [ ] Cập nhật CV: thêm mục Dự án (chỉ ghi những gì đã làm xong), bắt đầu nộp hồ sơ

### 15 đến 21/12: Giai đoạn 3, vận hành (làm trước lịch)

- [ ] Docker hóa: `backend/Dockerfile`, `nginx/Dockerfile` (build React rồi Nginx phục vụ và chuyển tiếp `/api`), `docker-compose.yml` chạy db, backend, web. Đã kiểm tra cấu hình Nginx bằng Nginx thật (15/15 đạt) và Vite build thành công, chưa chạy bằng Docker thật
- [ ] Script `scripts/backup.sh` và `scripts/restore.sh`: đã kiểm thử 33/33 với MariaDB thật qua docker giả lập (backup, khôi phục thử, khôi phục live, backup lỗi, dump bị cắt, file hỏng, xóa file cũ). Chưa chạy với MySQL trong Docker thật, chưa lên cron, chưa sao chép ra nơi khác
- [ ] Tạo VM, bảo mật SSH, ufw, fail2ban, cài Docker, chạy bằng Compose
- [ ] Tên miền, HTTPS bằng Let's Encrypt
- [ ] Giới hạn tần suất ở Nginx

## Quyết định kỹ thuật

| Quyết định | Lý do |
|---|---|
| Tách `backend` và `frontend` ngang hàng | Mỗi thư mục là một dịch vụ riêng khi dùng Docker Compose |
| Frontend dùng React (Vite) | Hợp với nền tảng đã có, phổ biến, dễ trình bày trên CV |
| Trạng thái phiếu lưu bằng tiếng Anh trong database | Gọn cho code, tránh lỗi dấu. Giao diện hiển thị tiếng Việt |
| Cột `phone_last4` riêng | Trang tra cứu chỉ cần so 4 số cuối, không đọc cả số điện thoại |
| Đăng nhập bằng JWT trong cookie HttpOnly | Đơn giản, không cần bảng phiên. Kiểm tra `is_active` mỗi request để khóa tài khoản có hiệu lực ngay |
| Mã phiếu sinh bằng `crypto.randomInt` | Khó đoán, không dùng số tăng dần. Có ràng buộc UNIQUE và thử lại khi trùng |
| Đổi trạng thái trong transaction, khóa dòng `FOR UPDATE` | Hai người đổi cùng lúc không đè lên nhau, luôn ghi đủ lịch sử |
| Quy tắc chuyển trạng thái nằm trong `utils/statusFlow.js` | Một nơi duy nhất, dễ sửa và dễ kiểm thử |
| Frontend chia lớp: `services` (gọi API), `hooks` (logic có state), `context`, `components`, `pages` | Trang chỉ lo hiển thị, đổi API hay thêm màn hình không phải sửa nhiều nơi |
| Tra cứu của khách trả cùng một thông báo khi sai mã hoặc sai 4 số cuối | Người lạ không biết được mã phiếu có tồn tại hay không |
| Tra cứu công khai: che tên, ẩn nội dung ghi chú nội bộ nhưng vẫn hiện các bước chuyển trạng thái | Bảo vệ dữ liệu khách, vẫn cho khách thấy đủ tiến độ |
| API tài khoản chỉ quản lý được `staff`, owner tạo bằng script | Chủ tiệm không thể tự khóa chính mình, giảm rủi ro mất quyền quản trị |
| Hàm kiểm tra dùng chung nằm ở `utils/validate.js` | Tránh lặp code giữa các route, mật khẩu giới hạn 72 byte vì bcrypt chỉ dùng 72 byte đầu |
| Thống kê theo tuần tính theo giờ Việt Nam (UTC+7), tuần bắt đầu thứ Hai | Database lưu giờ UTC, nên phải đổi múi giờ khi gom nhóm. Logic tách riêng trong `utils/stats.js` để kiểm thử được |
| Biểu đồ vẽ bằng CSS, không dùng thư viện | Dữ liệu ít, giảm phụ thuộc |
| Phiếu in luôn nền trắng chữ đen, tách `TicketSlip` (chỉ hiển thị) khỏi trang | Không bị mất chữ khi trình duyệt ở chế độ tối, và kiểm thử render được. Không in ghi chú nội bộ |
| Nginx là điểm vào duy nhất, backend và MySQL không mở cổng ra ngoài | Giảm bề mặt tấn công. Backend `trust proxy = 1` nên lấy đúng IP người dùng ở hop gần nhất, người dùng không giả được IP bằng header `X-Forwarded-For` để né giới hạn tần suất |
| Backend chạy bằng user `node`, không phải root, `npm ci --omit=dev` | Image nhỏ gọn, ít quyền hạn nếu bị tấn công |
| `depends_on` kèm healthcheck | Backend chỉ chạy khi database sẵn sàng, Nginx chỉ chạy khi backend khỏe |
| Backup bằng `mysqldump` chạy trong container, mật khẩu lấy từ biến môi trường của container | Mật khẩu không xuất hiện trên dòng lệnh hay trong file ở máy chủ |
| Kiểm tra file backup ngay sau khi tạo, ghi ra file `.partial` rồi mới đổi tên | Không bao giờ có file backup hỏng trông như hợp lệ |
| Khôi phục mặc định chỉ thử vào database tạm, `--live` cần gõ YES và tự backup hiện trạng trước | Khôi phục nhầm là mất dữ liệu, nên mọi thao tác nguy hiểm đều có chốt chặn và đường lui |
| File backup quyền 600, thư mục 700 | File chứa dữ liệu khách và mã băm mật khẩu |
| Cấu hình đọc từ `.env`, không viết cứng | Dễ chuyển lên server, không lộ bí mật trong Git |
| `allowPublicKeyRetrieval` bật bằng biến môi trường | Chỉ bật cho kết nối nội bộ, quyết định lại khi triển khai thật |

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
- Cách xử lý: đặt `timezone: 'Z'` trong `pool.js` (đọc theo UTC), cố định MySQL ở `--default-time-zone=+00:00` trong `docker-compose.yml`, và hiển thị bằng `timeZone: 'Asia/Ho_Chi_Minh'` ở frontend. Dữ liệu cũ vẫn đúng, không cần sửa.
- Bài học: luôn lưu giờ UTC, chuyển sang giờ địa phương ở lớp hiển thị, và đặt múi giờ tường minh ở mọi tầng thay vì dựa vào mặc định.

### Dữ liệu tiếng Việt bị lưu sai mã hóa khi nạp bằng client mặc định

- Phát hiện khi kiểm thử backup: dump hiện chuỗi lỗi kiểu `Nguyá»…n` thay vì `Nguyễn`.
- Nguyên nhân: client `mysql` dùng bộ mã hóa mặc định `latin1`, dữ liệu UTF-8 bị hiểu sai rồi lưu lại. Đọc ra bằng cùng client thì vẫn trông đúng, nên rất khó thấy nếu không nhìn nội dung dump.
- Cách xử lý: luôn đặt `--default-character-set=utf8mb4` khi nạp hoặc đọc dữ liệu bằng client `mysql`. Script khôi phục và pool kết nối của ứng dụng đều đã đặt `utf8mb4`.
- Bài học: kiểm tra mã hóa ở nơi dữ liệu thực sự nằm (file dump), không chỉ ở nơi hiển thị.

## Lệnh hay dùng

```bash
# Database
docker compose up -d            # bật MySQL
docker compose ps               # xem trạng thái
docker compose logs db          # xem log
docker compose down             # tắt (giữ dữ liệu)
docker compose down -v          # tắt và XÓA dữ liệu, dùng khi sửa schema

# Backend
cd backend && npm run dev
node scripts/create-owner.js    # tạo tài khoản chủ tiệm

# Frontend
cd frontend && npm run dev
```

Lưu ý: `schema.sql` chỉ tự nạp khi volume còn trống.

## Hạn chế đã biết (cập nhật)

- Đặt lại mật khẩu chưa vô hiệu hóa token đăng nhập cũ (token là JWT, hết hạn sau 8 giờ). Khóa tài khoản thì có hiệu lực ngay vì mỗi request đều kiểm tra `is_active`.
- Owner chưa tự đổi được mật khẩu của chính mình qua giao diện.

## Việc làm sau (backlog)

- Quản lý tài khoản nhân viên (tạo, khóa, đặt lại mật khẩu)
- Thống kê theo trạng thái và theo tuần
- In phiếu nhận máy
- Ghi chú nội bộ tách khỏi lịch sử công khai khi khách tra cứu
- Chạy ứng dụng trong Docker Compose cùng Nginx
- Sao chép bản backup ra nơi khác (nguyên tắc nhiều bản, nhiều nơi) và cảnh báo khi backup thất bại
- Giám sát (giai đoạn 4)
- Đổi mật khẩu thử khi triển khai thật, dùng mật khẩu mạnh

## Mẫu ghi chú cuối buổi

```
### DD/MM: tiêu đề

Đã làm:
-

Gặp lỗi:
-

Việc tiếp theo:
-
```