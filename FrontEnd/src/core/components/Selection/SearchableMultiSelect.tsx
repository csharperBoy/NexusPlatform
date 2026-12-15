import React, { useState, useRef, useEffect, useLayoutEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { SelectionListDto } from "@/core/models/SelectionListDto";
import {
  computeDropdownPosition,
  type DropdownPosition,
} from "./computeDropdownPosition";

interface SearchableMultiSelectProps {
  options: SelectionListDto[];
  value: string[];
  onChange: (selectedValues: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
}

interface DisplayRow {
  option: SelectionListDto;
  depth: number;
  hasChildren: boolean;
  isExpanded: boolean;
}

export const SearchableMultiSelect: React.FC<SearchableMultiSelectProps> = ({
  options = [],
  value = [],
  onChange,
  placeholder = "انتخاب موارد...",
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [position, setPosition] = useState<DropdownPosition | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // ─── auto-detect tree mode ───
  const isTreeMode = useMemo(
    () => options.some((o) => o.parentValue != null),
    [options],
  );

  // ─── childrenMap (فقط در tree mode) ───
  const childrenMap = useMemo(() => {
    if (!isTreeMode) return new Map<string | null, SelectionListDto[]>();
    const ids = new Set(options.map((o) => o.value));
    const map = new Map<string | null, SelectionListDto[]>();
    for (const opt of options) {
      const parentKey =
        opt.parentValue != null && ids.has(opt.parentValue)
          ? opt.parentValue
          : null;
      if (!map.has(parentKey)) map.set(parentKey, []);
      map.get(parentKey)!.push(opt);
    }
    return map;
  }, [options, isTreeMode]);

  // ─── display rows (flat یا tree، با respect به search و expand) ───
  const displayRows: DisplayRow[] = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const isSearching = q.length > 0;

    const matches = (opt: SelectionListDto) =>
      !isSearching ||
      opt.label?.toLowerCase().includes(q) ||
      opt.display?.toLowerCase().includes(q);

    // ─── flat ───
    if (!isTreeMode) {
      return options
        .filter(matches)
        .map((opt) => ({
          option: opt,
          depth: 0,
          hasChildren: false,
          isExpanded: false,
        }));
    }

    // ─── tree ───
    // در حالت جستجو: matched + ancestors، همه expanded
    const matchingIds = new Set<string>();
    if (isSearching) {
      for (const opt of options) {
        if (matches(opt)) {
          matchingIds.add(opt.value);
          let cur: SelectionListDto | undefined = opt;
          while (cur && cur.parentValue) {
            matchingIds.add(cur.parentValue);
            cur = options.find((o) => o.value === cur!.parentValue);
          }
        }
      }
    }

    const result: DisplayRow[] = [];
    const traverse = (parentId: string | null, depth: number) => {
      const children = childrenMap.get(parentId) ?? [];
      for (const opt of children) {
        if (isSearching && !matchingIds.has(opt.value)) continue;
        const grandChildren = childrenMap.get(opt.value) ?? [];
        const hasChildren = grandChildren.length > 0;
        const isExpanded = isSearching ? true : expandedIds.has(opt.value);
        result.push({ option: opt, depth, hasChildren, isExpanded });
        if (hasChildren && isExpanded) {
          traverse(opt.value, depth + 1);
        }
      }
    };
    traverse(null, 0);
    return result;
  }, [options, childrenMap, expandedIds, searchTerm, isTreeMode]);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    setPosition(computeDropdownPosition(triggerRef.current, { maxHeight: 400 }));
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePosition();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      )
        return;
      setIsOpen(false);
    };

    const handleScroll = (e: Event) => {
      if (dropdownRef.current?.contains(e.target as Node)) return;
      setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("scroll", handleScroll, true);
    window.addEventListener("resize", handleScroll);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleScroll);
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
    setSearchTerm("");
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

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (
      !isOpen &&
      (e.key === "Enter" || e.key === " " || e.key === "ArrowDown" || e.key === "ArrowUp")
    ) {
      e.preventDefault();
      openDropdown();
    } else if (isOpen && e.key === "Escape") {
      e.preventDefault();
      closeDropdown(true);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      closeDropdown(true);
    } else if (e.key === "Tab") {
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
            disabled ? "bg-gray-100 cursor-not-allowed opacity-60" : "hover:border-gray-400"
          } ${isOpen ? "border-blue-500 ring-1 ring-blue-500" : "border-gray-300"}`}
        >
          {selectedOptions.length === 0 && (
            <span className="text-xs text-gray-400 px-1">{placeholder}</span>
          )}
          {selectedOptions.map((opt) => (
            <span
              key={opt.value}
              className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 text-xs px-2 py-0.5 rounded-md font-medium"
            >
              {opt.display || opt.label}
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
            position: "fixed",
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
            {displayRows.length === 0 ? (
              <div className="text-xs text-gray-400 p-2 text-center">موردی یافت نشد</div>
            ) : (
              displayRows.map((row) => {
                const isSelected = value.includes(row.option.value);
                return (
                  <div
                    key={row.option.value}
                    role="option"
                    aria-selected={isSelected}
                    onClick={(e) => toggleOption(row.option.value, e)}
                    style={{ paddingRight: `${row.depth * 18 + 6}px` }}
                    className={`flex items-center gap-2 p-1.5 text-xs rounded cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-blue-50 text-blue-700 font-medium"
                        : "hover:bg-gray-100 text-gray-700"
                    }`}
                  >
                    {row.hasChildren ? (
                      <button
                        type="button"
                        onClick={(e) => toggleExpand(row.option.value, e)}
                        className="w-4 h-4 flex items-center justify-center text-gray-500 hover:text-gray-800 shrink-0"
                        tabIndex={-1}
                      >
                        {row.isExpanded ? "▾" : "◂"}
                      </button>
                    ) : (
                      <span className="w-4 h-4 shrink-0" />
                    )}
                    <input
                      type="checkbox"
                      checked={isSelected}
                      readOnly
                      className="rounded border-gray-300 text-blue-600 focus:ring-0 pointer-events-none shrink-0"
                    />
                    <span className="truncate">{row.option.display || row.option.label}</span>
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