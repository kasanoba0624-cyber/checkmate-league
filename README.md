# 체크메이트 리그

체스 기물을 전장에 내보내 상대의 메인 코어를 부수는 실시간 2D 전략 게임입니다. 핸드폰 가로, 태블릿 가로, PC에서 돌아갑니다.

## 실행
```
npm install
npm start        # http://localhost:3000
npm run build    # client/ 를 고친 뒤 public/index.html 다시 묶기
npm test         # AI끼리 대전해 판 길이와 기물 승률 확인
```

## 구조
- `shared/` 전투 엔진(sim), AI(bot), 맵 25종(maps), 수치(data). 서버와 브라우저가 같이 씁니다.
- `client/` 화면, 그림, 소리, 메뉴
- `server/` 매칭, 방, 온라인 전투, 클라우드 저장
- `public/index.html` 묶인 결과물 (Render가 이 파일을 그대로 보냅니다)

## 배포 (Render)
`render.yaml` 로 바로 배포됩니다. `FIREBASE_SERVICE_ACCOUNT` 에 Firebase 서비스 계정 키 JSON을 넣으면 클라우드 기록이 영구 저장됩니다. 비워 두면 서버가 다시 켜질 때 클라우드 기록이 지워집니다.
