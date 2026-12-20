# REPORT-R2 — Аудит и доводка «Стекло / Windows Glass — сайдбар буфера обмена»

Статус раунда 2: **дизайн не изменён**. Выполнены функциональные, сборочные и нативные правки. Старый `REPORT.md` **не изменён** и оставлен как отчёт раунда 1. Все изменения этого раунда находятся в этом файле и в исходниках.

Исполнитель работал только в этом репозитории. Реальных сборок Windows `.exe`/`.msi` в Linux-песочнице не выполнялось: нативный бинарник собирается на `windows-latest` в GitHub Actions.

---

## 0. Изменение концепции в рамках раунда 2

Поздняя обязательная поправка: **«Стекло» — узкая панель-виджет поверх реального рабочего стола Windows**, а не окно с собственными обоями и встроенным «фейковым рабочим столом».

Что сделано:

- В нативной версии окно Tauri теперь:
  - `transparent: true`
  - `decorations: false`
  - `width: 420px`, `minWidth: 400px`, `maxWidth: 480px`, не изменяемое по ширине
  - `alwaysOnTop: true` по умолчанию
  - `x: 900`, `y: 20`, `center: false`
  - Acrylic/Mica через crate `window-vibrancy` на Windows: сначала Acrylic `apply_acrylic(window, Some((16, 28, 48, 138)))`, затем fallback `apply_mica(window, Some(true))`, затем `apply_blur(...)`.
- Настройка **«Поверх всех окон»** переключает нативный параметр окна через IPC-команду Tauri `steklo_set_always_on_top`, а не только `localStorage`.
- Фейковый рабочий стол полностью удалён: `wallpaper.jpg`, `src/components/DesktopWindows.tsx`, `src/components/Taskbar.tsx`, Блокнот/Проводник/Edge-окна, панель задач с «Пуск», ярлыки на обоях.
- В веб-версии вместо обоев — нейтральный тёмный радиальный градиент. Фото города/пейзажа как фон не используется.
- `src/assets/wallpaper.jpg` исключён из проекта. `src/assets/spb-bridge.jpg` оставлен как содержимое карточки истории, а не фон.
- Фоновый мониторинг буфера Windows в версии 0.1.0 **удалён**: предыдущий `arboard`-поток каждые 750 мс не имел доказанной компилируемости и надёжности. Обоснование и план — ниже в разделе «Ограничения и этап 2».

---

## 1. Результаты аудита

### 1.1. Обязательный список из 13 пунктов — проверено вручную

