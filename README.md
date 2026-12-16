# repair-ticket-system

Hệ thống quản lý phiếu sửa chữa cho cửa hàng sửa chữa máy tính. Nhân viên nhận máy và cập nhật tiến độ, khách tự tra cứu bằng mã phiếu và 4 số cuối điện thoại.

Dự án cá nhân, được làm để thực hành xây dựng, bảo mật và vận hành một ứng dụng web hoàn chỉnh. Mọi dữ liệu trong bản demo đều là dữ liệu giả.

## Trạng thái

Giai đoạn 1 và 2 (chạy được ở máy cá nhân, đủ chức năng chính) đã hoàn thành. Giai đoạn 3 (vận hành) đang làm: hệ thống đã chạy được bằng Docker Compose và có script backup, khôi phục; chưa triển khai lên máy chủ thật. Các phần chưa làm được ghi rõ ở mục [Hạn chế đã biết](#hạn-chế-đã-biết).

## RepairDesk v1.3

Với cơ sở dữ liệu cũ, đọc [hướng dẫn nâng cấp](docs/runbook.md#nâng-cấp-lên-v13) trước khi chạy ứng dụng mới.

- v1.1 bổ sung thông tin máy, ảnh nội bộ, ghi chú riêng, phân công, ưu tiên và ngày hẹn. Có thể lọc việc của tôi, phiếu chưa phân công và phiếu quá hạn.
- v1.2 bổ sung báo giá theo phiên bản, giảm giá, tiền cọc và kiểm tra sau sửa. Nhân viên ghi nhận phản hồi của khách trên phiếu.
- v1.3 bổ sung hồ sơ khách, lịch sử theo serial, nhận lại máy cũ và hai loại QR. Khi in cho khách, mở ứng dụng bằng tên miền mà điện thoại của khách truy cập được.

## Tính năng

- Đăng nhập, đăng xuất, hai vai trò: nhân viên (`staff`) và chủ tiệm (`owner`)
- Tạo phiếu nhận máy, mã phiếu ngẫu nhiên dạng `RT-XXXXXXXX`
- Đổi trạng thái theo quy trình hợp lệ, ghi lại lịch sử từng lần đổi
- Danh sách phiếu có lọc theo trạng thái, tìm theo mã hoặc tên khách, phân trang
- Ghi chú nội bộ: khách không đọc được
- Khách tra cứu tiến độ không cần tài khoản, tên được che, không lộ số điện thoại
- Chủ tiệm quản lý tài khoản nhân viên: tạo, khóa, mở khóa, đặt lại mật khẩu
- Thống kê cho chủ tiệm: số phiếu theo trạng thái và theo tuần (8 tuần gần nhất, tính theo giờ Việt Nam)
- In phiếu nhận máy bằng chức năng in của trình duyệt (khổ A5), kèm đường dẫn tra cứu cho khách

### Quy trình trạng thái

Đã nhận → Đang kiểm tra → Chờ duyệt giá → Đang sửa → Kiểm tra sau sửa → Chờ nhận máy → Đã giao.

Xem [bảng chuyển trạng thái](docs/requirements.md) để xử lý chờ linh kiện, từ chối, hủy hoặc làm lại.

## Công nghệ

| Phần | Công nghệ |
|---|---|
| Backend | Node.js, Express |
| Cơ sở dữ liệu | MySQL 8.4 (chạy bằng Docker Compose) |
| Giao diện | React (Vite), React Router |
| Xác thực | bcrypt, JWT trong cookie HttpOnly |
| Máy chủ web, đóng gói | Nginx (phục vụ giao diện, chuyển tiếp `/api`), Docker Compose |

## Cách chạy ở máy cá nhân

Yêu cầu: Node.js (bản LTS), Docker Desktop, Git.

**1. Lấy mã nguồn và tạo file cấu hình**

```bash
git clone <địa chỉ repo>
cd repair-ticket-system
cp .env.example .env
```

Mở `.env` và sửa các giá trị (xem bảng biến môi trường bên dưới). Khi chạy backend ngoài Docker: `NODE_ENV=development`, `DB_HOST=127.0.0.1`, `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true`. Tạo chuỗi bí mật cho `SESSION_SECRET` bằng:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**2. Bật cơ sở dữ liệu**

```bash
docker compose up -d db
docker compose ps        # chờ trạng thái healthy
```

`db/schema.sql` được nạp tự động ở lần chạy đầu tiên.

**3. Chạy backend**

```bash
cd backend
npm install
node scripts/create-owner.js    # tạo tài khoản chủ tiệm đầu tiên
npm run dev
```

Kiểm tra: mở `http://localhost:3000/api/health`, kết quả mong đợi là `{"status":"ok","db":"connected"}`.

**4. Chạy giao diện**

```bash
cd frontend
npm install
npm run dev
```

Mở `http://localhost:5173`. Trang tra cứu của khách ở `/track`.

## Chạy toàn bộ bằng Docker Compose

Cách này chạy cả database, backend và giao diện (qua Nginx) trong container, gần với môi trường triển khai thật.

```bash
cp .env.example .env          # nếu chưa có, rồi sửa các giá trị
docker compose up -d --build
docker compose ps             # chờ các dịch vụ chuyển sang healthy
docker compose exec backend node scripts/create-owner.js    # tạo chủ tiệm đầu tiên nếu database còn trống
```

Mở `http://localhost:8080` (đổi cổng bằng biến `WEB_PORT`).

```
Người dùng → Nginx (cổng 8080) ─┬→ file giao diện đã build
                                └→ /api → backend (không mở cổng ra ngoài) → MySQL
```

Chỉ Nginx mở cổng ra máy chủ. Backend và MySQL chỉ nói chuyện với nhau trong mạng riêng của Docker Compose.

Lưu ý: khi thử qua `http://localhost`, đặt `NODE_ENV=development` trong `.env` để cookie đăng nhập không có cờ `Secure`. Khi triển khai thật qua HTTPS thì đặt `production`.

## Biến môi trường

| Biến | Ý nghĩa |
|---|---|
| `NODE_ENV` | `development` khi code ở máy cá nhân, `production` khi triển khai |
| `PORT` | Cổng backend, mặc định 3000 |
| `WEB_PORT` | Cổng Nginx mở ra máy chủ khi chạy bằng Docker Compose, mặc định 8080 |
| `DB_HOST`, `DB_PORT` | Địa chỉ MySQL. Chạy backend ngoài Docker thì `DB_HOST=127.0.0.1` |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Thông tin kết nối của ứng dụng |
| `DB_ROOT_PASSWORD` | Mật khẩu root MySQL, chỉ dùng trong Docker Compose |
| `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` | `true` cho kết nối nội bộ với MySQL 8.4 (xem ghi chú bên dưới) |
| `SESSION_SECRET` | Chuỗi bí mật để ký token đăng nhập, tối thiểu 32 ký tự |

Khi chạy bằng Docker Compose, `DB_HOST`, `DB_PORT` và `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` được Compose đặt sẵn cho backend, bạn không cần sửa. Giá trị mẫu của `SESSION_SECRET` cố tình ngắn hơn 32 ký tự để backend từ chối khởi động cho đến khi bạn đổi.

Lưu ý: MySQL 8.4 dùng `caching_sha2_password`. Khi kết nối không có TLS, driver `mysql2` cần cờ `allowPublicKeyRetrieval` mới lấy được khóa RSA. Chỉ bật cờ này cho kết nối nội bộ (máy cá nhân, mạng nội bộ của Docker).

## Thông tin cửa hàng trên phiếu in

Tên, địa chỉ và số điện thoại in trên phiếu nằm trong `SHOP_INFO` ở `frontend/src/constants.js`. Mặc định để trống địa chỉ và số điện thoại, hãy đổi thành thông tin thật của cửa hàng khi dùng.

## Backup và khôi phục

Hai script trong `scripts/`, chạy trên máy chủ có Docker Compose đang chạy. Lần đầu: `chmod +x scripts/*.sh`.

| Lệnh | Việc làm |
|---|---|
| `scripts/backup.sh` | Sao lưu database thành `backups/repairdesk-<giờ UTC>.sql.gz` |
| `scripts/restore.sh <file>` | Khôi phục **thử** vào database tạm `restore_test`, so sánh số dòng với dữ liệu thật rồi xóa database tạm. Không đụng vào dữ liệu thật |
| `scripts/restore.sh <file> --live` | Khôi phục **đè** lên database thật. Phải gõ `YES`, tự sao lưu hiện trạng trước (`pre-restore-*`) và dừng backend trong lúc khôi phục |

Cách `backup.sh` làm việc:

- Dùng `mysqldump --single-transaction` trong container, mật khẩu lấy từ biến môi trường của chính container nên không lộ trên dòng lệnh
- Kiểm tra file ngay sau khi tạo: gzip hợp lệ, dòng cuối là "Dump completed", có đủ các bảng theo phiên bản. Lỗi giữa chừng không để lại file hỏng
- File quyền 600, thư mục quyền 700 vì chứa dữ liệu khách và mã băm mật khẩu
- Giữ 7 ngày, đổi bằng biến `KEEP_DAYS`

Lên lịch tự động bằng cron trên máy chủ (`crontab -e`), thay đường dẫn cho đúng:

```
PATH=/usr/local/bin:/usr/bin:/bin
0 19 * * * /đường/dẫn/repair-ticket-system/scripts/backup.sh >> /đường/dẫn/repair-ticket-system/backups/backup.log 2>&1
```

Giờ của cron là giờ hệ thống của máy chủ. Máy chủ thường chạy UTC, nên `19:00` UTC là 2 giờ sáng giờ Việt Nam. Người chạy cron phải thuộc nhóm `docker`.

Một bản backup chưa từng khôi phục thử thì chưa đáng tin. Hãy chạy `scripts/restore.sh <file>` định kỳ để kiểm tra.

## API

| Phương thức | Đường dẫn | Quyền | Mô tả |
|---|---|---|---|
| GET | `/api/health` | Công khai | Kiểm tra server và database |
| POST | `/api/login` | Công khai, giới hạn tần suất | Đăng nhập |
| POST | `/api/logout` | Công khai | Đăng xuất |
| GET | `/api/me` | Đã đăng nhập | Thông tin người dùng hiện tại |
| GET | `/api/tickets` | Đã đăng nhập | Danh sách, lọc, tìm kiếm, phân trang |
| POST | `/api/tickets` | Đã đăng nhập | Tạo phiếu |
| GET | `/api/tickets/:id` | Đã đăng nhập | Chi tiết, lịch sử, các trạng thái được phép chuyển tới |
| PATCH | `/api/tickets/:id/status` | Đã đăng nhập | Đổi trạng thái |
| POST | `/api/track` | Công khai, giới hạn tần suất | Khách tra cứu bằng mã phiếu và 4 số cuối |
| GET | `/api/users` | Chủ tiệm | Danh sách tài khoản |
| POST | `/api/users` | Chủ tiệm | Tạo tài khoản nhân viên |
| PATCH | `/api/users/:id` | Chủ tiệm | Khóa, mở khóa, đặt lại mật khẩu nhân viên |
| GET | `/api/stats` | Chủ tiệm | Thống kê theo trạng thái và theo tuần |

## Các biện pháp bảo mật đã áp dụng

- Mật khẩu băm bằng bcrypt, không lưu mật khẩu thô
- Token đăng nhập trong cookie `HttpOnly`, `SameSite=Lax`, thêm `Secure` khi `NODE_ENV=production`
- Mọi truy vấn SQL dùng tham số hóa, chống SQL injection
- Giới hạn số lần đăng nhập (10 lần mỗi 15 phút) và tra cứu của khách (20 lần mỗi 15 phút) theo IP
- Kiểm tra tài khoản còn hoạt động ở mỗi request, nên khóa tài khoản có hiệu lực ngay
- Đổi trạng thái chạy trong transaction, khóa dòng phiếu để tránh ghi đè khi hai người thao tác cùng lúc
- Tra cứu của khách trả cùng một thông báo khi sai mã hay sai 4 số cuối, che tên, ẩn nội dung ghi chú nội bộ
- Mã phiếu sinh bằng bộ sinh số ngẫu nhiên an toàn, không dùng số tăng dần
- Không đưa bí mật vào Git: `.env` nằm trong `.gitignore`, repo chỉ có `.env.example`
- Khi chạy bằng Docker Compose, Nginx là cửa duy nhất ra ngoài: backend và MySQL không mở cổng ra máy chủ
- Backend chạy trong container bằng user không phải root
- Nginx thêm các header `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`
- File backup chỉ chủ sở hữu đọc được (quyền 600)

## Cấu trúc thư mục

```
repair-ticket-system/
├── backend/
│   ├── Dockerfile
│   ├── scripts/create-owner.js
│   └── src/
│       ├── db/          kết nối MySQL
│       ├── middleware/  kiểm tra đăng nhập, phân quyền
│       ├── routes/      auth, tickets, track, users, stats
│       ├── utils/       quy tắc trạng thái, sinh mã phiếu, che tên, kiểm tra dữ liệu, thống kê
│       └── server.js
├── frontend/
│   └── src/
│       ├── services/    gọi API
│       ├── hooks/       logic có state
│       ├── context/     trạng thái đăng nhập
│       ├── components/  Layout, ProtectedRoute, OwnerRoute, TicketSlip
│       ├── pages/       các màn hình
│       └── utils/
├── db/schema.sql
├── docs/                tài liệu, nhật ký tiến trình
├── nginx/               Dockerfile web và cấu hình Nginx
├── scripts/             backup.sh, restore.sh
├── docker-compose.yml
├── .env.example
└── .gitattributes       giữ xuống dòng LF cho script shell
```

## Tài liệu

- `docs/requirements.md`: phân tích yêu cầu (chức năng, phi chức năng, mô hình dữ liệu, giai đoạn thực hiện)
- `docs/progress.md`: nhật ký tiến trình, các quyết định kỹ thuật, sự cố đã gặp và cách xử lý
- [Báo cáo nghiệm thu](docs/audit/README.md) và [hướng dẫn kiểm thử, sao lưu, khôi phục](docs/runbook.md)

## Kiểm thử tự động

Từ thư mục gốc, chạy `npm --prefix tests test` để kiểm tra quy tắc chuyển trạng thái và mốc tuần. Sau khi cài các phụ thuộc theo [hướng dẫn](docs/runbook.md), dùng `npm --prefix tests run test:e2e` để kiểm thử Chrome, Express, MySQL và khôi phục thử trong môi trường riêng.

## Hạn chế đã biết

Những điều chưa có, ghi rõ để không gây hiểu nhầm:

- Chưa triển khai lên máy chủ thật (VM, tên miền, HTTPS): thuộc giai đoạn vận hành. Toàn bộ hệ thống đã chạy được bằng Docker Compose ở máy cá nhân
- Đã có script backup và khôi phục, nhưng chưa lên lịch trên máy chủ thật và chưa sao chép bản backup ra nơi khác (backup nằm cùng máy với database thì chưa đủ an toàn)
- Chưa có giám sát hay cảnh báo
- Tài khoản chủ tiệm đầu tiên tạo bằng script, chủ tiệm chưa tự đổi được mật khẩu của chính mình qua giao diện
- Đặt lại mật khẩu chưa vô hiệu hóa token đăng nhập cũ (token hết hạn sau 8 giờ)
- Chưa tích hợp bộ kiểm thử tự động vào CI
- Nginx mới thêm vài header bảo mật cơ bản, chưa có CSP và HSTS (HSTS cần HTTPS)

## Lộ trình

| Giai đoạn | Nội dung |
|---|---|
| 1 | Chạy được ở máy cá nhân: đăng nhập, phiếu, tra cứu (xong) |
| 2 | Quản lý tài khoản, thống kê, in phiếu (xong) |
| 3 | Triển khai lên máy chủ, HTTPS, backup tự động và khôi phục, giới hạn tần suất ở Nginx (đã xong ở máy cá nhân: Docker Compose, script backup và khôi phục) |
| 4 | Giám sát, cảnh báo, runbook, sơ đồ kiến trúc |
