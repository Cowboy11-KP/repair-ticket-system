import 'package:material_ui/material_ui.dart';
import 'package:flutter_svg/flutter_svg.dart';

const ink = Color(0xff142e36),
    muted = Color(0xff526970),
    actionColor = Color(0xff007469),
    rail = Color(0xff10343d),
    line = Color(0xffd7e2e3),
    tint = Color(0xffd9f4ec),
    canvasColor = Color(0xfff2f6f6);
const titleStyle = TextStyle(
  color: ink,
  fontWeight: FontWeight.w700,
  fontSize: 24,
  letterSpacing: -.8,
);
const fieldBorder = OutlineInputBorder(
  borderRadius: BorderRadius.all(Radius.circular(9)),
  borderSide: BorderSide(color: Color(0xffb9cccf)),
);
const buttonShape = RoundedRectangleBorder(
  borderRadius: BorderRadius.all(Radius.circular(10)),
);
const buttonText = TextStyle(fontWeight: FontWeight.w600, fontSize: 15);

ThemeData deskTheme() => ThemeData(
  fontFamily: 'Inter',
  colorScheme: ColorScheme.fromSeed(seedColor: actionColor).copyWith(
    primary: actionColor,
    onPrimary: Colors.white,
    surface: Colors.white,
    onSurface: ink,
    onSurfaceVariant: muted,
    error: const Color(0xffb42335),
  ),
  visualDensity: VisualDensity.standard,
  scaffoldBackgroundColor: canvasColor,
  appBarTheme: const AppBarTheme(
    backgroundColor: rail,
    foregroundColor: Colors.white,
    titleTextStyle: TextStyle(
      color: Colors.white,
      fontFamily: 'Inter',
      fontSize: 19,
      fontWeight: FontWeight.w700,
      letterSpacing: -.6,
    ),
    elevation: 0,
    scrolledUnderElevation: 0,
  ),
  inputDecorationTheme: const InputDecorationThemeData(
    filled: true,
    fillColor: Color(0xfff7fafa),
    contentPadding: EdgeInsets.symmetric(horizontal: 14, vertical: 15),
    enabledBorder: fieldBorder,
    border: fieldBorder,
    focusedBorder: OutlineInputBorder(
      borderSide: BorderSide(color: actionColor, width: 2),
      borderRadius: BorderRadius.all(Radius.circular(9)),
    ),
    labelStyle: TextStyle(color: muted, fontSize: 15),
    prefixIconColor: muted,
  ),
  filledButtonTheme: FilledButtonThemeData(
    style: FilledButton.styleFrom(
      minimumSize: const Size(48, 50),
      shape: buttonShape,
      textStyle: buttonText,
    ),
  ),
  outlinedButtonTheme: OutlinedButtonThemeData(
    style: OutlinedButton.styleFrom(
      minimumSize: const Size(48, 48),
      shape: buttonShape,
      textStyle: buttonText,
      side: const BorderSide(color: line),
    ),
  ),
  textButtonTheme: TextButtonThemeData(
    style: TextButton.styleFrom(
      minimumSize: const Size(48, 48),
      shape: buttonShape,
      textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
    ),
  ),
  iconButtonTheme: IconButtonThemeData(
    style: IconButton.styleFrom(minimumSize: const Size(48, 48)),
  ),
);

class Brand extends StatelessWidget {
  const Brand({super.key});
  @override
  Widget build(BuildContext context) => Row(
    children: [
      SvgPicture.asset('assets/repair.svg', width: 32, height: 32),
      const SizedBox(width: 8),
      const Flexible(
        child: FittedBox(fit: BoxFit.scaleDown, child: Text('RepairDesk')),
      ),
    ],
  );
}

class DeskPanel extends StatelessWidget {
  final List<Widget> children;
  final String? title;
  final IconData? icon;
  final Widget? trailing;
  const DeskPanel({
    super.key,
    this.title,
    this.icon,
    this.trailing,
    required this.children,
  });
  @override
  Widget build(BuildContext context) => Container(
    decoration: BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(14),
      border: Border.all(color: line),
      boxShadow: const [
        BoxShadow(
          color: Color(0x0910343d),
          blurRadius: 12,
          offset: Offset(0, 4),
        ),
      ],
    ),
    padding: const EdgeInsets.all(16),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (title != null) ...[
          Row(
            children: [
              Icon(icon, color: actionColor, size: 21),
              const SizedBox(width: 9),
              Expanded(
                child: Text(
                  title!,
                  style: const TextStyle(
                    fontSize: 17,
                    fontWeight: FontWeight.w700,
                    letterSpacing: -.45,
                  ),
                ),
              ),
              ?trailing,
            ],
          ),
          const Divider(height: 26, color: line),
        ],
        ...children,
      ],
    ),
  );
}

class ActionBar extends StatelessWidget {
  final Widget child;
  const ActionBar({super.key, required this.child});
  @override
  Widget build(BuildContext context) => Material(
    color: Colors.white,
    elevation: 10,
    shadowColor: rail.withAlpha(45),
    child: SafeArea(
      top: false,
      minimum: const EdgeInsets.fromLTRB(16, 12, 16, 12),
      child: Align(
        heightFactor: 1,
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 520),
          child: SizedBox(width: double.infinity, child: child),
        ),
      ),
    ),
  );
}

class Notice extends StatelessWidget {
  final String text;
  final bool success;
  const Notice(this.text, {super.key, this.success = false});
  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: true,
    child: Container(
      decoration: BoxDecoration(
        color: success ? tint : const Color(0xfffff1dd),
        borderRadius: BorderRadius.circular(10),
      ),
      padding: const EdgeInsets.all(12),
      child: Row(
        children: [
          Icon(
            success ? Icons.check_circle_outline : Icons.info_outline,
            color: success ? actionColor : const Color(0xff8a5000),
            size: 21,
          ),
          const SizedBox(width: 9),
          Expanded(
            child: Text(
              text,
              style: const TextStyle(
                color: ink,
                fontWeight: FontWeight.w500,
                height: 1.4,
              ),
            ),
          ),
        ],
      ),
    ),
  );
}
