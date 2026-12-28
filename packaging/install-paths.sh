#!/usr/bin/env bash
set -euo pipefail

platform="$1"
bundle_dir="$2"
release_dir="$3"
version="$4"
mkdir -p "$release_dir"

case "$platform" in
  Linux)
    work_dir="$(mktemp -d)"
    trap 'rm -rf -- "$work_dir"' EXIT
    files=("$bundle_dir"/deb/*.deb)
    [[ ${#files[@]} -eq 1 && -f "${files[0]}" ]]
    dpkg-deb --raw-extract "${files[0]}" "$work_dir/package"
    (
      cd "$work_dir/package"
      sed -i "s/^Version: .*/Version: $version/" DEBIAN/control
      destination="opt/LogovoChertil/Flight Ledger/flight-ledger"
      test -x usr/bin/flight-ledger
      mkdir -p "$(dirname "$destination")"
      mv usr/bin/flight-ledger "$destination"
      ln -s "../../$destination" usr/bin/flight-ledger
      if [[ -f DEBIAN/md5sums ]]; then
        find . -path ./DEBIAN -prune -o -type f -print0 |
          sort -z | xargs -0 md5sum | sed 's|  \./|  |' > DEBIAN/md5sums
      fi
      test -x usr/bin/flight-ledger
      test "$(readlink usr/bin/flight-ledger)" = "../../$destination"
    )
    dpkg-deb --root-owner-group --build "$work_dir/package" "$release_dir/Flight.Ledger_${version}_amd64.deb"
    cp "$bundle_dir"/appimage/*.AppImage "$release_dir/Flight.Ledger_${version}_amd64.AppImage"
    ;;
  macOS)
    app="$bundle_dir/macos/Flight Ledger.app"
    destination="/Applications/LogovoChertil"
    package="$release_dir/Flight.Ledger_${version}_universal.pkg"
    test -d "$app"
    pkgbuild --component "$app" --identifier com.adriandem.flightledger.installer \
      --version "$version" --install-location "$destination" "$package"
    work_dir="$(mktemp -d)"
    trap 'rm -rf -- "$work_dir"' EXIT
    pkgutil --expand "$package" "$work_dir/expanded"
    grep -Fq "install-location=\"$destination\"" "$work_dir/expanded/PackageInfo"
    pkgutil --payload-files "$package" > "$work_dir/payload.txt"
    grep -Fq "Flight Ledger.app/Contents/MacOS/" "$work_dir/payload.txt"
    ;;
  *)
    printf 'Unsupported installer platform: %s\n' "$platform" >&2
    exit 2
    ;;
esac
