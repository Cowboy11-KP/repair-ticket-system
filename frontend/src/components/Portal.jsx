import Brand from './Brand.jsx'
import ThemeButton from './ThemeButton.jsx'

export default function Portal({ children }) {
  return (
    <main className="portal">
      <header><Brand /><ThemeButton /></header>
      <div className="portal-body">
        <div className="portal-form">{children}</div>
        <div className="blueprint" aria-hidden="true" />
      </div>
    </main>
  )
}
