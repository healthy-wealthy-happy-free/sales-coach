'use client'

import { useState, useRef, useEffect } from 'react'
import { DEFAULT_SALES_GUIDE } from '@/lib/salesGuide'

const CLIENT_SCRIPT = [
  "Hi, I came across your service online. I'm thinking of refreshing a couple of rooms — the living room and one bedroom. I'm not sure whether to go with paint or wallpaper. Can you help me figure that out?",
  "Okay, that's helpful. But honestly I'm a bit worried about the mess. Last time we had workers in, it took forever to clean up and the house was a disaster for days.",
  "How much does something like this usually cost? I don't want to spend a fortune — I was thinking maybe I could just do it myself.",
  "I like what you're saying but I'm not sure about the colors. I don't really have an eye for design and I'm scared of picking something that looks wrong.",
  "Alright, you've given me a lot to think about. I need to talk it over with my partner first. Can I get back to you?",
]

type Message = { role: 'client' | 'you'; text: string }
type Scores = { tone: number; listening: number; value_framing: number; objection_handling: number; closing: number }
type CoachData = { scores: Scores; log: string; tips: string[] }
type Usage = { cache_creation_tokens: number; cache_read_tokens: number; input_tokens: number; output_tokens: number }

function scoreColor(n: number) {
  if (n >= 8) return '#1D9E75'
  if (n >= 5) return '#BA7517'
  return '#A32D2D'
}

