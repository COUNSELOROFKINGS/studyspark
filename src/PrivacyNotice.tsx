import { LockKeyhole } from 'lucide-react'
import './privacy-notice.css'

export default function PrivacyNotice() {
  return (
    <aside className="privacy-strip" aria-label="Notes and privacy information">
      <LockKeyhole size={15} />
      <span><strong>Your notes save in this browser.</strong> On cloud fallback, notes are sent to Google. The free API may use prompts and answers to improve services and human reviewers may process them. Avoid personal, sensitive, or confidential information.</span>
    </aside>
  )
}
