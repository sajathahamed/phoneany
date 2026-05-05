export default function CaptureCard({ capture, onClick }) {
  const formatDate = (timestamp) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now - date

    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    return date.toLocaleDateString()
  }

  const getTriggerInfo = (reason) => {
    const info = {
      wrong_pin: { icon: '🔐', label: 'Wrong PIN', color: 'bg-red-500/20 text-red-400' },
      sim_changed: { icon: '📱', label: 'SIM Changed', color: 'bg-orange-500/20 text-orange-400' },
      charger_unplugged: { icon: '🔌', label: 'Charger Unplugged', color: 'bg-yellow-500/20 text-yellow-400' },
      manual_test: { icon: '🧪', label: 'Manual Test', color: 'bg-blue-500/20 text-blue-400' },
    }
    return info[reason] || { icon: '❓', label: reason, color: 'bg-gray-500/20 text-gray-400' }
  }

  const triggerInfo = getTriggerInfo(capture.trigger_reason)

  return (
    <div 
      className="bg-surface rounded-xl overflow-hidden hover:ring-2 hover:ring-primary/50 transition-all cursor-pointer"
      onClick={onClick}
    >
      <div className="flex flex-col sm:flex-row">
        {/* Image */}
        <div className="sm:w-48 h-32 sm:h-auto relative flex-shrink-0">
          {capture.photo_url ? (
            <img 
              src={capture.photo_url} 
              alt="Capture" 
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-surfaceLight flex items-center justify-center">
              <span className="text-3xl">📷</span>
            </div>
          )}
          {/* New indicator */}
          {new Date() - new Date(capture.created_at) < 3600000 && (
            <div className="absolute top-2 left-2 w-3 h-3 bg-primary rounded-full animate-pulse"></div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 p-4">
          <div className="flex items-start justify-between mb-2">
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${triggerInfo.color}`}>
              {triggerInfo.icon} {triggerInfo.label}
            </span>
            <span className="text-gray-400 text-sm">{formatDate(capture.created_at)}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
            <div>
              <span className="text-gray-500 text-xs block">Location</span>
              <span className="text-white text-sm">
                {capture.latitude && capture.longitude 
                  ? `${capture.latitude.toFixed(2)}, ${capture.longitude.toFixed(2)}`
                  : 'N/A'
                }
              </span>
            </div>
            <div>
              <span className="text-gray-500 text-xs block">Battery</span>
              <span className="text-white text-sm">{capture.battery_level || 0}%</span>
            </div>
            <div>
              <span className="text-gray-500 text-xs block">Network</span>
              <span className="text-white text-sm">{capture.network_info || 'Unknown'}</span>
            </div>
            <div>
              <span className="text-gray-500 text-xs block">IP</span>
              <span className="text-white text-sm truncate">{capture.device_ip || 'N/A'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
