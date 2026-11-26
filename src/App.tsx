import { useEffect, useRef, useState } from 'react'
import { BookOpen, Check, Cloud, Copy, FileText, Lightbulb, LoaderCircle, LockKeyhole, Mic, MicOff, Sparkles, Wifi, WandSparkles } from 'lucide-react'
import { appCheckConfigured, firebaseConfigured, makeStudyAid } from './firebase'
import AgeGate from './AgeGate'
import PrivacyNotice from './PrivacyNotice'

type Action = 'explain' | 'guide' | 'quiz'
type Source = 'ON_DEVICE' | 'IN_CLOUD' | 'UNKNOWN'

type SpeechResultEvent = {
  resultIndex: number
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>
}

type SpeechRecognitionLike = {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((event: SpeechResultEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike
  webkitSpeechRecognition?: new () => SpeechRecognitionLike
}

const samples = [
  { name: 'Biology', notes: 'Photosynthesis is how plants turn sunlight into food. In their leaves, chlorophyll captures sunlight. Plants combine water from the soil with carbon dioxide from the air to make glucose, which stores energy. Oxygen is released as a by-product.' },
  { name: 'Climate', notes: 'The greenhouse effect happens when gases in Earth’s atmosphere trap heat. Carbon dioxide, methane, and water vapor are greenhouse gases. Human activities such as burning fossil fuels increase their levels and contribute to global warming.' },
  { name: 'History', notes: 'The printing press, developed in Europe by Johannes Gutenberg around 1440, made books faster and cheaper to produce. This helped ideas spread widely, increased literacy, and supported major changes in education, science, and religion.' },
]

const prompts: Record<Action, string> = {
  explain: 'Explain these notes in simple, friendly language. Keep the important facts. Use a short title and clear bullet points.',
  guide: 'Turn these notes into a concise study guide. Include the main idea, key facts, and one helpful memory tip.',
  quiz: 'Create three short quiz questions from these notes, then include a clearly labeled answer key.',
}

function App() {
  const [notes, setNotes] = useState(() => localStorage.getItem('study-spark-notes') ?? '')
  const [action, setAction] = useState<Action>('explain')
  const [answer, setAnswer] = useState('')
  const [source, setSource] = useState<Source | null>(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)
  const [adultConfirmed, setAdultConfirmed] = useState(() => sessionStorage.getItem('study-spark-adult-confirmed') === 'yes')
  const [listening, setListening] = useState(false)
  const [voiceMessage, setVoiceMessage] = useState('')
  const [audioLevels, setAudioLevels] = useState<number[]>(Array.from({ length: 24 }, () => 0.08))
  const [audioLoudness, setAudioLoudness] = useState(0)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const voiceBaseNotesRef = useRef('')
  const audioContextRef = useRef<AudioContext | null>(null)
  const microphoneStreamRef = useRef<MediaStream | null>(null)
  const audioFrameRef = useRef<number | null>(null)
  const speechSupported = typeof window !== 'undefined' && Boolean((window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition)

  useEffect(() => () => {
    const recognition = recognitionRef.current
    if (recognition) {
      recognition.onend = null
      recognition.onerror = null
      recognition.onresult = null
      recognition.abort()
    }
    stopAudioMeter(false)
  }, [])

  useEffect(() => {
    if (notes) localStorage.setItem('study-spark-notes', notes)
    else localStorage.removeItem('study-spark-notes')
  }, [notes])

  if (!adultConfirmed) {
    return <AgeGate onConfirm={() => { sessionStorage.setItem('study-spark-adult-confirmed', 'yes'); setAdultConfirmed(true) }} />
  }

  async function generate() {
    const cleaned = notes.trim()
    if (!cleaned) return
    const maySendToCloud = window.confirm('Study Spark tries on-device AI first. If it needs cloud help, these notes will be sent to Google. On the free Gemini API tier, Google may use prompts and answers to improve its services, and human reviewers may process them. Do not include personal, sensitive, or confidential information. Continue with these notes?')
    if (!maySendToCloud) return
    setBusy(true)
    setError('')
    setAnswer('')
    setSource(null)
    setProgress(null)
    try {
      const result = await makeStudyAid(prompts[action] + '\n\nStudy notes:\n' + cleaned, setProgress)
      setAnswer(result.text)
      setSource(result.source)
    } catch (err) {
      const message = err instanceof Error ? err.message : ''
      setError(/app.?check token is invalid/i.test(message)
        ? 'Firebase has not approved this local preview yet. I’m finishing a one-time setup so the AI can answer here.'
        : 'Study Spark could not get an AI answer just now. Please try again in a moment.')
    } finally {
      setBusy(false)
    }
  }

  async function copyAnswer() {
    await navigator.clipboard.writeText(answer)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  function chooseSample(text: string) {
    setNotes(text); setAnswer(''); setError(''); setSource(null)
  }

  function stopAudioMeter(updateDisplay = true) {
    if (audioFrameRef.current !== null) cancelAnimationFrame(audioFrameRef.current)
    audioFrameRef.current = null
    microphoneStreamRef.current?.getTracks().forEach(track => track.stop())
    microphoneStreamRef.current = null
    const context = audioContextRef.current
    audioContextRef.current = null
    if (context && context.state !== 'closed') void context.close()
    if (updateDisplay) {
      setAudioLevels(Array.from({ length: 24 }, () => 0.08))
      setAudioLoudness(0)
    }
  }

  async function startAudioMeter() {
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) throw new Error('Microphone audio measurement is not supported in this browser.')
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    microphoneStreamRef.current = stream
    const context = new AudioContext()
    audioContextRef.current = context
    if (context.state === 'suspended') await context.resume()
    const analyser = context.createAnalyser()
    analyser.fftSize = 512
    const input = context.createMediaStreamSource(stream)
    input.connect(analyser)
    const spectrum = new Uint8Array(analyser.frequencyBinCount)
    const waveform = new Uint8Array(analyser.fftSize)
    const updateMeter = () => {
      analyser.getByteFrequencyData(spectrum)
      analyser.getByteTimeDomainData(waveform)
      const bars = Array.from({ length: 24 }, (_, index) => {
        const start = Math.floor(index * spectrum.length / 24)
        const end = Math.max(start + 1, Math.floor((index + 1) * spectrum.length / 24))
        const average = spectrum.slice(start, end).reduce((sum, value) => sum + value, 0) / (end - start)
        return Math.max(0.08, average / 255)
      })
      const rms = Math.sqrt(waveform.reduce((sum, value) => sum + (value - 128) ** 2, 0) / waveform.length) / 128
      setAudioLevels(bars)
      setAudioLoudness(Math.min(1, rms * 2.5))
      audioFrameRef.current = requestAnimationFrame(updateMeter)
    }
    updateMeter()
  }

  async function toggleVoiceInput() {
    if (listening) {
      recognitionRef.current?.stop()
      setListening(false)
      stopAudioMeter()
      setVoiceMessage('Voice input stopped. You can edit the words before using them.')
      return
    }

    const SpeechRecognition = (window as SpeechWindow).SpeechRecognition || (window as SpeechWindow).webkitSpeechRecognition
    if (!SpeechRecognition) {
      setVoiceMessage('Voice typing is not available in this browser. You can use your device’s keyboard microphone or type your notes.')
      return
    }

    const recognition = new SpeechRecognition()
    voiceBaseNotesRef.current = notes.trimEnd()
    recognition.lang = navigator.language || 'en-US'
    recognition.interimResults = true
    recognition.continuous = false
    recognition.onresult = event => {
      const spokenWords = Array.from(event.results)
        .map(result => result[0]?.transcript ?? '')
        .join('')
        .trim()
      if (spokenWords) {
        const base = voiceBaseNotesRef.current
        setNotes(base ? `${base}\n${spokenWords}` : spokenWords)
      }
    }
    recognition.onerror = event => {
      setListening(false)
      stopAudioMeter()
      setVoiceMessage(event.error === 'not-allowed'
        ? 'Microphone access is off. Allow it in your browser settings, then try again.'
        : 'I could not hear that clearly. Please try again or type your notes.')
    }
    recognition.onend = () => {
      setListening(false)
      stopAudioMeter()
      recognitionRef.current = null
      setVoiceMessage(current => current.startsWith('Listening')
        ? 'Voice input ended. Review or edit the words before continuing.'
        : current)
    }
    recognitionRef.current = recognition
    setVoiceMessage('Waiting for microphone permission…')
    setListening(true)
    try {
      await startAudioMeter()
      setVoiceMessage('Listening… Speak your question or notes, then pause.')
      recognition.start()
    } catch (err) {
      stopAudioMeter()
      setListening(false)
      recognitionRef.current = null
      setVoiceMessage(err instanceof Error && /not.?allowed|permission/i.test(err.message)
        ? 'Microphone access is off. Allow it in your browser settings, then try again.'
        : 'The microphone could not start. Please try again or type your notes.')
    }
  }

  const actions = [
    { id: 'explain' as const, label: 'Explain simply', icon: Lightbulb },
    { id: 'guide' as const, label: 'Study guide', icon: BookOpen },
    { id: 'quiz' as const, label: 'Make a quiz', icon: Check },
  ]

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Study Spark home"><span className="brand-icon"><Sparkles size={18} /></span><span>study<span className="brand-accent">spark</span></span></a>
        <div className="topbar-right"><span className="live-dot" /> YOUR PERSONAL STUDY SPACE</div>
      </header>
      <PrivacyNotice />
      <main id="top">
        <section className="hero">
          <div className="eyebrow"><span className="eyebrow-spark">✦</span> A SMALLER STEP TO BIGGER AHA MOMENTS</div>
          <h1>Make your notes<br /><span>make sense.</span></h1>
          <p>Turn class notes into clear explanations, helpful study guides, and quick quizzes—right when you need them.</p>
          <div className="privacy-note"><LockKeyhole size={14} />Your device tries first. If needed, your notes may be sent to Google’s cloud model.</div>
        </section>

        <section className="workspace">
          <div className="section-heading"><div><div className="section-kicker">YOUR WORKSPACE</div><h2>What are we learning today?</h2></div><span className="draft-badge"><span /> Ready when you are</span></div>
          <div className="work-grid">
            <section className="input-card">
              <div className="card-head"><div className="card-title"><span className="icon-tile lilac"><FileText size={17} /></span><div><h3>Your notes</h3><p>Paste a lesson, notes, or a topic</p></div></div><span className="soft-tag">STEP 01</span></div>
              <div className="notes-input-wrap">
                <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Paste your notes or ask a question…&#10;&#10;Or choose a sample topic below to try Study Spark." aria-label="Your study notes or question" />
                <button className={'voice-button ' + (listening ? 'listening' : '')} onClick={toggleVoiceInput} aria-label={listening ? 'Stop voice input' : 'Speak your question or notes'} aria-pressed={listening} title={listening ? 'Stop listening' : 'Speak your question or notes'}>
                  {listening ? <MicOff size={15} /> : <Mic size={15} />}
                  <span>{listening ? 'Stop' : 'Speak'}</span>
                </button>
              </div>
              {listening && <div className="audio-meter" role="img" aria-label={`Live sound frequency bars, relative loudness ${Math.round(audioLoudness * 100)} percent`}><span className="audio-meter-label">LIVE SOUND</span><div className="audio-bars">{audioLevels.map((level, index) => <span key={index} style={{ height: `${Math.max(4, level * 32)}px` }} />)}</div><span className="audio-meter-level">{Math.round(audioLoudness * 100)}%</span></div>}
              <div className="voice-helper" aria-live="polite">{voiceMessage || (speechSupported ? 'Tap Speak to dictate. Live bars measure sound in this browser. Speech recognition may process audio online.' : 'Voice typing depends on your browser; your keyboard microphone may also work.')}</div>
              <div className="input-foot"><span>{notes.length} characters</span><button className="text-button" onClick={() => chooseSample('')}>Clear notes</button></div>
              <div className="sample-area"><div className="samples-label">NEED A STARTING POINT?</div><div className="sample-buttons">{samples.map(sample => <button key={sample.name} onClick={() => chooseSample(sample.notes)}>{sample.name}<span>↗</span></button>)}</div></div>
              <div className="divider" />
              <div className="actions-label">HOW DO YOU WANT TO LEARN?</div>
              <div className="action-row" role="group" aria-label="Study action">{actions.map(({ id, label, icon: Icon }) => <button key={id} className={'action-chip ' + (action === id ? 'selected' : '')} onClick={() => setAction(id)}><Icon size={15} />{label}</button>)}</div>
              <button className="primary-button" disabled={!notes.trim() || busy} onClick={() => void generate()}>{busy ? <><LoaderCircle className="spin" size={17} /> Thinking…</> : <><Sparkles size={16} /> Make it click <span>→</span></>}</button>
              <div className="mode-note"><Wifi size={13} />First try on this device, then cloud fallback if needed.</div>
            </section>

            <section className={'answer-card ' + (answer ? 'has-answer' : '')} aria-live="polite">
              <div className="card-head answer-head"><div className="card-title"><span className="icon-tile mint"><Sparkles size={17} /></span><div><h3>Your study buddy</h3><p>A little help to understand a lot</p></div></div>{source && <span className={'source-pill ' + (source === 'ON_DEVICE' ? 'local' : 'cloud')}>{source === 'ON_DEVICE' ? <><LockKeyhole size={12} /> On this device</> : source === 'IN_CLOUD' ? <><Cloud size={13} /> Cloud assist</> : 'AI answered'}</span>}</div>
              {busy && <div className="progress-message"><span className="loader-ring" />{progress !== null && progress < 1 ? 'Getting local AI ready · ' + Math.round(progress * 100) + '%' : 'Finding a clear way to explain it…'}<small>The on-device model may take a little while the first time.</small></div>}
              {answer ? <div className="answer-content"><div className="answer-text">{answer}</div><button className="copy-button" onClick={() => void copyAnswer()}>{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? 'Copied' : 'Copy answer'}</button></div> : !busy && <div className="empty-state"><div className="empty-art"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><div className="art-spark spark-a">✦</div><div className="art-spark spark-b">✧</div><div className="art-book"><BookOpen size={34} strokeWidth={1.6} /></div></div><h3>Your “aha!” moment is waiting</h3><p>Drop in some notes, pick how you’d like to learn, and Study Spark will help make it click.</p><div className="empty-points"><span><Check size={13} />Clear explanations</span><span><Check size={13} />Quick revision</span><span><Check size={13} />Made for you</span></div></div>}
              {error && <div className="error-box" role="alert">{error}</div>}
              {(!firebaseConfigured || !appCheckConfigured) && <div className="setup-hint"><span className="setup-dot" />{!firebaseConfigured ? 'Firebase connection needed' : 'App Check setup needed'}<span className="setup-separator">·</span><a href="#setup-guide">See setup steps</a></div>}
            </section>
          </div>
        </section>

        <section className="how-section"><div className="how-heading"><div className="section-kicker">SIMPLE AS 1, 2, 3</div><h2>Learning, with less friction</h2></div><div className="steps-grid"><article className="step-card"><span className="step-number">01</span><span className="step-icon lavender"><FileText size={18} /></span><h3>Bring your notes</h3><p>Paste a class, a chapter, or a tricky concept.</p></article><article className="step-card"><span className="step-number">02</span><span className="step-icon peach"><WandSparkles size={18} /></span><h3>Choose your style</h3><p>Get a plain explanation, a tidy guide, or a quiz.</p></article><article className="step-card"><span className="step-number">03</span><span className="step-icon blue"><Check size={18} /></span><h3>See what sticks</h3><p>Get a helpful answer, with on-device AI when supported.</p></article></div></section>
        {(!firebaseConfigured || !appCheckConfigured) && <section className="setup-guide" id="setup-guide"><div className="section-kicker">ONE-TIME SETUP</div><h2>Switch on your AI study buddy</h2><p>These account settings are needed before Study Spark can answer questions.</p><div className="setup-steps"><article><span>01</span><div><strong>Create a Firebase project</strong><small>Start with Google’s free setup. Billing is not needed for the contest’s basic text demo.</small><a href="https://console.firebase.google.com/" target="_blank" rel="noreferrer">Open Firebase Console ↗</a></div></article><article><span>02</span><div><strong>Turn on Firebase AI Logic</strong><small>Choose Gemini Developer API, register a Web app, and copy its configuration values into the local settings file.</small></div></article><article><span>03</span><div><strong>Protect it with App Check</strong><small>Register a Fraud Defense (reCAPTCHA Enterprise) site key for production, and a separate local debug token for localhost previews.</small></div></article></div><div className="setup-note"><LockKeyhole size={14} />The local settings file is excluded from GitHub. Never publish your debug token.</div></section>}
        <section className="rules-card"><div className="rules-icon"><Check size={16} /></div><div><strong>Built for the challenge</strong><span>Firebase AI Logic hybrid inference · Web/Chrome · Clear source label</span></div><span className="rules-tag">#BUILDHYBRIDAI</span></section>
        <footer><span className="footer-brand"><Sparkles size={14} /> study<span>spark</span></span><span>A little clarity goes a long way.</span><span className="footer-firebase">Built with Firebase AI Logic</span></footer>
      </main>
    </div>
  )
}

export default App
