"""Run only from inventory.test.js against its disposable DB and React build."""
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

origin = sys.argv[1]
assert re.fullmatch(r"http://127\.0\.0\.1:\d+", origin)
output = Path(__file__).parents[2] / "frontend/node_modules/.checkout-qa"
output.mkdir(exist_ok=True)
errors = []


def login(name, width):
    page = browser.new_page(viewport={"width": width, "height": 820})
    page.set_default_timeout(6000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda d: d.accept())
    page.goto(origin + "/login", wait_until="networkidle")
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.fill("[name=username]", name)
    page.fill("[name=password]", "fixture")
    page.click("form button")
    page.wait_for_url(origin + "/")
    return page


def click(page, name):
    page.get_by_role("button", name=name, exact=True).click()


def snap(page, name):
    page.wait_for_timeout(350)
    page.screenshot(path=output / (name + ".png"))
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", headless=True)
    p = login("demo", 1366)
    p.goto(origin + "/tickets/new")
    for field, text in dict(customer_name="Khách thử nghiệm", customer_phone="0901112233",
                            device_type="Laptop", issue_description="Pin yếu").items():
        p.fill("[name=" + field + "]", text)
    p.check("[name=include_estimate]")
    p.locator(".quote-line input").first.fill("Thay pin")
    p.locator(".quote-line input").last.fill("600000")
    p.fill("[name=deposit]", "200000")
    click(p, "Lưu & In phiếu")
    expect(p.locator(".print-sheet")).to_contain_text("400.000")
    p.click(".print-actions .back-link")
    p.wait_for_url(re.compile(r"/tickets/\d+$"))
    url = p.url
    click(p, "Đã xong")
    p.wait_for_selector('[data-status="done"]')
    click(p, "Đã giao")
    click(p, "Quay lại")
    click(p, "Đã giao")
    p.select_option("[name=method]", "mixed")
    p.fill("[name=cash]", "150000")
    expect(p.locator("dialog.checkout")).to_contain_text("250.000")
    snap(p, "checkout")
    p.set_viewport_size({"width": 390, "height": 844})
    snap(p, "phone")
    click(p, "Xác nhận đã thu đủ và giao máy")
    p.wait_for_selector('[data-status="delivered"]')
    expect(p.locator(".stage-actions")).to_have_count(0)
    p.click('a[href$="/print"]')
    expect(p.locator(".print-sheet")).to_contain_text("ĐÃ THANH TOÁN")
    expect(p.locator(".print-sheet")).to_contain_text("Còn lại 0 đ")
    pdf = p.pdf(prefer_css_page_size=True)
    assert len(re.findall(rb"/Type /Page\b", pdf)) == 1
    owner = login("tester", 1366)
    owner.goto(url)
    click(owner, "Đã nhận")
    owner.wait_for_selector('[data-status="received"]')
    owner.get_by_text("Báo giá mới", exact=True).click()
    owner.locator(".quote-line input").last.fill("700000")
    click(owner, "Lưu giá đã thống nhất")
    expect(owner.locator(".quote")).to_contain_text("700.000")
    click(owner, "Đã giao")
    owner.select_option("[name=method]", "transfer")
    click(owner, "Xác nhận đã thu đủ và giao máy")
    owner.wait_for_selector('[data-status="delivered"]')
    expect(owner.locator(".split-detail").first).to_contain_text("500.000")
    snap(owner, "paid")
    owner.goto(origin + "/stats")
    expect(owner.locator("main")).to_contain_text("Doanh thu")
    assert not errors, errors
    browser.close()
