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

The [PKGBUILD](../packaging/arch/PKGBUILD) compiles the desktop app from the versioned release tag in an Arch Linux environment. On Arch Linux x86_64 with `base-devel` installed, run the following from the repository root as a regular user.

```sh
cd packaging/arch
makepkg --syncdeps
```

The [Arch package workflow](../.github/workflows/arch-release.yml) also installs the resulting package in its build container, checks its shared libraries and launcher, and uploads it to the matching GitHub release.

## Release versions

Run `node scripts/version.mjs 1.0.2`, then `node frontend/build.mjs`, from the repository root to advance the shared version. The desktop metadata, Arch package version, and HTML version follow `VERSION`. Android signing and build instructions are in [android/README.md](../android/README.md).

