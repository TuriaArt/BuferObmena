# Стекло — Сайдбар буфера обмена для Windows 11 (Отчёт о проверке и подготовке Windows-сборки `.exe`)

Приложение **«Стекло»** (`Steklo Clipboard`) — боковая панель истории буфера обмена (тексты, фрагменты кода с подсветкой, ссылки, маршруты на карте, скриншоты, фотографии, файлы, цвета) в эстетике **Windows 11 Acrylic / Mica**.

Проект разделён на **два независимых сборочных контура**, которые не конфликтуют друг с другом:
1. **Веб-контур (корень репозитория)** — React 19 + Vite 7 + Tailwind CSS 4 + `vite-plugin-singlefile`. Собирается в **единый автономный файл `dist/index.html`** (~1,32 МБ), открывающийся двойным кликом по `file://` без сервера и без интернета.
2. **Нативный Windows-контур (`desktop/`)** — **Tauri v2** (`Steklo-Clipboard.exe` + установщики NSIS `-Setup.exe` и `.msi`), который упаковывает готовый `dist/index.html` в нативное окно WebView2, добавляет **фоновый мониторинг системного буфера обмена Windows** (текст и изображения/скриншоты) и **глобальные горячие клавиши** поверх любых программ.

---

## 1. Результаты предсборочного аудита

### Что проверено
1. **Типизация TypeScript (`npx tsc --noEmit`, `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`)** — проверены все `.ts` и `.tsx` модули проекта: **0 ошибок**.
2. **Синхронизация `package.json` и `package-lock.json` в корне проекта** — проверено совпадение всех версий пакетов и чистое воспроизведение через `npm ci`:
   - `dependencies`: `react@19.2.6`, `react-dom@19.2.6`, `lucide-react@1.94.0`, `clsx@2.1.1`, `tailwind-merge@3.4.0`.
   - `devDependencies`: `vite@7.3.7`, `typescript@5.9.3`, `tailwindcss@4.1.17`, `@tailwindcss/vite@4.1.17`, `@vitejs/plugin-react@5.1.1`, `vite-plugin-singlefile@2.3.0`, `@types/node@22.19.17`, `@types/react@19.2.7`, `@types/react-dom@19.2.3`.
   - Расхождений между `package.json` и `package-lock.json` нет (`Diffs: []`).
3. **Ассеты в `src/assets/`** — проверено физическое наличие, целостность JPEG-файлов и встраивание в base64 при сборке:
   - `src/assets/wallpaper.jpg` (280 КБ) — используется в `src/App.tsx` и `src/components/DesktopWindows.tsx`.
   - `src/assets/spb-bridge.jpg` (318 КБ) — используется в `src/data/initialData.ts`.
4. **Консистентность путей и регистра имён файлов в импортах** — проверены все 77 инструкций `import` по всему дереву `src/` с учётом регистрозависимости файловой системы (критично для кроссплатформенных сборок): битых ссылок и расхождений регистра букв нет.
5. **Автономность `dist/index.html`** — проверено отсутствие внешних `<script src="...">`, `<link rel="stylesheet" href="...">` и обращений к внешним CDN/шрифтам. Все скрипты, стили и изображения встроены внутрь единственного HTML-файла.
6. **Сухая проверка desktop-контура (`npm --prefix desktop run validate` + `npx --prefix desktop tauri info`)** — пройдено **28 из 28 проверок** (валидность `tauri.conf.json`, совпадение версий и имени бинарника `Steklo-Clipboard` с `Cargo.toml`, наличие capabilities, бинарная проверка 8-bit RGBA `colorType=6` у всех PNG-иконок и 6 слоёв в `icon.ico`).

### Что найдено и исправлено (без изменения визуального дизайна)

