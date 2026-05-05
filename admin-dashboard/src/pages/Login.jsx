import { useState } from 'react'
import { updateCredentials, initSupabase, getSupabase } from '../lib/supabase'

export default function Login({ onLogin }) {
  const [supabaseUrl, setSupabaseUrl] = useState('')
  const [supabaseKey, setSupabaseKey] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      if (!supabaseUrl || !supabaseKey) {
        throw new Error('Please enter both URL and key')
      }

      // Update credentials
      updateCredentials(supabaseUrl, supabaseKey)
      
      // Test connection
      const supabase = getSupabase()
      const { error: testError } = await supabase.from('captures').select('id').limit(1)
      
      if (testError && !testError.message.includes('no rows')) {
        throw new Error(testError.message)
      }

      onLogin()
    } catch (err) {
      setError(err.message || 'Connection failed')
      localStorage.removeItem('supabase_url')
      localStorage.removeItem('supabase_key')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background grid-pattern flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-primary/20 rounded-full mb-4">
            <svg className="w-10 h-10 text-primary" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/>
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white">Anti-Theft Admin</h1>
          <p className="text-gray-400 mt-2">Connect to your Supabase backend</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-surface rounded-xl p-6 shadow-lg">
          {error && (
            <div className="bg-red-500/20 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          <div className="mb-4">
            <label className="block text-gray-400 text-sm mb-2">Supabase URL</label>
            <input
              type="url"
              value={supabaseUrl}
              onChange={(e) => setSupabaseUrl(e.target.value)}
              placeholder="https://your-project.supabase.co"
              className="w-full bg-surfaceLight border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          <div className="mb-6">
            <label className="block text-gray-400 text-sm mb-2">Anon Key</label>
            <input
              type="password"
              value={supabaseKey}
              onChange={(e) => setSupabaseKey(e.target.value)}
              placeholder="Your anon key"
              className="w-full bg-surfaceLight border border-gray-600 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-primary hover:bg-primary/90 disabled:bg-primary/50 text-white font-semibold py-3 px-4 rounded-lg transition-colors flex items-center justify-center"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div>
            ) : (
              'Connect'
            )}
          </button>
        </form>

        {/* Info */}
        <div className="mt-6 text-center text-gray-500 text-sm">
          <p>Make sure your Supabase project has the <code className="text-gray-400">captures</code> table</p>
        </div>
      </div>
    </div>
  )
}