| № | Проверка | Результат |
|---|---|---|
| 1 | Внешние шрифты/offline | **Исправлено.** `index.html` не грузит Google Fonts. Локально встроены `InterVariable.woff2` (Inter, weights 100–900) и `JetBrainsMono-Regular/Medium/SemiBold.woff2` с полным кириллическим покрытием: Inter 248 кириллических глифов, JetBrains Mono 122. Лицензии SIL OFL 1.1 лежат рядом: `src/assets/fonts/Inter-OFL.txt`, `src/assets/fonts/JetBrainsMono-OFL.txt`. Vite инлайнит WOFF2 в `dist/index.html` через `assetsInlineLimit`. |
| 2 | Путь обоев на `file://` | **Исправлено удалением.** `wallpaper.jpg` больше нет в проекте. Все изображения идут через импорты Vite из `src/assets/` либо data URL из карточек. Обои/фон как пиксельная картинка отсутствуют. |
| 3 | Лишние зависимости | **Подтверждено.** `html-to-image` в `package.json`, lock-файле и `src/` отсутствует. Все версии точные, без `^`, и совпадают с зафиксированным набором: React 19.2.6, react-dom 19.2.6, Vite 7.3.7, TypeScript 5.9.3, Tailwind 4.1.17, @tailwindcss/vite 4.1.17, @vitejs/plugin-react 5.1.1, vite-plugin-singlefile 2.3.0, lucide-react 1.94.0, clsx 2.1.1, tailwind-merge 3.4.0. Добавлено требование `engines.node: ^20.19.0 || >=22.12.0` в root `package.json` и `package-lock.json`. |
| 4 | Захват экрана | **Исправлено и усилено.** Используется только браузерный/WebView2 `navigator.mediaDevices.getDisplayMedia()`. Берётся один кадр без звука; все дорожки останавливаются в `finally`. Отмена/отказ выбора возвращает `null`, оверлей снимка не открывается и запись в историю не создаётся. Демо-кадр — только при отсутствии API/небезопасном контексте и всегда явно помечен как демо; теперь это генерируемый нейтральный градиент, не фото. |
| 5 | Глобальная клавиша | **Исправлено.** `Win+V` никогда не регистрируется. Rust v0.1.0 регистрирует `Alt+V`; если занято — fallback `Ctrl+Alt+V`; иначе показывает «не зарегистрирована». Активная комбинация попадает в title окна и в раздел настроек «Клавиши». |
| 6 | Фоновый мониторинг буфера | **Убран из 0.1.0.** Предыдущий Rust-поток `arboard` каждые 750 мс не компилировался ни разу и поэтому не является надёжным. Сейчас минимум: глобальный хоткей, восстановление/фокус окна, `tauri-plugin-clipboard-manager` только по явному запросу («Вставить») и запись карточек в системный буфер. `cargo metadata --locked --filter-platform x86_64-pc-windows-msvc`, `cargo tree --locked`, `cargo fmt --check`, а также Linux host-side `cargo check --locked` — **проходят**. |
| 7 | Декоративные переключатели | **Исправлено/проверено.** Все тумблеры работают: `ignoreSensitiveApps` реально фильтрует KeePass/1Password/Bitwarden и маскирует строки с `пароль:`, `password:`, `secret:`, `api_key`, `secret` точками `••••`; `clearIncludesPinned` управляет очисткой; `pasteCapture` включает/выключает Ctrl+V-перехват; `liveStream` подписан как «Демо-поток (имитация)»; `soundEnabled` и `volume` управляют синтезированными звуками; `compactMode`, `accent`, `blurStrength`, `glassOpacity`, `dockSide`, `excludeSidebarFromSnip`, `alwaysOnTop` — все подключены. Нерабочего тумблера «Исключать менеджеры» больше нет. |
| 8 | Честность копирования | **Исправлено.** Успех показывается только после фактического `navigator.clipboard.writeText/write` или команды Tauri `plugin:clipboard-manager|write_text`. Изображения всегда перекодируются в PNG перед `ClipboardItem`; сообщения об ошибке не говорят «скопировано», если ОС отказала. `@ts-ignore` у Clipboard API отсутствует; типы в `src/vite-env.d.ts`. |
| 9 | Поведение истории | **Исправлено и проверено.** Лимит `maxHistory` применяется к незакреплённым карточкам, закреплённые переживают очистку и лимит. Открепление даёт уведомление «Откреплено». Вставка в input/textarea не добавляется в историю. Поиск не попадает в буфер. Экспорт JSON/TXT показывает реальную историю. Счётчики вкладок/закреплённых вычисляются из данных. Разные фото с одинаковым названием не объединяются, потому что идентичность — по `id`, не по имени файла. Звук «вставлено» не звучит, если вставка в поле ввода. |
| 10 | npm audit | **Зафиксировано.** Один `critical`: Vite 7.3.7, GHSA-p4f5-76q4-ffq7, касается только dev-сервера при сетевой экспозиции. Версию Vite не меняли. В REPORT-R2 и Инструкции А явно указано: `npm run dev` только на localhost; не запускать с `--host 0.0.0.0` и не публиковать туннели. |
| 11 | Воспроизводимость | **Выполнено.** Чистая копия с путём, содержащим пробел и кириллицу: `npm ci`, `tsc --noEmit`, `npm run build`. `dist/index.html` байт-в-байт совпал с основной сборкой: `sha256 5c8badcdb6a5e0a526ddebdfd321b8cc0c8f902621e545e07588e64e750e07d3`. |
| 12 | CI и версии | **Исправлено.** `.github/workflows/build-windows.yml` проходит `actionlint`. Все Actions закреплены по SHA: `actions/checkout@11bd719…`, `actions/setup-node@1d0ff46…`, `dtolnay/rust-toolchain@e3de266…`, `swatinem/rust-cache@22c9328…`, `actions/upload-artifact@ea165f8…`. Push в `main` — только Artifacts; релиз — только по тегу `v*`. Релизные файлы: `Steklo-Clipboard-Setup.exe` (NSIS, `currentUser`), `Steklo-Clipboard.msi`, `Steklo-Clipboard.exe`, `Steklo-Clipboard-Web-SingleFile.html`, `SHA256SUMS.txt`. Версии согласованы: root/desktop `package.json` + lock-файлы, `tauri.conf.json`, `Cargo.toml`, `Cargo.lock` — все `0.1.0`; `mainBinaryName`/`[[bin]]` — `Steklo-Clipboard`. |
| 13 | Предыдущие мелкие ошибки | **Исправлено/подтверждено.** Латинская `a` в слове «командa» исправлена в раунде 1 и подтверждена поиском. Неиспользуемый `cn.ts` реально подключён (`ClipCard.tsx`), классы через `cn()`, не через `join(' ')`. Удалены/использованы мёртвые пропсы и экспорты: `dataSnipExclude`, `TaskViewIcon`, `getDesktopWallpaperShot`, `NoticeItem` (использован и затем удалён как ненужный после снятия панели задач). |

