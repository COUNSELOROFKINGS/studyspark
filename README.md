# Study Spark — #BuildHybridAI 2026

Study Spark helps adult learners (18+) turn university, career, or personal study notes into a simpler explanation, a short study guide, or a mini quiz. It uses Firebase AI Logic hybrid inference: try the Chrome on-device model first, then use Firebase's cloud model when needed. The interface shows which source answered.

The Gemini API terms require this app to be for adults. Study Spark asks visitors to confirm they are 18 or older. Notes are saved only in the browser's local storage. Before each AI request, Study Spark explains that notes may be sent to Google on cloud fallback. The free Gemini API tier may use submitted prompts and responses to improve Google products, and human reviewers may process them. Users should not submit sensitive, confidential, or personal information.

## What Study Spark can do

- Type or speak a study question or notes, then review and edit the transcript.
- See a live frequency bar display and relative sound level while speaking; audio is analyzed in the browser and the microphone stops when listening ends.
- Choose a simple explanation, a study guide, or a short quiz.
- Try Firebase AI Logic's on-device model first, with cloud fallback when needed.
- See which source produced each answer.

Voice input uses the browser's speech-recognition service, which may process audio online. Learners can review the transcript before choosing to send their notes to the AI feature.

## Challenge-fit checklist

- Web/Chrome app using Firebase AI Logic hybrid inference.
- Uses the Firebase AI Logic SDK at runtime with PREFER_ON_DEVICE.
- Calls initializeDeviceModel after a learner taps the action button.
- Displays whether a response came from ON_DEVICE or IN_CLOUD inference.
- App Check is implemented in the client and must be initialized and enforced in the Firebase project; debug mode is for local development only.
- Keep a record of what was built during the contest submission period.
- Public GitHub/GitLab repository and open-source license are required.
- Add the project description and a public YouTube demo up to three minutes, in English or with English subtitles.

The four judging criteria are equally weighted: technological implementation, design, potential impact, and idea quality. The app is intentionally focused so its central user flow is easy to demonstrate.

Submission deadline: November 30, 2026 at 2:00 p.m. Pacific Time (11:00 p.m. Lagos time).

## Local setup

1. Install Node.js 20 or newer.
2. Create a Firebase project and enable Firebase AI Logic with the Gemini Developer API.
3. Register a Web app in Firebase and copy its configuration values into a new .env.local file, using .env.example as the template.
4. Set up App Check for the web app and add its site key in .env.local as VITE_RECAPTCHA_SITE_KEY. Keep App Check enforced for Firebase AI Logic.
5. For local development, run the app once, copy the App Check debug token from the browser console, and register it in Firebase Console. Never share or publish that debug token.
6. Run npm install, then npm run dev, and open the local address in Chrome Desktop 139 or newer.

On-device web inference depends on Chrome Desktop 139 or newer, its Prompt API, and device support. The first model download may take several minutes. Firebase AI Logic's PREFER_ON_DEVICE mode automatically falls back to a cloud model when local inference is unavailable. Cloud fallback needs an internet connection and sends the notes in the request to Google.

## Deploy and submit

- Deploy the built app to a public HTTPS URL, such as Firebase Hosting.
- Verify the public demo link works and is free to access.
- Make the source repository public and include the Apache 2.0 license.
- Upload a public YouTube demo of no more than three minutes.
- Write the Devpost description in English: problem, solution, features, Firebase AI Logic use, AI tools/services, value, and what was built during the contest.
- Keep the demo available during judging.
