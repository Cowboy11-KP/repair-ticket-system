"""Opt-in Chrome benchmark. Synthetic PCM only, isolated profile, no real API."""
import array
import json
import re
import sys
import tempfile
import time
import wave
from pathlib import Path
from statistics import median
from urllib.parse import urlsplit

from piper_tts import PiperVoice
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "build/web"
PROFILE = Path(tempfile.gettempdir()) / "repairdesk-voice-bench"
CASES = ["Máy không lên nguồn", "Loa rè", "Màn hình bị sọc", "Pin nhanh hết"]
model = PiperVoice.load(sys.argv[1])


def synthesize(path, text):
    chunks = list(model.synthesize(text))
    rate = chunks[0].sample_rate
    pcm = b"".join(chunk.audio_int16_bytes for chunk in chunks)
    assert max(array.array("h", pcm)) > 500
    with wave.open(str(path), "wb") as audio:
        audio.setparams((1, 2, rate, 0, "NONE", ""))
        audio.writeframes(bytes(5 * rate) + pcm + bytes(6 * rate))


def serve(route):
    url = urlsplit(route.request.url)
    if url.netloc == "127.0.0.1" and url.path == "/api/login":
        return route.fulfill(json={})
    if url.netloc == "127.0.0.1" and url.path.startswith("/mobile/"):
        path = (ROOT / (url.path[8:] or "index.html")).resolve()
        if path.is_relative_to(ROOT) and path.is_file():
            return route.fulfill(path=path)
    route.abort()


def run(page, text, voice, wav):
    page.goto("http://127.0.0.1/mobile/", wait_until="networkidle")
    page.locator("flt-semantics-placeholder").evaluate("el => el.click()")
    button = lambda name: page.get_by_role("button", name=name, exact=True)

    def enter(label, value):
        page.get_by_role("textbox", name=re.compile(label)).tap(force=True)
        page.wait_for_timeout(200)
        page.keyboard.insert_text(value)

    enter("Tài khoản", "demo")
    enter("Mật khẩu", "fixture")
    button("Đăng nhập").tap(force=True)
    button("Nhập giọng nói").wait_for()
    page.wait_for_timeout(400)
    if voice:
        print(page.evaluate("""async () => (window.SpeechRecognition || window.webkitSpeechRecognition)
          .available({langs:['vi-VN'], processLocally:true})"""), flush=True)
        button("Nhập giọng nói").tap(force=True)
        page.wait_for_timeout(400)
        page.evaluate("""() => {
          const proto = (window.SpeechRecognition || window.webkitSpeechRecognition).prototype;
          const listen = proto.start;
          window.events = [];
          proto.start = function() {
            for (const name of ['audiostart','soundstart','speechstart','error','nomatch','end']) {
              this.addEventListener(name, e => window.events.push(e.error || e.type));
            }
            listen.call(this);
          };
          const start = window.startVoice;
          window.startVoice = async () => {
            const result = await start();
            window.output = JSON.parse(result);
            return result;
          };
        }""")
        start = time.monotonic()
        button("Bắt đầu nói").tap(force=True)
        with wave.open(str(wav)) as audio:
            deadline = start + audio.getnframes() / audio.getframerate() - 1
        while not page.evaluate("Boolean(window.output)"):
            if time.monotonic() > deadline:
                button("Dừng").tap(force=True)
                break
            page.wait_for_timeout(40)
        page.wait_for_function("window.output", timeout=30000)
        result = page.evaluate("window.output")
        if result.get("error"):
            result["events"] = page.evaluate("window.events")
            result["ms_to_error"] = round(1000 * (time.monotonic() - start))
            button("Bắt đầu nói").wait_for()
            button("Hủy").tap(force=True)
            page.wait_for_timeout(400)
            enter("Mô tả lỗi", text)
            page.keyboard.press("Tab")
            page.wait_for_timeout(200)
            button("Rà soát mô tả").tap(force=True)
            button("Khôi phục bản gốc").wait_for()
            assert text in page.locator("body").aria_snapshot()
            return result
        actual = result["text"]
    else:
        start = time.monotonic()
        enter("Mô tả lỗi", text)
        page.keyboard.press("Tab")
        page.wait_for_timeout(200)
        button("Rà soát mô tả").tap(force=True)
        actual = text
    button("Khôi phục bản gốc").wait_for()
    elapsed = round(1000 * (time.monotonic() - start))
    assert actual in page.locator("body").aria_snapshot()
    normalize = lambda s: re.findall(r"\w+", s.casefold())
    return dict(ms=elapsed, text=actual, correction=normalize(actual) != normalize(text))


with sync_playwright() as pw, tempfile.TemporaryDirectory() as folder:
    rows = []
    for i, text in enumerate(CASES):
        wav = Path(folder) / "test.wav"
        synthesize(wav, text)
        ctx = pw.chromium.launch_persistent_context(
            PROFILE, channel="chrome", headless=True, service_workers="block",
            ignore_default_args=["--disable-component-update", "--disable-background-networking"],
            viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True,
            permissions=["microphone"], args=["--use-fake-device-for-media-stream",
                f"--use-file-for-fake-audio-capture={wav}"])
        try:
            ctx.route("**/*", serve)
            page = ctx.pages[0]
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            row = {}
            for voice in (bool(i % 2), not bool(i % 2)):
                row["voice" if voice else "paste"] = run(page, text, voice, wav)
            row["peak"] = page.evaluate("""async () => {
              const stream = await navigator.mediaDevices.getUserMedia({audio:true});
              const audio = new AudioContext();
              const input = audio.createMediaStreamSource(stream);
              const meter = audio.createAnalyser();
              input.connect(meter);
              const buf = new Float32Array(meter.fftSize);
              let peak = 0;
              for (let i=0; i<160; i++) {
                await new Promise(resolve => setTimeout(resolve, 25));
                meter.getFloatTimeDomainData(buf);
                peak = Math.max(peak, ...buf);
              }
              stream.getTracks().forEach(t=>t.stop());
              await audio.close();
              return peak;
            }""")
            print(json.dumps(row, ensure_ascii=False), flush=True)
            assert row["peak"] > 0.001, "Silent test microphone"
            assert not errors, errors
            rows.append(row)
        finally:
            ctx.close()
    for mode in ("paste", "voice"):
        valid = [row[mode] for row in rows if "ms" in row[mode]]
        print(mode, "success", len(valid), "failed", len(rows)-len(valid),
              "corrections", sum(r["correction"] for r in valid),
              "median_ms", median(r["ms"] for r in valid) if valid else None)
    if any("error" in row["voice"] for row in rows):
        raise SystemExit("Incomplete voice benchmark: missing transcript(s)")
