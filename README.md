# HairStyle AI Preview

미용실 가기 전, 나에게 가장 잘 어울리는 헤어스타일을 AI로 미리 확인해보세요.

## 주요 기능
- **AI 얼굴형 분석**: 정면 사진을 통해 얼굴형을 분석하고 특징을 설명해줍니다.
- **맞춤형 헤어스타일 추천**: 분석된 얼굴형에 가장 잘 어울리는 스타일 3가지를 제안합니다.
- **헤어스타일 미리보기**: 추천 스타일 또는 직접 업로드한 스타일을 본인 사진에 합성해볼 수 있습니다.
- **실시간 염색 시뮬레이션**: 12가지 다양한 컬러로 머리색을 변경해볼 수 있습니다.

## 기술 스택
- **Frontend**: React, Vite, Tailwind CSS, Framer Motion
- **AI**: Google Gemini API (@google/genai)

## GitHub Pages 배포 방법

이 프로젝트는 GitHub Actions를 통해 자동으로 GitHub Pages에 배포되도록 설정되어 있습니다.

### 1. 저장소 설정
1. 이 코드를 본인의 GitHub 저장소에 업로드합니다.
2. GitHub 저장소의 **Settings > Secrets and variables > Actions** 메뉴로 이동합니다.
3. **New repository secret**을 클릭하고 다음을 추가합니다:
   - Name: `GEMINI_API_KEY`
   - Value: 본인의 [Google AI Studio](https://aistudio.google.com/app/apikey) API 키

### 2. 배포 확인
1. 코드를 `main` 브랜치에 push하면 GitHub Actions가 자동으로 빌드 및 배포를 시작합니다.
2. 배포가 완료되면 저장소의 **Settings > Pages** 메뉴에서 생성된 URL을 확인할 수 있습니다.

## 로컬 실행 방법

1. 저장소 클론:
   ```bash
   git clone <your-repo-url>
   cd hairstyle-ai-preview
   ```

2. 의존성 설치:
   ```bash
   npm install
   ```

3. 환경 변수 설정:
   `.env` 파일을 생성하고 API 키를 입력합니다:
   ```env
   VITE_GEMINI_API_KEY=your_api_key_here
   ```

4. 실행:
   ```bash
   npm run dev
   ```

## 주의사항
- 본 서비스는 브라우저에서 직접 Gemini API를 호출합니다. 공개된 사이트에서는 API 키 보안에 유의하세요. (GitHub Actions 빌드 시 시크릿을 사용하므로 소스 코드에는 노출되지 않습니다.)
