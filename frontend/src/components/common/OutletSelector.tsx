import React from 'react';
import { Store, ChevronDown } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Outlet } from '../../types';
import { useT } from '../../i18n';

interface OutletSelectorProps {
  selectedOutletId?: string;
  onSelectOutlet?: (id: string) => void;
  showAllOption?: boolean;
  allOptionLabel?: string;
  required?: boolean;
  className?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
  outletsList?: Outlet[];
}

export const OutletSelector: React.FC<OutletSelectorProps> = ({
  selectedOutletId: propSelectedId,
  onSelectOutlet,
  showAllOption = true,
  allOptionLabel,
  required = false,
  className = '',
  size = 'sm',
  disabled = false,
  outletsList
}) => {
  const { outlets: contextOutlets, selectedOutletId: contextSelectedId, setSelectedOutletId } = useWorkspace();
  const { t } = useT();
  const effectiveAllLabel = allOptionLabel || t('all_outlets', 'All Outlets (Consolidated)');
  
  const outlets = outletsList || contextOutlets || [];
  const selectedId = propSelectedId !== undefined ? propSelectedId : contextSelectedId;

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (onSelectOutlet) {
      onSelectOutlet(val);
    } else {
      setSelectedOutletId(val);
    }
  };

  const isSmall = size === 'sm';

  return (
    <div className={`relative inline-flex items-center ${className}`}>
      <div
        className={`flex items-center space-x-2 bg-slate-50 hover:bg-slate-100 border border-slate-200/90 rounded-xl transition shadow-2xs ${
          isSmall ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <Store className={`text-slate-500 shrink-0 ${isSmall ? 'w-3.5 h-3.5' : 'w-4 h-4'}`} />
        <select
          value={selectedId}
          onChange={handleChange}
          disabled={disabled}
          className="bg-transparent text-slate-800 font-semibold focus:outline-hidden cursor-pointer pr-4 appearance-none"
        >
          {showAllOption && !required && (
            <option value="all">
              {effectiveAllLabel} ({outlets.length})
            </option>
          )}
          {outlets.map((o) => (
            <option key={o.id} value={o.id} disabled={!o.is_active}>
              {o.name} {o.outlet_code || o.code ? `(${o.outlet_code || o.code})` : ''} {!o.is_active ? '— Inactive' : ''}
            </option>
          ))}
        </select>
        <ChevronDown className={`text-slate-400 pointer-events-none -ml-3 ${isSmall ? 'w-3 h-3' : 'w-3.5 h-3.5'}`} />
      </div>
    </div>
  );
};
