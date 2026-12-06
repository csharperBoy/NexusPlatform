import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { SelectionListDto } from '@/core/models/SelectionListDto';
import {
  computeDropdownPosition,
  type DropdownPosition,
} from './computeDropdownPosition';

interface SearchableMultiSelectProps {
  options: SelectionListDto[];
  value: string[];
  onChange: (selectedValues: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
}

export const SearchableMultiSelect: React.FC<SearchableMultiSelectProps> = ({
  options = [],
  value = [],
  onChange,
  placeholder = 'انتخاب موارد...',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [position, setPosition] = useState<DropdownPosition | null>(null);

  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredOptions = options.filter(
    (opt) =>
      opt.label?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      opt.display?.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const updatePosition = () => {
    if (!triggerRef.current) return;
    setPosition(computeDropdownPosition(triggerRef.current));
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleScroll = (event: Event) => {
      if (dropdownRef.current?.contains(event.target as Node)) return;
      setIsOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleScroll);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleScroll);
    };
  }, [isOpen]);

  const openDropdown = () => {
    if (disabled) return;
    updatePosition();
    setIsOpen(true);
    setTimeout(() => searchInputRef.current?.focus(), 0);
  };

  const closeDropdown = (returnFocus = false) => {
    setIsOpen(false);
    setSearchTerm('');
    if (returnFocus) triggerRef.current?.focus();
  };

  const toggleOption = (val: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (value.includes(val)) onChange(value.filter((v) => v !== val));
    else onChange([...value, val]);
  };

  const removeValue = (val: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(value.filter((v) => v !== val));
  };

    const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (
      !isOpen &&
      (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp')
    ) {
      e.preventDefault();
      openDropdown();
    } else if (isOpen && e.key === 'Escape') 
    {
      e.preventDefault();
      closeDropdown(true);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDropdown(true);
    } else if (e.key === 'Tab') {
      closeDropdown(false);
      triggerRef.current?.focus();
    }
  };

  const selectedOptions = options.filter((opt) => value.includes(opt.value));

  return (
    <>
      <div ref={triggerRef} className="relative w-full text-right font-sans">
        <div
          role="combobox"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          tabIndex={disabled ? -1 : 0}
          onClick={() => (isOpen ? closeDropdown() : openDropdown())}
          onKeyDown={handleTriggerKeyDown}
          className={`min-h-[34px] p-1.5 border rounded-lg bg-white flex flex-wrap items-center gap-1 cursor-pointer transition-colors focus:outline-none focus:ring-2 focus:ring-blue-200 ${
            disabled ? 'bg-gray-100 cursor-not-allowed opacity-60' : 'hover:border-gray-400'
          } ${isOpen ? 'border-blue-500 ring-1 ring-blue-500' : 'border-gray-300'}`}
        >
          {selectedOptions.length === 0 && (
            <span className="text-xs text-gray-400 px-1">{placeholder}</span>
          )}

          {selectedOptions.map((opt) => (
            <span
              key={opt.value}
              className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 text-xs px-2 py-0.5 rounded-md font-medium"
            >
              {opt.label || opt.display}
              <button
                type="button"
                onClick={(e) => removeValue(opt.value, e)}
                className="hover:text-red-600 font-bold text-xs"
                tabIndex={-1}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </div>

      {isOpen && position && createPortal(
        <div
          ref={dropdownRef}
          style={{
            position: 'fixed',
            top: position.top,
            left: position.left,
            width: position.width,
            maxHeight: position.maxHeight,
            zIndex: 9999,
          }}
          className="bg-white border border-gray-200 rounded-lg shadow-lg flex flex-col overflow-hidden dir-rtl"
          role="listbox"
        >
          <div className="p-2 border-b border-gray-100 bg-gray-50 shrink-0">
            <input
              ref={searchInputRef}
              type="text"
              className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:border-blue-500"
              placeholder="جستجو..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div className="overflow-y-auto p-1">
            {filteredOptions.length === 0 ? (
              <div className="text-xs text-gray-400 p-2 text-center">موردی یافت نشد</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = value.includes(opt.value);
                return (
                  <div
                    key={opt.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={(e) => toggleOption(opt.value, e)}
                    className={`flex items-center gap-2 p-1.5 text-xs rounded cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-gray-100 text-gray-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      readOnly
                      className="rounded border-gray-300 text-blue-600 focus:ring-0 pointer-events-none"
                    />
                    <span>{opt.display || opt.label}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
};