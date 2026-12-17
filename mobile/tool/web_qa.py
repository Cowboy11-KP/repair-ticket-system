"""Run via the isolated MySQL suite only."""
from pathlib import Path
import json
import re
import sys
from base64 import b64decode
from playwright.sync_api import sync_playwright, expect

origin = sys.argv[1]
assert re.fullmatch(r"http://127\.0\.0\.1:\d+", origin)
output = Path(__file__).resolve().parents[1] / "build" / "qa"
output.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=True)
    page = browser.new_page(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    page.set_default_timeout(12000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append(msg.text[:200]) if msg.type == "error" else None)
    page.on("response", lambda r: print(r.status, r.url) if r.status >= 400 else None)
    page.goto(origin + "/mobile/", wait_until="networkidle")
    page.locator("flt-semantics-placeholder").evaluate("el => el.click()")
    expect(page.get_by_role("button", name="Đăng nhập")).to_be_visible()
    page.wait_for_timeout(500)  # Let Flutter's initial animations settle.
    page.screenshot(path=output / "login.png")
    def tap(name):
        button = page.get_by_role("button", name=name, exact=True)
        expect(button).to_be_visible()
        button.tap(force=True)
        page.wait_for_timeout(400)

    def enter(label, value):
        field = page.get_by_role("textbox", name=re.compile(label))
        field.tap(force=True)
        page.wait_for_timeout(200)
        page.keyboard.insert_text(value)

    try:
        tap("Đăng nhập")
        assert "Vui lòng nhập" in page.locator("body").aria_snapshot()
        enter("Tài khoản", "demo")
        enter("Mật khẩu", "fixture")
        tap("Đăng nhập")
        expect(page.get_by_role("button", name="Tạo phiếu")).to_be_visible()
        # Gate P2: no external service or OCR, and cancelled suggestions stay out of the POST.
        unexpected = []
        def manual_only(route):
            url = route.request.url
            if url.startswith(origin + "/") and "/ocr/" not in url:
                route.continue_()
            else:
                unexpected.append(url)
                route.abort()
        page.route("**/*", manual_only)
        enter("Tên khách", "Khách nhập tay")
        enter("Số điện thoại", "0907654321")
        enter("Loại máy", "PC")
        page.evaluate("""() => {
          window.starts = 0;
          window.mode = 'missing';
          window.SpeechRecognition = class {
            processLocally = false;
            static async available(options) {
              if (!options.processLocally || options.langs[0] !== 'vi-VN') throw Error();
              return mode === 'missing' ? 'downloadable' : 'available';
            }
            start() {
              if (this.lang !== 'vi-VN' || !this.processLocally) throw Error();
              window.starts++;
              window.voiceSession = this;
              if (mode === 'deny') this.onerror({error:'not-allowed'});
            }
            stop() {
              const item = Object.assign([{transcript:'Máy không lên nguồn; loa rè'}], {isFinal:true});
              this.onresult({resultIndex:0, results:[item]});
            }
            abort() { this.aborted = true; }
          };
        }""")
        tap("Nhập giọng nói")
        tap("Bắt đầu nói")
        assert "Thiếu hỗ trợ" in page.locator("body").aria_snapshot()
        assert page.evaluate("starts") == 0
        page.evaluate("mode = 'deny'")
        tap("Bắt đầu nói")
        assert "Chưa có quyền" in page.locator("body").aria_snapshot()
        tap("Hủy")
        enter("Mô tả lỗi", "Không lên hình")
        tap("Đọc nhãn thiết bị")
        enter("Nội dung nhãn", "MODEL: CANCELLED; SN: TEMP123")
        tap("Tách mã từ nhãn")
        tap("Hủy")
        with page.expect_response(lambda r: r.url == origin + "/api/tickets" and r.request.method == "POST") as manual:
            tap("Tạo phiếu")
        assert manual.value.status == 201
        assert manual.value.request.post_data_json == {
            "customer_name": "Khách nhập tay", "customer_phone": "0907654321",
            "device_type": "PC", "issue_description": "Không lên hình",
        }
        page.unroute("**/*", manual_only)
        assert not unexpected, unexpected
        page.screenshot(path=output / "manual.png")
        # Start the OCR run at the original scroll position on a fresh form.
        tap("Đăng xuất")
        enter("Tài khoản", "demo")
        enter("Mật khẩu", "fixture")
        tap("Đăng nhập")
        expect(page.get_by_role("button", name="Tạo phiếu")).to_be_visible()
        enter("Tên khách", "Khách di động")
        enter("Số điện thoại", "0901234567")
        enter("Loại máy", "Laptop")
        original = "Máy không lên nguồn; loa rè"
        review_requests = []
        def observe_review(request):
            if request.method != "GET" or not request.url.startswith(origin + "/"):
                review_requests.append(request.url)
        page.on("request", observe_review)
        page.evaluate("mode = 'listen'")
        tap("Nhập giọng nói")
        assert page.evaluate("starts") == 1
        page.screenshot(path=output / "voice.png")
        tap("Bắt đầu nói")
        tap("Hủy")
        assert page.evaluate("voiceSession.aborted")
        page.evaluate("voiceSession.stop()")  # Late result after abort.
        tap("Nhập giọng nói")
        tap("Bắt đầu nói")
        tap("Dừng")
        page.wait_for_timeout(500)
        view = page.locator("body").aria_snapshot()
        assert "Nguồn và pin" in view and "Âm thanh" in view and original in view, view[-950:]
        page.screenshot(path=output / "issue-review.png")
        tap("Hủy")
        tap("Nhập giọng nói")
        tap("Bắt đầu nói")
        tap("Dừng")
        page.wait_for_timeout(500)
        # Unfocused Flutter textboxes do not expose their value in the ARIA tree.
        assert original in page.locator("body").aria_snapshot()
        edited = "Máy không lên nguồn khi sạc"
        page.get_by_role("textbox", name=re.compile("Mô tả đã chỉnh")).tap(force=True)
        page.wait_for_timeout(200)
        page.keyboard.press("Control+a")
        page.keyboard.insert_text(edited)
        tap("Dùng mô tả này")
        tap("Rà soát mô tả")
        reviewed = page.locator("body").aria_snapshot()
        assert original in reviewed and edited in reviewed
        tap("Khôi phục bản gốc")
        tap("Hủy")
        page.remove_listener("request", observe_review)
        assert not review_requests, review_requests
        # Assert the actual saved description in the POST body and printed receipt below.
        tap("Đọc nhãn thiết bị")
        # Simulate a late native/worker result only for this cancellation test.
        page.evaluate("""() => {
          const read = window.readLabel;
          window.readLabel = () => new Promise(resolve => {
            window.finishCancelledRead = () => {
              window.readLabel = read;
              resolve('MODEL: STALE; SN: STALE');
            };
          });
        }""")
        placeholder = page.evaluate("""() => document.createElement('canvas').toDataURL().split(',')[1]""")
        with page.expect_file_chooser() as picker:
            tap("Đọc ảnh nhãn")
        picker.value.set_files({"name":"delay.png","mimeType":"image/png","buffer":b64decode(placeholder)})
        page.wait_for_function("typeof window.finishCancelledRead === 'function'")
        tap("Dừng đọc")
        page.evaluate("window.finishCancelledRead()")
        expect(page.get_by_role("button", name="Đọc ảnh nhãn")).to_be_visible()
        assert "STALE" not in page.locator("body").aria_snapshot()
        # Time only the browser OCR call, excluding UI waits and file selection.
        page.evaluate("""() => {
          const read = window.readLabel;
          window.ocrRuns = [];
          window.readLabel = async bytes => {
            const start = performance.now();
            const text = await read(bytes);
            window.ocrRuns.push(Math.round(performance.now()-start));
            return text;
          };
        }""")
        # Deterministic synthetic fixture. Exercise actual file picker and local OCR.
        label = page.evaluate("""() => {
          const c=document.createElement('canvas'); c.width=920; c.height=270;
          const g=c.getContext('2d');
          g.fillStyle='white'; g.fillRect(0,0,920,270);
          g.font='bold 60px Arial'; g.fillStyle='black';
          g.fillText('MODEL: TEST X7',50,100); g.fillText('SERIAL: ABC467',50,200);
          return c.toDataURL().split(',')[1];
        }""")
        requests = []
        def record(request):
            requests.append((request.method, request.url))
        page.on("request", record)
        with page.expect_file_chooser() as picker:
            tap("Đọc ảnh nhãn")
        picker.value.set_files({"name": "label.png", "mimeType": "image/png", "buffer": b64decode(label)})
        expect(page.get_by_role("button", name="Đọc ảnh nhãn")).to_be_visible(timeout=30000)
        page.wait_for_timeout(600)
        page.remove_listener("request", record)
        assert not [r for r in requests if r[0] != 'GET' or r[1].startswith('http') and not r[1].startswith(origin+'/')], requests
        page.screenshot(path=output / "ocr.png")
        assert "B/8" in page.locator("body").aria_snapshot()
        serial_box = page.get_by_role("textbox", name="Serial").bounding_box()
        confirm_box = page.get_by_role("button", name="Xác nhận thông tin").bounding_box()
        assert serial_box["y"] + serial_box["height"] <= confirm_box["y"]
        tap("Phóng to nhãn")
        expect(page.get_by_role("button", name="Đóng ảnh")).to_be_visible()
        page.screenshot(path=output / "zoom.png")
        tap("Đóng ảnh")
        tap("Xác nhận thông tin")
        snapshot = page.locator("body").aria_snapshot()
        assert "TEST X7" in snapshot and "ABC467" in snapshot, snapshot[-900:]
        tap("Sửa nhãn thiết bị")
        enter("Nội dung nhãn", "Model: Demo X2; SN: 001; SN: 002")
        tap("Tách mã từ nhãn")
        assert "Có nhiều mã" in page.locator("body").aria_snapshot()
        page.mouse.move(180, 450)
        page.mouse.wheel(0, 450)
        page.wait_for_timeout(450)
        page.screenshot(path=output / "ambiguous.png")
        tap("Hủy")
        assert "ABC467" in page.locator("body").aria_snapshot()
        samples = [
            ("DELL", "TEST A7", "QX467", ["BRAND: DELL", "MODEL: TEST A7", "SERIAL: QX467"]),
            ("HP", "TEST K9", "KX427", ["BRAND: HP", "MODEL: TEST K9", "S/N: KX427", "P/N: PART777"]),
            ("ASUS", "TEST M7", "", ["BRAND: ASUS", "MODEL: TEST M7", "REGULATORY MODEL: FAKE222"]),
            ("ACER", "TEST C7", "", ["BRAND: ACER", "MODEL: TEST C7", "SN: KA247", "SN: KB249"]),
        ]
        scores = []
        for brand, model, serial, lines in samples:
            tap("Sửa nhãn thiết bị")
            data = page.evaluate("""lines => {
              const c = document.createElement('canvas');
              c.width = 1150; c.height = 80*lines.length+60;
              const g = c.getContext('2d');
              g.fillStyle = 'white'; g.fillRect(0,0,c.width,c.height);
              g.font = 'bold 52px Arial'; g.fillStyle = 'black';
              lines.forEach((line,i) => g.fillText(line,45,80+i*80));
              return c.toDataURL().split(',')[1];
            }""", lines)
            with page.expect_file_chooser() as picker:
                tap("Đọc ảnh nhãn")
            picker.value.set_files({"name": "sample.png", "mimeType": "image/png", "buffer": b64decode(data)})
            expect(page.get_by_role("button", name="Đọc ảnh nhãn")).to_be_visible(timeout=30000)
            page.wait_for_timeout(400)
            page.screenshot(path=output / f"sample-{brand}.png")
            tap("Xác nhận thông tin")
            snapshot = page.locator("body").aria_snapshot()
            assert "PART777" not in snapshot and "FAKE222" not in snapshot
            if not serial:
                assert "Serial:" not in snapshot, snapshot
            scores.append({
                "fixture": brand,
                "brand_match": f"Hãng: {brand}" in snapshot,
                "model_match": f"Model: {model}" in snapshot,
                "serial_match": f"Serial: {serial}" in snapshot if serial else "Serial:" not in snapshot,
                "ocr_ms": page.evaluate("window.ocrRuns.at(-1)"),
            })
        print("Synthetic OCR:", scores)
        (output / "ocr-results.json").write_text(json.dumps(scores, indent=2), encoding="utf-8")
        assert all(row["brand_match"] and row["model_match"] and row["serial_match"] for row in scores), scores
        tap("Sửa nhãn thiết bị")
        # A blurred, unreadable label must allow manual correction.
        blurred = page.evaluate("""() => {
          const c=document.createElement('canvas'); c.width=640; c.height=160;
          const g=c.getContext('2d'); g.fillStyle='white'; g.fillRect(0,0,640,160);
          g.filter='blur(35px)'; g.fillStyle='#bbb'; g.font='18px Arial';
          g.fillText('SN: UNKNOWN',100,80); return c.toDataURL().split(',')[1];
        }""")
        with page.expect_file_chooser() as picker:
            tap("Đọc ảnh nhãn")
        picker.value.set_files({"name":"blur.png","mimeType":"image/png","buffer":b64decode(blurred)})
        expect(page.get_by_role("button", name="Đọc ảnh nhãn")).to_be_visible(timeout=30000)
        page.wait_for_timeout(500)
        snapshot = page.locator("body").aria_snapshot()
        assert "ABC467" not in snapshot and ("Không đọc được" in snapshot or "Chưa xác định" in snapshot), snapshot
        page.screenshot(path=output / "blur.png")
        if page.get_by_role("button", name="Xóa nội dung nhãn").count():
            tap("Xóa nội dung nhãn")
        enter("Nội dung nhãn", "Brand: Demo; Model: Demo X2; S/N: 00QA42; P/N: ZZ12")
        tap("Tách mã từ nhãn")
        page.screenshot(path=output / "device.png")
        tap("Xác nhận thông tin")
        assert "00QA42" in page.locator("body").aria_snapshot()
        page.screenshot(path=output / "intake.png")
        with page.expect_response(lambda r: r.url == origin + "/api/tickets" and r.request.method == "POST") as res:
            tap("Tạo phiếu")
        assert res.value.status == 201
        body = res.value.request.post_data_json
        assert body["issue_description"] == edited and "loa rè" not in str(body)
        assert body["serial_no"] == "00QA42" and body["model"] == "Demo X2"
        assert body["brand"] == "Demo" and "ZZ12" not in str(body) and "photo" not in body
        ticket = res.value.json()
        code, number = ticket["code"], ticket["id"]
        expect(page.get_by_role("button", name=f"Xem phiếu vừa tạo #{number}")).to_be_visible()
        assert code in page.locator("body").aria_snapshot()
        page.screenshot(path=output / "success.png")
        tap(f"Xem phiếu vừa tạo #{number}")
        expect(page.get_by_role("button", name="Đóng")).to_be_visible()
        page.screenshot(path=output / "detail.png")
        tap("Đóng")
        page.set_viewport_size({"width": 320, "height": 640})
        page.wait_for_timeout(500)
        page.screenshot(path=output / "narrow.png")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        tap("Đăng xuất")
        expect(page.get_by_role("button", name="Đăng nhập")).to_be_visible()

        web = browser.new_page()
        web.on("pageerror", lambda error: errors.append(str(error)))
        web.goto(origin + "/login")
        web.locator("input[name=username]").fill("demo")
        web.locator("input[type=password]").fill("fixture")
        web.locator("button[type=submit]").click()
        expect(web.locator(f'a[href="/tickets/{number}"]').filter(has_text=code)).to_be_visible()
        web.goto(f"{origin}/tickets/{number}/print")
        expect(web.locator(".print-code")).to_have_text(code)
        expect(web.locator(".print-sheet")).to_contain_text("Demo X2")
        expect(web.locator(".print-sheet")).to_contain_text("00QA42")
        expect(web.locator(".print-sheet")).to_contain_text(edited)
        expect(web.locator(".print-sheet svg")).to_be_visible()
        web.emulate_media(media="print")
        pdf = web.pdf(path=output / "receipt.pdf", prefer_css_page_size=True)
        sizes = re.findall(rb"/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]", pdf)
        assert len(sizes) == 1 and abs(float(sizes[0][0])-420)<2 and abs(float(sizes[0][1])-595)<2
        guest = browser.new_page(viewport={"width": 360, "height": 800})
        guest.goto(origin + "/track?code=" + code)
        phone = guest.locator("input[inputmode=numeric]")
        for digits, status in [("1111", 404), ("4567", 200)]:
            phone.fill(digits)
            with guest.expect_response(origin + "/api/track") as lookup:
                guest.locator("button[type=submit]").click()
            assert lookup.value.status == status
        expect(guest.get_by_role("heading", name=code)).to_be_visible()
        guest.screenshot(path=output / "tracking.png")
        assert not errors, errors
        print("Playwright: Flutter intake, label review, detail, logout, React A5 receipt, guest verification passed")
    except Exception:
        page.screenshot(path=output / "failure.png")
        print(page.locator("flt-semantics-host").first.aria_snapshot(timeout=1000)[:800] if page.locator("flt-semantics-host").count() else page.url, errors)
        raise
    browser.close()
