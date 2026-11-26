import { initializeApp } from 'firebase/app'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from 'firebase/ai'

declare global {
  interface Window { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string }
}

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const firebaseConfigured = Object.values(config).every(Boolean)
export const appCheckConfigured = Boolean(import.meta.env.VITE_RECAPTCHA_SITE_KEY)
let model: ReturnType<typeof getGenerativeModel> | null = null
let startedLocalModel = false

if (firebaseConfigured) {
  const app = initializeApp(config)
  if (appCheckConfigured) {
    if (import.meta.env.DEV) {
      window.FIREBASE_APPCHECK_DEBUG_TOKEN = import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN || true
    }
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(import.meta.env.VITE_RECAPTCHA_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    })
  }
  const ai = getAI(app, { backend: new GoogleAIBackend() })
  model = getGenerativeModel(ai, {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams: { model: 'gemini-3.5-flash-lite' },
  })
}

export async function makeStudyAid(
  prompt: string,
  onProgress: (progress: number) => void,
): Promise<{ text: string; source: 'ON_DEVICE' | 'IN_CLOUD' | 'UNKNOWN' }> {
  if (!model) throw new Error('Firebase is not connected yet. Add your Firebase settings and try again.')
  if (!appCheckConfigured) throw new Error('App Check still needs its reCAPTCHA site key. See the setup guide.')
  if (!startedLocalModel) {
    startedLocalModel = true
    // Start model preparation from the button press. Requests can use cloud fallback while it downloads.
    model.initializeDeviceModel(onProgress).catch(() => { startedLocalModel = false })
  }
  const result = await model.generateContent(prompt)
  const inferenceSource = result.response.inferenceSource
  const source = inferenceSource === 'on_device' || inferenceSource === 'in_cloud'
    ? inferenceSource === 'on_device' ? 'ON_DEVICE' : 'IN_CLOUD'
    : 'UNKNOWN'
  return { text: result.response.text(), source }
}