export default function SalesCoach() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [coach, setCoach] = useState<CoachData | null>(null)
  const [usage, setUsage] = useState<Usage | null>(null)
  const [clientTurn, setClientTurn] = useState(0)
  const [done, setDone] = useState(false)
  const [history, setHistory] = useState<{ role: string; content: string }[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Start with first client message
  useEffect(() => {
    const first = CLIENT_SCRIPT[0]
    setMessages([{ role: 'client', text: first }])
    setHistory([{ role: 'user', content: `[CLIENT]: ${first}` }])
    setClientTurn(1)
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function send() {
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    setLoading(true)

    const newHistory = [...history, { role: 'assistant', content: `[SALESPERSON]: ${text}` }]
    setMessages(prev => [...prev, { role: 'you', text }])
    setHistory(newHistory)
    setCoach(null)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          salesGuide: DEFAULT_SALES_GUIDE,
          conversationHistory: newHistory,
          latestReply: text,
        }),
      })
      const data = await res.json()
      if (data.coaching) setCoach(data.coaching)
      if (data.usage) setUsage(data.usage)
    } catch {
      // silent fail — coach panel stays empty
    }

    // Add next client message
    if (clientTurn < CLIENT_SCRIPT.length) {
      const nextClient = CLIENT_SCRIPT[clientTurn]
      setTimeout(() => {
        setMessages(prev => [...prev, { role: 'client', text: nextClient }])
        setHistory(prev => [...prev, { role: 'user', content: `[CLIENT]: ${nextClient}` }])
        setClientTurn(t => t + 1)
        setLoading(false)
        inputRef.current?.focus()
      }, 800)
    } else {
      setDone(true)
      setLoading(false)
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  const avgScore = coach
    ? Math.round(Object.values(coach.scores).reduce((a, b) => a + b, 0) / Object.values(coach.scores).length)
    : null

  const scoreLabels: Record<keyof Scores, string> = {
    tone: 'Tone',
    listening: 'Active listening',
    value_framing: 'Value framing',
    objection_handling: 'Objection handling',
    closing: 'Closing readiness',
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', height: 'calc(100vh - 120px)' }}>

      {/* LEFT — Conversation */}
      <div style={{ display: 'flex', flexDirection: 'column', background: '#fff', borderRadius: '12px', border: '1px solid #e8e6e0', overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #e8e6e0' }}>
          <div style={{ fontWeight: 500, fontSize: '14px' }}>Client conversation</div>
          <div style={{ fontSize: '12px', color: '#888', marginTop: '2px' }}>Type your reply as the salesperson</div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {messages.map((m, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.role === 'you' ? 'flex-end' : 'flex-start' }}>
              <div style={{ fontSize: '10px', color: '#aaa', marginBottom: '3px' }}>
                {m.role === 'client' ? 'Client' : 'You'}
              </div>
              <div style={{
                maxWidth: '85%',
                padding: '10px 14px',
                borderRadius: m.role === 'client' ? '16px 16px 16px 4px' : '16px 16px 4px 16px',
                background: m.role === 'client' ? '#f5f4f0' : '#185FA5',
                color: m.role === 'client' ? '#1a1a1a' : '#fff',
                fontSize: '13px',
                lineHeight: '1.55',
              }}>
                {m.text}
              </div>
            </div>
          ))}
          {loading && (
            <div style={{ display: 'flex', gap: '4px', padding: '4px 0', alignItems: 'center' }}>
              {[0, 1, 2].map(i => (
                <div key={i} style={{
                  width: '6px', height: '6px', borderRadius: '50%', background: '#ccc',
                  animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
                }} />
              ))}
            </div>
          )}
          {done && (
            <div style={{ textAlign: 'center', fontSize: '12px', color: '#aaa', padding: '12px 0' }}>
              Session complete. Review your coaching on the right.
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div style={{ padding: '12px', borderTop: '1px solid #e8e6e0', display: 'flex', gap: '8px' }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            disabled={loading || done}
            placeholder="Your reply to the client..."
            style={{
              flex: 1, resize: 'none', border: '1px solid #ddd', borderRadius: '8px',
              padding: '8px 12px', fontSize: '13px', height: '60px', fontFamily: 'inherit',
              background: loading || done ? '#fafafa' : '#fff',
            }}
          />
          <button
            onClick={send}
            disabled={loading || done || !input.trim()}
            style={{
              padding: '0 18px', background: '#185FA5', color: '#fff', border: 'none',
              borderRadius: '8px', fontSize: '13px', fontWeight: 500, cursor: 'pointer',
              opacity: loading || done || !input.trim() ? 0.4 : 1,
            }}
          >
            Send
          </button>
        </div>
      </div>

      {/* RIGHT — Coach panel */}
      <div style={{ display: 'flex', flexDirection: 'column', background: '#faf9f6', borderRadius: '12px', border: '1px solid #e8e6e0', overflow: 'hidden' }}>
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #e8e6e0', background: '#fff' }}>
          <div style={{ fontWeight: 500, fontSize: '14px' }}>AI sales coach</div>
          <div style={{ fontSize: '12px', color: '#888', marginTop: '2px' }}>Feedback after every reply</div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {!coach && !loading && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#bbb', fontSize: '13px', textAlign: 'center', gap: '10px' }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>
              Coaching feedback will appear after your first reply
            </div>
          )}

          {loading && !coach && (
            <div style={{ background: '#fff', border: '1px solid #e8e6e0', borderRadius: '10px', padding: '14px' }}>
              <div style={{ fontSize: '10px', fontWeight: 500, color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>Analyzing your response...</div>
              <div style={{ display: 'flex', gap: '4px' }}>
                {[0,1,2].map(i => <div key={i} style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ccc', animation: `pulse 1.2s ease-in-out ${i*0.2}s infinite` }} />)}
              </div>
            </div>
          )}

          {coach && (
            <>
              {/* Score card */}
              <div style={{ background: '#fff', border: '1px solid #e8e6e0', borderRadius: '10px', padding: '14px' }}>
                <div style={{ fontSize: '10px', fontWeight: 500, color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '12px' }}>Score breakdown</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginBottom: '14px' }}>
                  <span style={{ fontSize: '28px', fontWeight: 500, color: scoreColor(avgScore!) }}>{avgScore}</span>
                  <span style={{ fontSize: '14px', color: '#aaa' }}>/10</span>
                </div>
                {(Object.keys(scoreLabels) as (keyof Scores)[]).map(k => (
                  <div key={k} style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '7px' }}>
                    <div style={{ fontSize: '11px', color: '#888', width: '110px', flexShrink: 0 }}>{scoreLabels[k]}</div>
                    <div style={{ flex: 1, height: '5px', background: '#f0ede8', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ width: `${coach.scores[k] * 10}%`, height: '100%', background: scoreColor(coach.scores[k]), borderRadius: '3px', transition: 'width 0.6s ease' }} />
                    </div>
                    <div style={{ fontSize: '11px', fontWeight: 500, color: scoreColor(coach.scores[k]), width: '24px', textAlign: 'right' }}>{coach.scores[k]}</div>
                  </div>
                ))}
              </div>

              {/* Log */}
              {coach.log && (
                <div style={{ background: '#fff', border: '1px solid #e8e6e0', borderRadius: '10px', padding: '14px' }}>
                  <div style={{ fontSize: '10px', fontWeight: 500, color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>Exchange log</div>
                  <div style={{ fontSize: '12px', color: '#666', lineHeight: '1.65', padding: '8px 10px', background: '#f5f4f0', borderRadius: '6px', borderLeft: '2px solid #ddd' }}>
                    {coach.log}
                  </div>
                </div>
              )}

              {/* Tips */}
              {coach.tips?.length > 0 && (
                <div style={{ background: '#fff', border: '1px solid #e8e6e0', borderRadius: '10px', padding: '14px' }}>
                  <div style={{ fontSize: '10px', fontWeight: 500, color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>Tips for next time</div>
                  {coach.tips.map((t, i) => (
                    <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '8px', fontSize: '12px', lineHeight: '1.6' }}>
                      <div style={{ width: '18px', height: '18px', borderRadius: '50%', background: '#E6F1FB', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '9px', color: '#185FA5', fontWeight: 500, marginTop: '2px' }}>{i + 1}</div>
                      <span style={{ color: '#333' }}>{t}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Cache usage stats */}
              {usage && (
                <div style={{ background: '#fff', border: '1px solid #e8e6e0', borderRadius: '10px', padding: '14px' }}>
                  <div style={{ fontSize: '10px', fontWeight: 500, color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '10px' }}>Cache stats</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {[
                      { label: 'Cache write', value: usage.cache_creation_tokens, color: '#BA7517' },
                      { label: 'Cache read', value: usage.cache_read_tokens, color: '#1D9E75' },
                      { label: 'Input tokens', value: usage.input_tokens, color: '#555' },
                      { label: 'Output tokens', value: usage.output_tokens, color: '#555' },
                    ].map(s => (
                      <div key={s.label} style={{ padding: '8px', background: '#f5f4f0', borderRadius: '6px' }}>
                        <div style={{ fontSize: '10px', color: '#aaa', marginBottom: '2px' }}>{s.label}</div>
                        <div style={{ fontSize: '14px', fontWeight: 500, color: s.color }}>{s.value.toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
          40% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  )
}