### 1.2. Добавочная верификация инструментами

1. `npm ci` — 96 пакетов, lock-файл воспроизводится.
2. `npx tsc --noEmit` — 0 ошибок после всех правок раунда 2.
3. `npm run build` — `dist/index.html` 1 756 170 байт; 4 локальных `@font-face`, 4 встроенных `data:font/woff2;base64`, внешних скриптов/CSS/изображений — 0.
4. Офлайн-тест `file://` в Chromium при `setOffline(true)` — 0 внешних запросов, обои/картинки отрисованы, `Inter` и `JetBrains Mono` загружены (`document.fonts.check` — true). После поздней замены фона статический повторный аудит: `wallpaper.jpg=false`, внешних `<img src>` — false, внешних шрифтов/CDN — false.
5. Чистая копия в пути `/tmp/Стекло проверка2` — сборка побайтно совпала с `dist/index.html`.
6. `cargo metadata --locked --filter-platform x86_64-pc-windows-msvc --format-version 1` — проходит, Windows-пакеты в графе.
7. `cargo tree --locked` — проходит; `cargo fmt --check` — проходит.
8. Linux host-side `cargo check --locked` — проходит (обнаружил и исправил `E0308`: `set_title(&title)`). Это не сборка Windows `.exe`, а проверка API Rust-кода.
9. `actionlint .github/workflows/build-windows.yml` — 0 замечаний.
10. `desktop/validate-config.mjs` — 28 из 28 проверок зелёные: JSON Tauri, `frontendDist`, `Cargo.toml` версия и `[[bin]]`, capabilities, RGBA PNG иконка 1024×1024, 6 слоёв `icon.ico`.
11. `npx tauri info` (после установки Rust) — находит `tauri 2.13.1`, `tauri-build 2.8.1`, `wry 0.58.2`, `tao 0.38.0`, `tauri-plugin-global-shortcut 2.4.1`, `tauri-plugin-clipboard-manager 2.5.0`.
12. `npm audit --json` — 1 critical (Vite dev-server, GHSA-p4f5-76q4-ffq7), см. правило localhost ниже.

### 1.3. Ошибки и дефекты, найденные и исправленные в раунде 2

