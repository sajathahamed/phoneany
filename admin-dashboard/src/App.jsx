import { useState, useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { isConfigured, initSupabase } from './lib/supabase'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import MapView from './pages/MapView'
import Layout from './components/Layout'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check if Supabase is configured
    const configured = isConfigured()
    if (configured) {
      initSupabase()
    }
    setIsAuthenticated(configured)
    setIsLoading(false)
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <Routes>
      <Route 
        path="/login" 
        element={
          isAuthenticated ? 
            <Navigate to="/" replace /> : 
            <Login onLogin={() => setIsAuthenticated(true)} />
        } 
      />
      <Route 
        path="/" 
        element={
          isAuthenticated ? 
            <Layout /> : 
            <Navigate to="/login" replace />
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="map" element={<MapView />} />
      </Route>
    </Routes>
  )
}

export default App
