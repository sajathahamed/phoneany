import { useState, useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { getSupabase } from '../lib/supabase'

// Fix for default marker icon
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

// Custom red marker for alerts
const alertIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
})

export default function MapView() {
  const [captures, setCaptures] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [center, setCenter] = useState([0, 0])
  const [zoom, setZoom] = useState(2)

  useEffect(() => {
    loadCaptures()
  }, [])

  const loadCaptures = async () => {
    try {
      const supabase = getSupabase()
      const { data, error } = await supabase
        .from('captures')
        .select('*')
        .not('latitude', 'is', null)
        .not('longitude', 'is', null)
        .order('created_at', { ascending: false })
        .limit(100)

      if (error) throw error

      const validCaptures = (data || []).filter(
        c => c.latitude && c.longitude && 
        !isNaN(c.latitude) && !isNaN(c.longitude)
      )

      setCaptures(validCaptures)

      // Center on most recent capture
      if (validCaptures.length > 0) {
        setCenter([validCaptures[0].latitude, validCaptures[0].longitude])
        setZoom(12)
      }
    } catch (err) {
      console.error('Error loading captures:', err)
    } finally {
      setIsLoading(false)
    }
  }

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

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-64px)]">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="h-[calc(100vh-64px)] relative">
      {/* Stats overlay */}
      <div className="absolute top-4 left-4 z-[1000] bg-surface/95 backdrop-blur rounded-lg p-4 shadow-lg">
        <h2 className="text-white font-semibold mb-2">📍 Location Map</h2>
        <p className="text-gray-400 text-sm">{captures.length} captures with location</p>
      </div>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-surface/95 backdrop-blur rounded-lg p-3 shadow-lg">
        <div className="flex items-center space-x-2 text-sm">
          <div className="w-3 h-3 bg-red-500 rounded-full"></div>
          <span className="text-gray-400">Security Alert Location</span>
        </div>
      </div>

      {captures.length === 0 ? (
        <div className="flex items-center justify-center h-full bg-surface">
          <div className="text-center">
            <div className="text-6xl mb-4">🗺️</div>
            <h3 className="text-xl font-semibold text-white mb-2">No Location Data</h3>
            <p className="text-gray-400">Captures with GPS coordinates will appear here</p>
          </div>
        </div>
      ) : (
        <MapContainer
          center={center}
          zoom={zoom}
          className="h-full w-full"
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          
          {captures.map(capture => (
            <Marker 
              key={capture.id} 
              position={[capture.latitude, capture.longitude]}
              icon={alertIcon}
            >
              <Popup>
                <div className="text-gray-900 min-w-[200px]">
                  {capture.photo_url && (
                    <img 
                      src={capture.photo_url} 
                      alt="Capture" 
                      className="w-full h-32 object-cover rounded-lg mb-2"
                    />
                  )}
                  <div className="font-semibold mb-1">
                    {getTriggerLabel(capture.trigger_reason)}
                  </div>
                  <div className="text-sm text-gray-600 mb-2">
                    {formatDate(capture.created_at)}
                  </div>
                  <div className="text-xs space-y-1">
                    <div>🔋 Battery: {capture.battery_level}%</div>
                    <div>📶 Network: {capture.network_info}</div>
                    {capture.device_ip && <div>🌐 IP: {capture.device_ip}</div>}
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      )}
    </div>
  )
}
