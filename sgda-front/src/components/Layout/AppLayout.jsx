// src/components/Layout/AppLayout.jsx
import { useEffect, useRef } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { useNotificationStore } from '../../store/notificationStore'
import { ToastContainer } from '../Notifications'
import Sidebar from './Sidebar'
import Header from './Header'

export default function AppLayout() {
  const { user }                      = useAuthStore()
  const { connect, disconnect, load } = useNotificationStore()
  const connectedRef = useRef(false)

  useEffect(() => {
    if (!user?.id || connectedRef.current) return

    connectedRef.current = true
    load()
    connect(user.id)

    return () => {
      connectedRef.current = false
      disconnect()
    }
  }, [user?.id])

  return (
    <div data-layout="app" style={{
      display:    'flex',
      height:     '100vh',
      width:      '100vw',
      overflow:   'hidden',
      background: 'var(--bg)',
    }}>
      <Sidebar />
      <div style={{
        flex:           1,
        display:        'flex',
        flexDirection:  'column',
        overflow:       'hidden',
        minWidth:       0,
      }}>
        <Header />
        <main style={{
          flex:       1,
          overflowY:  'auto',
          padding:    '1.5rem',
          background: 'var(--bg)',
        }}>
          <Outlet />
        </main>
      </div>
      <ToastContainer />
    </div>
  )
}