| № | Файл и строка | Суть | Исправление |
|---|---|---|---|
| R2-1 | `index.html:10`, `src/index.css:17-26` | `body` с непрозрачной фоновой заливкой ломал бы прозрачность нативного окна и офлайн-вид | `body` без фонового цвета; `html,body,#root` → `background: transparent`. Веб-версия рисует нейтральный `radial-gradient` из React (`src/App.tsx`). |
| R2-2 | `index.html` → удалённые ссылки | Google Fonts не существуют/не гарантируются офлайн; это нарушало автономность | Удалены; добавлены локальные WOFF2 Inter/JetBrains Mono + OFL. |
| R2-3 | `src/index.css:3-55`, `vite.config.ts:14-17` | Локальные шрифты не были подключены и не гарантированно инлайнились | `@font-face` + `assetsInlineLimit: 10_000_000`. |
| R2-4 | `src/utils/screenCapture.ts:9-54,80-105,130-138` | Комментарий обещал «всегда resolve», а код при отмене возвращал демо-кадр — ложное ощущение снимка | Сигнатура `captureScreenFrame(): Promise<ScreenFrame \| null>`; отмена/отказ → `null`; демо-кадр — только для отсутствия API и помечен; `App.tsx` не открывает оверлей и не создаёт запись при `null`. |
| R2-5 | `src/App.tsx:547-605` | «Скрывать панель перед снимком» вызывался вместе с `getDisplayMedia`, что логично, но не фиксировал отмену отдельно; toast не показывал причину отсутствия записи | При `null` показывается честный toast «Снимок отменён»; запись не создаётся. |
| R2-6 | `desktop/src-tauri/src/main.rs:79-93` (до фикса) | Регистрировался заведомо проблемный `Super+Shift+V`; Win-комбинации Windows резервирует | `Win+V` не трогаем; `Alt+V` → fallback `Ctrl+Alt+V`; активное значение в title и в `steklo:shortcut`. |
| R2-7 | `desktop/src-tauri/src/main.rs:1-160` | Фоновый `arboard`-watcher никогда не компилировался; с `window-vibrancy` стал бы ещё сложнее | Поток удалён из 0.1.0. Добавлен только минимальный гарантированно компилируемый код: хоткей, восстановление окна, `clipboard-manager` по запросу, `steklo_set_always_on_top`. |
| R2-8 | `desktop/src-tauri/src/main.rs:25` | `window.set_title(String)` — `E0308`, найдено host-side `cargo check` | `set_title(&title)` + `format!`. |
| R2-9 | `desktop/src-tauri/Cargo.toml` | `window-vibrancy` как обычная зависимость давал warning `unused dependency` на Linux и не соответствовал Windows-only DWM API | Перенесён в `[target.'cfg(target_os = "windows")'.dependencies]`. |
| R2-10 | `desktop/src-tauri/src/main.rs:43-55` | Acrylic/Mica не были подключены, хотя transparent окно было заявлено | `apply_acrylic(...Some((16,28,48,138)))` → fallback `apply_mica(...Some(true))` → `apply_blur(...)`; ошибка логируется, CSS всё равно прозрачный. |
| R2-11 | `desktop/src-tauri/tauri.conf.json:15-33` | Окно было 1440×900 с фейковыми обоями; не соответствовало overlay-виджету | `width:420`, `minWidth:400`, `maxWidth:480`, `resizable:false`, `decorations:false`, `transparent:true`, `alwaysOnTop:true`, `x:900,y:20`, title `Стекло — Буфер обмена · Alt+V`. |
| R2-12 | `src/App.tsx`, `src/components/DesktopWindows.tsx`, `src/components/Taskbar.tsx`, `src/assets/wallpaper.jpg` | Фейковый рабочий стол и обои противоречили концепции | Удалены без замены фотографией; веб-версия — нейтральный тёмный градиент; панель — `w-[420px]`. |
| R2-13 | `src/App.tsx`, `src/components/SettingsWindow.tsx`, `src/types.ts`, `src/data/initialData.ts` | Не было пользовательского переключателя `alwaysOnTop`, меняющего нативное окно | Добавлено поле `alwaysOnTop` (default `true`) и тумблер «Поверх всех окон». В Tauri вызывается IPC `steklo_set_always_on_top`; в браузере сохраняется как настройка. |
| R2-14 | `src/App.tsx`, `src/components/SettingsWindow.tsx` | Настройка "Поверх всех окон" отсутствовала; настройки упоминала только localStorage, не native IPC | Исправлено вместе с R2-13. |
| R2-15 | `src/App.tsx` | Изображения из буфера копировались с сообщением об успехе до проверки; изображения не гарантированно PNG | `copyImageOS` всегда рисует PNG через canvas; успех/ошибка отражаются честно; название файла-изображения больше не подменяет картинку в буфере. |
| R2-16 | `src/App.tsx` | Вставка в input/textarea добавляла строку в историю и могла звучать как «копирование» | `onPaste` теперь игнорирует поля ввода полностью; история и звук только для внешнего paste на неактивном поле. |
| R2-17 | `src/App.tsx` | При откреплении не было уведомления; при достигнутом лимите риск вытеснения закреплённых не был защитно покрыт пользовательским сценарием | Добавлен toast «Откреплено»; лимит применяется только к незакреплённым; закреплённые переживают `clear` и лимит. |
| R2-18 | `src/types.ts:79`, `src/components/Taskbar.tsx` | `NoticeItem` стал мёртвым типом после удаления панели задач | Удалён. |
| R2-19 | `index.html`, `package.json`, `dist/index.html` | Нет явного Node engine в корне | `engines.node: ^20.19.0 || >=22.12.0` добавлено в `package.json` и `package-lock.json`. |
| R2-20 | `src/index.css:3` | Подсказка GTK/звуков/имитации местами упоминала «Блокнот / Проводник на панели задач» | Тексты заменены на реальный нативный сценарий `Alt+V`; никаких ссылок на фейковую сцену. |

### 1.4. Что подтвердилось из старого `REPORT.md`

Подтвердилось:

- `react`/`react-dom`/`vite`/`tailwind`/lock-файл согласованы; `npm ci` + `npm run build` проходят; `dist/index.html` single-file; `getDisplayMedia` используется; `Ctrl+V` действительно берёт данные из системного буфера; `ignoreSensitiveApps` действительно подключена; `cn.ts` используется; `html-to-image` отсутствует; закреплённые переживают очистку; `REPORT.md` действительно предыдущий отчёт.
- Настройка "Исключать менеджеры паролей" в раунде 1 была реально подключена к фильтрации.
- `.github/workflows/build-windows.yml` действительно собирает Windows-бандлы на `windows-latest` и публикует GitHub Release по тегу.

Устарело / оказалось неверным:

