"""Install local Vietnamese recognition only in the isolated QA profile."""
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    ctx = pw.chromium.launch_persistent_context(
        Path(tempfile.gettempdir()) / "repairdesk-voice-bench",
        channel="chrome", headless=True,
        ignore_default_args=["--disable-component-update", "--disable-background-networking"])
    try:
        page = ctx.pages[0]
        page.route("http://127.0.0.1/**", lambda r: r.fulfill(
            content_type="text/html", body="<button>Install</button>"))
        page.goto("http://127.0.0.1/")
        state = page.evaluate("""async () => {
          window.S = window.SpeechRecognition || window.webkitSpeechRecognition;
          window.options = {langs:['vi-VN'], processLocally:true};
          document.querySelector('button').onclick = () =>
            S.install(options).then(ok => window.installed = ok);
          return S.available(options);
        }""")
        if state != "available":
            page.click("button")
            page.wait_for_function("window.installed !== undefined", timeout=180000)
            state = page.evaluate("S.available(options)")
        print("vi-VN", state)
        if state != "available":
            raise RuntimeError("Chrome local recognition unavailable")
    finally:
        ctx.close()
