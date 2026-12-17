# Theo dõi AI RepairDesk

- [x] P0 · [Đối chiếu và baseline](mobile-audit.md), [quyết định](mobile-adr.md), liên kết README.md và progress.md.
- [x] P1a · Kiểm hợp đồng đăng nhập, nhận máy thủ công và đọc cùng ID với web trên fixture giả. Chặn gửi song song, không tự retry.
- [x] P1b · Chống gửi trùng theo ADR 003. Kiểm khóa tài khoản, hết hạn, đăng xuất, quyền staff/owner và 401/403.
- [x] P1c · Thêm tìm khách, xem chi tiết, chụp JPEG tùy chọn, quét QR và nhập mã tay. Quyết định quản lý trạng thái ở ADR 004.
- [ ] P1c · Nghiệm thu thiết bị Android, quyền camera, từ chối quyền, chụp lại, khôi phục sau khi Android đóng ứng dụng và quét QR in thật.
- [ ] Cổng P1 · MySQL riêng, staff tạo từ thiết bị, React tải lại thấy cùng ID, in A5, quét QR, thử đúng/sai 4 số cuối, duyệt/từ chối đúng phiên bản. Kiểm hồi quy kho, thống kê, bảo hành và các chuyển trạng thái hiện hành. Cần Docker, SDK thiết bị và bộ E2E phù hợp cây làm việc.
- [x] P1 web · Playwright ở 390 × 844 và kiểm tra bố cục hẹp 320 × 640. Flutter tạo phiếu, React mở cùng ID, PDF một trang A5 có QR, khách dùng sai và đúng bốn số cuối.
- [x] P2a · Theo yêu cầu tiếp tục trên web trước, thêm màn hình nhãn, phân loại chuỗi rõ nhãn, sửa, hủy và xác nhận trước khi tạo. Playwright kiểm nhãn có serial mâu thuẫn, không gửi P/N, đối chiếu model và serial trên bản in. Chưa xác nhận phần camera thật của P1.
- [x] P2b web · OCR Tesseract cục bộ, nhập tay, chọn mã khi mâu thuẫn, xem lại hãng/model/serial, tách P/N và đối chiếu bí danh tùy chọn theo ADR 005.
- [x] P2c web · Phóng to ảnh đối chiếu, nhắc kiểm tra ký tự dễ nhầm, tách nhiều trường trên một dòng, tự cuộn tới serial. Kiểm hủy khi kết quả đến trễ và bộ ảnh giả lập nhiều hãng.
- [x] Cổng P2 trên Flutter Web theo mục 5 của roadmap · Playwright chặn tải OCR và kết nối ngoài, nhập nhãn rồi hủy, tạo phiếu thủ công thành công (201). Payload chỉ chứa tên, điện thoại, loại máy và mô tả. Bộ Node 12/12 với MySQL riêng. Cho phép bắt đầu P3 trên web.
- [ ] Trước pilot Android · Nghiệm thu camera và ML Kit trên Android, mã vạch thật, mẫu nhiều hãng đã ẩn dữ liệu và danh mục cửa hàng được duyệt. Đo thời gian, tỷ lệ sửa tay và lỗi nhận sai.
- [x] P3a · Rà soát văn bản tiếng Việt bằng quy tắc cục bộ, trích dẫn cụm từ gốc, sửa hoặc hủy, giới hạn thời gian và nhập tay. Xem ADR 006.
- [x] P3b web · Nhập giọng nói có kiểm soát quyền và dữ liệu, xem ADR 007. Ngày 17/12/2026 build và analyze đạt, Flutter 14/14, Node 12/12 với MySQL riêng. Playwright Chrome 390×844 mô phỏng thiếu gói, từ chối quyền, hủy và kết quả đến muộn, dừng, rà soát và chỉnh sửa. Hộp thoại và nội dung duyệt vừa màn hình, không có lỗi trình duyệt. Đã kiểm tra tạo phiếu thủ công, dữ liệu gửi, in A5 và tra cứu.
- [x] P3c · [Công cụ đo giọng nói](../mobile/README.md#đo-thử-nhận-dạng-cục-bộ-bằng-playwright). Ngày 17/12/2026 Chrome headless 390×844 đã cài vi-VN trong hồ sơ QA riêng. Piper qua micro ảo có tín hiệu khi kiểm tra riêng. Web Speech báo audiostart rồi end, không có bản chép lời trong cả 4 lần. Thời gian tới lỗi lần lượt 5453, 5079, 5359 và 5094 ms, gồm khoảng lặng đầu câu và thao tác Dừng. Bài đo trả mã 1. Không có lỗi console. Hủy và nhập tay sau lỗi đạt 4/4. Dán văn bản đạt 4/4, trung vị tới màn hình duyệt 609,5 ms. Chưa xác định nguyên nhân mất kết quả.
- [ ] Cổng P3 · Chưa đo được độ trễ nhận dạng thành công hay tỷ lệ sửa. Chưa kiểm micro thật hoặc Android. Dùng cùng bộ câu giả trên thiết bị hỗ trợ, luân phiên gõ tay và nói. Ghi thời gian từ lúc bắt đầu đến khi duyệt, tỷ lệ câu cần sửa bản đầu và số lần nhận dạng thất bại theo từng cách. So sánh trung vị và tỷ lệ sửa, kiểm tra không thêm thông tin trước khi mở P4. Không lưu âm thanh hay thông tin khách.
- [ ] P4–P6 · Theo các cổng trong [lộ trình gốc](AI_MOBILE_ROADMAP.md).

P3a trên Flutter Web ngày 17/12/2026 — build và analyze đạt, Flutter 13/13, Node 12/12 gồm Playwright và MySQL riêng. Kiểm hủy, giữ lời gốc khi mở lại, chỉnh mô tả, chỉ gửi nội dung được chọn, in A5 và tra cứu. Kiểm timeout bằng provider giả. Tệp chính gồm mobile/lib/issue_review.dart, mobile/lib/main.dart, mobile/test/issue_review_test.dart và mobile/tool/web_qa.py. Chưa kiểm trên thiết bị thật.

Xem [hướng dẫn Playwright](../mobile/README.md) và [quy tắc kiểm tra giao diện](../AGENTS.md). Bản chạy web là công cụ nghiệm thu, không triển khai production.

Kết quả P2c ngày 17/12/2026 — Flutter Web build thành công, analyze sạch, Flutter 10/10, Node 12/12 gồm Playwright và MySQL riêng. Tệp thay đổi ở bước này gồm mobile/lib/device_label.dart, mobile/test/intake_test.dart, mobile/tool/web_qa.py, mobile/README.md và nhật ký tiến độ.

| Mẫu tổng hợp | Kết quả serial mong đợi và đã quan sát | Thời gian đọc Chrome sau khởi động |
|---|---|---|
| DELL | QX467 | 1037 ms |
| HP | KX427, bỏ qua P/N | 924 ms |
| ASUS | Trống, chỉ có mã quy định | 1019 ms |
| ACER | Trống, hiển thị hai lựa chọn | 723 ms |

Hãng và model khớp cả bốn mẫu. Mỗi mẫu chạy một lần trong lượt cuối, chưa suy ra p95, độ chính xác thực tế hay tỷ lệ sửa tay. Playwright kiểm tra serial nằm trên thanh xác nhận ở 390 × 844, mở và đóng ảnh, hủy tác vụ giả lập trả chậm và chạy lại đến tra cứu công khai. Bước tiếp theo là nghiệm thu với ảnh đã ẩn thông tin khách, thiết bị Android và danh mục có nguồn được duyệt.

Kết quả P2b web ngày 17/12/2026 — Flutter Web build thành công, analyze sạch, Flutter 8/8, Node 12/12 gồm Playwright với MySQL cô lập. Chrome đọc đúng TEST X7 và ABC467 từ ảnh tổng hợp. Ảnh mờ cho chữ rác, không tự điền serial. Kiểm xóa, nhập tay, hủy, chọn lại, gửi phiếu và xuất A5. Kiểm tra các yêu cầu mạng do trang phát trong bước đọc ảnh không thấy POST hoặc địa chỉ HTTP ngoài origin. Kiểm danh mục bằng dữ liệu giả trong unit test. Chưa có danh mục chính thức.

Kết quả 17/12/2026 sau P2a — Flutter analyze sạch, 6/6 test Flutter và 12/12 test Node gồm Playwright với MySQL riêng đạt. React và Flutter Web build thành công. Kiểm thử nhãn dùng chuỗi nhập mô phỏng, chưa thử đọc từ camera. Ảnh và phiếu in thử nằm trong mobile/build/qa/ và được tạo lại khi chạy suite.

## Kết quả P1b và P1c · 17/12/2026

Đã cài Flutter stable vào PATH người dùng. Sửa mobile/lib, test, tool, pubspec và tài liệu. Cập nhật backend/src/routes/tickets.js, backend/test/inventory.test.js, backend/scripts/mobile-contract.cjs, docker-compose.yml và thêm db/upgrade-intake.sql. Xem [hướng dẫn](../mobile/README.md) và [runbook](runbook.md#nhận-máy-di-động-p1).

- Node 11/11 gồm MySQL 8.4 cô lập, chạy SQL hai lần, gửi song song, xung đột, rollback, tách tài khoản, khóa và hết hạn phiên. Sau giả lập 503 sau commit, Dart nhận lại ID cũ, tìm khách, đọc QR từ chuỗi và lấy chi tiết. Dịch vụ React đọc đúng phiếu. Ảnh JPEG tổng hợp tải lại đúng byte với phiên nhân viên, thiếu phiên trả 401, tra cứu công khai không lộ ảnh hay số điện thoại.
- Flutter analyze sạch, 4/4 test đạt, debug bundle thành công. Compose config hợp lệ. Render riêng TicketSlip bằng Vite và React SSR thấy mã phiếu, QR thay đổi theo mã và không có ghi chú riêng.
- **Cổng P1 còn mở**. Thiếu Android SDK, chưa build APK, chưa xác nhận camera, in A5 và quét trên máy thật. Kiểm thử React ở lớp dịch vụ và mẫu in, chưa chạy E2E đầy đủ trong trình duyệt. Không thay đổi DB cửa hàng.

## Kết quả P1a · 17/12/2026

Loại mobile/ khỏi ngữ cảnh build web trong .dockerignore.

Thêm [mobile/](../mobile/README.md) với scaffold Android, lib/desk_api.dart, lib/main.dart, test/intake_test.dart và tool/intake.dart. Thêm backend/scripts/mobile-contract.cjs. Không đổi runtime web, API hoặc schema.

- Flutter 3.50.3 stable, Dart 3.14.3 trong thư mục tạm. flutter analyze sạch, flutter test đạt 3/3 (origin, bấm đôi và xóa dữ liệu, timeout), flutter build bundle --debug thành công. flutter build apk --debug bị chặn do thiếu Android SDK.
- node --test backend/scripts/mobile-contract.cjs đạt 1/1 qua HTTP với route Express thật, pool giả và dịch vụ React. Kiểm 401 trước đăng nhập, sau logout và sau tăng session_version. Bộ backend hiện hành chạy lại 7 đạt, 1 bỏ qua.
- **P1 còn mở**. Tiếp theo kiểm ADR 003 trên MySQL cô lập và chạy lại với Android SDK. Chưa kiểm trên máy thật, giao diện trình duyệt, máy in hoặc QR thực.
