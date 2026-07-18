# 🍚 여의도 조대리 — 밥약·고객 관리

## 🟢 3줄 요약

1. **영업인의 밥약(점심·저녁 식사 약속)**을 체계적으로 관리하는 웹 서비스입니다.
2. 구글 캘린더에서 일정을 자동으로 가져오고, 고객별 만남 횟수와 관리 주기를 추적합니다.
3. 회원가입만 하면 바로 쓸 수 있고, 내 데이터는 나만 볼 수 있습니다.

---

## 주요 기능

| 기능 | 설명 |
|------|------|
| **주간 보드** | 월~일 점심·저녁·골프 슬롯에 약속을 배치하고, 빈 슬롯을 한눈에 확인 |
| **구글 캘린더 연동** | 비공개 iCal 주소만 입력하면 일정이 자동 동기화 |
| **만남 대시보드** | 회사별·고객별 만남 횟수를 자동 집계 (전체/올해/90일 필터) |
| **고객 관리** | 리멤버 명함 가져오기, 관리 주기 설정, 마지막 식사일 추적 |
| **관리 알림** | 설정한 주기를 넘긴 고객을 빨간색으로 자동 표시 |
| **리멤버 가져오기** | 리멤버 앱에서 내보낸 .xlsx/.csv 파일을 업로드하면 고객 목록에 자동 병합 |

---

## 기술 스택

- **프론트엔드**: Next.js 16 (App Router, TypeScript, Tailwind CSS)
- **백엔드/DB**: Supabase (PostgreSQL + Row Level Security = 사용자별 데이터 완전 격리)
- **인증**: Google OAuth + 이메일 매직 링크 (Supabase Auth)
- **배포**: Vercel 권장

---

## 설치 및 배포 가이드

### 1단계: Supabase 프로젝트 만들기

1. [supabase.com](https://supabase.com)에 가입하고, **New Project** 버튼을 눌러 프로젝트를 만듭니다.
2. 프로젝트가 만들어지면, 왼쪽 메뉴에서 **SQL Editor**를 클릭합니다.
3. 이 저장소의 `supabase/schema.sql` 파일 내용을 전체 복사해서 붙여넣고 **Run** 버튼을 누릅니다.
   - 이렇게 하면 고객(clients), 약속(meals), 설정(settings) 테이블이 만들어지고 보안 정책(RLS = Row Level Security, 내 데이터만 나에게 보이게 하는 장치)이 설정됩니다.

### 2단계: Google 로그인 설정 (OAuth)

1. [Google Cloud Console](https://console.cloud.google.com)에서 프로젝트를 만듭니다.
2. **APIs & Services > Credentials** 에서 **OAuth 2.0 Client ID**를 만듭니다.
   - Application type: **Web application**
   - Authorized redirect URIs에 다음을 추가합니다:
     ```
     https://YOUR-PROJECT.supabase.co/auth/v1/callback
     ```
     (`YOUR-PROJECT` 부분은 Supabase 대시보드 Settings > API에서 확인)
3. Client ID와 Client Secret을 복사합니다.
4. Supabase 대시보드에서 **Authentication > Providers > Google**을 켜고, Client ID/Secret을 붙여넣습니다.

### 3단계: 환경변수 설정

1. Supabase 대시보드 **Settings > API** 에서 다음 두 값을 복사합니다:
   - **Project URL** (예: `https://abc123.supabase.co`)
   - **anon public** 키 (긴 문자열)
2. `.env.example` 파일을 `.env.local`로 복사하고, 복사한 값을 채웁니다:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://abc123.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...긴문자열
   ```

### 4단계: 로컬에서 실행 확인

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000`을 열면 랜딩 페이지가 보입니다.

### 5단계: Vercel에 배포

1. [vercel.com](https://vercel.com)에 GitHub 계정으로 로그인합니다.
2. **Import Project**로 이 저장소를 연결합니다.
3. **Environment Variables**에 `.env.local`과 같은 값을 입력합니다.
4. **Deploy** 버튼을 누르면 배포가 완료됩니다.
5. 배포된 URL을 Google OAuth의 redirect URI에도 추가합니다:
   ```
   https://your-app.vercel.app/api/auth/callback
   ```

---

## 구글 캘린더 연동 방법

1. 앱에 로그인 후 **설정** 버튼을 누릅니다.
2. [구글 캘린더 웹](https://calendar.google.com) > 설정(톱니바퀴) > 내 캘린더 설정 > **통합** 탭
3. **"iCal 형식의 비공개 주소"** 를 복사합니다.
4. 앱 설정의 "iCal 주소" 칸에 붙여넣고 저장합니다.
5. 점심(11~15시)·저녁(17~22시)·골프(4~11시) 시간대의 일정이 자동 동기화됩니다.

---

## 리멤버 명함 가져오기

1. 리멤버 앱에서 명함을 **내보내기**(xlsx)합니다.
2. 앱에서 **📥 명함 가져오기** 버튼을 누르고 파일을 선택합니다.
3. 이름+휴대폰(또는 이름+회사)으로 동명이인을 구분합니다.
4. 기존 고객과 겹치면 **비어 있는 칸만 채우고**, 이미 입력한 데이터는 절대 건드리지 않습니다.

---

## 라이선스

MIT License
