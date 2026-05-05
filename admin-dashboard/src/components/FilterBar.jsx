export default function FilterBar({ filters, onFilterChange }) {
  const triggerTypes = [
    { value: 'all', label: 'All Triggers' },
    { value: 'wrong_pin', label: '🔐 Wrong PIN' },
    { value: 'sim_changed', label: '📱 SIM Changed' },
    { value: 'charger_unplugged', label: '🔌 Charger Unplugged' },
    { value: 'manual_test', label: '🧪 Manual Test' },
  ]

  const dateRanges = [
    { value: 'all', label: 'All Time' },
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' },
  ]

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      {/* Trigger Type Filter */}
      <div className="relative">
        <select
          value={filters.triggerType}
          onChange={(e) => onFilterChange({ ...filters, triggerType: e.target.value })}
          className="appearance-none bg-surface border border-gray-700 rounded-lg px-4 py-2.5 pr-10 text-white text-sm focus:outline-none focus:border-primary cursor-pointer w-full sm:w-auto"
        >
          {triggerTypes.map(type => (
            <option key={type.value} value={type.value}>{type.label}</option>
          ))}
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* Date Range Filter */}
      <div className="relative">
        <select
          value={filters.dateRange}
          onChange={(e) => onFilterChange({ ...filters, dateRange: e.target.value })}
          className="appearance-none bg-surface border border-gray-700 rounded-lg px-4 py-2.5 pr-10 text-white text-sm focus:outline-none focus:border-primary cursor-pointer w-full sm:w-auto"
        >
          {dateRanges.map(range => (
            <option key={range.value} value={range.value}>{range.label}</option>
          ))}
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* Clear Filters */}
      {(filters.triggerType !== 'all' || filters.dateRange !== 'all') && (
        <button
          onClick={() => onFilterChange({ triggerType: 'all', dateRange: 'all' })}
          className="text-gray-400 hover:text-white text-sm underline"
        >
          Clear filters
        </button>
      )}
    </div>
  )
}
