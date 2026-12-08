# CI для PACT — первый срез

Статус: предлагаемый первый срез для #28 и #6; не полный независимый quality gate. До реальных GitHub Actions run URLs и завершения #20 не считать весь CI проверенным или соответствующим всем критериям ADR-0002.

Workflow запускается для PR и push в main. Docs/research и README не запускают тяжёлые jobs; backend и frontend запускают соответствующие проверки и Compose smoke. Общие, неизвестные и workflow-файлы запускают все реализованные jobs; ошибки определения путей останавливают gate. В `ci-gate` учитываются ожидаемые пропуски и результаты обязательных jobs. Скрипт классификации имеет отдельные локальные unit tests. Push в main запускает все реализованные jobs.

Backend использует Maven Wrapper и Testcontainers; frontend — Node 22, lint, typecheck, unit tests и build; integration — существующий изолированный Compose smoke. На GitHub runner override `.github/ci.compose.yaml` отключает host-сеть при сборке, не требуя дополнительного build entitlement. Эти проверки выполняются на GitHub-hosted runner, без deploy secrets и без публикации образов.

**Не реализовано в этом срезе:** browser E2E против Compose (#20), независимая проверка отрицательного сценария gate и docs-only run, настройка защиты main, release в GHCR (#7), delivery/rollback (#8), редеплой UAT и разрешение различий между TOG и ADR-0002. До выполнения этих требований не настраивать этот частичный gate как единственное основание для merge и не считать #6 или #28 закрытыми.
