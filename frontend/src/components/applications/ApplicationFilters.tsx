import React, { useState, useEffect } from 'react';
import { Search, Plus } from 'lucide-react';
import { Button } from '../ui/Button';

interface ApplicationFiltersProps {
  search: string;
  status: string;
  onSearchChange: (val: string) => void;
  onStatusChange: (val: string) => void;
  onAddNew: () => void;
}

export const ApplicationFilters: React.FC<ApplicationFiltersProps> = ({
  search,
  status,
  onSearchChange,
  onStatusChange,
  onAddNew,
}) => {
  const [searchTerm, setSearchTerm] = useState(search);

  useEffect(() => {
    setSearchTerm(search);
  }, [search]);

  // Debounce search input without resetting pagination when parent re-renders
  useEffect(() => {
    if (searchTerm === search) return;
    const timer = setTimeout(() => {
      onSearchChange(searchTerm);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchTerm, search, onSearchChange]);

  return (
    <div className="table-toolbar">
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <Search
            size={16}
            color="var(--text-subtle)"
            style={{ position: 'absolute', left: '12px', pointerEvents: 'none' }}
          />
          <input
            type="text"
            className="table-search-input"
            style={{ paddingLeft: '34px' }}
            placeholder="Search company or role..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          className="filter-select"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="Applied">Applied</option>
          <option value="Interview">Interview</option>
          <option value="Offer">Offer</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      <Button
        variant="primary"
        onClick={onAddNew}
        leftIcon={<Plus size={16} />}
      >
        Add Application
      </Button>
    </div>
  );
};
