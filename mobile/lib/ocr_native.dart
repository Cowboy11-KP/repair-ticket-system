import 'dart:io';

import 'package:image_picker/image_picker.dart';
import 'package:google_mlkit_text_recognition/google_mlkit_text_recognition.dart';

// Native work may finish after cancellation. The screen discards stale results.
void cancelRead() {}

Future<String> readLabel(XFile image) async {
  final recognizer = TextRecognizer();
  try {
    return (await recognizer.processImage(InputImage.fromFilePath(image.path)))
        .text;
  } finally {
    await recognizer.close();
    final file = File(image.path);
    if (file.absolute.path.startsWith(
          '${Directory.systemTemp.absolute.path}/',
        ) &&
        await file.exists()) {
      await file.delete();
    }
  }
}