- Утверждение, что в нативной версии работает **фоновый мониторинг буфера**. В 0.1.0 он удалён из-за недоказанной компилируемости/отказоустойчивости. Буфер читается только по явному `Ctrl+V`, кнопке «Вставить» или IPC-команде нативного плагина clipboard-manager.
- Утверждение, что регистрируются `Super+Shift+V` / `Win+Shift+V`. Win-сочетания больше не пытаемся регистрировать.
- Фраза "панель «Стекло» на рабочем столе с собственными обоями/окнами Блокнот/Проводник" больше не соответствует продукту: это узкий прозрачный overlay поверх настоящего рабочего стола.
- Утверждение, что в 0.1.0 есть «готовые нативные поповеры Start/Taskbar/Calendar». Фейковая панель задач и меню Пуск удалены как противоречащие концепции.
- Названия артефактов и шаги релиза устарели: теперь релиз по тегу `v*` кладёт `Steklo-Clipboard-Setup.exe`, `Steklo-Clipboard.msi`, `Steklo-Clipboard.exe`, `Steklo-Clipboard-Web-SingleFile.html`, `SHA256SUMS.txt`. `.msi` не является основным артефактом, NSIS `-Setup.exe` — основной.
- `Cargo.lock` действительно отсутствовал раньше; теперь создан и закоммичен; `cargo metadata/tree/fmt/check` проходят.
- `actionlint` и SHA-пины действий не были раньше выполнены; теперь выполнены.
- `npm audit` не был зафиксирован; теперь зафиксирован один Vite critical dev-server-only.
- Утверждение об автономности `dist/index.html` было верным по скриптам/CSS/изображениям, но недооценивало шрифты: внешние Google Fonts были удалены только после раунда 2, теперь шрифты тоже встроены локально.

---

## 2. Полный список файлов проекта с назначением

### Корень репозитория
- `REPORT.md` — отчёт раунда 1 (не изменялся).
- `REPORT-R2.md` — этот отчёт.
- `.gitignore` — исключает `node_modules/`, `dist/`, `desktop/node_modules/`, `desktop/src-tauri/target/`, `desktop/src-tauri/gen/`, `release-artifacts/`.
- `.github/workflows/build-windows.yml` — Windows-сборка по push в `main` (только Artifacts) и по тегу `v*` (GitHub Release), `windows-latest`, Node `^20.19.0`, Rust stable, `cargo metadata/tree/fmt`, сборка Tauri `nsis,msi`, staging артефактов и `SHA256SUMS.txt`.
- `index.html` — входная HTML-обёртка на русском, без шрифтов/CDN; `body` прозрачный для нативного overlay.
- `package.json` — манифест веб-версии; точные версии пакетов; `engines.node ^20.19.0 || >=22.12.0`.
- `package-lock.json` — lock-файл npm.
- `tsconfig.json` — strict TypeScript (`noUnusedLocals`, `noUnusedParameters`).
- `vite.config.ts` — React, Tailwind, `vite-plugin-singlefile`, `assetsInlineLimit` для инлайна WOFF2.
- `dist/index.html` — сгенерированная автономная веб-версия; не коммитится в git (`dist/` в `.gitignore`).

