import { RotateCcw } from 'lucide-react';

export function DiscoverFilterPanel({
  filters,
  onChange,
  onClear,
  categories,
  locations,
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div className="filter-sidebar-header">
        <span className="eyebrow" style={{ color: 'var(--text-primary)' }}>
          Filter Talent
        </span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onClear}
        >
          <RotateCcw size={13} /> Clear Filters
        </button>
      </div>

      <div className="filter-group">
        <label className="form-label" htmlFor="filter-search">
          Search by Name
        </label>
        <input
          id="filter-search"
          type="text"
          className="form-input"
          placeholder="e.g. Aarav, Meera..."
          value={filters.search}
          onChange={(e) => onChange('search', e.target.value)}
        />
      </div>

      <div className="filter-group">
        <label className="form-label" htmlFor="filter-category">
          Professional Category
        </label>
        <select
          id="filter-category"
          className="form-select"
          value={filters.category}
          onChange={(e) => onChange('category', e.target.value)}
        >
          <option value="">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.name}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label className="form-label" htmlFor="filter-skill">
          Skills
        </label>
        <input
          id="filter-skill"
          type="text"
          className="form-input"
          placeholder="e.g. React, Figma, SEO..."
          value={filters.skill}
          onChange={(e) => onChange('skill', e.target.value)}
        />
      </div>

      <div className="filter-group">
        <label className="form-label" htmlFor="filter-experience">
          Experience Level
        </label>
        <select
          id="filter-experience"
          className="form-select"
          value={filters.experience}
          onChange={(e) => onChange('experience', e.target.value)}
        >
          <option value="">Any Experience</option>
          <option value="0-2">0 – 2 Years (Junior)</option>
          <option value="3-5">3 – 5 Years (Mid-Level)</option>
          <option value="6+">6+ Years (Senior)</option>
        </select>
      </div>

      <div className="filter-group">
        <label className="form-label" htmlFor="filter-location">
          Location
        </label>
        <select
          id="filter-location"
          className="form-select"
          value={filters.location}
          onChange={(e) => onChange('location', e.target.value)}
        >
          <option value="">All Locations</option>
          {locations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label className="form-label" htmlFor="filter-availability">
          Availability
        </label>
        <select
          id="filter-availability"
          className="form-select"
          value={filters.availability}
          onChange={(e) => onChange('availability', e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="Available">Available</option>
          <option value="Busy">Busy</option>
          <option value="Unavailable">Unavailable</option>
        </select>
      </div>
    </div>
  );
}
