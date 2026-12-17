import 'dart:convert';

typedef CatalogItem = ({String brand, String model});
String _key(String value) =>
    value.trim().replaceAll(RegExp(r'\s+'), ' ').toUpperCase();

class ModelCatalog {
  final _lookup = <String, Set<CatalogItem>>{};
  ModelCatalog(String json) {
    for (final row in jsonDecode(json) as List) {
      final brand = (row['brand'] as String).trim();
      final model = (row['model'] as String).trim();
      if (brand.isEmpty ||
          model.isEmpty ||
          brand.length > 80 ||
          model.length > 100) {
        continue;
      }
      final item = (brand: brand, model: model);
      for (final code in [
        model,
        ...(row['aliases'] as List? ?? []).whereType<String>(),
      ]) {
        if (code.trim().isNotEmpty) (_lookup[_key(code)] ??= {}).add(item);
      }
    }
  }
  List<CatalogItem> match(String model, String brand) {
    final matches = _lookup[_key(model)] ?? {};
    return matches
        .where(
          (item) => brand.trim().isEmpty || _key(item.brand) == _key(brand),
        )
        .toList();
  }
}

ModelCatalog? _load() {
  try {
    return ModelCatalog(
      const String.fromEnvironment('DEVICE_CATALOG', defaultValue: '[]'),
    );
  } catch (_) {
    return null;
  }
}

final deviceCatalog = _load();