### Исходники веб-приложения `src/`
- `src/main.tsx` — React entry + инъекция unprefixed `backdrop-filter`, чтобы `dist/index.html` везде показывал Acrylic одинаково.
- `src/App.tsx` — корневой компонент панели; обработка `Ctrl+V`, `Alt+V`, `PrtSc`, `Ctrl+K`; проводки к `localStorage`/истории; IPC `steklo:shortcut`; toast-уведомления с «Отменить»; очистка и экспорт; убрана вся фейковая сцена.
- `src/index.css` — материалы стекла (Acrylic/Mica), локальные `@font-face`, анимации, скроллбары, слайдеры.
- `src/types.ts` — `ClipItem`, `Settings`, `ToastItem`, `SourceId`, палитры акцентов, `alwaysOnTop`.
- `src/vite-env.d.ts` — типы Vite/ассетов и `Window.__TAURI_INTERNALS__.invoke` для веб/Tauri вызова IPC без расширения web-зависимостей.
- `src/assets/spb-bridge.jpg` — демо-фотография внутри карточки истории (не фон).
- `src/assets/fonts/InterVariable.woff2`, `JetBrainsMono-Regular.woff2`, `JetBrainsMono-Medium.woff2`, `JetBrainsMono-SemiBold.woff2` — локальные шрифты с кириллицей.
- `src/assets/fonts/Inter-OFL.txt`, `JetBrainsMono-OFL.txt` — тексты лицензий SIL OFL 1.1.
- `src/data/initialData.ts` — демо-история, классификатор `classifyText`, `DEFAULT_SETTINGS` с `alwaysOnTop: true`.
- `src/components/Sidebar.tsx` — узкая панель 420 px: шапка, живой поиск, фильтры-счётчики, «Закреплённые», лента, подвал квоты, help, все кнопки с реальным поведением.
- `src/components/ClipCard.tsx` — карточки `text/code/link/image/file`; `cn()` вместо `join`; код-блоки, карта, скрытие паролей точками.
- `src/components/PreviewWindow.tsx` — перетаскиваемое окно предпросмотра: зум/поворот/скачивание изображения, маршруты на карте, нумерация строк кода.
- `src/components/SettingsWindow.tsx` — параметры: стекло/акцент/blur/плотность, `alwaysOnTop` (native IPC), `excludeSidebarFromSnip`, буфер/звук/демо-поток, приватность (`ignoreSensitiveApps`, `clearIncludesPinned`, экспорт), список IPC-комбинации и клавиш. В узком окне rail превращается в иконочный ряд.
- `src/components/SnippingOverlay.tsx` — полноэкранное окно выделения области поверх замороженного кадра `getDisplayMedia`; Escape/Enter; размеры области.
- `src/components/SpbMap.tsx` — интерактивная векторная карта центра Санкт-Петербурга с маршрутами; не зависит от сети/обоев.
- `src/components/DraggableWindow.tsx` — базовое перетаскиваемое стеклянное окно; разворачивание теперь в пределах 100vw/100vh, без вылезания за края.
- `src/components/AppIcon.tsx` — векторные SVG-иконки приложений и `GlassLogo`.
- `src/utils/clipboard.ts` — `copyTextOS`, `copyImageOS` (только PNG), `readTextOS` через `plugin:clipboard-manager|read_text` в Tauri, fallback на браузерное API, `downloadDataUrl`.
- `src/utils/screenCapture.ts` — `captureScreenFrame()` через `getDisplayMedia`, возврат `null` при отмене, демо-фолбэк только без API, кадрирование `cropFrame`.
- `src/utils/screenshots.ts` — процедурная генерация реалистичных скриншотов приложений для демо-карточек (canvas → JPEG data URL).
- `src/utils/highlight.tsx` — лёгкая подсветка синтаксиса для `TypeScript`, `CSS`, `SQL`, `PowerShell`, `Python`, `Bash`.
- `src/utils/sound.ts` — синтезированные звуки стекла/затвора через Web Audio.
- `src/utils/cn.ts` — объединение классов `clsx`+`tailwind-merge`.
- `src/vite-env.d.ts` — декларации.

### Нативный Windows-контур `desktop/`
- `desktop/package.json` — сборочное окружение Tauri CLI; `@tauri-apps/cli` точно `2.13.1`; `engines.node` совпадает с вебом.
- `desktop/package-lock.json` — lock-файл для `npm ci` на CI и локально.
- `desktop/icon-source.svg` — исходник иконки.
- `desktop/icon-1024.png` — мастер-файл иконки 1024×1024 RGBA.
- `desktop/generate-icons.mjs` — генератор RGBA PNG без внешних зависимостей.
- `desktop/ICON.md` — описание иконки и перегенерация.
- `desktop/validate-config.mjs` — dry-run валидатор (28 проверок) для CI и локальной сборки.
- `desktop/src-tauri/tauri.conf.json` — окно-overlay: 420 px, transparent, decorations=false, alwaysOnTop, NSIS/MSI, иконки, `frontendDist=../../dist`.
- `desktop/src-tauri/Cargo.toml` — `[[bin]] Steklo-Clipboard`; `tauri`, `tauri-plugin-global-shortcut`, `tauri-plugin-clipboard-manager`; `window-vibrancy` только под Windows.
- `desktop/src-tauri/Cargo.lock` — сгенерирован и зафиксирован; нужен `--locked`.
- `desktop/src-tauri/build.rs` — `tauri_build::build()`.
- `desktop/src-tauri/capabilities/default.json` — разрешения `core:default`, глобальные хоткеи, `clipboard-manager:allow-read-text`/`allow-write-text`; фоновых прав нет.
- `desktop/src-tauri/src/main.rs` — `steklo_set_always_on_top` IPC, `Alt+V`/`Ctrl+Alt+V` хоткей, восстановление окна, title с активной комбинацией, `apply_acrylic`/`apply_mica`/`apply_blur` на Windows; без фонового опроса буфера.
- `desktop/src-tauri/icons/*` — `icon.ico`, `icon.png`, `32/64/128/@2x`, плитки Windows.

---

## 3. Инструкция А — локальный запуск и сборка веб-версии на Windows (PowerShell)

Требования: Windows 10/11, **Node.js `^20.19.0` или `>=22.12.0`**, Microsoft Edge или Chrome. Rust/C++ не нужны для веб-версии.

```powershell
node -v
# разрешить запуск скриптов npm один раз, если PowerShell блокирует:
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned

cd C:\steklo
npm ci
npm run dev
# открыть http://localhost:5173 — ТОЛЬКО localhost; не использовать --host 0.0.0.0 и туннели

npx tsc --noEmit
npm run build
```