| № | Файл и строка | Суть проблемы | Как исправлено |
|---|---|---|---|
| 1 | `src/data/initialData.ts:356` | В заголовке карточки `'Скриншот переписки · Дизайн-командa'` последняя буква в слове `командa` была латинской `a` (`U+0061`) вместо кириллической `а` (`U+0430`), из-за чего русскоязычный поиск по запросу `команда` не находил карточку. | Исправлено на чистую кириллицу: `'Скриншот переписки · Дизайн-команда'`. |
| 2 | `src/types.ts:79`, `src/components/Taskbar.tsx:25`, `src/App.tsx:13` | Интерфейс `NoticeItem` в `src/types.ts` не использовался, а в `Taskbar.tsx` дублировался идентичный локальный `interface Notice`. | Унифицировано на `NoticeItem` из `src/types.ts` (в `Taskbar.tsx` оставлен типовой алиас `export type Notice = NoticeItem`). |
| 3 | `src/utils/cn.ts`, `src/components/ClipCard.tsx:102` | Утилита `src/utils/cn.ts` (использующая зафиксированные в `dependencies` пакеты `clsx` и `tailwind-merge`) не импортировалась ни одним компонентом, а в `ClipCard.tsx` классы склеивались через `[...].join(' ')` с лишними пробелами. | Подключён `cn(...)` в `ClipCard.tsx`. Теперь в `src/` 0 неиспользуемых файлов. |
| 4 | `src/components/Sidebar.tsx:46`, `src/components/DesktopWindows.tsx:173,407`, `src/components/Taskbar.tsx:42,601`, `src/App.tsx` | Устаревшие/неиспользуемые пропсы и экспорты: `dataSnipExclude` в `Sidebar`, неиспользуемый проп `onCopyText` у `ExplorerWindow`, неиспользуемый проп `onTriggerDemo` и экспорт `TaskViewIcon` в `Taskbar`, неиспользуемая функция `getDesktopWallpaperShot` в `DesktopWindows`. | Мёртвые пропсы и экспорты аккуратно удалены; контракты всех компонентов приведены в полное соответствие с фактическим использованием. |
| 5 | `src/components/SettingsWindow.tsx:364`, `src/App.tsx` | Переключатель «Исключать менеджеры паролей из истории» (`settings.ignoreSensitiveApps`) сохранял флаг в `localStorage`, но не влиял на добавление записей в `App.tsx`. | Подключена реальная фильтрация в `pushItem` / `handleCopyTextAndSave`: записи с меткой `KeePass`, `1Password`, `Bitwarden` пропускаются с уведомлением, а тексты с маркерами `пароль:`, `password:`, `secret:`, `api_key` автоматически получают флаг `sensitive: true` и маскируются точками `••••` на карточке. |
| 6 | `src/App.tsx` | Отсутствовала точка приёма событий от нативной оболочки при работе внутри `.exe`. | Добавлены стандартные DOM-слушатели `steklo:native-clip`, `steklo:toggle-sidebar` и `steklo:open-sidebar` (без добавления внешних пакетов в веб-контур). В браузере они не мешают работе, а внутри Tauri `.exe` принимают фоновые копирования из ОС Windows и команды глобальных хоткеев. |

---

## 2. Полный список файлов проекта и их назначение

### Корень репозитория (веб-контур и CI)
- `.gitignore` — исключает `node_modules/`, `dist/`, `desktop/node_modules/`, `desktop/src-tauri/target/`, `release-artifacts/` при коммите в Git.
- `.github/workflows/build-windows.yml` — пайплайн GitHub Actions (`windows-latest`), собирающий `dist/index.html`, проверяющий конфиг Tauri и выпускающий `Steklo-Clipboard.exe`, `Steklo-Clipboard-Setup.exe` и `Steklo-Clipboard.msi`.
- `index.html` — входной HTML-шаблон приложения на русском языке.
- `package.json` — манифест веб-приложения с точно зафиксированными версиями зависимостей.
- `package-lock.json` — lock-файл npm для детерминированной установки `npm ci`.
- `tsconfig.json` — строгая конфигурация компилятора TypeScript (`strict`, `noUnusedLocals`, `noUnusedParameters`).
- `vite.config.ts` — конфигурация сборки Vite (`@vitejs/plugin-react`, `@tailwindcss/vite`, `vite-plugin-singlefile`).
- `REPORT.md` — настоящий сводный отчёт и руководство по сборке.

