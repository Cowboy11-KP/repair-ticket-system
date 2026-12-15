import { useState, useEffect } from 'react'
import { Moon, Sun } from 'lucide-react'

export default function ThemeButton() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name="theme-color"]').content = dark ? '#0e191e' : '#f2f6f6'
  }, [dark])
  function toggle() {
    localStorage.setItem('desk-theme', dark ? 'light' : 'dark')
    setDark(!dark)
  }
  return (
    <button type="button" className="icon" onClick={toggle} aria-label={dark ? 'Giao diện sáng' : 'Giao diện tối'}>
      {dark ? <Sun /> : <Moon />}
    </button>
  )
}
