# Flight Ledger для Mothership 1e

Flight Ledger — неофициальное приложение с открытым исходным кодом для настольной ролевой игры Mothership 1e. Оно работает локально в браузере без установки, аккаунта, подписки или подключения к интернету. Интерфейс доступен на русском и английском языках.

## Настольное приложение

Установщики публикуются в [GitHub Releases](https://github.com/AdrianDem/Mothership_PC-Generated-List/releases). Установщик Windows x64 каждый раз предлагает папку `C:\LogovoChertil\Flight Ledger`. Папку можно изменить перед установкой. Пакеты Debian и Arch Linux устанавливают приложение в `/opt/LogovoChertil/Flight Ledger`, а универсальный пакет `.pkg` для macOS с Intel и Apple Silicon — в `/Applications/LogovoChertil/Flight Ledger.app`. Linux AppImage можно запускать из выбранной папки. Для запуска приложения аккаунт не требуется.

Данные настольного приложения хранятся отдельно от браузера. Переносите старые листы через JSON, а карты — через код. Инструкции для сборки из исходников есть в [desktop/README.md](desktop/README.md).

В версии 1.0.7.14 откройте **Настройки → Проверить обновления**. Выберите стабильную или тестовую сборку. В приложении скачайте установщик, дождитесь проверки и нажмите «Установить». В браузерной версии можно скачать HTML. Для проверки нужен интернет. В версии 1.0.4 и первоначальной сборке 1.0.5 эта кнопка находится в «Базе знаний».

Там же можно выбрать тёмную, светлую или системную тему. В настольном приложении можно указать папку для автосохранения копий листов. Каждый персонаж получает отдельный JSON-файл, который можно импортировать обратно в Flight Ledger. Рабочие данные хранятся на устройстве.

### Arch Linux x86_64

Скачайте `flight-ledger-1.0.7.14-1-x86_64.pkg.tar.zst` со [страницы релиза](https://github.com/AdrianDem/Mothership_PC-Generated-List/releases/tag/app-v1.0.7.14) и установите его через pacman.

```sh
sudo pacman -U ./flight-ledger-1.0.7.14-1-x86_64.pkg.tar.zst
```

После установки откройте Flight Ledger из меню приложений или выполните `flight-ledger`.

### Android

Скачайте `flight-ledger-1.0.7.14-android.apk` из релиза 1.0.7.14. Приложение поддерживает Android 8.0 и новее и использует системный Android WebView. «База знаний» находится в главном меню и доступна офлайн на русском и английском.

## Запуск в браузере

1. [Скачайте Flight Ledger.html](https://github.com/AdrianDem/Mothership_PC-Generated-List/releases/download/app-v1.0.7.14/Flight-Ledger.html) через кнопку загрузки или сохраните файл по ссылке.
2. Откройте скачанный HTML-файл в современном браузере.
3. Выберите **RU / EN** и откройте нужный раздел.

## Исходный код

[Скачать ZIP с исходниками](https://github.com/AdrianDem/Mothership_PC-Generated-List/releases/download/app-v1.0.7.14/flight-ledger-1.0.7.14-source.zip). Код интерфейса находится в [frontend/](frontend), настольная оболочка и настройки сборки Windows, Linux и macOS — в [desktop/](desktop), проект Android — в [android/](android), рецепт Arch Linux — в [PKGBUILD](packaging/arch/PKGBUILD).

Команда `node frontend/build.mjs` собирает автономный `Flight Ledger.html` из исходных файлов. Готовый HTML тоже содержит весь код браузерной версии.

## Экипаж и броски

Загружайте PDF в разделе **Плейсеты** и выбирайте **Набор шаблонов** на вкладке **Дом**. Классические записи доступны в каждом наборе. Для «Пока бегут Быки» V6 доступны импорт кланменов в бестиарий и семь бросков по правилам плейсета. В листе откройте «Навыки» для выбора класса и действующих эффектов. Условия разового действия выбирайте при броске. В разделе «Свои навыки» задайте бонус к проверке или отдельный порог d100.

Приложение открывается на вкладке **Дом**, где можно выбрать **Игрок** или **Гейм-мастер**. Панель гейм-мастера даёт восемь авторских таблиц, броски по своим диапазонам и генераторы сцен, двенадцати типов локаций и персонажей для отыгрыша. В «Картах» доступны питомцы с характеристиками из [русскоязычной вики](https://www.mothershiprpg.ru/rules/equipment.html). История сохраняется локально. Инструкция находится в **База знаний → Панель гейм-мастера**. В **Настройки → Оформление → Настроить оформление** можно загрузить фон, взять цвета пипеткой или подобрать палитру по картинке.

- **Персонажи.** Пошаговое и ручное создание, случайный персонаж в один клик, собственные портреты и отсутствие программного лимита на число листов.
- **Имена.** Нажмите **Сгенерировать имя** рядом с полем имени при пошаговом или ручном создании. Вариант можно заменить новым или отредактировать.
- **Броски.** Шесть разделов — характеристики, спасброски, урон, ранения, паника и прочие. В «Прочих» доступны испытание отдыха и закрытое испытание смерти с отдельным открытием результата. Произвольные формулы доступны в разделе «Кости».
- **Урон и ранения.** Доступны броски для оружия из инвентаря, свои формулы и пять типов ранений. Итог броска ранения показывает эффект с учётом выпавшей тяжести.
- **Лист.** На листе нажмите **Скачать PDF**, чтобы получить PDF с портретом, показателями, навыками, инвентарём и заметками на выбранном языке. JSON предназначен для резервных копий и переноса редактируемых персонажей.

## Карты локаций

В разделе **Карты** можно нарисовать локацию на сетке, загрузить свой план и разместить жетоны. Кнопка **Код карты** создаёт переносимый снимок. Игроки могут открыть его через **Загрузить карту по коду** на другом устройстве. После изменений карты создайте новый код.

Персонажи и карты хранятся в данных браузера. Для переноса используйте экспорт JSON для персонажей и код для карт.

## Подпись Windows

[Code signing policy](CODE_SIGNING.md) описывает подготовленную интеграцию с SignPath Foundation и хранение данных.

## Лицензия и источники

Исходный код распространяется по [лицензии MIT](LICENSE). Встроенный шрифт DejaVu Sans распространяется отдельно по [своей лицензии](FONT-LICENSE.txt).

Проект независим от Tuesday Knight Games. Терминология и механика сверены с [материалами Mothership 1e](https://www.tuesdayknightgames.com/pages/mothership-resources-downloads), [Player’s Survival Guide](https://www.tuesdayknightgames.com/products/mothership-players-survival-guide) и [русскоязычной вики](https://www.mothershiprpg.ru/).

---

# Flight Ledger for Mothership 1e

Flight Ledger is an unofficial, open-source companion app for the Mothership 1e tabletop roleplaying game. It runs locally in your browser without installation, an account, a subscription, or an internet connection. The interface is available in Russian and English.

## Desktop app

Installers are published on [GitHub Releases](https://github.com/AdrianDem/Mothership_PC-Generated-List/releases). The Windows x64 installer always suggests `C:\LogovoChertil\Flight Ledger`, and you can change the folder before installing. Debian and Arch Linux packages install to `/opt/LogovoChertil/Flight Ledger`. The universal macOS `.pkg` for Intel and Apple Silicon installs to `/Applications/LogovoChertil/Flight Ledger.app`. Run the Linux AppImage from any folder you choose. You can run the app without an account.

The desktop app and browser edition have separate local storage. Transfer existing characters through JSON and maps through map codes. See [desktop/README.md](desktop/README.md) to build from source.

In version 1.0.7.14, open **Settings → Check for updates**. Choose a stable or test build. In the app, download and verify the installer, then select Install. The browser edition downloads the HTML file. Checking requires an internet connection. In 1.0.4 and the original 1.0.5 build, the button is in the Knowledge Base.

Settings also offers dark, light, and system themes. On desktop, choose a folder for automatic copies of your sheets. Each character has a separate JSON file that can be imported back into Flight Ledger. Working data stays on your device.

### Arch Linux x86_64

Download `flight-ledger-1.0.7.14-1-x86_64.pkg.tar.zst` from the [release page](https://github.com/AdrianDem/Mothership_PC-Generated-List/releases/tag/app-v1.0.7.14) and install it with pacman.

```sh
sudo pacman -U ./flight-ledger-1.0.7.14-1-x86_64.pkg.tar.zst
```

Open Flight Ledger from the application menu or run `flight-ledger`.

### Android

Download `flight-ledger-1.0.7.14-android.apk` from release 1.0.7.14. The app supports Android 8.0 and up and uses the system Android WebView. The main menu includes an offline Knowledge base in Russian and English.

## Browser edition

1. [Download Flight Ledger.html](https://github.com/AdrianDem/Mothership_PC-Generated-List/releases/download/app-v1.0.7.14/Flight-Ledger.html) or save the linked file.
2. Open the downloaded HTML file in a modern browser.
3. Use **RU / EN** to choose your language, then open the section you need.

## Source code

[Download the source ZIP](https://github.com/AdrianDem/Mothership_PC-Generated-List/releases/download/app-v1.0.7.14/flight-ledger-1.0.7.14-source.zip). The interface is in [frontend/](frontend), the desktop wrapper and the Windows, Linux, and macOS build files are in [desktop/](desktop), the Android project is in [android/](android), and the Arch Linux recipe is in [PKGBUILD](packaging/arch/PKGBUILD).

Run `node frontend/build.mjs` to assemble the standalone `Flight Ledger.html` from its source files. The generated HTML also contains all of the browser edition's code.

## Crew and dice

Import PDFs in **Playsets**, then choose the **Template set** in **Home**. Classic records are available in every set. While the Bulls Run V6 includes bestiary import for clansmen and seven playset rolls. Choose your class and ongoing effects under Skills. Select situational effects when rolling. Under Custom skills, set a check bonus or a standalone d100 target.

The app opens on **Home**, where you can choose **Player** or **Game Master**. The Game Master panel has eight original tables, custom roll ranges, and generators for scenes, twelve location types, and characters to roleplay. Maps offers pets with stats from the [Russian-language wiki](https://www.mothershiprpg.ru/rules/equipment.html). History is stored locally. See **Knowledge Base → Game Master panel** for help. In **Settings → Appearance → Customize appearance**, you can load a background, pick colors from it, or match the palette to the image.

- **Characters.** Create them step by step, enter their details manually, or generate one in a single click. You can upload custom portraits and create as many character sheets as you need.
- **Names.** Click **Generate name** beside the name field during guided or manual character creation. You can generate another name or edit the suggestion.
- **Dice rolls.** Choose from six categories: stat checks, saves, damage, wounds, panic, and other rolls. **Other rolls** includes a Rest Save and a hidden Death Save that you reveal separately. You can also enter custom dice expressions in **Dice**.
- **Damage and wounds.** Roll damage for weapons in your inventory or enter your own formula. Choose from five wound types and see the effect for the severity you rolled.
- **Character sheets.** Click **Download PDF** on a character sheet to save the portrait, stats, skills, inventory, and notes in your selected language. Use JSON export to back up or transfer editable characters.

## Location maps

In **Maps**, you can draw a location on a grid, upload a floor plan, and place tokens. **Map code** creates a snapshot you can share. Players can use **Load map from code** to open it on another device. Generate a new code after making changes to the map.

Characters and maps are stored in your browser. To move them between devices, export characters as JSON and share maps by code.

## Windows code signing

See the [Code signing policy](CODE_SIGNING.md) for the planned SignPath Foundation signing process and privacy information.

## License and sources

The source code is released under the [MIT License](LICENSE). The embedded DejaVu Sans font is distributed under [its own license](FONT-LICENSE.txt).

The project is independent of Tuesday Knight Games. Terminology and mechanics were checked against the [Mothership 1e resources](https://www.tuesdayknightgames.com/pages/mothership-resources-downloads), the [Player’s Survival Guide](https://www.tuesdayknightgames.com/products/mothership-players-survival-guide), and the [Russian-language wiki](https://www.mothershiprpg.ru/).

