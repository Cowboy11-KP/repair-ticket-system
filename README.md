# repair-ticket-system

Hệ thống quản lý phiếu sửa chữa cho cửa hàng sửa chữa máy tính. Nhân viên nhận máy và cập nhật tiến độ, khách tự tra cứu bằng mã phiếu và 4 số cuối điện thoại.

Dự án cá nhân, được làm để thực hành xây dựng, bảo mật và vận hành một ứng dụng web hoàn chỉnh. Mọi dữ liệu trong bản demo đều là dữ liệu giả.

## Trạng thái

### AI RepairDesk và ứng dụng di động

Giữ React 19/Vite, Express 5 và MySQL 8.4 trong cùng kho mã. Flutter ở `mobile/` có vòng đời build riêng, chỉ gọi REST qua cùng API với web. Web tiếp tục in phiếu và khách vẫn dùng trang tra cứu. Bản thử P2 hỗ trợ nhập tay và đọc ảnh nhãn trên trình duyệt, yêu cầu nhân viên xác nhận trước khi điền vào phiếu. AI tiếp nhận và đồng bộ giá thuộc các giai đoạn sau.

Xem [lộ trình P0–P6](docs/AI_MOBILE_ROADMAP.md), [kiểm kê và hợp đồng API](docs/mobile-audit.md), [quyết định](docs/mobile-adr.md) và [việc đang làm](docs/mobile-tasks.md).

[Chạy Flutter và kiểm thử giao diện bằng Playwright](mobile/README.md). Bản thử web đã kiểm nhận máy, xác nhận nhãn thiết bị, in PDF và tra cứu qua MySQL cô lập. Còn kiểm camera, Android và máy in tại cửa hàng.

RepairDesk chạy bằng Docker Desktop trên Windows và dùng Cloudflare Tunnel để phục vụ qua tên miền. Máy cửa hàng cần có điện, Internet và Docker đang chạy. Xem [tiến độ](docs/progress.md) và [hướng dẫn vận hành](docs/runbook.md).

## Ảnh giao diện

Ảnh chụp từ Chrome với dữ liệu thử.

![Hồ sơ khách hàng và lịch sử thiết bị](docs/images/customers.png)

![Thống kê phiếu của chủ tiệm](docs/images/stats.png)

## RepairDesk v1.7

