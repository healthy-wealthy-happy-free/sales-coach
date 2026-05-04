import { UserButton } from '@clerk/nextjs'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import SalesCoach from '@/components/SalesCoach'

export default function Home() {
  const { userId } = auth()
  if (!userId) redirect('/login')

  return (
    <div style={{ minHeight: '100vh', background: '#f5f4f0' }}>
      {/* Top bar */}
      <header style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '12px 24px',
        background: '#fff',
        borderBottom: '1px solid #e8e6e0',
      }}>
        <div>
          <span style={{ fontWeight: 500, fontSize: '15px' }}>Sales Coach</span>
          <span style={{ fontSize: '13px', color: '#888', marginLeft: '10px' }}>
            Painting & Wallpaper
          </span>
        </div>
        <UserButton afterSignOutUrl="/login" />
      </header>

      {/* Main app */}
      <main style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
        <SalesCoach />
      </main>
    </div>
  )
}
