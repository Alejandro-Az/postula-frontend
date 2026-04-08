// src/layouts/AuthShell.tsx
// Wrapper mínimo para las páginas de login y registro.
// Solo aplica las CSS variables del public shell y el modo oscuro.
// No tiene sidebar ni header — las páginas traen su propio layout.

import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'

const THEME_KEY = 'postula-theme'

const AuthShell: React.FC = () => {
  const [isDark] = useState<boolean>(
    () => localStorage.getItem(THEME_KEY) === 'dark',
  )

  return (
    <div
      className={`public-shell${isDark ? ' dark' : ''}`}
      style={{ backgroundColor: 'var(--postula-bg)', minHeight: '100dvh' }}
    >
      <Outlet />
    </div>
  )
}

export default AuthShell
