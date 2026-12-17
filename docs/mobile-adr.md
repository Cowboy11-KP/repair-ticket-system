# Quyết định kiến trúc · 17/12/2026

## ADR 007 · Giọng nói trên Flutter Web

Chỉ gọi Web Speech sau thao tác Bắt đầu nói. Yêu cầu processLocally và gói vi-VN đã có sẵn. Nếu thiếu, giữ nhập tay, không tải gói hoặc chuyển sang nhận dạng từ xa. Hủy khi ẩn trang hoặc hết 25 giây. Bỏ kết quả đến sau khi hủy. Chỉ nhận kết quả cuối, nối vào bản nháp và dùng lại màn hình duyệt P3a. Chỉ mô tả được duyệt đi vào API. Không thêm cột dữ liệu, quyền Android hay dịch vụ âm thanh. Khả năng dùng thực tế phụ thuộc trình duyệt và gói tiếng Việt.

## ADR 006 · Rà soát mô tả thủ công trước khi thử giọng nói

P3a dùng IssueProvider cục bộ. Kết quả gồm mô tả đã định dạng và các trích đoạn gắn với nhóm triệu chứng. Chỉ chấp nhận mô tả đúng phép định dạng, giới hạn 2.000 ký tự và trích đoạn có trong văn bản đầu vào. Không khớp thì giữ nguyên nội dung để nhân viên chỉnh. Hết 3 giây hoặc lỗi thì cho nhập tay. Hủy không thay đổi phiếu. Không lưu trích đoạn hay nhóm vào cơ sở dữ liệu. Phiên bản này chưa hỗ trợ suy luận ngữ cảnh, ghi âm hoặc AI bên ngoài. Việc thêm dịch vụ mạng cần kiểm soát riêng về quyền riêng tư, dữ liệu và hủy tác vụ.

## ADR 005 · Đọc nhãn tại thiết bị

Tách thao tác đọc chữ khỏi ảnh tình trạng. Dùng Tesseract.js với worker và mô hình đóng gói cùng web, ML Kit trên Android. Chỉ tải bộ đọc web khi chọn ảnh. Giới hạn ảnh đã chọn 8 MiB sau bước co ảnh của trình chọn, kích thước yêu cầu tối đa 2048 px mỗi chiều, 25 giây cho bước đọc và 1024 ký tự đầu vào. Khi quá giới hạn hoặc lỗi, giữ khả năng nhập tay. Dừng đọc vô hiệu hóa kết quả cũ, tác vụ native có thể vẫn chạy đến lúc hoàn thành.

Giao diện giữ chữ thô trong màn xem lại. Gửi các trường đã xác nhận bằng hợp đồng POST /api/tickets hiện hành. Không tính điểm tin cậy giả. Mã không rõ loại hoặc mâu thuẫn cần kiểm tra thủ công. Danh mục bí danh công khai tùy chọn trong bản build là giải pháp thử nghiệm trước khi có nguồn dữ liệu được duyệt. Không dùng lịch sử phiếu làm bằng chứng tương thích.

## ADR 001 · Chấp nhận

Hai ứng dụng cần dùng cùng ID phiếu. Giữ một repo, React và Flutter build riêng, Express/MySQL là nguồn dữ liệu duy nhất. Android thử trước, giữ khả năng thêm iOS. Giữ mẫu in web. Tải lại danh sách theo yêu cầu trước khi cân nhắc polling hoặc SSE sau commit. Không cần thay đổi triển khai web cho thử nghiệm Flutter.

## ADR 002 · Phiên thử nghiệm

Tái sử dụng cookie hiện có trên một origin HTTPS cấu hình khi build, chỉ giữ trong RAM, xóa khi hết hạn, 401 hoặc đăng xuất. Không lưu mật khẩu. Đổi lại phải đăng nhập lại khi mở lại app. Logout hiện không thu hồi bản sao JWT. Trước pilot đánh giá thu hồi riêng từng thiết bị, Keychain/Keystore nếu cần giữ phiên, kiểm quyền theo đối tượng vì quyền hiện tại theo toàn cửa hàng. Không tự thêm bearer token hoặc thay chính sách nhân viên.

## ADR 003 · Chấp nhận chống gửi trùng trong P1

POST /api/tickets nhận Idempotency-Key tùy chọn gồm 16–64 ký tự ASCII chữ, số, gạch ngang hoặc gạch dưới. Không có khóa giữ nguyên xử lý web. InnoDB khóa theo tài khoản và khóa yêu cầu trong cùng giao dịch với phiếu và lịch sử. Lưu SHA-256 của các cặp trường JSON sắp theo tên cấp đầu, gồm cả ảnh nếu có. Gửi lại cùng nội dung trả 201 với phản hồi gốc và Idempotency-Replayed=true, khác nội dung trả 409 reason=key_conflict, khóa sai trả 400. GET chi tiết để lấy trạng thái mới nhất. Chưa tự dọn khóa.

Flutter tạo khóa ngẫu nhiên 192 bit cho một lần nhận, giữ trong RAM khi mất phản hồi và khóa các trường. Nút gửi lại mặc định tắt để tránh gửi trùng với API cũ. Mất phiên hoặc tắt app cần tra cứu thủ công. [Quy trình nâng cấp](runbook.md#nhận-máy-di-động-p1) chỉ đã thử SQL trên MySQL riêng.

## ADR 004 · Giao diện thử nghiệm

Giữ trạng thái cục bộ cho một biểu mẫu. Chưa cần Riverpod hoặc lưu nháp lâu dài. Dùng image_picker và mobile_scanner, camera tùy chọn. Chỉ xử lý mã phiếu và URL cùng origin, không điều hướng đến URL do QR cung cấp.
