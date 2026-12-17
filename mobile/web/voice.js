(() => {
  let active;
  window.cancelVoice = () => active?.finish("cancelled");
  window.stopVoice = () => {
    if (!active?.listening) return window.cancelVoice();
    try { active.engine.stop(); } catch { window.cancelVoice(); }
  };
  window.addEventListener("pagehide", window.cancelVoice);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) window.cancelVoice();
  });

  window.startVoice = () => new Promise(resolve => {
    window.cancelVoice();
    const session = active = { finish };
    const timer = setTimeout(() => finish("timeout"), 25000);
    function finish(error, text) {
      if (active !== session) return;
      active = null;
      clearTimeout(timer);
      try { session.engine?.abort(); } catch {}
      resolve(JSON.stringify({error, text}));
    }
    async function begin() {
      const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Speech?.available || document.hidden) return finish("unsupported");
      const engine = session.engine = new Speech();
      if (!("processLocally" in engine)) return finish("unsupported");
      engine.lang = "vi-VN";
      engine.processLocally = true;
      if (engine.processLocally !== true || await Speech.available({
        langs: ["vi-VN"], processLocally: true
      }) !== "available") return finish("unsupported");
      if (active !== session) return;
      engine.onerror = e => finish(["not-allowed", "service-not-allowed"].includes(e.error)
        ? "denied" : "empty");
      engine.onend = () => finish("empty");
      engine.onresult = e => {
        const result = e.results?.[e.resultIndex];
        const text = result?.[0]?.transcript;
        if (result?.isFinal && typeof text === "string" && text.trim()) {
          finish(null, text.trim());
        }
      };
      session.listening = true;
      engine.start();
    }
    begin().catch(e => finish(e.name === "NotAllowedError" ? "denied" : "unsupported"));
  });
})();
