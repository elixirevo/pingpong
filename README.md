# Ping Pong — Local Duel

한 키보드로 두 명이 플레이하는 HTML5 Canvas 핑퐁 게임입니다.

## 실행

별도 빌드나 의존성 설치가 필요하지 않습니다. `index.html`을 브라우저에서
열거나, 저장소 루트에서 간단한 정적 서버를 실행하세요.

```bash
python3 -m http.server 4173
```

그다음 <http://localhost:4173>으로 접속합니다.

## 조작

- 플레이어 1: `W` / `S`
- 플레이어 2: `↑` / `↓`
- 시작 및 일시정지: `Space`
- 새 경기 시작: `R`

먼저 7점을 얻는 플레이어가 승리합니다.

## 테스트

Node.js 내장 테스트 러너로 입력과 경기 상태 흐름을 확인할 수 있습니다.

```bash
node --test tests/game.test.js
```
