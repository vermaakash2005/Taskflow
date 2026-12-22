import React, { useState } from 'react';
import {
  Archive,
  BookmarkPlus,
  CheckCheck,
  FilterX,
  Search,
  Trash2,
} from 'lucide-react';
import type { CategoryItem, FilterState, Priority, SortOption } from '../types/taskflow';
import { DEFAULT_FILTER_STATE } from '../utils/taskLogic';

interface FilterToolbarProps {
  filter: FilterState;
  onChangeFilter: (next: FilterState) => void;
  categories: CategoryItem[];
  onSaveFilter: (name: string) => void;
  selectedCount: number;
  onBulkComplete: () => void;
  onBulkArchive: () => void;
  onBulkDelete: () => void;
  onBulkPriority: (priority: Priority) => void;
  onClearSelection: () => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  filter,
  onChangeFilter,
  categories,
  onSaveFilter,
  selectedCount,
  onBulkComplete,
  onBulkArchive,
  onBulkDelete,
  onBulkPriority,
  onClearSelection,
  searchInputRef,
}) => {
  const [savingFilter, setSavingFilter] = useState(false);
  const [filterName, setFilterName] = useState('');

  const hasActiveFilters =
    filter.search.trim() !== '' ||
    filter.priority !== 'all' ||
    filter.categoryId !== 'all' ||
    filter.status !== 'all' ||
    filter.dueDate !== 'all' ||
    filter.overdueOnly ||
    filter.sortBy !== 'manual';

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!filterName.trim()) return;
    onSaveFilter(filterName.trim());
    setFilterName('');
    setSavingFilter(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="search"
            value={filter.search}
            onChange={(e) => onChangeFilter({ ...filter, search: e.target.value })}
            placeholder="Search tasks by title or notes..."
            aria-label="Search tasks"
            className="w-full h-9 pl-9 pr-3 rounded-lg text-sm bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:border-[var(--accent-primary)]"
          />
        </div>

        {/* Priority */}
        <select
          aria-label="Filter by priority"
          value={filter.priority}
          onChange={(e) =>
            onChangeFilter({ ...filter, priority: e.target.value as Priority | 'all' })
          }
          className="h-9 px-2.5 rounded-lg text-xs font-medium bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 focus:outline-none focus:border-[var(--accent-primary)]"
        >
          <option value="all">All Priorities</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        {/* Category */}
        <select
          aria-label="Filter by category"
          value={filter.categoryId}
          onChange={(e) => onChangeFilter({ ...filter, categoryId: e.target.value })}
          className="h-9 px-2.5 rounded-lg text-xs font-medium bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 focus:outline-none focus:border-[var(--accent-primary)]"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        {/* Status */}
        <select
          aria-label="Filter by status"
          value={filter.status}
          onChange={(e) =>
            onChangeFilter({
              ...filter,
              status: e.target.value as FilterState['status'],
            })
          }
          className="h-9 px-2.5 rounded-lg text-xs font-medium bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 focus:outline-none focus:border-[var(--accent-primary)]"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="completed">Completed Only</option>
        </select>

        {/* Due Date */}
        <select
          aria-label="Filter by due date"
          value={filter.dueDate}
          onChange={(e) =>
            onChangeFilter({
              ...filter,
              dueDate: e.target.value as FilterState['dueDate'],
            })
          }
          className="h-9 px-2.5 rounded-lg text-xs font-medium bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 focus:outline-none focus:border-[var(--accent-primary)]"
        >
          <option value="all">Any Due Date</option>
          <option value="today">Due Today</option>
          <option value="week">Next 7 Days</option>
          <option value="no_date">No Due Date</option>
        </select>

        {/* Overdue Toggle */}
        <button
          type="button"
          onClick={() => onChangeFilter({ ...filter, overdueOnly: !filter.overdueOnly })}
          aria-pressed={filter.overdueOnly}
          className={`h-9 px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
            filter.overdueOnly
              ? 'bg-red-500/12 border-red-500/40 text-red-600 dark:text-red-400'
              : 'bg-white dark:bg-[#161A23] border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800/70'
          }`}
        >
          Overdue Only
        </button>

        {/* Sort */}
        <select
          aria-label="Sort tasks"
          value={filter.sortBy}
          onChange={(e) =>
            onChangeFilter({ ...filter, sortBy: e.target.value as SortOption })
          }
          className="h-9 px-2.5 rounded-lg text-xs font-medium bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 focus:outline-none focus:border-[var(--accent-primary)]"
        >
          <option value="manual">Sort: Manual</option>
          <option value="priority">Sort: Priority</option>
          <option value="deadline">Sort: Deadline</option>
          <option value="newest">Sort: Newest</option>
          <option value="oldest">Sort: Oldest</option>
        </select>

        {hasActiveFilters && (
          <>
            <button
              type="button"
              onClick={() => setSavingFilter((v) => !v)}
              title="Save current filter"
              aria-label="Save current filter"
              className="h-9 px-2.5 rounded-lg text-xs font-medium bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-neutral-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeFilter(DEFAULT_FILTER_STATE)}
              aria-label="Reset filters"
              className="h-9 px-2.5 rounded-lg text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <FilterX className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </>
        )}
      </div>

      {/* Save filter inline form */}
      {savingFilter && (
        <form
          onSubmit={handleSave}
          className="flex items-center gap-2 p-2.5 rounded-lg bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-800"
        >
          <input
            type="text"
            value={filterName}
            onChange={(e) => setFilterName(e.target.value)}
            placeholder="Filter preset name (e.g., Urgent Today)"
            aria-label="Saved filter name"
            className="flex-1 h-8 px-2.5 rounded-md text-xs bg-neutral-50 dark:bg-[#0B0D12] border border-neutral-200 dark:border-neutral-800 text-neutral-900 dark:text-neutral-100"
            autoFocus
          />
          <button
            type="submit"
            className="h-8 px-3 rounded-md bg-accent text-xs font-medium whitespace-nowrap"
          >
            Save Filter
          </button>
          <button
            type="button"
            onClick={() => setSavingFilter(false)}
            className="h-8 px-2.5 rounded-md text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Bulk action bar */}
      {selectedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-accent-soft border border-[var(--accent-ring)]">
          <div className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 tabular-nums">
            {selectedCount} {selectedCount === 1 ? 'task' : 'tasks'} selected
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onBulkComplete}
              className="h-7 px-2.5 rounded-md bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-100 inline-flex items-center gap-1 cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Complete</span>
            </button>
            <select
              aria-label="Bulk change priority"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  onBulkPriority(e.target.value as Priority);
                  e.target.value = '';
                }
              }}
              className="h-7 px-2 rounded-md bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-100"
            >
              <option value="" disabled>
                Set Priority...
              </option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <button
              type="button"
              onClick={onBulkArchive}
              className="h-7 px-2.5 rounded-md bg-white dark:bg-[#161A23] border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-100 inline-flex items-center gap-1 cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Archive</span>
            </button>
            <button
              type="button"
              onClick={onBulkDelete}
              className="h-7 px-2.5 rounded-md bg-red-600 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
            <button
              type="button"
              onClick={onClearSelection}
              className="h-7 px-2 text-xs text-neutral-600 dark:text-neutral-300 hover:underline cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
