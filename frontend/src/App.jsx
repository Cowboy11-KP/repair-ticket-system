import { Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Layout from './components/Layout.jsx'
import LoginPage from './pages/LoginPage.jsx'
import TicketListPage from './pages/TicketListPage.jsx'
import TicketCreatePage from './pages/TicketCreatePage.jsx'
import TicketDetailPage from './pages/TicketDetailPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Cac trang can dang nhap */}
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route index element={<TicketListPage />} />
          <Route path="tickets/new" element={<TicketCreatePage />} />
          <Route path="tickets/:id" element={<TicketDetailPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}