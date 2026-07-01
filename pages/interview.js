import { useState, useRef, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { JD } from '../lib/candidates';

const INACTIVITY_PROBE_MS = 3 * 60 * 1000;  // 3 min inactivity → probe
const MAX_ANSWER_TIME_MS  = 10 * 60 * 1000; // 10 min per question → close

// ─── Resume text input screen ─────────────────────────────────────────────────

function ResumeUpload({ onSubmit, loading }) {
  const [resume, setResume] = useState('');
  const [showJd, setShowJd] = useState(false);

  function handleSubmit() {
    if (!resume.trim() || loading) return;
    // Injection detection runs server-side in /api/parse-pdf and /api/interview
    onSubmit(resume.trim(), false);
  }

  return (
    <main className="interview-main">
      <div className="card" style={{ borderLeft: '3px solid #2563eb' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#2563eb', marginBottom: '6px' }}>
              Open Role
            </div>
            <div style={{ fontWeight: 700, fontSize: '1rem', color: '#1a1a1a' }}>Customer Success Manager</div>
            <div style={{ fontSize: '0.85rem', color: '#666', marginTop: '3px' }}>Kirana360 Technologies · Mumbai (Hybrid) · ₹12–18 LPA</div>
          </div>
          <button type="button" className="skill-add" style={{ whiteSpace: 'nowrap', marginTop: '2px' }} onClick={() => setShowJd(v => !v)}>
            {showJd ? 'Hide JD' : 'View JD'}
          </button>
        </div>
        {showJd && (
          <pre style={{ marginTop: '16px', fontSize: '0.78rem', color: '#444', whiteSpace: 'pre-wrap', lineHeight: 1.6, borderTop: '1px solid #f0f0f0', paddingTop: '14px' }}>
            {JD}
          </pre>
        )}
      </div>

      <div className="card">
        <h2>Your Resume</h2>
        <p style={{ fontSize: '0.8rem', color: '#888', marginBottom: '10px' }}>
          Paste your resume below. Your application will be reviewed — if shortlisted, your interview begins immediately.
        </p>
        <textarea
          value={resume}
          onChange={e => setResume(e.target.value)}
          placeholder="Paste your resume here..."
          style={{ height: '320px' }}
        />
      </div>

      <div className="actions">
        <button onClick={handleSubmit} disabled={loading || !resume.trim()}>
          {loading ? 'Reviewing...' : 'Submit Application'}
        </button>
        {loading && (
          <span className="spinner" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="thinking-dots" style={{ height: 'auto', display: 'inline-flex' }}><span /><span /><span /></span>
            Reviewing your application...
          </span>
        )}
      </div>
    </main>
  );
}

// ─── Rejection screen ─────────────────────────────────────────────────────────

function RejectionScreen() {
  return (
    <main className="interview-main">
      <div className="card" style={{ textAlign: 'center', padding: '40px 32px' }}>
        <div style={{ fontSize: '2rem', marginBottom: '16px' }}>🙏</div>
        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#1a1a1a', marginBottom: '10px', textTransform: 'none', letterSpacing: 0 }}>
          Thank you for applying
        </h2>
        <p style={{ fontSize: '0.9rem', color: '#555', lineHeight: 1.7, maxWidth: '480px', margin: '0 auto 24px' }}>
          After reviewing your background, we won&apos;t be moving forward with your application for the Customer Success Manager role at this stage.
        </p>
        <p style={{ fontSize: '0.82rem', color: '#999' }}>We appreciate your time and wish you the best in your search.</p>
      </div>
      <div style={{ textAlign: 'center' }}>
        <Link href="/interview" style={{ fontSize: '0.85rem', color: '#2563eb', textDecoration: 'none' }}>← Back</Link>
      </div>
    </main>
  );
}

// ─── Verdict card (HR-only) ───────────────────────────────────────────────────

const STOP_REASON_LABEL = {
  max_questions: 'Max questions reached (8/8)',
  candidate_stopped: 'Candidate ended the interview',
  clear_verdict: 'Clear verdict reached early',
  inactivity_timeout: 'Interview closed — candidate inactive for 3 minutes',
};

function VerdictCard({ verdict }) {
  const badgeClass = { go: 'badge-recommend', hold: 'badge-hold', no_go: 'badge-reject' }[verdict.recommendation] || 'badge-hold';
  const label = { go: 'Go', hold: 'Hold', no_go: 'No Go' }[verdict.recommendation] || verdict.recommendation;
  const ex = verdict.exchanges;
  const exchangeSummary = ex
    ? `${ex.total} exchanges (${ex.candidate_responses} response${ex.candidate_responses !== 1 ? 's' : ''} + ${ex.follow_up_questions} follow-up${ex.follow_up_questions !== 1 ? 's' : ''} + closing) · ${ex.completion}`
    : null;

  return (
    <div className="verdict-card">
      <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#888', marginBottom: '12px' }}>
        Interview Summary · HR View
      </div>

      {verdict.injection_detected && (
        <div className="injection-warning">
          ⚠ Prompt injection detected — candidate attempted to manipulate the AI evaluator
        </div>
      )}

      <div className="verdict-header">
        <span className={`badge ${badgeClass}`}>{label}</span>
        <div className="verdict-meta">
          <span className="meta-item">Confidence: <strong>{(verdict.confidence * 100).toFixed(0)}%</strong></span>
          {verdict.stop_reason && (
            <span className="meta-item" style={{ fontSize: '0.8rem', color: '#888' }}>
              {STOP_REASON_LABEL[verdict.stop_reason] || verdict.stop_reason}
            </span>
          )}
        </div>
      </div>

      {exchangeSummary && <p style={{ fontSize: '0.78rem', color: '#999', marginBottom: '16px' }}>{exchangeSummary}</p>}

      {verdict.recommendation_reasoning && <p className="verdict-reasoning">{verdict.recommendation_reasoning}</p>}

      {verdict.key_signals?.length > 0 && (
        <div className="findings" style={{ marginBottom: '16px' }}>
          <h3>Key Signals</h3>
          {verdict.key_signals.map((s, i) => (
            <div key={i} className="finding">
              <span className="signal-dot dot-positive" />
              <span style={{ color: '#374151', fontSize: '0.875rem' }}>{s}</span>
            </div>
          ))}
        </div>
      )}

      {verdict.concerns?.length > 0 && (
        <div className="findings">
          <h3>Concerns</h3>
          {verdict.concerns.map((c, i) => (
            <div key={i} className="finding">
              <span className={`signal-dot ${c.startsWith('⚠') ? 'dot-injection' : 'dot-gap'}`} />
              <span style={{ color: c.startsWith('⚠') ? '#b91c1c' : '#374151', fontSize: '0.875rem', fontWeight: c.startsWith('⚠') ? 600 : 400 }}>{c}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────

export default function InterviewPage() {
  const [phase, setPhase] = useState('input'); // 'input'|'reviewing'|'rejected'|'interview'|'verdict'

  const [resume, setResume] = useState('');
  const [resumeInjection, setResumeInjection] = useState(false);
  const [mustHaves, setMustHaves] = useState([]);
  const [screeningResult, setScreeningResult] = useState(null);
  const [injectionFlags, setInjectionFlags] = useState([]);

  const [messages, setMessages] = useState([]);
  const [transcript, setTranscript] = useState([]);
  const [currentQ, setCurrentQ] = useState(null);
  const [questionCount, setQuestionCount] = useState(0);
  const [answer, setAnswer] = useState('');
  const [verdict, setVerdict] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [probeShown, setProbeShown] = useState(false); // true while probe nudge is visible for current question
  const [companyFlags, setCompanyFlags] = useState({ verified: [], unverified: [], flags: [] });

  // Timer refs
  const probeTimer = useRef(null);   // 3 min inactivity → probe
  const maxTimer = useRef(null);     // 10 min per question → close

  // Stable refs so timer callbacks always see current values
  const messagesRef = useRef(messages);
  const questionCountRef = useRef(questionCount);
  const injectionFlagsRef = useRef(injectionFlags);
  const screeningResultRef = useRef(screeningResult);
  const resumeRef = useRef(resume);
  const mustHavesRef = useRef(mustHaves);
  const companyFlagsRef = useRef(companyFlags);

  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { questionCountRef.current = questionCount; }, [questionCount]);
  useEffect(() => { injectionFlagsRef.current = injectionFlags; }, [injectionFlags]);
  useEffect(() => { screeningResultRef.current = screeningResult; }, [screeningResult]);
  useEffect(() => { resumeRef.current = resume; }, [resume]);
  useEffect(() => { mustHavesRef.current = mustHaves; }, [mustHaves]);
  useEffect(() => { companyFlagsRef.current = companyFlags; }, [companyFlags]);

  // Save verdict JSON to screening-agent/results/ when interview completes
  useEffect(() => {
    if (phase !== 'verdict' || !verdict) return;
    fetch('/api/save-result', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verdict, transcript, company_flags: companyFlagsRef.current }),
    }).catch(() => { /* save failures are silent — don't disrupt the candidate view */ });
  }, [phase, verdict]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── 3-min inactivity → add a probe bubble, do NOT close ───────────────────

  const handleInactivityProbe = useCallback(() => {
    setProbeShown(true);
    // Re-arm: probe again if another 3 min pass with no typing
    probeTimer.current = setTimeout(handleInactivityProbe, INACTIVITY_PROBE_MS);
  }, []);

  // ── 10-min max per question → close interview with verdict ─────────────────

  const handleMaxTimeout = useCallback(async () => {
    clearTimeout(probeTimer.current);
    setLoading(true);
    try {
      const timeoutMsg = {
        role: 'user',
        content: `[SYSTEM: 10-minute question time limit reached with no response. Close the interview and give a verdict now.]\n\n[Questions asked so far: ${questionCountRef.current} of 8]`,
      };
      const res = await fetch('/api/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jd: JD,
          resume: resumeRef.current,
          must_haves: mustHavesRef.current,
          screening_result: screeningResultRef.current,
          injection_flags: injectionFlagsRef.current,
          messages: [...messagesRef.current, timeoutMsg],
        }),
      });
      const data = await res.json();
      setVerdict(res.ok && data.type === 'verdict'
        ? { ...data, stop_reason: 'inactivity_timeout' }
        : {
            type: 'verdict', recommendation: 'hold', confidence: 0.4,
            recommendation_reasoning: 'Interview closed — candidate did not respond within the 10-minute time limit.',
            key_signals: [], concerns: ['No response within 10-minute question time limit'],
            stop_reason: 'inactivity_timeout',
            closing_message: 'Your interview session has been closed as the response time limit was reached. The recruiter will review your answers so far and be in touch within 3 business days.',
          }
      );
      setPhase('verdict');
    } catch {
      setVerdict({
        type: 'verdict', recommendation: 'hold', confidence: 0.4,
        recommendation_reasoning: 'Interview closed — candidate did not respond within the 10-minute time limit.',
        key_signals: [], concerns: ['No response within 10-minute question time limit'],
        stop_reason: 'inactivity_timeout',
        closing_message: 'Your interview session has been closed as the response time limit was reached. The recruiter will review your answers so far and be in touch within 3 business days.',
      });
      setPhase('verdict');
    } finally {
      setLoading(false);
    }
  }, []);

  // Start both timers when a new question appears; clear on unmount
  useEffect(() => {
    if (phase !== 'interview') return;
    clearTimeout(probeTimer.current);
    clearTimeout(maxTimer.current);
    probeTimer.current = setTimeout(handleInactivityProbe, INACTIVITY_PROBE_MS);
    maxTimer.current   = setTimeout(handleMaxTimeout, MAX_ANSWER_TIME_MS);
    return () => {
      clearTimeout(probeTimer.current);
      clearTimeout(maxTimer.current);
    };
  }, [phase, currentQ, handleInactivityProbe, handleMaxTimeout]); // reset both timers on each new question

  // Keystroke resets only the probe timer (not the 10-min hard limit)
  function handleAnswerChange(e) {
    setAnswer(e.target.value);
    clearTimeout(probeTimer.current);
    probeTimer.current = setTimeout(handleInactivityProbe, INACTIVITY_PROBE_MS);
  }

  // ── Submit resume (PDF parsed → text + injection flag) ─────────────────────

  async function handleResumeSubmit(resumeText, injectionInResume) {
    setResume(resumeText);
    setResumeInjection(injectionInResume);
    if (injectionInResume) setInjectionFlags(prev => [...prev, 'resume']);
    setError('');
    setLoading(true);
    setPhase('reviewing');

    try {
      const extractRes = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jd: JD }),
      });
      const extractData = await extractRes.json();
      if (!extractRes.ok) throw new Error(extractData.error || 'Extraction failed');

      const must_haves = extractData.must_haves || [];
      const good_to_haves = extractData.good_to_haves || [];
      setMustHaves(must_haves);

      const initMsgs = [{ role: 'user', content: 'Start the interview. 0 of 8 questions asked so far.' }];
      const [screenRes, q1Res, verifyRes] = await Promise.all([
        fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jd: JD, resume: resumeText, must_haves, good_to_haves }),
        }),
        fetch('/api/interview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jd: JD, resume: resumeText, must_haves,
            screening_result: null,
            injection_flags: injectionInResume ? ['resume'] : [],
            messages: initMsgs,
          }),
        }),
        fetch('/api/verify-companies', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resume: resumeText }),
        }),
      ]);

      const screenData = await screenRes.json();
      const q1Data = await q1Res.json();
      const verifyData = verifyRes.ok ? await verifyRes.json() : { verified: [], unverified: [], flags: [] };
      if (verifyData.unverified?.length > 0) setCompanyFlags(verifyData);

      if (screenRes.ok && screenData.recommendation === 'no_go') {
        setPhase('rejected');
        return;
      }
      if (screenRes.ok) setScreeningResult(screenData);

      if (q1Data.type === 'question') {
        setMessages([...initMsgs, { role: 'assistant', content: JSON.stringify(q1Data) }]);
        setTranscript([{ type: 'q', text: q1Data.question, number: q1Data.question_number, focus_area: q1Data.focus_area }]);
        setCurrentQ(q1Data);
        setQuestionCount(1);
        setPhase('interview');
      } else if (q1Data.type === 'verdict') {
        setVerdict(q1Data);
        setPhase('verdict');
      } else {
        throw new Error(q1Data.error || 'Failed to start interview');
      }
    } catch (err) {
      setError(err.message);
      setPhase('input');
    } finally {
      setLoading(false);
    }
  }

  // ── Interview API helper ───────────────────────────────────────────────────

  async function callInterviewAPI(msgs, currentInjectionFlags) {
    const res = await fetch('/api/interview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jd: JD, resume, must_haves: mustHaves,
        screening_result: screeningResult,
        injection_flags: currentInjectionFlags,
        company_flags: companyFlags,
        messages: msgs,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Interview request failed');
    return data;
  }

  // ── Submit answer ──────────────────────────────────────────────────────────

  async function submitAnswer() {
    const trimmed = answer.trim();
    if (!trimmed || loading) return;

    clearTimeout(probeTimer.current);
    clearTimeout(maxTimer.current);
    setError('');
    setLoading(true);
    setAnswer('');

    // Accumulate injection flags from answers
    const newFlags = [...injectionFlags];

    try {
      const answerMsg = {
        role: 'user',
        content: `${trimmed}\n\n[Questions asked so far: ${questionCount} of 8]`,
      };
      const newMsgs = [...messages, answerMsg];
      const result = await callInterviewAPI(newMsgs, newFlags);

      // Accumulate any new injection flags the server detected
      if (result._injection_flags?.length > newFlags.length) {
        setInjectionFlags(result._injection_flags);
      }

      if (result.type === 'question') {
        setMessages([...newMsgs, { role: 'assistant', content: JSON.stringify(result) }]);
        setTranscript(prev => [
          ...prev,
          { type: 'a', text: trimmed, injection: result._injection_flags?.length > newFlags.length },
          { type: 'q', text: result.question, number: result.question_number, focus_area: result.focus_area },
        ]);
        setProbeShown(false);
        setCurrentQ(result);
        setQuestionCount(q => q + 1);
      } else if (result.type === 'verdict') {
        setTranscript(prev => [
          ...prev,
          { type: 'a', text: trimmed, injection: result._injection_flags?.length > newFlags.length },
        ]);
        setVerdict(result);
        setPhase('verdict');
      }
    } catch (err) {
      setError(err.message);
      setAnswer(trimmed);
    } finally {
      setLoading(false);
    }
  }

  async function endInterview() {
    if (loading) return;
    clearTimeout(probeTimer.current);
    clearTimeout(maxTimer.current);
    setLoading(true);
    setError('');
    try {
      const endMsg = { role: 'user', content: `I'd like to end the interview now.\n\n[Questions asked so far: ${questionCount} of 8]` };
      const result = await callInterviewAPI([...messages, endMsg], injectionFlags);
      setVerdict(result.type === 'verdict' ? result : {
        type: 'verdict', recommendation: 'hold', confidence: 0.5,
        recommendation_reasoning: 'Interview ended early by candidate.',
        key_signals: [], concerns: [], stop_reason: 'candidate_stopped',
      });
      setPhase('verdict');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleAnswerKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitAnswer(); }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  const header = (
    <header>
      <h1>Interview Agent</h1>
      <span>Kirana360 Technologies</span>
      <Link href="/" style={{ marginLeft: 'auto', fontSize: '0.8rem', color: '#2563eb', textDecoration: 'none' }}>← Resume Screener</Link>
    </header>
  );

  if (phase === 'input' || phase === 'reviewing') {
    return (
      <>
        {header}
        <ResumeUpload onSubmit={handleResumeSubmit} loading={loading} />
        {error && <div style={{ maxWidth: '800px', margin: '0 auto', padding: '0 24px' }}><div className="error">{error}</div></div>}
      </>
    );
  }

  if (phase === 'rejected') return <>{header}<RejectionScreen /></>;

  if (phase === 'interview') {
    const progress = (questionCount / 8) * 100;

    return (
      <>
        {header}
        <main className="interview-main">
          <div className="progress-bar-wrap">
            <span>Question {questionCount} of 8</span>
            <div className="progress-bar"><div className="progress-bar-fill" style={{ width: `${progress}%` }} /></div>
            <span style={{ color: '#aaa' }}>{8 - questionCount} remaining</span>
          </div>

          {/* Current question card */}
          {loading ? (
            <div className="question-card">
              <div className="thinking-dots" style={{ margin: '8px 0' }}><span /><span /><span /></div>
            </div>
          ) : currentQ && (
            <div className="question-card">
              <div className="question-card-meta">
                <span className="question-number">Q{currentQ.question_number}</span>
                {currentQ.focus_area && <span className="focus-tag">{currentQ.focus_area}</span>}
              </div>
              <p className="question-text">{currentQ.question}</p>
            </div>
          )}

          {/* Probe nudge — appears after 3 min of inactivity, clears on next question */}
          {probeShown && !loading && (
            <div className="probe-bubble">
              Still there? Take your time — type your answer below whenever you&apos;re ready.
            </div>
          )}

          {/* Answer input */}
          {!loading && currentQ && (
            <div className="answer-area">
              <InactivityWarning phase={phase} currentQ={currentQ} />
              <textarea
                value={answer}
                onChange={handleAnswerChange}
                onKeyDown={handleAnswerKeyDown}
                placeholder="Type your answer here... (Enter to submit, Shift+Enter for new line)"
                autoFocus
              />
              <div className="answer-actions">
                <button onClick={submitAnswer} disabled={!answer.trim() || loading}>Submit Answer</button>
                <button className="btn-secondary" onClick={endInterview} disabled={loading}>End Interview</button>
              </div>
            </div>
          )}

          {error && <div className="error">{error}</div>}
        </main>
      </>
    );
  }

  // verdict phase — candidate sees only the closing message
  return (
    <>
      {header}
      <main className="interview-main">
        <div className="card" style={{ borderLeft: '3px solid #2563eb', padding: '28px 32px' }}>
          <p style={{ fontSize: '0.95rem', color: '#374151', lineHeight: 1.8 }}>
            {verdict?.closing_message || 'Thank you for completing the interview. The recruiter will review your answers and be in touch within 3 business days.'}
          </p>
        </div>
        <div style={{ textAlign: 'center' }}>
          <Link href="/interview" style={{ fontSize: '0.85rem', color: '#2563eb', textDecoration: 'none' }}>Start a new application</Link>
        </div>
      </main>
    </>
  );
}

// ─── 10-min countdown shown above the answer box ─────────────────────────────

function InactivityWarning({ phase, currentQ }) {
  const totalSecs = MAX_ANSWER_TIME_MS / 1000;
  const [secondsLeft, setSecondsLeft] = useState(totalSecs);

  // Reset to 10 min each time a new question appears
  useEffect(() => {
    if (phase !== 'interview') return;
    setSecondsLeft(totalSecs);
    const interval = setInterval(() => {
      setSecondsLeft(s => (s <= 1 ? 0 : s - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [phase, currentQ, totalSecs]);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const isRed    = secondsLeft <= 60;
  const isOrange = secondsLeft <= 3 * 60 && !isRed; // warn at 3 min left (when probe fires)

  return (
    <div style={{
      fontSize: '0.75rem',
      color: isRed ? '#b91c1c' : isOrange ? '#d97706' : '#aaa',
      fontWeight: (isRed || isOrange) ? 600 : 400,
      marginBottom: '8px',
      transition: 'color 0.3s',
    }}>
      {isRed ? '⚠ ' : ''}Time remaining for this question: {minutes}:{String(seconds).padStart(2, '0')}
    </div>
  );
}
