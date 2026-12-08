## Сборка настольной версии

Для разработчиков нужны [системные зависимости Tauri](https://v2.tauri.app/start/prerequisites/), Node.js и Rust. Из корня репозитория выполните:

```sh
cd desktop
npm install
npm run tauri icon -- icon.png
npm run tauri build
```

Команда собирает пакет для текущей системы. GitHub Actions собирает установщики для Windows x64, Linux x64 и универсальный пакет macOS для Intel и Apple Silicon. Настольная версия использует тот же интерфейс и системный компонент отображения, а PDF, JSON и TXT сохраняет через системное окно. Данные настольной версии хранятся отдельно от браузера. Переносите листы через JSON, а карты через их коды.

## Building the desktop app

Install the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/), Node.js, and Rust. Run the commands above from the repository root to build an installer for your current operating system. GitHub Actions builds Windows x64, Linux x64, and a universal macOS package for Intel and Apple Silicon. The desktop app uses the same interface in a system webview and saves PDF, JSON, and TXT files through the operating system file dialog. Desktop data is stored separately from browser data. Transfer characters through JSON and maps through map codes.

## Arch Linux package

For local Linux and macOS release packaging, run `bash packaging/install-paths.sh <Linux|macOS> <bundle-directory> <output-directory> "$(cat VERSION)"` from the repository root after Tauri builds the bundles. GitHub Actions uses this step to set the Debian and macOS installation locations. The Windows NSIS template reads the default directory from [install-location.nsh](src-tauri/windows/install-location.nsh).

The [PKGBUILD](../packaging/arch/PKGBUILD) compiles the desktop app from the versioned release tag in an Arch Linux environment. On Arch Linux x86_64 with `base-devel` installed, run the following from the repository root as a regular user.

```sh
cd packaging/arch
makepkg --syncdeps
```

The [Arch package workflow](../.github/workflows/arch-release.yml) also installs the resulting package in its build container, checks its shared libraries and launcher, and uploads it to the matching GitHub release.

## Release versions

Run `node scripts/version.mjs 1.0.2`, then `node frontend/build.mjs`, from the repository root to advance the shared version. The desktop metadata, Arch package version, and HTML version follow `VERSION`. Android signing and build instructions are in [android/README.md](../android/README.md).

## Windows publisher and Authenticode

Windows installer metadata uses **LogovoChertil by Adrian_Demoner**. To show that name as a verified publisher, sign with a trusted code-signing certificate whose verified subject displays that name.

On Windows, make the certificate and its private key available in the current user's Personal certificate store. Install the project's Tauri prerequisites and generate the icons as above. Then, from the repository root in PowerShell 7, run:

```powershell
./desktop/build-signed-windows.ps1 -Thumbprint 'YOUR_CERTIFICATE_THUMBPRINT' -TimestampUrl 'YOUR_ISSUER_TIMESTAMP_URL'
```

The script verifies the signer and timestamp on both the application and the installer before printing the installer path. Signing establishes the publisher identity. SmartScreen can still warn while the file or publisher gains reputation.

## SignPath Foundation release signing

1. The repository owner submits the [SignPath Foundation application](https://signpath.org/apply) and confirms the required authentication and approval settings.
2. In the approved SignPath project, connect GitHub.com and this repository. Add the artifact configuration [windows-nsis-v1.xml](signpath/windows-nsis-v1.xml) under slug `windows-nsis-v1`. The configuration declares the required `version` parameter. Select a signing policy that requires manual approval.
3. Set GitHub Actions repository variables `SIGNPATH_ORGANIZATION_ID`, `SIGNPATH_PROJECT_SLUG`, and `SIGNPATH_POLICY_SLUG`. Store the submitter token in the GitHub Actions secret `SIGNPATH_API_TOKEN`.
4. The Windows release job builds the NSIS installer, submits the GitHub-hosted artifact, and waits for approval. It publishes only the returned `setup.exe` after verification.

Application details: **Flight Ledger**, MIT license. [Public source repository](https://github.com/AdrianDem/Mothership_PC-Generated-List) · [Existing Windows release](https://github.com/AdrianDem/Mothership_PC-Generated-List/releases/tag/app-v1.0.1) · [Code signing policy](../CODE_SIGNING.md).

This workflow signs the outer Windows installer. The certificate flow for signing the installer payload can be extended separately when required by the signing provider.
