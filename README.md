<div align="center">
  <img src="docs/assets/sigil.svg" width="92" alt="Chronica">
  <h1>Chronica</h1>
  <p><strong>Тихая мастерская для больших историй.</strong></p>
  <p>Миры, герои, древо рода, карта и летопись — в одном локальном приложении для Windows.</p>

  [![Release](https://img.shields.io/badge/release-v2.14.0-d3ac68?style=flat-square)](https://github.com/IvanSemenovVetarion/Chronica/releases)
  [![Windows](https://img.shields.io/badge/Windows-10%20%2F%2011-1f6feb?style=flat-square)](#требования)
  [![Android](https://img.shields.io/badge/Android-7.0%2B-3ddc84?style=flat-square)](ANDROID.md)
  [![License](https://img.shields.io/badge/license-MIT-7f8f6b?style=flat-square)](LICENSE)
  [![GitHub Pages](https://img.shields.io/badge/site-GitHub%20Pages-8a6b34?style=flat-square)](https://ivansemenovvetarion.github.io/Chronica/)
</div>

![Chronica — галерея героев](docs/assets/chronica-light-characters.jpg)

## О проекте

Chronica — программа для тех, кто придумывает миры и пишет по ним. Герои,
родословные, карта, лор, календарь и заметки лежат в одной папке на вашем
компьютере: без аккаунта и без сервера. Если нужно носить работу между
машинами, папку можно положить в Яндекс Диск, Google Drive, OneDrive или
в сетевую папку.

Готовое можно выгрузить в Word, Excel, JSON или ZIP-архив вместе с картинками
и музыкой. С версии 2.4 в программе есть ещё и локальный стол для D&D-партии —
он выключен по умолчанию и включается в настройках.

- **Сайт проекта:** <https://ivansemenovvetarion.github.io/Chronica/>
- **Руководство:** [`README.txt`](README.txt)
- **Исходники:** <https://github.com/IvanSemenovVetarion/Chronica>

## Скачать

| Файл | Для чего |
|---|---|
| [**ChronicaSetup.exe**](https://github.com/IvanSemenovVetarion/Chronica/releases/latest/download/ChronicaSetup.exe) | Установщик для Windows 10/11 x64. Ярлыки и запись в «Приложениях». |
| [**Chronica-portable.zip**](https://github.com/IvanSemenovVetarion/Chronica/releases/latest/download/Chronica-portable.zip) | Портативная версия. Распакуйте и запустите `Chronica.exe`. |
| [**Chronica-Android-2.13.0.apk**](https://github.com/IvanSemenovVetarion/Chronica/releases/download/v2.13.0/Chronica-Android-2.13.0.apk) | Android 7.0+. Телефон и планшет. |
| [Все релизы](https://github.com/IvanSemenovVetarion/Chronica/releases) | История версий. |

После установки программа проверяет обновления на GitHub. Если репозиторий
другой, адрес меняется в **Настройках → Обновления**.

### Требования

- Windows 10 или 11, x64;
- .NET Framework 4.8 — в Windows 10/11 он уже есть;
- Microsoft Edge WebView2 Runtime — обычно установлен.

Если окно пустое, поставьте
[WebView2 Runtime](https://go.microsoft.com/fwlink/p/?LinkId=2124703).

## Что внутри

### Мир

Регионы и вложенные локации, фракции с лидерами и участниками, расы с чертами
и представителями. У каждого мира есть обложка, девиз и текущий год.

### Герои

Карточка героя хранит историю, характер, внешность, цитату, рост, вес, цвет
глаз и волос, веру, языки, страхи и цели. К ней прикладываются большой
портрет, галерея до 24 изображений и до 12 аудиофайлов — голос или музыка
персонажа. Если стандартных полей мало, добавляйте свои: запах, цветок,
талисман, любимый напиток.

### Связи

Генеалогическое древо с ручной раскладкой, несколько древ в одном мире,
двусторонние отношения между героями: дружба, вражда, союз, наставничество,
долги. На странице связей всё это видно как граф, а в карточке — списком.

### Карта

Метки, подписи, маршруты, реки и фоны. Можно рисовать поверх своей карты-
изображения.

### Текст

Заметки и статьи лора пишутся в редакторе: заголовки, списки, цитаты,
полужирный и курсив, кегль, межстрочный интервал, отступы, выравнивание,
разделители, картинки и таблицы прямо в тексте. Счётчик слов и знаков
показывает объём. Через `@` вставляется упоминание героя, места или события —
в тексте оно становится ссылкой, а карточка показывает, кто её упоминает.

![Редактор заметки в Chronica](docs/assets/chronica-light-editor.jpg)

### Календарь

Своё летоисчисление: месяцы любой длины, эры, луны с фазами, сезоны с датами
начала и конца, повторяющиеся праздники. Даты в карточках и хронологии
считаются по этому календарю.

### Вид

30 палитр — 24 тёмных и 6 светлых. Девять узоров фона, включая «Без узора»:
орнаменты следуют цвету палитры, поэтому работают и в тёмной, и в светлой теме.
Панели и карточки стеклянные, с размытием фона; на слабом ПК включается
лёгкий режим без размытия и анимаций. Масштаб интерфейса 70–160%, свои
шрифты, свой фон окна и иконки разделов. Интерфейс переведён на русский
и английский.

### Данные

Хранение в папке `ChronicaData`, автоматические резервные копии, экспорт
в Word, Excel и JSON, ZIP-архив со всеми изображениями, аудио и шрифтами.
Совместная работа через общую папку. Импорт старых чатов с описанием мира.

## Скриншоты

| Герои | Лор |
|---|---|
| ![](docs/assets/chronica-light-characters.jpg) | ![](docs/assets/chronica-light-lore.jpg) |
| **Карта мира** | **Календарь** |
| ![](docs/assets/chronica-light-relations.jpg) | ![](docs/assets/chronica-light-calendar.jpg) |
| **Древо рода** | **Карточка героя** |
| ![](docs/assets/chronica-light-tree.jpg) | ![](docs/assets/chronica-light-character.jpg) |

## D&D-стол (по желанию)

С версии 2.4 Chronica умеет быть столом для партии. Инструменты спрятаны,
пока их не включат в настройках — тем, кому нужен только мир, они не мешают.

- **Мастер и игроки.** Мастер видит монстров, бестиарий и карту стола.
  Игроки — своих персонажей, союзников, монеты, предметы и заклинания.
- **Лист героя.** Характеристики, спасброски, навыки, КД, хиты, кости хитов,
  снаряжение, заклинания, умения, заметки, портрет.
- **Стол.** Карта поля боя, чат с бросками, быстрые d4–d100, преимущество
  и помеха, история бросков.
- **Справочник SRD 5.2.1.** 319 заклинаний, 318 монстров, 12 классов,
  9 народов, 13 предысторий, 27 черт и книга правил — на русском.
- **Передача персонажа.** Герой уходит в Discord компактным кодом, остальные
  импортируют его одной кнопкой.

Стол пока локальный: данные хранятся в летописи, персонажи передаются кодом.

<p align="center">
  <img src="docs/assets/chronica-light-srd.jpg" alt="Chronica: игровой стол с картой и чатом" width="49%">
  <img src="docs/assets/chronica-light-notes.jpg" alt="Chronica: светлая тема игрового стола" width="49%">
</p>

<p align="center">
  <img src="docs/assets/chronica-light-srd.jpg" alt="Chronica: справочник заклинаний SRD" width="49%">
  <img src="docs/assets/chronica-light-overview.jpg" alt="Chronica: книга правил SRD" width="49%">
</p>

## Быстрый старт

### Windows

1. Скачайте `ChronicaSetup.exe` из раздела Releases и запустите.
2. Выберите папку установки.
3. При первом запуске выберите язык, жанр и оформление.
4. Заведите мир и первого героя.

Права администратора не нужны. Ярлыки появятся в «Пуске» и на рабочем столе.

Портативная версия распаковывается в любую папку и запускается двойным
щелчком по `Chronica.exe`. Рядом появятся `WebView2Loader.dll` и две
WebView2-сборки — они уже в архиве.

### Android

Поставьте `Chronica-Android-2.13.0.apk` на Android 7.0 и новее. На телефоне
меню выдвижное, карточки и формы в одну колонку; на планшете остаётся
двухколоночная вёрстка. Данные хранятся внутри приложения.

Перенос между Windows и Android:

- **Windows → Android:** экспорт JSON или ZIP в настройках Windows, затем
  в Android — **Настройки → Данные → Восстановить**.
- **Android → Windows:** то же в обратную сторону.
- ZIP переносит картинки, аудио и шрифты; JSON — только текст и ссылки.

Подробнее: [`ANDROID.md`](ANDROID.md).

## Где хранятся данные

```
<папка установки>\ChronicaData
```

В портативной версии — рядом с `Chronica.exe`. Если папка недоступна для
записи, программа уходит в `%LocalAppData%\Chronica`.

Внутри:

- `chronica.json` — миры, герои и летопись;
- `chronica.json.bak` — последняя рабочая копия;
- `images\` — портреты и иллюстрации;
- `audio\` — голос и музыка;
- `fonts\` — свои шрифты;
- `backups\` — ZIP-копии;
- `chronica.log` — журнал;
- `settings.json` — тема, язык, синхронизация, ключ DeepSeek.

> Чтобы перенести всё, скопируйте папку `ChronicaData` целиком.

## Сборка из исходников

Нужны Windows 10/11 x64 и .NET Framework 4.8. Компилятор `csc.exe` уже в
Windows, WebView2-библиотеки лежат в `vendor/`.

```bat
build.cmd
```

На выходе:

- `dist\Chronica\Chronica.exe` — приложение;
- `dist\ChronicaSetup.exe` — установщик;
- `dist\Chronica-portable.zip` — портативная версия.

Android собирается в соседней папке:

```bat
cd ..\Chronica-Android
build-android.cmd
```

Результат: `Chronica-Android\dist\Chronica-Android-2.13.0.apk`.

`build/`, `dist/`, `backups/` и папки с данными исключены из Git. Для
Windows-сборки не нужны ни Node.js, ни Visual Studio. Для Android нужны
JDK 17 и Android SDK 35 — подробности в [`ANDROID.md`](ANDROID.md).

## Структура проекта

```
src/            C#: запуск, окно, мост JavaScript ↔ C#, экспорт, обновления
installer/      установщик и деинсталлятор
ui/             интерфейс: HTML, CSS, JavaScript, шрифты, изображения
vendor/         WebView2 SDK
docs/           страница проекта для GitHub Pages
licenses/       лицензии сторонних компонентов
build.cmd       сборка приложения и установщика
README.txt      руководство пользователя
ANDROID.md      Android-версия и обмен данными
```

## Лицензия

Код и материалы Chronica распространяются по лицензии
[**MIT**](LICENSE): изучать, менять и распространять можно, если сохраняется
уведомление об авторстве. Программа идёт «как есть», без гарантий.

Шрифты, WebView2, товарные знаки и логотип под MIT не попадают:

- [Сторонние компоненты и уведомления](THIRD_PARTY_NOTICES.md);
- [Лицензия шрифтов OFL 1.1](licenses/OFL-1.1.txt);
- [Условия WebView2 SDK](licenses/webview2/LICENSE.txt);
- [Название и логотип Chronica](TRADEMARKS.md).

## Автор

**Vetarion** · [GitHub](https://github.com/IvanSemenovVetarion)

Сделано с любовью для [@Titzero](https://vk.ru/titzero).

---

## English overview

**Chronica** is a local-first worldbuilding app for Windows. It keeps worlds,
characters, family trees, maps, lore, calendars and notes in a plain
`ChronicaData` folder — no account, no server, no subscription. Export goes to
Word, Excel, JSON or a ZIP with all media. An optional local D&D table with the
SRD 5.2.1 compendium lives behind a setting.

- Windows 10/11 x64, .NET Framework 4.8, WebView2 Runtime.
- Android 7.0+ build in the same release.
- Installer and portable ZIP: [Releases](https://github.com/IvanSemenovVetarion/Chronica/releases).
- MIT license for the code; notices for fonts, WebView2 and the name are in
  [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
