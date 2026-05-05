import { useState, useEffect } from 'react'
import { getSupabase } from '../lib/supabase'
import CaptureCard from '../components/CaptureCard'
import PhotoGrid from '../components/PhotoGrid'
import FilterBar from '../components/FilterBar'
import StatsCards from '../components/StatsCards'

export default function Dashboard() {
  const [captures, setCaptures] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [viewMode, setViewMode] = useState('grid') // 'grid' or 'list'
  const [filters, setFilters] = useState({
    triggerType: 'all',
    dateRange: 'all',
  })
  const [selectedCapture, setSelectedCapture] = useState(null)

  useEffect(() => {
    loadCaptures()
  }, [filters])

  // Separate effect for realtime subscription
  useEffect(() => {
    const supabase = getSupabase()
    if (!supabase) return

    const channel = supabase
      .channel('captures-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'captures' },
        (payload) => {
          console.log('New capture received:', payload)
          setCaptures(prev => [payload.new, ...prev])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, []) // Only run once on mount

  const loadCaptures = async () => {
    try {
      setIsLoading(true)
      const supabase = getSupabase()
      
      let query = supabase
        .from('captures')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100)

      // Apply trigger type filter
      if (filters.triggerType !== 'all') {
        query = query.eq('trigger_reason', filters.triggerType)
      }

      // Apply date filter
      if (filters.dateRange !== 'all') {
        const now = new Date()
        let startDate
        
        switch (filters.dateRange) {
          case 'today':
            startDate = new Date(now.setHours(0, 0, 0, 0))
            break
          case 'week':
            startDate = new Date(now.setDate(now.getDate() - 7))
            break
          case 'month':
            startDate = new Date(now.setMonth(now.getMonth() - 1))
            break
        }
        
        if (startDate) {
          query = query.gte('created_at', startDate.toISOString())
        }
      }

      const { data, error } = await query

      if (error) throw error
      setCaptures(data || [])
    } catch (err) {
      console.error('Error loading captures:', err)
      setError(err.message)
    } finally {
      setIsLoading(false)
    }
  }

  const stats = {
    total: captures.length,
    today: captures.filter(c => {
      const captureDate = new Date(c.created_at)
      const today = new Date()
      return captureDate.toDateString() === today.toDateString()
    }).length,
    wrongPin: captures.filter(c => c.trigger_reason === 'wrong_pin').length,
    simChange: captures.filter(c => c.trigger_reason === 'sim_changed').length,
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Security Dashboard</h1>
          <p className="text-gray-400 mt-1">Monitor all capture events in real-time</p>
        </div>
        
        {/* View toggle */}
        <div className="flex items-center space-x-2 bg-surface rounded-lg p-1">
          <button
            onClick={() => setViewMode('grid')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'grid' 
                ? 'bg-primary text-white' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Grid
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === 'list' 
                ? 'bg-primary text-white' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            List
          </button>
        </div>
      </div>

      {/* Stats */}
      <StatsCards stats={stats} />

      {/* Filters */}
      <FilterBar filters={filters} onFilterChange={setFilters} />

      {/* Error */}
      {error && (
        <div className="bg-red-500/20 border border-red-500/50 text-red-400 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Loading */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      ) : captures.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🛡️</div>
          <h3 className="text-xl font-semibold text-white mb-2">No Captures Yet</h3>
          <p className="text-gray-400">Security events will appear here when triggered</p>
        </div>
      ) : viewMode === 'grid' ? (
        <PhotoGrid captures={captures} onSelect={setSelectedCapture} />
      ) : (
        <div className="space-y-4">
          {captures.map(capture => (
            <CaptureCard 
              key={capture.id} 
              capture={capture} 
              onClick={() => setSelectedCapture(capture)}
            />
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selectedCapture && (
        <CaptureModal 
          capture={selectedCapture} 
          onClose={() => setSelectedCapture(null)} 
        />
      )}
    </div>
  )
}

function CaptureModal({ capture, onClose }) {
  const formatDate = (timestamp) => {
    return new Date(timestamp).toLocaleString()
  }

  const getTriggerLabel = (reason) => {
    const labels = {
      wrong_pin: '🔐 Wrong PIN',
      sim_changed: '📱 SIM Changed',
      charger_unplugged: '🔌 Charger Unplugged',
      manual_test: '🧪 Manual Test',
    }
    return labels[reason] || reason
  }

  return (
    <div 
      className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50"
      onClick={onClose}
    >
      <div 
        className="bg-surface rounded-xl max-w-2xl w-full max-h-[90vh] overflow-auto"
        onClick={e => e.stopPropagation()}
      >
        {/* Image */}
        <div className="relative">
          {capture.photo_url ? (
            <img 
              src={capture.photo_url} 
              alt="Capture" 
              className="w-full h-64 sm:h-96 object-cover"
            />
          ) : (
            <div className="w-full h-64 bg-surfaceLight flex items-center justify-center">
              <span className="text-4xl">📷</span>
            </div>
          )}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Details */}
        <div className="p-6 space-y-4">
          {/* Trigger & Time */}
          <div className="flex items-center justify-between">
            <span className="bg-red-500/20 text-red-400 px-3 py-1 rounded-full text-sm font-medium">
              {getTriggerLabel(capture.trigger_reason)}
            </span>
            <span className="text-gray-400 text-sm">
              {formatDate(capture.created_at)}
            </span>
          </div>

          {/* Grid of details */}
          <div className="grid grid-cols-2 gap-4">
            <DetailItem 
              icon="📍" 
              label="Location" 
              value={capture.latitude && capture.longitude 
                ? `${capture.latitude.toFixed(4)}, ${capture.longitude.toFixed(4)}`
                : 'Not available'
              }
            />
            <DetailItem 
              icon="🔋" 
              label="Battery" 
              value={`${capture.battery_level || 0}%`}
            />
            <DetailItem 
              icon="📶" 
              label="Network" 
              value={capture.network_info || 'Unknown'}
            />
            <DetailItem 
              icon="🌐" 
              label="IP Address" 
              value={capture.device_ip || 'Not available'}
            />
          </div>

          {/* Map link */}
          {capture.latitude && capture.longitude && (
            <a
              href={`https://maps.google.com/?q=${capture.latitude},${capture.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full bg-surfaceLight hover:bg-gray-600 text-white text-center py-3 rounded-lg transition-colors"
            >
              🗺️ Open in Google Maps
            </a>
          )}

          {/* ID */}
          <div className="text-center pt-4 border-t border-gray-700">
            <span className="text-gray-500 text-xs font-mono">{capture.id}</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function DetailItem({ icon, label, value }) {
  return (
    <div className="bg-surfaceLight rounded-lg p-3">
      <div className="flex items-center space-x-2 mb-1">
        <span>{icon}</span>
        <span className="text-gray-400 text-xs uppercase">{label}</span>
      </div>
      <div className="text-white font-medium truncate">{value}</div>
    </div>
  )
}