Результат: `dist\index.html`. Благодаря `vite-plugin-singlefile` весь JS/CSS/изображения/шрифты находятся внутри этого файла. Его можно открыть двойным кликом в Edge/Chrome по `file:///C:/steklo/dist/index.html` без Node.js и без сервера.

**Правило безопасности:** `npm run dev` всегда только на localhost. Не публиковать dev-сервер в сеть, не запускать с `--host 0.0.0.0`, не использовать публичные туннели. Критическое предупреждение `npm audit` (Vite GHSA-p4f5-76q4-ffq7) касается именно сетевого dev-сервера.

---

## 4. Инструкция Б — получение `.exe` через GitHub Actions (без локального Rust/MSVC)

### Шаг 1. Инициализировать репозиторий и отправить в GitHub

Создайте пустой репозиторий на [github.com/new](https://github.com/new) (без README, без .gitignore, без лицензии). Затем в корне проекта:

```powershell
git init
git branch -M main
git add .
git commit -m "Steklo Clipboard 0.1.0: overlay web shell + Tauri v2 Windows contour"
git remote add origin https://github.com/<ВАШ_ЛОГИН>/<ИМЯ_РЕПОЗИТОРИЯ>.git
git push -u origin main
```

### Шаг 2. Пробный workflow без релиза

1. В репозитории откройте **Actions**.
2. Выберите workflow **Build Windows Desktop (.exe & .msi)**.
3. Нажмите **Run workflow** → выберите ветку `main` → **Run workflow**.
4. Дождитесь зелёного завершения (~4–8 минут первый раз, ~2–3 минуты повторно).
5. Внизу страницы запуска появится блок **Artifacts** → архив **`Steklo-Clipboard-Windows-x64`** с файлами:
   - `Steklo-Clipboard.exe` — портативный запуск (требуется WebView2; на Windows 11 он уже есть);
   - `Steklo-Clipboard-Setup.exe` — NSIS-установщик в профиль пользователя без прав администратора;
   - `Steklo-Clipboard.msi` — классический MSI-пакет;
   - `Steklo-Clipboard-Web-SingleFile.html` — автономная однофайловая веб-версия;
   - `SHA256SUMS.txt` — SHA-256 контрольные суммы.

Обычный push в `main` релиз не создаёт.

### Шаг 3. Тег релиза v0.1.0

```powershell
git tag v0.1.0
git push origin v0.1.0
```

После этого тот же workflow автоматически создаст/обновит **GitHub Release** в разделе **Releases** с теми же пятью файлами. Он публикуется только при теге `v*`.

Если у аккаунта нет прав на создание релиза: **Settings → Actions → General → Workflow permissions → Read and write permissions**.

### Шаг 4. Локальная сборка на Windows (опционально)

Установите [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) (*Desktop development with C++*) и [Rust](https://rustup.rs/). Затем:

```powershell
npm ci
npm run build
cd desktop
npm ci
npm run validate
npx tauri build --bundles nsis,msi
```

Файлы появятся в `desktop\src-tauri\target\release\Steklo-Clipboard.exe`, `desktop\src-tauri\target\release\bundle\nsis\Steklo Clipboard_0.1.0_x64-setup.exe`, `desktop\src-tauri\target\release\bundle\msi\Steklo Clipboard_0.1.0_x64_en-US.msi`.

---

## 5. Что работает по-настоящему, а что имитируется

| Возможность | Веб-версия (`file://`) | Нативная Windows-версия (`Steklo-Clipboard.exe`) |
|---|---|---|
| Поиск, фильтры, счётчики, закрепление, удаление с «Отменить», лимит истории, экспорт JSON/TXT | Настоящая логика в браузере | Настоящая логика в WebView2 |
| Копирование текста/кода/ссылки/цвета в буфер по кнопке или клику | Настоящая запись через `navigator.clipboard.writeText`/`execCommand` с честной ошибкой при отказе | Настоящая запись через `tauri-plugin-clipboard-manager` (`plugin:clipboard-manager\|write_text`) с fallback на Web API |
| Копирование изображения как PNG | Настоящее: перекодирование в canvas → PNG Blob → `ClipboardItem` | Настоящее: PNG перекодируется перед записью; WebView2 принимает PNG |
| `Ctrl+V` на странице | Настоящее чтение текста/картинки из системного буфера, если страница сфокусирована | Настоящее через WebView2 paste + плагин clipboard-manager по явному запросу |
| Чтение буфера в фоне, когда окно «Стекло» свёрнуто | Невозможно из-за песочницы браузера | **В 0.1.0 не делаем** сознательно: не допустить непроверенный Rust-цикл. Добавить только в этапе 2 с явным согласием пользователя |
| Снимок области («Ножницы») | Настоящий выбор экрана/окна через `getDisplayMedia()` с последующим кадрированием; при отказе — демо-кадр с честной меткой и без записи | Настоящий через WebView2 `getDisplayMedia()`; панель скрывается при настройке «Скрывать панель перед снимком» |
| Глобальный глобус `Win+V` | Невозможно | **Не регистрируем никогда**: Windows резервирует `Win+V`. Используем `Alt+V` → fallback `Ctrl+Alt+V` |
| `Alt+V` показать/скрыть | Только в фокусе вкладки | Настоящий общесистемный хоткей через `tauri-plugin-global-shortcut` |
| Поверх всех окон | Только визуальная настройка (localStorage) | Настоящий параметр окна через IPC `steklo_set_always_on_top` |
| Демо-поток карточек | Явно подписан «Демо-поток (имитация)»; кнопка паузы останавливает | То же самое |
| Встроенный «фейковый рабочий стол», Блокнот, Проводник, Edge, панель задач, Пуск | **Удалён полностью** | **Удалён полностью** |

---

## 6. Известные ограничения и этап 2

1. **SmartScreen / неподписанный `.exe`.** При первом запуске Windows покажет «Система Windows защитила ваш компьютер». Нажмите **Подробнее → Выполнить в любом случае**. Подпись Authenticode платная — этап 2; до подписи релиз будет помечен как неподписанный.
2. **Жизненный цикл истории.** Настройки хранятся в `localStorage` постоянно. Карточки истории хранятся в `sessionStorage`/памяти процесса: при полном закрытии `.exe` история очищается, при сворачивании/сокрытии окна — сохраняется. Следующий этап: SQLite в `%APPDATA%\ru.steklo.clipboard`.
3. **Hotkey `Win+V`.** Windows резервирует его для системного буфера. Используем `Alt+V`, при занятости — `Ctrl+Alt+V`, активное значение показывается в заголовке окна и в настройках.
4. **Фоновый мониторинг буфера — этап 2, не 0.1.0.** Нужны: явное включение в настройках, видимый индикатор «идёт мониторинг», пауза, белый список безопасных приложений, исключение менеджеров паролей, ограничение размера изображений, лимит частоты, SQLite. Без этого пользователь может неосознанно сохранять секреты в историю.
5. **Прозрачный overlay поверх реального рабочего стола — уже в 0.1.0.** Следующий шаг доводки: полностью автоматический `x` по правому краю каждого монитора при первом запуске (`primary_monitor`/`available_monitors`), а не фиксированный `x: 900`.
6. **WebView2 Runtime.** На Windows 11 он встроен. На Windows 10 NSIS-установщик при необходимости скачает WebView2 bootstrapper (`webviewInstallMode: downloadBootstrapper`, `silent: true`). Портативный `.exe` на чистой Windows 10 без WebView2 не запустится.

### Этап 2 (не входит в 0.1.0)
- Фоновый мониторинг буфера с явным согласием и SQLite в `%APPDATA%`.
- Authenticode-подпись установщика и `.exe`.
- Авто-прилипание overlay к правому/левому краю каждого монитора.
- Системный трей (скрытие в область уведомлений, выход, закрепление).
- Возможность импорта/экспорта истории в `%APPDATA%` и бэкапа.

---

## 7. Расхождения со старым `REPORT.md` (явно)

1. Старый отчёт заявлял рабочий фоновый `arboard`-watcher. **Неверно для 0.1.0**: код удалён; мониторинг — этап 2.
2. Старый отчёт предлагал `Win+Shift+V`. **Неверно**: попытки с `Win` не делаем; это рискует отказом регистрации и ложным UX.
3. Старый отчёт описывал "акцент на экон версии" и "панель на рабочем столе с обоями". **Удалено**: `wallpaper.jpg`, `DesktopWindows.tsx`, `Taskbar.tsx`.
4. Старые имена релизных файлов (`Steklo-Clipboard-Setup.exe`, `Steklo-Clipboard.exe`, `SHA256SUMS.txt`) в основном совпадают; `.msi` оставлен как дополнительный, но основной NSIS-установщик — `Steklo-Clipboard-Setup.exe` с `installMode: currentUser`.
5. Старый отчёт не выполнял `actionlint`, не закреплял Actions по SHA, не создавал и не фиксировал `Cargo.lock`, не запускал `cargo metadata/tree/fmt/check`, не делал офлайн-тест с локальными WOFF2; всё это теперь сделано и зафиксировано здесь.
6. Старый отчёт недооценил шрифты как источник внешних запросов; в раунде 2 они локальные и лицензированы OFL.
7. `npm audit` ранее не фиксировался; один `critical` по Vite dev-server теперь зафиксирован с правилом localhost-only.
8. `REPORT.md` остаётся историческим артефактом раунда 1 и намеренно не редактируется.
