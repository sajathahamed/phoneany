export default function PhotoGrid({ captures, onSelect }) {
  const formatDate = (timestamp) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now - date

    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    return date.toLocaleDateString()
  }

  const getTriggerBadge = (reason) => {
    const badges = {
      wrong_pin: '🔐',
      sim_changed: '📱',
      charger_unplugged: '🔌',
      manual_test: '🧪',
    }
    return badges[reason] || '❓'
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
      {captures.map(capture => (
        <div
          key={capture.id}
          onClick={() => onSelect(capture)}
          className="group relative aspect-square bg-surface rounded-xl overflow-hidden cursor-pointer hover:ring-2 hover:ring-primary transition-all"
        >
          {/* Image */}
          {capture.photo_url ? (
            <img 
              src={capture.photo_url} 
              alt="Capture" 
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full bg-surfaceLight flex items-center justify-center">
              <span className="text-4xl">📷</span>
            </div>
          )}

          {/* Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="absolute bottom-0 left-0 right-0 p-3">
              <div className="text-white text-sm font-medium truncate">
                {formatDate(capture.created_at)}
              </div>
              <div className="flex items-center space-x-2 mt-1">
                <span className="text-gray-300 text-xs">🔋 {capture.battery_level}%</span>
                <span className="text-gray-300 text-xs">{capture.network_info}</span>
              </div>
            </div>
          </div>

          {/* Trigger badge */}
          <div className="absolute top-2 left-2 w-8 h-8 bg-black/60 backdrop-blur rounded-full flex items-center justify-center">
            <span className="text-sm">{getTriggerBadge(capture.trigger_reason)}</span>
          </div>

          {/* New indicator */}
          {new Date() - new Date(capture.created_at) < 3600000 && (
            <div className="absolute top-2 right-2 w-3 h-3 bg-primary rounded-full animate-pulse shadow-lg shadow-primary/50"></div>
          )}
        </div>
      ))}
    </div>
  )
}
