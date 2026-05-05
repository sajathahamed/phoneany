export default function StatsCards({ stats }) {
  const cards = [
    {
      label: 'Total Captures',
      value: stats.total,
      icon: '📸',
      color: 'border-primary',
      bgColor: 'bg-primary/10',
    },
    {
      label: 'Today',
      value: stats.today,
      icon: '📅',
      color: 'border-blue-500',
      bgColor: 'bg-blue-500/10',
    },
    {
      label: 'Wrong PIN',
      value: stats.wrongPin,
      icon: '🔐',
      color: 'border-red-500',
      bgColor: 'bg-red-500/10',
    },
    {
      label: 'SIM Changed',
      value: stats.simChange,
      icon: '📱',
      color: 'border-orange-500',
      bgColor: 'bg-orange-500/10',
    },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map(card => (
        <div 
          key={card.label}
          className={`bg-surface rounded-xl p-4 border-l-4 ${card.color}`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className={`w-10 h-10 ${card.bgColor} rounded-lg flex items-center justify-center text-xl`}>
              {card.icon}
            </span>
          </div>
          <div className="text-3xl font-bold text-white mb-1">{card.value}</div>
          <div className="text-gray-400 text-sm">{card.label}</div>
        </div>
      ))}
    </div>
  )
}