- Trang **Tra cứu** hiển thị ngày hẹn, báo giá và thời hạn bảo hành. Khách có thể cập nhật thủ công hoặc bật theo dõi mỗi 2 phút khi trang đang hiển thị. Thông báo chỉ xuất hiện trong ứng dụng.
- Khách nhập đủ số điện thoại đã đăng ký để đồng ý hoặc từ chối báo giá đang chờ. Đồng ý chuyển phiếu sang đang sửa và giữ nguyên tiền cọc. Xác nhận từ chối sẽ hủy phiếu. Khi báo giá thay đổi, khách cần xem lại phiên bản mới.
- Biểu tượng chuông mở danh sách tối đa 50 thông báo ưu tiên, gồm phản hồi trực tuyến trong 7 ngày qua, phiếu quá hạn, hẹn hôm nay hoặc ngày mai và bảo hành sắp hết trong 7 ngày tới. Trạng thái đã đọc lưu riêng theo tài khoản trên trình duyệt.
- Dùng cấu trúc dữ liệu v1.6. Xem [hướng dẫn vận hành](docs/runbook.md#phản-hồi-báo-giá-v17).

## RepairDesk v1.6

Với cơ sở dữ liệu đang dùng, [nâng cấp kho và bảo hành](docs/runbook.md#nâng-cấp-lên-v16) trước khi chạy backend mới.

- Chủ tiệm nhập linh kiện theo lô trong **Kho linh kiện**. Mỗi lô giữ nguyên giá nhập. Chọn lô để xem lịch sử giao dịch.
- Trong chi tiết phiếu, nhân viên xuất linh kiện hoặc hoàn về đúng lô. Khi hủy phiếu, kiểm tra và hoàn các linh kiện thực tế còn dùng được.
- Chủ tiệm đặt thời hạn bảo hành và tổng chi phí khác trên phiếu. Khách kiểm tra hạn bảo hành qua trang tra cứu hoặc phiếu in.
- Thống kê và Excel tính lãi gộp ước tính theo tuần giao máy. Giá trị báo giá đã duyệt trừ giá vốn linh kiện còn trên phiếu và chi phí khác. Phiếu thiếu báo giá hoặc chi phí tính khoản thiếu bằng 0. Sửa chi phí hay hoàn kho sau giao máy sẽ cập nhật số liệu của tuần giao.

## RepairDesk v1.5

- Danh sách phiếu hiển thị số máy quá hạn, hẹn hôm nay và ngày mai theo giờ Việt Nam. Số liệu toàn cửa hàng tự cập nhật mỗi 5 phút. Chọn một nhóm để lọc cùng trạng thái và người phụ trách.
- Chủ tiệm vào **Thống kê** để so sánh phiếu mới, máy đã giao và giá trị báo giá đã duyệt theo tuần giao máy. Số tiền thực thu có thể khác. Chọn **Xuất Excel** để tải báo cáo tổng quan và 8 tuần gần nhất.
- Từ v1.4, biểu mẫu nhận máy lưu nháp trong tab hiện tại, ngoại trừ ảnh. Khi có phiếu đang mở cùng serial hoặc IMEI, nhân viên cần kiểm tra trước khi tạo thêm.

## RepairDesk v1.3

Với cơ sở dữ liệu đã chạy v1.3, áp dụng [nâng cấp tài khoản](docs/runbook.md#nâng-cấp-tài-khoản-sau-v13) trước khi cập nhật backend. Với v1.0, đọc [hướng dẫn nâng cấp](docs/runbook.md#nâng-cấp-lên-v13) trước khi chạy ứng dụng mới.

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

Yêu cầu Node.js (Dockerfile dùng Node 22), Docker Desktop và Git. Chỉ tạo `.env` nếu chưa có. Từ thư mục gốc, chạy `docker compose config -q` để kiểm tra cấu hình. Dùng môi trường phát triển riêng khi tạo tài khoản thử.

**1. Lấy mã nguồn và tạo file cấu hình**

```bash
git clone https://github.com/Cowboy11-KP/repair-ticket-system.git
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

Docker Compose nạp `db/schema.sql`, `db/upgrade-v16.sql`, `db/upgrade-intake.sql` và `db/upgrade-estimates.sql` khi khởi tạo volume trống. Nếu chỉ chạy DB trong Docker với volume cũ, sao lưu rồi chạy `docker compose run --rm estimates-init` trước khi dùng backend mới. Với DB đã có, xem [nâng cấp nhận máy di động](docs/runbook.md#nhận-máy-di-động-p1) trước khi dùng Flutter.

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
cd frontend # từ thư mục gốc trong terminal thứ hai
npm install
npm run dev
```

Mở `http://localhost:5173`. Trang tra cứu của khách ở `/track`.

Sau khi cài phụ thuộc, kiểm tra từ thư mục gốc bằng `node --test backend/test/*.test.js`, `npm --prefix frontend run lint` và `npm --prefix frontend run build`. Xem [điều kiện chạy MySQL riêng](docs/mobile-audit.md) trước khi kết luận nghiệm thu.

## Chạy toàn bộ bằng Docker Compose

Khi chạy toàn bộ bằng `docker compose up`, dịch vụ `tunnel-url` in lại liên kết tra cứu hiện tại rồi thoát, kể cả khi quick-tunnel đã chạy sẵn. Nếu dùng `-d`, xem bằng `docker compose logs --tail 2 tunnel-url`. Chỉ chạy `docker compose up -d --build web` sẽ bỏ qua cả hai dịch vụ tunnel.

Chạy `docker compose up --build` lần đầu sau cập nhật, sau đó dùng `docker compose up`. Mặc định Quick Tunnel đưa trang tra cứu và duyệt giá của khách lên Internet. Địa chỉ HTTPS tạm xuất hiện trong terminal hoặc `docker compose logs quick-tunnel`. Đặt `QUICK_TUNNEL=0` trong .env trước khi chạy nếu muốn giữ nội bộ hoặc dùng tên miền riêng. Xem [cách kiểm tra và demo qua Wi-Fi](docs/runbook.md#qr-tra-cứu-khi-demo).

Trong **Tạo phiếu → Giá dự kiến**, bật “Thêm giá dự kiến vào phiếu nhận máy” để nhập hạng mục, số lượng, đơn giá và giảm giá. Sau khi chuyển sang Đang kiểm tra, nhân viên có thể chỉnh và lập báo giá từ các dòng đã nhập. Phiếu in dùng bản mới nhất và hiển thị cọc, số còn lại khi đã duyệt.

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

Nginx nhận yêu cầu trên loopback cổng 8080. MySQL cũng gắn vào loopback cổng 3306 để hỗ trợ phát triển. Backend nằm trong mạng Docker. Cách chọn connector Windows hoặc Docker được mô tả trong [runbook](docs/runbook.md).

Lưu ý: khi thử qua `http://localhost`, đặt `NODE_ENV=development` trong `.env` để cookie đăng nhập không có cờ `Secure`. Khi triển khai thật qua HTTPS thì đặt `production`.

## Biến môi trường

| Biến | Ý nghĩa |
|---|---|
| `NODE_ENV` | `development` khi code ở máy cá nhân, `production` khi triển khai |
| `PORT` | Cổng backend, mặc định 3000 |
| `WEB_PORT` | Địa chỉ Nginx trên máy, mặc định 127.0.0.1:8080 |
| `TUNNEL_TOKEN` | Chỉ cần khi bật profile tunnel trong Docker |
| `QUICK_TUNNEL` | 1 mặc định cho demo, 0 để tắt |
| `PUBLIC_TRACK_ORIGIN` | URL HTTPS cố định ưu tiên cho QR khách, bỏ đường dẫn và dấu / cuối |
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
- Script đặt quyền theo Bash. Kiểm tra thêm quyền NTFS khi dùng Windows.
- Giữ 7 ngày, đổi bằng biến `KEEP_DAYS`

[Lịch Windows](docs/runbook.md#lịch-windows) dùng Task Scheduler, Git Bash và Docker Desktop. Tác vụ sao lưu chạy lúc 19 giờ. Tác vụ giám sát kiểm tra mỗi 5 phút và báo lỗi tại máy. Thử khôi phục định kỳ ở môi trường riêng.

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
| POST | `/api/track/decision` | Công khai, giới hạn tần suất | Phản hồi theo phiên bản và đủ số điện thoại |
| GET | `/api/tickets/notifications`, `/api/tickets/deadlines` | Đã đăng nhập | Thông báo và lịch hẹn |
| GET | `/api/tickets/inventory`, `/api/tickets/inventory/moves` | Đã đăng nhập | Kho và lịch sử |
| POST | `/api/tickets/inventory`, `/api/tickets/:id/terms` | Chủ tiệm | Nhập lô, đặt bảo hành và chi phí |
| POST | `/api/tickets/:id/parts` | Đã đăng nhập | Xuất hoặc hoàn linh kiện |
| GET | `/api/users` | Chủ tiệm | Danh sách tài khoản |
| POST | `/api/users` | Chủ tiệm | Tạo tài khoản nhân viên |
| PATCH | `/api/users/:id` | Chủ tiệm | Khóa, mở khóa, đặt lại mật khẩu nhân viên |
| PATCH | /api/users/me/password | Chủ tiệm | Đổi mật khẩu cá nhân |
| GET | /api/tickets/team | Đã đăng nhập | Người phụ trách |
| PATCH | /api/tickets/:id/plan | Đã đăng nhập | Phân công, ưu tiên, hẹn trả |
| POST | /api/tickets/:id/notes | Đã đăng nhập | Ghi chú và ảnh |
| GET | /api/tickets/:id/photos/:history | Đã đăng nhập | Ảnh nội bộ |
| POST | /api/tickets/:id/quotes | Đã đăng nhập | Lập báo giá |
| POST | /api/tickets/:id/decision | Đã đăng nhập | Quyết định và tiền cọc |
| POST | /api/tickets/customers/search | Đã đăng nhập | Tìm khách hàng |
| GET | /api/tickets/customers/:id | Đã đăng nhập | Lịch sử theo hồ sơ |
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
- Nginx giới hạn tần suất trên hai biểu mẫu công khai. Việc phân biệt IP từng khách qua tunnel cần được xác nhận theo cấu hình connector.
- Backend chạy trong container bằng user không phải root
- Nginx thêm các header `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`
- Trên Windows, kiểm tra quyền truy cập thư mục backups bằng NTFS.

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

## Hạn chế đã biết

- Giám sát tại máy phụ thuộc phiên Windows và Docker. Chưa xác nhận khả năng phát hiện gián đoạn từ bên ngoài.
- Bản sao mặc định nằm cùng máy. Cần chọn nơi lưu độc lập và kiểm tra khôi phục định kỳ.
- Xem [tiến độ và việc tiếp theo](docs/progress.md) cùng [quy trình nghiệm thu](docs/runbook.md).
