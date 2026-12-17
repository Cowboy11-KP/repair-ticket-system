// Package only the browser worker, LSTM core and Latin model, served locally.
import {copyFileSync, mkdirSync} from 'node:fs';
const target = new URL('../../web/ocr/',import.meta.url);
mkdirSync(target, {recursive:true});
for (const file of [
  'tesseract.js/dist/tesseract.min.js',
  'tesseract.js/dist/worker.min.js',
  'tesseract.js-core/tesseract-core-lstm.wasm.js',
  '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
  'tesseract.js/LICENSE.md',
  'tesseract.js-core/LICENSE',
]) {
  copyFileSync(new URL('node_modules/'+file,import.meta.url), new URL(file.split('/').pop(),target));
}
