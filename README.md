# Study Spark — #BuildHybridAI 2026

Study Spark helps adult learners turn class, career, and personal study notes into clear explanations, compact study guides, and quick quizzes. It uses Firebase AI Logic hybrid inference: it tries Chrome's on-device model when supported, then falls back to a cloud-hosted model. The app labels the source used for each answer.

## What we built during the hackathon

- A web study workspace for pasting notes and choosing an explanation, study guide, or quiz.
- Firebase AI Logic hybrid inference using PREFER_ON_DEVICE with an explicit cloud fallback model.
- On-device model preparation started from the learner's action, with progress feedback.
- A clear answer-source label showing whether an answer came from the device or the cloud.
- A privacy notice explaining cloud fallback and an 18+ entry gate for the applicable Gemini terms.
- Local-browser note storage, a responsive layout, example topics, and a beginner-friendly setup guide.

## Privacy and age requirement

Study Spark is intended for adults aged 18 and older. Notes are stored in the current browser. When cloud fallback is used, the prompt and notes are sent to Google's model. The free Gemini API tier may use submitted prompts and responses to improve Google products, and human reviewers may process them. Do not submit personal, sensitive, or confidential information.

## Firebase and platform

- Platform: Web, intended for Chrome Desktop.
- AI: Firebase AI Logic with PREFER_ON_DEVICE hybrid inference and cloud fallback.
- Protection: Firebase App Check with reCAPTCHA Enterprise in production. Local development uses a separately registered App Check debug token; never publish it.
- The Firebase AI Logic SDK is imported and called in src/firebase.ts.

On-device inference depends on Chrome Desktop 139 or newer, supported Prompt API availability, enabled browser settings, and device capability. The initial model download can take several minutes. If on-device inference is unavailable, the cloud fallback needs an internet connection.

## Run it locally

1. Install Node.js 20 or newer.
2. Create a Firebase project and enable Firebase AI Logic with the Gemini Developer API.
3. Register a Firebase Web app. Copy .env.example to .env.local and fill in the Firebase configuration values.
4. Configure App Check for the web app and add the reCAPTCHA Enterprise site key to VITE_RECAPTCHA_SITE_KEY. Keep App Check enforced for Firebase AI Logic.
5. Start the app with npm install and npm run dev, then open the local address in Chrome Desktop.
6. For localhost only, copy the App Check debug token from the browser console and register it in Firebase Console. Add that token to VITE_FIREBASE_APPCHECK_DEBUG_TOKEN in your local .env.local file, then restart the development server. Keep the token private and out of source control.

## License

This project is released under the Apache License 2.0. See LICENSE.

## Submission checklist

- Public source repository with open-source license: this repository.
- Public HTTPS demo: to be added after deployment.
- Public YouTube demo, 3 minutes or shorter, in English or with English subtitles: to be added.
- Devpost project write-up: describe the problem, value, functionality, Firebase AI Logic use, AI tools, and work completed during the submission period.
- Deadline: November 30, 2026 at 2:00 p.m. Pacific Time (11:00 p.m. Lagos time).
