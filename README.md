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

`public/music/`의 연주곡은 `scripts/render-music.swift`로 직접 편곡하고 생성했습니다. 전통 캐럴 선율과 독립 창작 선율을 사용하며 기존 상업 녹음을 포함하지 않습니다.
