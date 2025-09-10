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
├─ root.tsx                        
├─ routes.ts                      
├─ app.css                         
├─ features/                      
│  └─ user/                  
│     ├─ application/ services, mappers, hooks
│     ├─ domain/ User.ts, enums
│     └─ infrastructure/ api, dto
└─ presentation/              
   ├─ components/ atoms, molecules, organisms, templates
   ├─ pages/
   └─ stores/               
```

### 실행 방법
사전 요구: Node.js 22, npm 10

npm intall        # 또는 npm ci
npm run dev   # 개발 서버(기본 http://localhost:5173)