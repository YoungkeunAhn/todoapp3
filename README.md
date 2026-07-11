# 카테고리 Todo 웹앱

Supabase의 `categories`, `todos` 테이블을 사용해 카테고리별 할 일을 관리하는 정적 웹앱입니다.
GitHub Pages에 바로 배포할 수 있도록 HTML, CSS, JavaScript만 사용했습니다.

## 1. Supabase 테이블 만들기

1. Supabase 프로젝트를 엽니다.
2. SQL Editor로 이동합니다.
3. `docs/테이블-생성-SQL.sql` 내용을 붙여넣고 실행합니다.
4. `categories`, `todos` 테이블과 RLS policy, 테스트 데이터가 생성되었는지 확인합니다.
5. `docs/category_stats-View-SQL.sql` 내용을 붙여넣고 실행합니다.
6. `category_stats` View가 조회되는지 확인합니다.

## 2. 필요한 파일

- `index.html`: 화면 구조
- `styles.css`: 화면 디자인
- `app.js`: Supabase 연결과 Todo 동작
- `docs/테이블-생성-SQL.sql`: Supabase 테이블 생성 SQL
- `docs/category_stats-View-SQL.sql`: 카테고리별 통계 View 생성 SQL

## 3. Supabase 접속 정보 설정

`app.js` 파일 맨 위의 값을 본인 Supabase 프로젝트 값으로 바꿉니다.

```js
const SUPABASE_URL = "본인 Supabase Project URL";
const SUPABASE_ANON_KEY = "본인 Supabase anon public key";
```

Supabase Dashboard의 Project Settings > API에서 확인할 수 있습니다.

## 4. 실행 방법

별도 설치는 필요하지 않습니다.

방법 1:

1. `index.html` 파일을 브라우저로 엽니다.

방법 2:

1. VS Code를 사용한다면 Live Server 확장으로 `index.html`을 실행합니다.

## 5. 주요 기능

- 카테고리 추가와 조회
- 할 일 추가와 조회
- `todos.category_id`와 `categories.id` JOIN 결과로 카테고리 이름 표시
- 완료 체크와 완료 해제
- 할 일 삭제
- 밀린 할 일, 오늘 할 일, 다가오는 할 일 구분
- 오늘, 이전, 다음, 직접 선택으로 기준 날짜 이동
- 선택한 날짜 기준으로 밀린 할 일과 선택한 날짜 할 일 구분
- 완료하지 않은 과거 날짜 할 일 계속 표시
- 카테고리별 남은 할 일 개수 표시
- 카테고리별 평균 달성속도 표시
- 전체/완료/남은 할 일과 평균 달성속도를 볼 수 있는 통계 화면
- `category_stats` View를 일반 테이블처럼 조회해 통계 표시

## 6. GitHub Pages 배포

1. GitHub 저장소에 `index.html`, `styles.css`, `app.js`를 올립니다.
2. GitHub 저장소 Settings > Pages로 이동합니다.
3. Branch를 선택하고 저장합니다.
4. 배포 주소에서 앱이 열리는지 확인합니다.
