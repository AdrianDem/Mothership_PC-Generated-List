"""Build the Android APK using the JDK, Node.js, and Android SDK tools."""
import argparse
import os
from pathlib import Path
import re
import subprocess
import tempfile
import zipfile

ANDROID = Path(__file__).resolve().parent
ROOT = ANDROID.parent


def run(*args, cwd=ROOT):
    subprocess.run([str(arg) for arg in args], cwd=cwd, check=True)


def with_exe(path):
    return path.with_suffix(".exe") if os.name == "nt" else path


def sdk_path():
    for variable in ("ANDROID_SDK_ROOT", "ANDROID_HOME"):
        if os.environ.get(variable):
            return Path(os.environ[variable])
    if os.name == "nt" and os.environ.get("LOCALAPPDATA"):
        return Path(os.environ["LOCALAPPDATA"]) / "Android" / "Sdk"
    raise SystemExit("Set ANDROID_SDK_ROOT to your Android SDK directory.")


def add_tree(archive, directory):
    for path in sorted(directory.rglob("*")):
        if path.is_file():
            archive.write(path, path.relative_to(directory).as_posix())


def build(args):
    version = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
    if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+(?:\.[1-9][0-9]*)?", version):
        raise SystemExit("Invalid VERSION.")
    major, minor, patch = (int(value) for value in version.split(".")[:3])
    minimum_code = major * 1_000_000 + minor * 1_000 + patch
    code = int((ANDROID / "VERSION_CODE").read_text(encoding="utf-8").strip())
    frontend_check = ["--check"]
    if args.beta:
        if version.count(".") != 2 or not re.fullmatch(re.escape(version) + r"\.[1-9][0-9]*", args.beta):
            raise SystemExit("--beta must be VERSION followed by a positive build number.")
        version = args.beta
        code -= 1  # Reserve VERSION_CODE for the public APK, which must replace the beta.
        frontend_check.extend(["--beta", version])
    if minor > 999 or patch > 999 or not max(1, minimum_code) <= code <= 2_100_000_000:
        raise SystemExit("Version components exceed the Android versionCode limits.")

    sdk = sdk_path()
    api = sdk / "platforms" / "android-35" / "android.jar"
    tools = sdk / "build-tools" / args.build_tools
    aapt2 = with_exe(tools / "aapt2")
    zipalign = with_exe(tools / "zipalign")
    d8 = tools / "lib" / "d8.jar"
    signer = tools / "lib" / "apksigner.jar"
    for required in (api, aapt2, zipalign, d8, signer):
        if not required.is_file():
            raise SystemExit(f"Missing SDK tool: {required}")
    if not args.keystore.is_file() or not os.environ.get("FLIGHT_LEDGER_KEYSTORE_PASSWORD"):
        raise SystemExit("A private signing keystore and FLIGHT_LEDGER_KEYSTORE_PASSWORD are required.")

    result = ANDROID / "build" / f"flight-ledger-{version}-android.apk"
    result.parent.mkdir(parents=True, exist_ok=True)
    run("node", ROOT / "frontend" / "build.mjs", *frontend_check)
    run("node", ROOT / "desktop" / "prepare.mjs", "--android")
    with tempfile.TemporaryDirectory(prefix="apk-", dir=result.parent) as temp:
        stage = Path(temp)
        compiled = stage / "resources.zip"
        raw = stage / "unaligned.apk"
        aligned = stage / "unsigned.apk"
        classes = stage / "classes"
        classes.mkdir()
        sources = list((ANDROID / "src").rglob("*.java"))
        run("javac", "--release", "8", "-encoding", "UTF-8",
            "-classpath", api, "-d", classes, *sources)
        jar = stage / "classes.jar"
        with zipfile.ZipFile(jar, "w", zipfile.ZIP_DEFLATED) as archive:
            add_tree(archive, classes)
        dex = stage / "dex"
        dex.mkdir()
        run("java", "-cp", d8, "com.android.tools.r8.D8", "--release", "--min-api", "26",
            "--lib", api, "--output", dex, jar)

        run(aapt2, "compile", "--dir", ANDROID / "res", "-o", compiled)
        run(aapt2, "link", "-I", api, "--manifest", ANDROID / "AndroidManifest.xml",
            "-A", result.parent / "assets", "--min-sdk-version", "26", "--target-sdk-version", "35",
            "--version-name", version, "--version-code", code, "-o", raw, compiled)
        with zipfile.ZipFile(raw, "a", zipfile.ZIP_DEFLATED) as archive:
            add_tree(archive, dex)
        run(zipalign, "-f", "-P", "16", "4", raw, aligned)
        signed = stage / "signed.apk"
        run("java", "-jar", signer, "sign", "--ks", args.keystore.resolve(), "--ks-key-alias", args.alias,
            "--ks-pass", "env:FLIGHT_LEDGER_KEYSTORE_PASSWORD", "--out", signed, aligned)
        run("java", "-jar", signer, "verify", "--verbose", "--print-certs", signed)
        run(zipalign, "-c", "-P", "16", "4", signed)
        os.replace(signed, result)
    print(result)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--keystore", type=Path, required=True)
    parser.add_argument("--alias", default="flight-ledger")
    parser.add_argument("--build-tools", default="36.0.0")
    parser.add_argument("--beta")
    build(parser.parse_args())
