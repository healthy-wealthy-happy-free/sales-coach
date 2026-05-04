import { SignIn } from '@clerk/nextjs'

export default function LoginPage() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '24px',
      background: '#f5f4f0',
    }}>
      <div style={{ textAlign: 'center', marginBottom: '8px' }}>
        <h1 style={{ fontSize: '22px', fontWeight: 500, marginBottom: '6px' }}>Sales Coach</h1>
        <p style={{ fontSize: '14px', color: '#666' }}>Painting & Wallpaper Training App</p>
      </div>
      <SignIn />
    </div>
  )
}
