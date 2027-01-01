"""Builds the app's web folder and adjusts the generated Android project."""
import pathlib, re, shutil, subprocess, sys, os

here = pathlib.Path(__file__).resolve().parent
root = here.parent

def web():
    www = here / "www"
    www.mkdir(exist_ok=True)
    for name in ("icon-192.png", "icon-512.png"):
        shutil.copy(root / name, www / name)
    html = (root / "index.html").read_text(encoding="utf-8")
    head, sep, tail = html.rpartition("</body>")
    assert sep, "index.html has no </body>"
    (www / "index.html").write_text(head + '<script src="native.js"></script>\n' + sep + tail, encoding="utf-8")
    shutil.copy(here / "native.js", www / "native.js")

def android():
    app = here / "android" / "app"
    manifest = app / "src/main/AndroidManifest.xml"
    text = manifest.read_text()
    perms = ('    <uses-permission android:name="android.permission.USE_EXACT_ALARM" />\n'
             '    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" android:maxSdkVersion="32" />\n')
    manifest.write_text(text.replace("</manifest>", perms + "</manifest>"))

    gradle = app / "build.gradle"
    number = os.environ.get("BUILD_NUMBER", "1")
    text = gradle.read_text()
    text, count = re.subn(r"versionCode \d+", f"versionCode {number}", text)
    assert count == 1, "versionCode not found"
    gradle.write_text(text)

    res = app / "src/main/res"
    icon = str(root / "icon-512.png")
    corner = subprocess.check_output(["convert", icon, "-format", "%[pixel:p{0,0}]", "info:"], text=True)
    for density, size in dict(mdpi=48, hdpi=72, xhdpi=96, xxhdpi=144, xxxhdpi=192).items():
        folder = res / f"mipmap-{density}"
        for name in ("ic_launcher.png", "ic_launcher_round.png"):
            subprocess.check_call(["convert", icon, "-resize", f"{size}x{size}", str(folder / name)])
        full = size * 9 // 4
        inner = full * 85 // 100
        subprocess.check_call(["convert", icon, "-resize", f"{inner}x{inner}", "-background", corner,
                               "-gravity", "center", "-extent", f"{full}x{full}", str(folder / "ic_launcher_foreground.png")])
    colors = res / "values/ic_launcher_background.xml"
    colors.write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#1A1614</color>\n</resources>\n')

{"web": web, "android": android}[sys.argv[1]]()
