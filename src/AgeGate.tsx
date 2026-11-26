import { useState } from 'react'
import { BookOpen, LockKeyhole, Sparkles } from 'lucide-react'
import './age-gate.css'

type AgeGateProps = { onConfirm: () => void }

export default function AgeGate({ onConfirm }: AgeGateProps) {
  const [under18, setUnder18] = useState(false)

  return (
    <main className="age-gate-page">
      <section className="age-gate-card" role="dialog" aria-modal="true" aria-labelledby="age-gate-title">
        <span className="age-gate-icon"><BookOpen size={24} /></span>
        <div className="age-gate-brand"><Sparkles size={14} /> study<span>spark</span></div>
        {under18 ? (
          <>
            <h1 id="age-gate-title">This preview is for adults</h1>
            <p>Study Spark’s AI service is only for people aged 18 or older. Please close this page.</p>
          </>
        ) : (
          <>
            <p className="age-gate-eyebrow">A STUDY SPACE FOR ADULT LEARNERS</p>
            <h1 id="age-gate-title">Are you 18 or older?</h1>
            <p>Google’s Gemini API terms require this app to be for adults. Study Spark is designed for university, career, and personal learning.</p>
            <button className="age-gate-primary" onClick={onConfirm}>I’m 18 or older — continue</button>
            <button className="age-gate-secondary" onClick={() => setUnder18(true)}>I’m under 18</button>
          </>
        )}
        <div className="age-gate-foot"><LockKeyhole size={13} /> Your notes stay on this device unless cloud assistance is used.</div>
      </section>
    </main>
  )
}