### Исходный код веб-приложения (`src/`)
- `src/main.tsx` — точка входа React и инъекция не-префиксированных правил `backdrop-filter` для эффекта Acrylic.
- `src/App.tsx` — корневой компонент рабочего стола, состояние истории буфера, обработка `Ctrl+V` / `Ctrl+C`, запуск «Ножниц», приём нативных событий Tauri, экспорт JSON/TXT и тост-уведомления с отменой действий.
- `src/index.css` — стили материала Windows Glass (Acrylic/Mica), анимации карточек, скроллбары и слайдеры.
- `src/types.ts` — общие TypeScript-интерфейсы (`ClipItem`, `Settings`, `ToastItem`, `NoticeItem`, палитры акцентов).
- `src/vite-env.d.ts` — декларация клиентских типов Vite для импорта изображений.
- `src/assets/wallpaper.jpg` — фоновые обои рабочего стола (ночной город сквозь мокрое стекло).
- `src/assets/spb-bridge.jpg` — фотография разведённого Дворцового моста для демо-истории и окна предпросмотра.
- `src/data/initialData.ts` — стартовый набор карточек истории, пул демо-потока и классификатор скопированного текста (`text` / `code` / `link`).
- `src/components/Sidebar.tsx` — главная боковая панель «Стекло» (живой поиск, вкладки фильтрации со счётчиками, янтарная секция «Закреплённые», лента истории, подвал квоты и справка).
- `src/components/ClipCard.tsx` — карточка элемента буфера для всех 5 типов данных (`text`, `code`, `link`, `image`, `file`), маскировка паролей и кнопки действий при наведении.
- `src/components/PreviewWindow.tsx` — перетаскиваемое окно детального предпросмотра (зум/поворот/скачивание изображений, просмотр кода с нумерацией строк, интерактивная карта маршрутов).
- `src/components/SettingsWindow.tsx` — окно параметров (прозрачность и размытие стекла с живым превью, цвет акцента, крепление слева/справа, лимит истории, звук, приватность, экспорт и горячие клавиши).
- `src/components/SnippingOverlay.tsx` — полноэкранный режим «Ножницы» с экранной лупой, размерами выделения и кадрированием снимка.
- `src/components/SpbMap.tsx` — интерактивная векторная карта центра Санкт-Петербурга с реками, достопримечательностями, станциями метро и переключаемыми пешими маршрутами.
- `src/components/Taskbar.tsx` — панель задач Windows 11 с меню «Пуск», быстрыми настройками, календарём, центром уведомлений буфера и представлением задач.
- `src/components/DesktopWindows.tsx` — интерактивные окна рабочего стола («Блокнот», «Проводник», «Microsoft Edge») и ярлыки на обоях.
- `src/components/DraggableWindow.tsx` — базовый компонент перетаскиваемого стеклянного окна с кнопками сворачивания, разворачивания и закрытия.
- `src/components/AppIcon.tsx` — векторные SVG-иконки приложений и фирменный логотип `GlassLogo`.
- `src/utils/clipboard.ts` — запись текста и PNG-изображений в системный буфер обмена (`navigator.clipboard` + резервный `execCommand`) и скачивание файлов.
- `src/utils/screenCapture.ts` — захват реального экрана/окна через `navigator.mediaDevices.getDisplayMedia()`, кадрирование выбранной области и честный демо-фолбэк при отказе в доступе.
- `src/utils/screenshots.ts` — процедурная генерация реалистичных скриншотов на `<canvas>`, ресайз вставленных картинок и форматирование размеров.
- `src/utils/highlight.tsx` — легковесная подсветка синтаксиса для карточек кода (`TypeScript`, `CSS`, `SQL`, `PowerShell`, `Python`, `Bash`).
- `src/utils/sound.ts` — синтез звуковых эффектов стекла и затвора камеры через Web Audio API (без внешних аудиофайлов).
- `src/utils/cn.ts` — объединение CSS-классов через `clsx` и `tailwind-merge`.

