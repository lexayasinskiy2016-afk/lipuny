# Липуны

VR-догонялки в браузере Quest: ходишь на руках, цепляешься за стены, а монстр — один из игроков.

- Играть с другом: введите одно и то же слово комнаты и нажмите «Войти в VR».
- `index.html` — игра по ссылке (шлем, телефон, компьютер), собирается из `web/`.
- `quest/` — сборка только для VR, без меню, для Meta.
- Сборка: `npm install`, затем `npm run build`.

Используется [three.js](https://threejs.org), лицензия в `LICENSE-three.txt`.

## Серверы СНГ и США

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/lexayasinskiy2016-afk/lipuny)

Кнопка создаёт по `render.yaml` два бесплатных сервера: `lipuny-cis` (Франкфурт) и `lipuny-us` (Вирджиния). Если Render даст им другие адреса, их нужно вписать в `web/js/relay.js` и пересобрать игру. Жалобы на игроков видны в журнале сервера (Logs), записи начинаются с `{"report"`.
