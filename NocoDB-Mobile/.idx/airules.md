# NocoDB Mobile — AI 어시스턴트 규칙

## 프로젝트 개요
NocoDB + Airtable 스타일의 React Native(Expo) 모바일 데이터베이스 앱.

## 기술 스택
- **Framework**: React Native + Expo SDK 56
- **Language**: TypeScript
- **State**: Zustand
- **DB**: expo-sqlite (native) / localStorage (web)
- **Navigation**: 커스텀 스택 (App.tsx)
- **Styling**: StyleSheet API (Airtable 디자인 시스템)

## 주요 디렉토리
- `src/types/` — 타입 정의 (25개 필드타입, 7개 뷰타입)
- `src/db/` — SQLite 쿼리/스키마
- `src/store/` — Zustand 전역 상태
- `src/components/` — 컴포넌트 (views/, common/, toolbar/, record/, field/)
- `src/screens/` — 화면 (Home, Base, Table, Automations)

## 코딩 컨벤션
- 함수형 컴포넌트 + hooks
- StyleSheet.create() 사용 (인라인 스타일 지양)
- colors/spacing/typography는 `src/components/common/theme.ts` 참조
- 아이콘은 `src/components/common/icons.tsx`의 `FieldTypeIcon`, `ViewTypeIcon` 사용

## 실행
```bash
npx expo start          # QR 코드 (Expo Go)
npx expo start --web    # 브라우저 미리보기
```
