# 2026 산위의마을 2-1 산타시티 · 크리스마스마켓

[갤러리](https://dziner.github.io/christmas2026/) · [Google Drive 원본](https://drive.google.com/drive/folders/1RrQFLrb-0FTmhHwxrSFSx6ZfeGxOIjkd)

React, Vite, Tailwind CSS, shadcn 스타일의 Radix UI 컴포넌트와 react-photo-album을 사용합니다. 사진과 영상은 원본을 Drive에 보관하고, 공개 카탈로그에는 파일 ID와 표시용 정보만 포함합니다. 갤러리는 뷰포트 근처의 작은 썸네일을 먼저 불러온 뒤 필요한 해상도로 확대합니다. 원본 영상 스트리밍과 ZIP 다운로드는 별도의 무상태 Cloudflare Worker를 거칩니다. Worker에는 원본 파일을 별도로 저장하지 않습니다.

## 개발

```sh
npm ci
npm run dev
npm run build
```

GitHub Actions가 `main` 변경을 GitHub Pages에 자동 배포합니다. 동기화 프로그램은 Drive에 새 자료가 올라갈 때 공개 카탈로그를 갱신합니다. 소스와 로컬 보관 파일, 사용자 인증 정보는 별도입니다.

## 배경음악

현재 배경음악은 미 공군 군악대의 전문 재즈 밴드 Airmen of Note가 녹음한 크리스마스 연주곡입니다. [공식 음원 목록](https://www.music.af.mil/USAFBand/Multimedia/The-Airmen-of-Note-Holiday-Music/)에서 Air Force Arranged/Public Domain으로 표시한 자료를 사용합니다. [미 공군의 재배포 안내](https://www.af.mil/Disclaimer/)에 따라 연주자와 원본 출처를 표기합니다.

| 곡 | 앨범 | 원본 음원 |
| --- | --- | --- |
| It Came Upon the Midnight Clear | Do You Hear What I Hear (2002) | [MP3](https://media.defense.gov/2017/Oct/07/2001824384/-1/-1/1/06%20-%20IT%20CAME%20UPON%20THE%20MIDNIGHT%20CLEAR.MP3) |
| O Christmas Tree | A Holiday Note From Home (2005) | [MP3](https://media.defense.gov/2017/Oct/11/2001825779/-1/-1/1/05.%20O%20CHRISTMAS%20TREE.MP3) |
| Away in a Manger | Christmas Time Is Here (1998) | [MP3](https://media.defense.gov/2017/Oct/11/2001825758/-1/-1/1/10.%20AWAY%20IN%20A%20MANGER.MP3) |
| Up on the Housetop | Cool Yule (2011) | [MP3](https://media.defense.gov/2017/Oct/11/2001825819/-1/-1/1/03.%20UP%20ON%20THE%20HOUSETOP.MP3) |

웹 재생용으로 MP3를 다시 인코딩했습니다. 음원 출처와 연주자 정보를 보존했습니다. 이전 버전의 MIDI 연주곡 제작 스크립트는 변경 이력 확인을 위해 남겨 두었습니다.
