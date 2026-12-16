import CustomersPage from './pages/CustomersPage.jsx'
import './workshop.css'
import { Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import OwnerRoute from './components/OwnerRoute.jsx'
import Layout from './components/Layout.jsx'
import LoginPage from './pages/LoginPage.jsx'
import TrackPage from './pages/TrackPage.jsx'
import TicketListPage from './pages/TicketListPage.jsx'
import TicketCreatePage from './pages/TicketCreatePage.jsx'
import TicketDetailPage from './pages/TicketDetailPage.jsx'
import TicketPrintPage from './pages/TicketPrintPage.jsx'
import UsersPage from './pages/UsersPage.jsx'
import StatsPage from './pages/StatsPage.jsx'
import InventoryPage from './pages/InventoryPage.jsx'

export default function App() {
  return (
    <Routes>
      {/* Trang cong khai */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/track" element={<TrackPage />} />

      {/* Cac trang can dang nhap */}
      <Route element={<ProtectedRoute />}>
        {/* Trang in: khong co thanh dieu huong */}
        <Route path="tickets/:id/print" element={<TicketPrintPage />} />

        <Route element={<Layout />}>
          <Route path="customers" element={<CustomersPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route index element={<TicketListPage />} />
          <Route path="tickets/new" element={<TicketCreatePage />} />
          <Route path="tickets/:id" element={<TicketDetailPage />} />

          {/* Chi chu tiem */}
          <Route element={<OwnerRoute />}>
            <Route path="users" element={<UsersPage />} />
            <Route path="stats" element={<StatsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