### Нативный Windows-контур (`desktop/`)
- `desktop/package.json` — сборочное окружение нативного контура (`@tauri-apps/cli@2.13.1`, скрипты `dev`, `build`, `build:full`, `icon`, `validate`).
- `desktop/package-lock.json` — lock-файл Tauri CLI для воспроизводимой установки `npm ci` на CI и локальном ПК.
- `desktop/icon-source.svg` — векторный макет иконки приложения (круглый синий значок Windows Glass с планшетом буфера обмена и янтарным бейджем).
- `desktop/generate-icons.mjs` — автономный Node.js-генератор растрового мастер-файла `desktop/icon-1024.png` (32-bit RGBA) без внешних зависимостей.
- `desktop/icon-1024.png` — сгенерированный мастер-файл иконки 1024×1024 RGBA.
- `desktop/ICON.md` — документация по дизайну, форматам и перегенерации иконки.
- `desktop/validate-config.mjs` — скрипт сухой проверки конфигурации, путей к `dist/index.html`, версий `Cargo.toml` и бинарных заголовков PNG/ICO перед сборкой.
- `desktop/src-tauri/tauri.conf.json` — главный конфиг Tauri v2 (`productName: "Steklo Clipboard"`, `mainBinaryName: "Steklo-Clipboard"`, `frontendDist: "../../dist"`, цели сборки `nsis` и `msi`).
- `desktop/src-tauri/Cargo.toml` — манифест Rust-приложения (`[[bin]] name = "Steklo-Clipboard"`, крейты `tauri`, `tauri-plugin-global-shortcut`, `arboard`, `png`, `base64`, `serde`, `serde_json`).
- `desktop/src-tauri/build.rs` — сборочный скрипт Tauri (`tauri_build::build()`), вшивающий манифест Windows и `icon.ico` в `.exe`.
- `desktop/src-tauri/capabilities/default.json` — файл прав доступа Tauri v2 для главного окна (`core:default` + разрешения глобальных хоткеев).
- `desktop/src-tauri/src/main.rs` — нативный Rust-хост: запуск WebView2 без консольного окна, регистрация глобальных клавиш (`Alt+V`, `Ctrl+Shift+V`, `Win+Shift+V`) и фоновый поток мониторинга системного буфера обмена Windows (текст + скриншоты).
- `desktop/src-tauri/icons/*` — готовые нативные иконки (`icon.ico` на 6 разрешений, `32x32.png`, `64x64.png`, `128x128.png`, `128x128@2x.png`, `icon.png`, плитки `Square*Logo.png`, `StoreLogo.png`).

---

## 3. Инструкция А — Запуск и сборка веб-версии на компьютере (без GitHub)

