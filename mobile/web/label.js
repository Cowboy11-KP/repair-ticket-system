// Read a local image only. Do not send images or raw OCR output to the server.
let engine;
let current;
window.cancelLabelRead = () => {
  const job = current;
  current = null;
  job?.worker?.terminate();
};
window.readLabel = async bytes => {
  window.cancelLabelRead();
  const job = current = {};
  const base = new URL('ocr/', document.baseURI).href;
  try {
    if (!engine) {
      engine = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = base + 'tesseract.min.js';
        script.onload = resolve;
        script.onerror = () => {engine = null; reject(new Error('OCR unavailable'));};
        document.head.appendChild(script);
      });
    }
    await engine;
    if (current !== job) return '';
    job.worker = await Tesseract.createWorker('eng', 1, {
      workerPath: base + 'worker.min.js', corePath: base + 'tesseract-core-lstm.wasm.js',
      langPath: base, workerBlobURL: false,
    });
    if (current !== job) return '';
    const {data} = await job.worker.recognize(new Blob([bytes]));
    return data.text;
  } finally {
    if (current === job) current = null;
    await job.worker?.terminate();
  }
};
