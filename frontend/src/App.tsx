import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { ToastContainer } from '@/components/ui/toast'
import HomePage from '@/pages/HomePage'
import MyItemsPage from '@/pages/MyItemsPage'
import MyClaimsPage from '@/pages/MyClaimsPage'
import AdminPage from '@/pages/AdminPage'

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 container py-8">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/my-items" element={<MyItemsPage />} />
            <Route path="/my-claims" element={<MyClaimsPage />} />
            <Route path="/admin" element={<AdminPage />} />
          </Routes>
        </main>
        <Footer />
        <ToastContainer />
      </div>
    </BrowserRouter>
  )
}

export default App
