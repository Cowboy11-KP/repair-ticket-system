import 'dart:js_interop';

import 'package:image_picker/image_picker.dart';

@JS('readLabel')
external JSPromise<JSString> _read(JSUint8Array bytes);
@JS('cancelLabelRead')
external void cancelRead();

Future<String> readLabel(XFile image) async {
  final bytes = await image.readAsBytes();
  return (await _read(bytes.toJS).toDart).toDart;
}
