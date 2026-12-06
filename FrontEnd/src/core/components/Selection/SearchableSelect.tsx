import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { Search, ChevronDown, Check, X } from 'lucide-react';
import { SelectionListDto } from '@/core/models/SelectionListDto';
import {
  computeDropdownPosition,
  type DropdownPosition,
} from './computeDropdownPosition';

interface SearchableSelectProps<T extends SelectionListDto = SelectionListDto> {
  options: T[];
  value: string | null | undefined;
  onChange: (selectedOption: T | null) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  className?: string;
}

export const SearchableSelect = <T extends SelectionListDto = SelectionListDto>({
  options = [],
  value,
  onChange,
  placeholder = 'انتخاب کنید...',
  searchPlaceholder = 'تایپ کنید تا فیلتر شود...',
  emptyMessage = 'موردی یافت نشد.',
  disabled = false,
  className = '',
}: SearchableSelectProps<T>) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [position, setPosition] = useState<DropdownPosition | null>(null);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<(HTMLDivElement | null)[]>([]);

  const selectedOption = options.find((opt) => opt.value === value);

  const filteredOptions = options.filter((option) => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return true;
    return (
      option.label?.toLowerCase().includes(term) ||
      option.display?.toLowerCase().includes(term) ||
      option.value?.toLowerCase().includes(term)
    );
  });

  const updatePosition = () => {
    if (!triggerRef.current) return;
    setPosition(computeDropdownPosition(triggerRef.current));
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen]);

  // وقتی فیلتر عوض شد، هایلایت را ریست کن
  useEffect(() => {
    if (!isOpen) return;
    setHighlightedIndex(filteredOptions.length > 0 ? 0 : -1);
  }, [searchTerm, isOpen]);

  // اسکرول هایلایت به دید
  useEffect(() => {
    if (!isOpen || highlightedIndex < 0) return;
    optionRefs.current[highlightedIndex]?.scrollIntoView({ block: 'nearest' });
  }, [highlightedIndex, isOpen]);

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
    const selIdx = options.findIndex((o) => o.value === value);
    setHighlightedIndex(selIdx >= 0 ? selIdx : 0);
    setIsOpen(true);
    setTimeout(() => searchInputRef.current?.focus(), 0);
  };

  const closeDropdown = (returnFocus = false) => {
    setIsOpen(false);
    setSearchTerm('');
    setHighlightedIndex(-1);
    if (returnFocus) triggerRef.current?.focus();
  };

  const handleSelect = (option: T) => {
    onChange(option);
    closeDropdown(true);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(null);
    setSearchTerm('');
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (!isOpen) {
      // ─── حالت بسته: Arrow Up/Down مستقیم مقدار را عوض می‌کند ───
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (options.length === 0) return;
        const currentIndex = options.findIndex((o) => o.value === value);
        let nextIndex: number;
        if (e.key === 'ArrowDown') {
          nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % options.length;
        } else {
          nextIndex = currentIndex <= 0 ? options.length - 1 : currentIndex - 1;
        }
        onChange(options[nextIndex]);
        return;
      }
      // ─── باز کردن برای جستجو ───
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openDropdown();
      }
    } else {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDropdown(true);
      }
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeDropdown(true);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        Math.min(prev + 1, filteredOptions.length - 1),
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const opt = filteredOptions[highlightedIndex] ?? filteredOptions[0];
      if (opt) handleSelect(opt);
    } else if (e.key === 'Tab') {
      closeDropdown(false);
      triggerRef.current?.focus();
    }
  };

  return (
    <>
      <div ref={triggerRef} className={`relative w-full dir-rtl ${className}`}>
        <div
          role="combobox"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          tabIndex={disabled ? -1 : 0}
          onClick={() => (isOpen ? closeDropdown() : openDropdown())}
          onKeyDown={handleTriggerKeyDown}
          className={`flex items-center justify-between w-full px-3 py-2 text-sm bg-white border rounded-lg shadow-sm cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-blue-200 ${
            disabled
              ? 'bg-gray-100 cursor-not-allowed border-gray-200 text-gray-400'
              : isOpen
                ? 'border-blue-500 ring-2 ring-blue-100'
                : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          <span
            className={`truncate ${
              selectedOption ? 'text-gray-900 font-medium' : 'text-gray-400'
            }`}
          >
            {selectedOption
              ? selectedOption.display || selectedOption.label
              : placeholder}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {selectedOption && !disabled && (
              <button
                type="button"
                onClick={handleClear}
                className="p-1 text-gray-400 rounded-full hover:bg-gray-100 hover:text-gray-600 transition-colors"
                title="پاک‌کردن"
                tabIndex={-1}
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <ChevronDown
              className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </div>
        </div>
      </div>

      {isOpen &&
        position &&
        createPortal(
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
            <div className="p-2 border-b border-gray-100 bg-gray-50 flex items-center gap-2 shrink-0">
              <Search className="w-4 h-4 text-gray-400 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder={searchPlaceholder}
                className="w-full text-sm bg-transparent border-none outline-none text-gray-800 placeholder-gray-400 focus:ring-0"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="text-xs text-gray-400 hover:text-gray-600 shrink-0"
                  tabIndex={-1}
                >
                  پاک‌کردن
                </button>
              )}
            </div>

            <div className="overflow-y-auto divide-y divide-gray-50">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((option, idx) => {
                  const isSelected = option.value === value;
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <div
                      key={option.value}
                      ref={(el) => { optionRefs.current[idx] = el; }}
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => handleSelect(option)}
                      className={`flex items-center justify-between px-3 py-2.5 text-sm cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50 text-blue-700 font-medium'
                          : isHighlighted
                            ? 'bg-gray-100 text-gray-900'
                            : 'hover:bg-gray-50 text-gray-700'
                      }`}
                    >
                      <div className="flex flex-col gap-0.5 truncate">
                        <span className="truncate">{option.label}</span>
                        {option.display && option.display !== option.label && (
                          <span className="text-xs text-gray-400 truncate">
                            {option.display}
                          </span>
                        )}
                      </div>
                      {isSelected && (
                        <Check className="w-4 h-4 text-blue-600 shrink-0 mr-2" />
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="px-3 py-4 text-sm text-center text-gray-400">
                  {emptyMessage}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};