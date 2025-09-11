# Watt's Up(와썹) 
- 개요: 스마트싱스 데이터를 기반으로, 전력량 사용 패턴을 분석하여 맞춤형 전자기기를 추천하는 서비스입니다.
- 프론트엔드에서는 React, Typescript, TailwindCSS를 사용합니다.

### 핵심 기능
- 당일까지 사용한 전력량, 사용 요금 정보를 제공
- 일간 및 월간 전자기기별 전력 사용량 확인 가능
- 사용자 맞춤별 전자기기 추천

### 기술 스택
- 런타임/도구: Node.js, React, TypeScript, Vite
- UI/스타일: TailwindCSS, Recharts
- 상태/데이터: Zustand, TanStack Query, Axios

```markdown
app/
├─ App.tsx
├─ app.css
├─ main.tsx
├─ routes.ts
├─ features/
│  ├─ analytics/
│  ├─ appliances/
│  ├─ favorites/
│  ├─ recommendation/
│  └─ user/
│     ├─ application/
│     │  ├─ hooks/
│     │  │  └─ useUsers.ts
│     │  ├─ mappers/
│     │  │  └─ UserMapper.ts
│     │  └─ services/
│     │     └─ UserService.ts
│     ├─ domain/
│     │  └─ User.ts
│     └─ infrastructure/
│        ├─ api/
│        │  └─ userApi.ts
│        └─ dto/
│           └─ UserDto.ts
├─ presentation/
│  ├─ components/
│  │  ├─ atoms/
│  │  │  ├─ Badge.tsx
│  │  │  ├─ Button.tsx
│  │  │  ├─ Card.tsx
│  │  │  ├─ ImageCropper.tsx
│  │  │  ├─ ImageCroopper.module.css
│  │  │  ├─ index.ts
│  │  │  ├─ Input.tsx
│  │  │  ├─ Modal.tsx
│  │  │  └─ Select.tsx
│  │  ├─ molecules/
│  │  │  ├─ AppliancesList.tsx
│  │  │  ├─ AppliancesType.tsx
│  │  │  ├─ HeaderAlert.tsx
│  │  │  ├─ RecommendCard.tsx
│  │  │  └─ UserCard.tsx
│  │  ├─ organisms/
│  │  │  ├─ AdditionalInfo.tsx
│  │  │  ├─ everypages/
│  │  │  │  ├─ Footer.tsx
│  │  │  │  └─ Header.tsx
│  │  │  └─ MyAppliances.tsx
│  │  └─ templates/
│  │     └─ AppLayout.tsx
│  ├─ pages/
│  │  ├─ admin/
│  │  ├─ analyze/
│  │  ├─ home/
│  │  │  └─ home.tsx
│  │  ├─ login/
│  │  │  ├─ GroupCode.tsx
│  │  │  └─ Login.tsx
│  │  ├─ recommendation/
│  │  └─ user/
│  └─ stores/
│     └─ userStore.ts
└─ shared/
   ├─ constants/
   │  └─ url.ts
   ├─ domain/
   │  └─ pagination.ts
   ├─ infrastructure/
   │  └─ api/
   │     ├─ dto.ts
   │     └─ httpClient.ts
   └─ utils/
      ├─ dateUtils.ts
      ├─ fileUtils.ts
      └─ mergeProps.ts
```

### 실행 방법
사전 요구: Node.js 22, npm 10
```markdown
npm intall
npm run dev
```