### Требования
- **ОС:** Windows 10 / 11 (также работает на macOS и Linux).
- **Node.js:** версия **`^20.19.0` или `>=22.12.0`** (рекомендуется актуальный Node.js 22 LTS с [nodejs.org](https://nodejs.org/)).
- Современный браузер: Microsoft Edge или Google Chrome.

### Шаги в PowerShell

```powershell
# 1. Проверьте версию Node.js (должна быть >= 20.19.0 или >= 22.12.0)
node -v

# (При необходимости один раз разрешите запуск локальных скриптов npm в PowerShell)
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned

# 2. Перейдите в корень проекта и установите точные версии зависимостей из package-lock.json
npm ci

# 3. Запустите режим разработки с горячей перезагрузкой (откроется http://localhost:5173)
npm run dev

# 4. Проверьте типы и соберите финальную автономную версию
npx tsc --noEmit
npm run build
```

### Что получается на выходе
В папке `dist\` создаётся **единственный файл `dist\index.html`** (~1,32 МБ).
Благодаря `vite-plugin-singlefile` весь JavaScript, все стили Tailwind CSS и все изображения встроены внутрь этого файла. Его можно скопировать на любой компьютер или флешку и **открыть двойным кликом** в браузере по `file://` — ни Node.js, ни локальный сервер, ни интернет для работы не нужны.

---

## 4. Инструкция Б — Получение готового Windows-приложения (`.exe` и `.msi`)

### Вариант Б1 (рекомендуемый, без установки Rust и C++ на свой ПК): через GitHub Actions

В проекте уже настроен workflow `.github/workflows/build-windows.yml`, который собирает нативное приложение в облаке на раннере `windows-latest`.

#### Шаг 1. Залейте проект в репозиторий на GitHub
Создайте пустой репозиторий на [github.com/new](https://github.com/new) (без README и `.gitignore`), затем выполните в PowerShell в корне проекта:

```powershell
git init
git branch -M main
git add .
git commit -m "Initial commit: Steklo Clipboard web + Tauri v2 desktop"
git remote add origin https://github.com/<ВАШ_ЛОГИН>/<ИМЯ_РЕПОЗИТОРИЯ>.git
git push -u origin main
```

#### Шаг 2. Запустите сборку (двумя способами на выбор)

**Способ 1 — выпуск релиза по тегу (создаёт официальный GitHub Release с файлами):**
```powershell
git tag v0.1.0
git push origin v0.1.0
```

**Способ 2 — ручной запуск в один клик без тега:**
1. Откройте вкладку **Actions** вашего репозитория на GitHub.
2. Слева выберите workflow **«Build Windows Desktop (.exe & .msi)»**.
3. Нажмите кнопку **«Run workflow»** → **«Run workflow»**.

*(Примечание: если у нового аккаунта ограничены права токена для создания релиза по тегу, проверьте на GitHub: `Settings` → `Actions` → `General` → `Workflow permissions` → выберите **Read and write permissions**.)*

#### Шаг 3. Где забрать готовый `.exe`
Сборка занимает ~4–7 минут при первом запуске (и ~2 минуты повторно благодаря кэшу Rust):
- **Если запускали по тегу `v0.1.0`:** откройте раздел **Releases** на главной странице вашего репозитория справа — к релизу будут прикреплены готовые файлы:
  - `Steklo-Clipboard-Setup.exe` — **рекомендуемый установщик NSIS** (ставит приложение в профиль пользователя без прав администратора, создаёт ярлык в меню «Пуск» и при необходимости тихо докачивает WebView2).
  - `Steklo-Clipboard.msi` — классический MSI-пакет для Windows Installer.
  - `Steklo-Clipboard.exe` — портативный исполняемый файл (на Windows 11 запускается сразу, так как WebView2 уже встроен в систему).
  - `Steklo-Clipboard-Web-SingleFile.html` — автономная однофайловая веб-версия.
  - `SHA256SUMS.txt` — контрольные суммы SHA-256 всех файлов.
- **При любом запуске (включая ручной Run workflow):** те же файлы доступны на странице завершённого запуска во вкладке **Actions** → блок **Artifacts** внизу страницы → архив **`Steklo-Clipboard-Windows-x64`**.

---

### Вариант Б2 (локальная сборка `.exe` на собственном ПК с Windows 11)

Если вы хотите собрать `.exe` локально без GitHub:
1. Установите [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (компонент *Desktop development with C++*) и [Rust (`rustup`)](https://rustup.rs/).
2. В PowerShell в корне проекта выполните:
   ```powershell
   npm ci
   npm run build
   cd desktop
   npm ci
   npm run validate
   npm run build
   ```
3. Готовые файлы появятся по путям:
   - `desktop\src-tauri\target\release\Steklo-Clipboard.exe`
   - `desktop\src-tauri\target\release\bundle\nsis\Steklo Clipboard_0.1.0_x64-setup.exe`
   - `desktop\src-tauri\target\release\bundle\msi\Steklo Clipboard_0.1.0_x64_en-US.msi`

---

## 5. Что работает по-настоящему, а что имитируется

| Возможность | Веб-версия (`dist/index.html` в браузере) | Нативная Windows-версия (`Steklo-Clipboard.exe` / Tauri v2) |
|---|---|---|
| **Поиск, фильтры по типам, счётчики, закрепление, удаление с «Отменить», очистка, экспорт JSON/TXT** | **Работает по-настоящему** | **Работает по-настоящему** |
| **Запись карточки обратно в буфер Windows по клику / кнопке «Копировать»** | **Работает по-настоящему** (`navigator.clipboard.writeText` / `write` + фолбэк) | **Работает по-настоящему** |
| **Снятие скриншота («Ножницы»)** | **Работает по-настоящему** через системное окно выбора экрана/окна `getDisplayMedia()`; при отказе в доступе честно помечает кадр как демо-снимок обоев | **Работает по-настоящему** через WebView2 `getDisplayMedia()` **плюс** автоматический перехват любых скриншотов из системного `Win+Shift+S` / `PrtSc` |
| **Чтение буфера обмена Windows в фоне (когда окно свёрнуто или не в фокусе)** | Недоступно из-за песочницы браузера (в браузере чтение работает только по `Ctrl+V` или кнопке «Вставить» внутри активной вкладки) | **Решено в `.exe`:** фоновый поток Rust (`arboard`) каждые 750 мс отслеживает системный буфер Windows и мгновенно передаёт скопированный текст и скриншоты в панель |
| **Глобальный вызов / скрытие окна поверх любых программ** | Только внутри активной вкладки (`Alt+V`) | **Решено в `.exe`:** плагин `tauri-plugin-global-shortcut` регистрирует общесистемные сочетания **`Alt+V`**, **`Ctrl+Shift+V`** и **`Win+Shift+V`** |
| **Перехват системной комбинации `Win+V`** | Невозможно в браузере | В Windows 11 сочетание `Win+V` зарезервировано проводником (`explorer.exe`) на уровне ядра ОС; без правки системного реестра Windows сторонние программы используют `Alt+V` / `Ctrl+Shift+V` / `Win+Shift+V` |
| **Демо-поток записей и окружение рабочего стола (Блокнот, Проводник, Edge, панель задач, Пуск)** | **Честная имитация** для наглядной демонстрации материалов стекла и сценариев копирования (демо-поток отключается в «Параметрах» или кнопкой паузы `⏸` в шапке панели) | **Честная имитация** демонстрационного фона внутри окна (может быть отключена одной кнопкой паузы, оставляя только реальные копирования из Windows) |

---

## 6. Известные ограничения и следующие шаги

1. **Предупреждение Windows SmartScreen при первом запуске `.exe`:**
   Поскольку сборка в GitHub Actions не подписана коммерческим EV/OV-сертификатом разработчика (стоимостью ~$200–400/год), при первом запуске `Steklo-Clipboard-Setup.exe` или `Steklo-Clipboard.exe` Windows покажет окно SmartScreen *«Система Windows защитила ваш компьютер»*. Нажмите **«Подробнее» → «Выполнить в любом случае»**. Для публичного распространения без предупреждения потребуется подключить сертификат подписи кода в секции `bundle.windows.certificateThumbprint` файла `desktop/src-tauri/tauri.conf.json`.
2. **Хранение истории между перезапусками `.exe`:**
   Текущий фронтенд сохраняет настройки в `localStorage` (постоянно), а карточки истории — в `sessionStorage` (~5 МБ, очищается при полном закрытии процесса `.exe`; при сворачивании/скрытии по `Alt+V` история полностью сохраняется). Следующим шагом развития можно подключить `tauri-plugin-store` или локальную базу SQLite в `%APPDATA%\ru.steklo.clipboard` для неограниченного хранения тысяч скриншотов между перезагрузками ПК.
3. **Режим чистого прозрачного оверлея поверх реального рабочего стола Windows:**
   Сейчас приложение открывается вместе со встроенной интерактивной сценой рабочего стола (обои, Блокнот, Проводник), чтобы дизайн и эффект размытия Acrylic гарантированно выглядели одинаково и в браузере, и в `.exe`. При желании превратить окно в узкий 420-пиксельный виджет поверх настоящего рабочего стола Windows достаточно включить в `tauri.conf.json` параметры `"transparent": true, "decorations": false, "alwaysOnTop": true, "width": 424` и подключить системный эффект `window-vibrancy` (Acrylic/Mica DWM API).
