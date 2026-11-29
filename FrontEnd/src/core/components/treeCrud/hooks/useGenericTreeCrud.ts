//src/core/components/treeCrud/hooks/useGenericTreeCrud.ts
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import * as XLSX from "xlsx";
import { SelectionListDto } from "@/core/models/SelectionListDto";
import { ApiOptions } from "@/core/api/apiOptions";
import {
  FlattenedTreeNode,
  TreeColumnDef,
  TreeDeleteTarget,
  UseGenericTreeCrudOptions,
} from "../types";
import { HierarchicalEntity } from "@/core/models/HierarchicalEntity";

// ─────────────────────────────────────────────────────────────────────
//  Helpers: طبق قرارداد HierarchicalEntity، فیلدها همیشه id و parentId هستن.
// ─────────────────────────────────────────────────────────────────────

const normalizeParentId = (v: unknown): string | null =>
  v == null || v === "" ? null : String(v);

export function useGenericTreeCrud<
  T extends HierarchicalEntity,
  TCreateCmd,
  TUpdateCmd
>({
  api,
  apiOptions,
  columns,
  selectionApis,
  getCreateDefaults,
  mapToUpdateCommand,
  mapToCreateCommand,
  transformApiData,
  excelMatchKey,
  excelParentHeader,
  getDisplayTitle,
  isItemModified,
  sortChildren,
  maxDepth,    
  tableFeatures,
  pageFeatures,
}: UseGenericTreeCrudOptions<T, TCreateCmd, TUpdateCmd>) {
  // ─── feature flags ───
  const enableDragDrop = tableFeatures?.enableDragDrop !== false;
  const enableMultiSelect = tableFeatures?.enableMultiSelect !== false;
  const showStatusColumn = tableFeatures?.enableStatusColumn !== false;
  const enableInlineAddChild = tableFeatures?.enableInlineAddChild === true;

  // ─── state ───
  const [items, setItems] = useState<T[]>([]);
  const [initialItems, setInitialItems] = useState<T[]>([]);
  const [newItemIds, setNewItemIds] = useState<Set<string>>(new Set());
  const [selectionLists, setSelectionLists] = useState<
    Record<string, SelectionListDto[]>
  >({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<TreeDeleteTarget<T> | null>(
    null
  );
  const [isDeleting, setIsDeleting] = useState(false);

  const [globalSearch, setGlobalSearch] = useState("");
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [lastSelectedId, setLastSelectedId] = useState<string | null>(null);
  const [draggedIds, setDraggedIds] = useState<string[]>([]);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [isOverRootZone, setIsOverRootZone] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const draggedIdsRef = useRef<string[]>([]);
  draggedIdsRef.current = draggedIds;

  // ─── helpers ───
 const getItemId = useCallback((item: T): string => item.id, []);
 
  const getParentId = useCallback(
    (item: T): string | null => normalizeParentId(item.parentId),
    []
  );

  const itemsMap = useMemo(() => {
    const m = new Map<string, T>();
    items.forEach((it) => m.set(getItemId(it), it));
    return m;
  }, [items, getItemId]);

  const initialItemsMap = useMemo(() => {
    const m = new Map<string, T>();
    initialItems.forEach((it) => m.set(getItemId(it), it));
    return m;
  }, [initialItems, getItemId]);

// ─── depth info: فقط وقتی maxDepth ست شده ───
// null یعنی محدودیتی نیست؛ در این حالت هیچ هزینه‌ای پرداخت نمی‌شود.
const depthInfo = useMemo(() => {
  if (maxDepth == null) return null;

  const childrenMap = new Map<string | null, T[]>();
  items.forEach((it) => {
    const pid = getParentId(it);
    const key = pid && itemsMap.has(pid) ? pid : null;
    if (!childrenMap.has(key)) childrenMap.set(key, []);
    childrenMap.get(key)!.push(it);
  });

  const depth = new Map<string, number>();
  const height = new Map<string, number>(); // ارتفاع زیردرخت (0 برای برگ)

  const visit = (item: T, d: number): number => {
    const id = getItemId(item);
    depth.set(id, d);
    const kids = childrenMap.get(id) || [];
    let h = 0;
    for (const k of kids) {
      const kh = visit(k, d + 1);
      if (kh + 1 > h) h = kh + 1;
    }
    height.set(id, h);
    return h;
  };

  const roots = childrenMap.get(null) || [];
  roots.forEach((r) => visit(r, 0));
  return { depth, height };
}, [items, itemsMap, getItemId, getParentId, maxDepth]);

/** آیا این گره می‌تواند فرزند بگیرد؟ */
const canNodeHaveChild = useCallback(
  (nodeId: string): boolean => {
    if (maxDepth == null || !depthInfo) return true;
    const d = depthInfo.depth.get(nodeId);
    if (d == null) return true;
    return d + 1 < maxDepth;
  },
  [maxDepth, depthInfo]
);

/** آیا زیردرختِ movedIds می‌تواند زیر targetId برود؟ */
const canDropSubtreeOn = useCallback(
  (movedIds: string[], targetId: string): boolean => {
    if (maxDepth == null || !depthInfo) return true;
    const dt = depthInfo.depth.get(targetId);
    if (dt == null) return true;
    for (const mid of movedIds) {
      const h = depthInfo.height.get(mid) ?? 0;
      // پس از انتقال، گره در depth dt+1 قرار می‌گیرد؛ عمیق‌ترین فرزندش در dt+1+h
      if (dt + 1 + h >= maxDepth) return false;
    }
    return true;
  },
  [maxDepth, depthInfo]
);

  // ─── fetch ───
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const listPromise = api.getList();
      const selectionPromises = selectionApis
        ? Object.entries(selectionApis).map(async ([key, fetcher]) => {
            const res = await fetcher();
            return { key, data: res as SelectionListDto[] };
          })
        : [];

      const [listData, ...selections] = await Promise.all([
        listPromise,
        ...selectionPromises,
      ]);

      const processed = transformApiData
        ? transformApiData(listData || [])
        : listData || [];

      setItems(processed);
      setInitialItems(JSON.parse(JSON.stringify(processed)));
      setNewItemIds(new Set());

      const selObj: Record<string, SelectionListDto[]> = {};
      selections.forEach((s: any) => (selObj[s.key] = s.data));
      setSelectionLists(selObj);

      const parentIds = new Set<string>();
      processed.forEach((p) => {
        const pid = getParentId(p);
        if (pid) parentIds.add(pid);
      });
      setExpandedIds(parentIds);
      setSelectedIds(new Set());
    } catch (err: any) {
      setError(err?.message || "خطا در دریافت اطلاعات");
    } finally {
      setLoading(false);
    }
  }, [api, selectionApis, transformApiData, getParentId]);

  // ─── detect modified ───
  const compareItems = useCallback(
    (current: T, initial: T): boolean => {
      if (isItemModified) return isItemModified(current, initial);
      return JSON.stringify(current) !== JSON.stringify(initial);
    },
    [isItemModified]
  );

  const modifiedIds = useMemo(() => {
    const ids = new Set<string>();
    items.forEach((item) => {
      const id = getItemId(item);
      if (newItemIds.has(id)) return;
      const init = initialItemsMap.get(id);
      if (!init) return;
      if (compareItems(item, init)) ids.add(id);
    });
    return ids;
  }, [items, initialItemsMap, compareItems, getItemId, newItemIds]);

  const hasChanges = modifiedIds.size > 0 || newItemIds.size > 0;
  const totalChanges = modifiedIds.size + newItemIds.size;

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── searchable text ───
  const getColumnSearchText = useCallback(
  (item: T, col: TreeColumnDef<T>): string => {
    if (col.getFilterValue) return col.getFilterValue(item) || "";
    const raw = item[col.key as keyof T];
    if (raw == null) return "";

    // ← NEW: staticOptions اول، سپس selectionLists
    const list = col.staticOptions
      ? col.staticOptions
      : col.selectionKey
        ? selectionLists[col.selectionKey]
        : null;

    if (list) {
      if (Array.isArray(raw)) {
        return (raw as any[])
          .map((v) => {
            const opt = list.find((o) => String(o.value) === String(v));
            return opt ? opt.display || opt.label || "" : String(v);
          })
          .join(" ");
      }
      const opt = list.find((o) => String(o.value) === String(raw));
      return opt ? opt.display || opt.label || "" : String(raw);
    }
    if (Array.isArray(raw)) return (raw as any[]).join(" ");
    return String(raw);
  },
  [selectionLists]
);

  const matchesFilters = useCallback(
    (item: T): boolean => {
      if (globalSearch.trim()) {
        const q = globalSearch.toLowerCase();
        const haystack = columns
          .map((c) => getColumnSearchText(item, c))
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      for (const [colKey, term] of Object.entries(columnFilters)) {
        if (!term.trim()) continue;
        const col = columns.find((c) => String(c.key) === colKey);
        if (!col) continue;
        const text = getColumnSearchText(item, col).toLowerCase();
        if (!text.includes(term.toLowerCase())) return false;
      }
      return true;
    },
    [globalSearch, columnFilters, columns, getColumnSearchText]
  );

  // ─── flatten tree ───
  const flattenedTree: FlattenedTreeNode<T>[] = useMemo(() => {
    const childrenMap = new Map<string | null, T[]>();
    items.forEach((item) => {
      const pid = getParentId(item);
      const parentKey = pid && itemsMap.has(pid) ? pid : null;
      if (!childrenMap.has(parentKey)) childrenMap.set(parentKey, []);
      childrenMap.get(parentKey)!.push(item);
    });
    if (sortChildren) childrenMap.forEach((arr) => arr.sort(sortChildren));

    const isSearching =
      globalSearch.trim() !== "" ||
      Object.values(columnFilters).some((v) => v.trim() !== "");

    const visibleSet = new Set<string>();
    const matchedSet = new Set<string>();
    if (isSearching) {
      items.forEach((it) => {
        if (matchesFilters(it)) {
          const id = getItemId(it);
          matchedSet.add(id);
          visibleSet.add(id);
          let cur: T | undefined = it;
          while (cur) {
            const pid = getParentId(cur);
            if (!pid) break;
            visibleSet.add(pid);
            cur = itemsMap.get(pid);
          }
        }
      });
    }

    const result: FlattenedTreeNode<T>[] = [];
    const traverse = (parentId: string | null, depth: number) => {
      const children = childrenMap.get(parentId) || [];
      for (const child of children) {
        const id = getItemId(child);
        if (isSearching && !visibleSet.has(id)) continue;

        const grandChildren = childrenMap.get(id) || [];
        const hasChildren = grandChildren.length > 0;
        const isExpanded = expandedIds.has(id);
        const canAddChild =
          maxDepth == null || (depthInfo?.depth.get(id) ?? 0) + 1 < maxDepth;

        result.push({
          node: child,
          depth,
          hasChildren,
          isExpanded,
          isModified: modifiedIds.has(id),
          isSelected: selectedIds.has(id),
          isDragging: draggedIds.includes(id),
          isDragOver: dragOverId === id,
          isNew: newItemIds.has(id),
          matchesSearch: !isSearching || matchedSet.has(id),
          canAddChild,                          // ← NEW
        });

        if ((isExpanded || isSearching) && hasChildren) {
          traverse(id, depth + 1);
        }
      }
    };
    traverse(null, 0);
    return result;
  }, [
    items,
    itemsMap,
    expandedIds,
    modifiedIds,
    selectedIds,
    draggedIds,
    dragOverId,
    matchesFilters,
    globalSearch,
    columnFilters,
    getItemId,
    getParentId,
    sortChildren,
    newItemIds,
  depthInfo,          // ← NEW
  maxDepth           // ← NEW
  ]);

  // ─── edit ───
 // ─── edit ───
const handleFieldChange = useCallback(
  (id: string, field: keyof T | string, value: any) => {
    // ─── تبدیل بر اساس valueType ستون ───
    const col = columns.find((c) => String(c.key) === String(field));
    let normalized = value;

    if (col?.valueType === "number") {
      normalized =
        value === "" || value == null || value === "null"
          ? null
          : Number(value);
      if (typeof normalized === "number" && isNaN(normalized)) normalized = null;
    } else if (col?.valueType === "boolean") {
      normalized = !!value;
    }

    setItems((prev) =>
      prev.map((it) =>
        getItemId(it) === id ? ({ ...it, [field]: normalized } as T) : it
      )
    );
  },
  [getItemId, columns]
);

  
  // ─── inline add child ───
    
const handleAddChild = useCallback(
  (parentId: string | null): string | null => {
    // ← NEW: اگر والد عمق مجاز رو پر کرده، اجازه نده
    if (parentId != null && !canNodeHaveChild(parentId)) {
      return null;
    }
      const tempId = `temp-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 9)}`;

      const draft: Record<string, any> = {
        id: tempId,
        parentId: parentId,
      };

      columns.forEach((col) => {
        if (col.type === "multi-select" || col.type === "taginput") {
          draft[col.key as string] = [];
        } else if (col.type === "boolean") {
          draft[col.key as string] = false;
        } else {
          draft[col.key as string] = "";
        }
      });

      if (getCreateDefaults) {
        Object.assign(draft, getCreateDefaults());
      }

      setItems((prev) => [draft as unknown as T, ...prev]);
      setNewItemIds((prev) => new Set(prev).add(tempId));
      if (parentId) {
        setExpandedIds((prev) => new Set(prev).add(parentId));
      }
      setSelectedIds(new Set([tempId]));
      setLastSelectedId(tempId);
      return tempId;
    },
  [columns, getCreateDefaults, canNodeHaveChild]  
  );

  // ─── discard new ───
  const handleDiscardNew = useCallback(
  (id: string) => {
    // ─── ساخت نقشهٔ والد → فرزندان ───
    const childMap = new Map<string, string[]>();
    items.forEach((it) => {
      const pid = getParentId(it);
      if (!pid) return;
      if (!childMap.has(pid)) childMap.set(pid, []);
      childMap.get(pid)!.push(getItemId(it));
    });

    // ─── BFS: جمع‌آوری همهٔ نوادگان ───
    const descendants: string[] = [];
    const queue: string[] = [...(childMap.get(id) || [])];
    const seen = new Set<string>([id]);
    while (queue.length) {
      const cur = queue.shift()!;
      if (seen.has(cur)) continue;
      seen.add(cur);
      descendants.push(cur);
      queue.push(...(childMap.get(cur) || []));
    }

    // ─── تصمیم: پیش‌نویس‌ها حذف، ذخیره‌شده‌ها ریشه ───
    const toRemove = new Set<string>([id]);
    const toReset: string[] = [];
    descendants.forEach((d) => {
      if (newItemIds.has(d)) toRemove.add(d);
      else toReset.push(d);
    });

    if (toReset.length > 0) {
      const ok = window.confirm(
        `این گره ${toReset.length} فرزند ذخیره‌شده دارد. ` +
        `با حذف آن، این فرزندان به ریشه منتقل می‌شوند. ادامه می‌دهید؟`
      );
      if (!ok) return;
    }

    const resetSet = new Set(toReset);

    setItems((prev) =>
      prev
        .filter((it) => !toRemove.has(getItemId(it)))
        .map((it) =>
          resetSet.has(getItemId(it))
            ? ({ ...it, parentId: null } as T)
            : it
        )
    );
    setNewItemIds((prev) => {
      const s = new Set(prev);
      toRemove.forEach((x) => s.delete(x));
      return s;
    });
    setSelectedIds((prev) => {
      const s = new Set(prev);
      toRemove.forEach((x) => s.delete(x));
      return s;
    });
    setLastSelectedId((prev) => (prev && toRemove.has(prev) ? null : prev));
  },
  [getItemId, getParentId, items, newItemIds]
);

  // ─── selection ───
  const handleRowClick = useCallback(
    (e: React.MouseEvent, id: string) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "BUTTON" || tag === "SELECT") return;

      if (!enableMultiSelect) {
        setSelectedIds(new Set([id]));
        setLastSelectedId(id);
        return;
      }

      if (e.ctrlKey || e.metaKey) {
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.has(id) ? next.delete(id) : next.add(id);
          return next;
        });
        setLastSelectedId(id);
      } else if (e.shiftKey && lastSelectedId) {
        const flatIds = flattenedTree.map((x) => getItemId(x.node));
        const a = flatIds.indexOf(lastSelectedId);
        const b = flatIds.indexOf(id);
        if (a !== -1 && b !== -1) {
          const [s, e2] = a < b ? [a, b] : [b, a];
          setSelectedIds((prev) => {
            const next = new Set(prev);
            flatIds.slice(s, e2 + 1).forEach((x) => next.add(x));
            return next;
          });
        }
      } else {
        setSelectedIds(new Set([id]));
        setLastSelectedId(id);
      }
    },
    [enableMultiSelect, lastSelectedId, flattenedTree, getItemId]
  );

  // ─── expand/collapse ───
  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const expandAll = useCallback(() => {
    const parents = new Set<string>();
    items.forEach((p) => {
      if (items.some((c) => getParentId(c) === getItemId(p)))
        parents.add(getItemId(p));
    });
    setExpandedIds(parents);
  }, [items, getItemId, getParentId]);

  const collapseAll = useCallback(() => setExpandedIds(new Set()), []);

  // ─── drag & drop ───
  const isDescendant = useCallback(
    (targetId: string, ancestorId: string): boolean => {
      let cur: string | null | undefined = targetId;
      while (cur) {
        if (cur === ancestorId) return true;
        const node = itemsMap.get(cur);
        cur = node ? getParentId(node) : null;
      }
      return false;
    },
    [itemsMap, getParentId]
  );

  const handleDragStart = useCallback(
    (e: React.DragEvent, id: string) => {
      if (!enableDragDrop) return;
      let idsToMove: string[];
      if (selectedIds.has(id)) idsToMove = Array.from(selectedIds);
      else {
        idsToMove = [id];
        setSelectedIds(new Set([id]));
        setLastSelectedId(id);
      }
      e.dataTransfer.setData("text/plain", JSON.stringify(idsToMove));
      e.dataTransfer.effectAllowed = "move";
      setDraggedIds(idsToMove);
    },
    [enableDragDrop, selectedIds]
  );

  const handleDragOverRow = useCallback(
    (e: React.DragEvent, targetId: string) => {
      if (!enableDragDrop) return;
      e.preventDefault();
      const cur = draggedIdsRef.current;
      if (!cur.length || cur.includes(targetId)) return;
      const invalid = cur.some((d) => isDescendant(targetId, d));
      if (invalid) {
        e.dataTransfer.dropEffect = "none";
        return;
      }
      // ← NEW: چک محدودیت عمق
      if (!canDropSubtreeOn(cur, targetId)) {
        e.dataTransfer.dropEffect = "none";
        return;
      }
      e.dataTransfer.dropEffect = "move";
      if (dragOverId !== targetId) setDragOverId(targetId);
    },
    [enableDragDrop, isDescendant, dragOverId,canDropSubtreeOn]
  );

  const updateNodesParent = useCallback(
    (nodeIds: string[], newParentId: string | null) => {
      const set = new Set(nodeIds);
      setItems((prev) =>
        prev.map((it) =>
          set.has(getItemId(it))
            ? ({ ...it, parentId: newParentId } as T)
            : it
        )
      );
      if (newParentId) {
        setExpandedIds((prev) => new Set(prev).add(newParentId));
      }
    },
    [getItemId]
  );

  const handleDropOnRow = useCallback(
    (e: React.DragEvent, targetParentId: string) => {
      if (!enableDragDrop) return;
      e.preventDefault();
      setDragOverId(null);
      setIsOverRootZone(false);

      let idsToMove: string[] = [];
      try {
        idsToMove = JSON.parse(e.dataTransfer.getData("text/plain"));
      } catch {
        idsToMove = draggedIds;
      }
      if (!idsToMove.length) return;

      let cyclic = false;      
      let depthBlocked = false;
      const valid = idsToMove.filter((id) => {
        if (id === targetParentId) return false;
        if (isDescendant(targetParentId, id)) {
          cyclic = true;
          return false;
        }
          // ← NEW: چک عمق
          if (!canDropSubtreeOn([id], targetParentId)) {
            depthBlocked = true;
            return false;
          }
          const node = itemsMap.get(id);
          return node && getParentId(node) !== targetParentId;
        });
        
      if (cyclic) alert("امکان انتقال والد به زیرمجموعه‌های خودش وجود ندارد!");
      // ← NEW
      if (depthBlocked) alert(`حداکثر ${maxDepth} سطح مجاز است!`);

      if (valid.length) updateNodesParent(valid, targetParentId);
      setDraggedIds([]);
    },
    [enableDragDrop, draggedIds, isDescendant, itemsMap, getParentId, updateNodesParent]
  );

  const handleDropOnRoot = useCallback(
    (e: React.DragEvent) => {
      if (!enableDragDrop) return;
      e.preventDefault();
      setIsOverRootZone(false);
      setDragOverId(null);

      let idsToMove: string[] = [];
      try {
        idsToMove = JSON.parse(e.dataTransfer.getData("text/plain"));
      } catch {
        idsToMove = draggedIds;
      }
      if (!idsToMove.length) return;
      const valid = idsToMove.filter((id) => {
        const n = itemsMap.get(id);
        return n && getParentId(n) !== null;
      });
      if (valid.length) updateNodesParent(valid, null);
      setDraggedIds([]);
    },
    [enableDragDrop, draggedIds, itemsMap, getParentId, updateNodesParent]
  );

  // ─── save all ───
  const handleSaveChanges = useCallback(
  async (options?: ApiOptions) => {
    if (!hasChanges) return;
    setSaving(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const merged = { ...apiOptions, ...options };
      let offlineQueued = false;
      const tempToReal = new Map<string, string>();
      let createdCount = 0;
      let updatedCount = 0;

      // ═══ فاز ۱: ایجاد رکوردهای جدید به ترتیب توپولوژیک ═══
      if (newItemIds.size > 0) {
        const pending = new Set(newItemIds);

        while (pending.size > 0) {
          let progressed = false;

          for (const id of Array.from(pending)) {
            const item = itemsMap.get(id);
            if (!item) { pending.delete(id); continue; }

            const pid = getParentId(item);
            const parentIsNew = pid != null && newItemIds.has(pid);
            if (parentIsNew && !tempToReal.has(pid)) continue; // والد هنوز ساخته نشده

            const resolvedParentId = pid
              ? (tempToReal.get(pid) ?? pid)
              : null;

            const cmd = mapToCreateCommand
              ? mapToCreateCommand(item as unknown as Record<string, any>, resolvedParentId)
              : ({ ...item, parentId: resolvedParentId } as unknown as TCreateCmd);

            const res = await api.create(cmd, merged);

            if (res && (res as any)._isOfflineQueued) {
              offlineQueued = true;
              // بدون ID واقعی نمی‌توانیم فرزندان را بسازیم
            } else if (typeof res === "string") {
              tempToReal.set(id, res);
            } else if (res && typeof res === "object" && (res as any).id != null) {
              tempToReal.set(id, String((res as any).id));
            } else {
              throw new Error(
                `پاسخ ایجاد رکورد (id=${id}) شناسهٔ معتبر برنگرداند — امکان ادامه نیست.`
              );
            }

            pending.delete(id);
            progressed = true;
          }

          if (!progressed && pending.size > 0) {
            throw new Error(
              `امکان ایجاد ${pending.size} رکورد جدید نیست: چرخه در ارتباط والد یا قطعی شبکه.`
            );
          }
        }
        createdCount = tempToReal.size;
      }

      // ═══ فاز ۲: به‌روزرسانی موارد تغییریافته (رزولوشن temp→real) ═══
      if (modifiedIds.size > 0) {
        const updateCmds: TUpdateCmd[] = Array.from(modifiedIds).map((id) => {
          const item = itemsMap.get(id)!;
          const pid = getParentId(item);
          const resolvedParentId =
            pid && tempToReal.has(pid) ? tempToReal.get(pid)! : pid;
          const patched = { ...item, parentId: resolvedParentId } as T;
          return mapToUpdateCommand
            ? mapToUpdateCommand(patched)
            : (patched as unknown as TUpdateCmd);
        });

        const res = await api.batchUpdate(updateCmds, merged);
        updatedCount = updateCmds.length;
        if (res && (res as any)._isOfflineQueued) offlineQueued = true;
      }

      // ═══ فاز ۳: گزارش ═══
      if (offlineQueued) {
        alert("ارتباط قطع است. تغییرات در صف ذخیره شد.");
        setInitialItems(JSON.parse(JSON.stringify(items)));
        setNewItemIds(new Set());
      } else {
        setSuccessMessage(
          `${createdCount} رکورد جدید و ${updatedCount} تغییر با موفقیت ذخیره شد.`
        );
        await fetchData();
        setTimeout(() => setSuccessMessage(null), 4000);
      }
    } catch (err: any) {
      setError(err?.message || "خطا در ذخیره تغییرات");
    } finally {
      setSaving(false);
    }
  },
  [
    hasChanges, modifiedIds, newItemIds, itemsMap,
    mapToUpdateCommand, mapToCreateCommand, getParentId,
    api, apiOptions, items, fetchData,
  ]
);

  // ─── reset ───
  const handleResetChanges = useCallback(() => {
    if (!window.confirm("آیا از لغو تمام تغییرات اعتماد دارید؟")) return;
    setItems(JSON.parse(JSON.stringify(initialItems)));
    setNewItemIds(new Set());
    setSelectedIds(new Set());
  }, [initialItems]);

  // ─── delete ───
  const handleOpenDeleteModal = useCallback(
    (item: T) => {
      const id = getItemId(item);
      if (newItemIds.has(id)) {
        handleDiscardNew(id);
        return;
      }
      const title = getDisplayTitle ? getDisplayTitle(item) : `#${id}`;
      setDeleteTarget({ item, title, isModified: modifiedIds.has(id) });
    },
    [getItemId, getDisplayTitle, modifiedIds, newItemIds, handleDiscardNew]
  );

  const handleCloseDeleteModal = useCallback(() => {
    if (isDeleting) return;
    setDeleteTarget(null);
  }, [isDeleting]);

  const handleConfirmDelete = useCallback(
    async (options?: ApiOptions) => {
      if (!deleteTarget) return;
      setIsDeleting(true);
      try {
        const merged = { ...apiOptions, ...options };
        const res = await api.delete(deleteTarget.item.id, merged);
        const id = getItemId(deleteTarget.item);

        if (res && (res as any)._isOfflineQueued) {
          setItems((prev) => prev.filter((i) => getItemId(i) !== id));
          setInitialItems((prev) => prev.filter((i) => getItemId(i) !== id));
          alert("حذف در صف قرار گرفت.");
        } else {
          setSuccessMessage(`«${deleteTarget.title}» حذف شد.`);
          await fetchData();
          setTimeout(() => setSuccessMessage(null), 4000);
        }
        setDeleteTarget(null);
      } catch (err: any) {
        setError(err?.message || "خطا در حذف");
        setDeleteTarget(null);
      } finally {
        setIsDeleting(false);
      }
    },
    [deleteTarget, getItemId, api, apiOptions, fetchData]
  );

 // ─── excel import ───
const handleExcelImport = useCallback(
  (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target?.result, { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws);
        if (!rows?.length) { alert("فایل خالی است."); return; }
        if (!excelMatchKey) {
          alert("برای ایمپورت اکسل، excelMatchKey باید تنظیم شود.");
          return;
        }

        const findHeaderKey = (
          row: Record<string, any>,
          col: TreeColumnDef<T>
        ): string | undefined => {
          const headers = [
            col.label.toLowerCase(),
            ...(col.excelHeaders || []).map((h) => h.toLowerCase()),
            String(col.key).toLowerCase(),
          ];
          return Object.keys(row).find((k) =>
            headers.includes(k.trim().toLowerCase())
          );
        };

        const findId = (list: SelectionListDto[], raw: string) => {
          const t = String(raw).trim().toLowerCase();
          const found = list.find(
            (o) =>
              o.value.toLowerCase() === t ||
              o.display?.toLowerCase() === t ||
              o.label?.toLowerCase() === t
          );
          return found ? found.value : null;
        };

        const mkCol = columns.find(
          (c) => String(c.key) === String(excelMatchKey)
        );
        if (!mkCol) return;

        const parentHeader = (excelParentHeader || "").trim().toLowerCase();

        // ─── Pass 0: جمع‌آوری ردیف‌ها + استخراج ستون والد ───
        type Prepared = {
          row: Record<string, any>;
          matchVal: string;
          parentMatchVal: string | null;
        };
        const prepared: Prepared[] = [];
        let skipped = 0;

        rows.forEach((row) => {
          const mkKey = findHeaderKey(row, mkCol);
          if (!mkKey) { skipped++; return; }
          const matchVal = String(row[mkKey]).trim();
          if (!matchVal) { skipped++; return; }

          let parentMatchVal: string | null = null;
          if (parentHeader) {
            const pKey = Object.keys(row).find(
              (k) => k.trim().toLowerCase() === parentHeader
            );
            if (pKey) {
              const pRaw = row[pKey];
              if (pRaw != null && String(pRaw).trim() !== "") {
                parentMatchVal = String(pRaw).trim();
              }
            }
          }

          prepared.push({ row, matchVal, parentMatchVal });
        });

        // ─── Pass 1: upsert ───
        const snapshot = items.map((p) => ({ ...p }));
        const idxByMatchKey = new Map<string, number>();
        snapshot.forEach((p, idx) => {
          const v = (p as any)[excelMatchKey];
          if (v != null && String(v).trim() !== "") {
            idxByMatchKey.set(String(v).trim(), idx);
          }
        });

        const addedIds: string[] = [];
        const changedIds = new Set<string>();

        prepared.forEach(({ row, matchVal }) => {
          const idx = idxByMatchKey.get(matchVal);

          // ── ایجاد رکورد جدید ──
          if (idx == null) {
            const tempId = `temp-excel-${Date.now()}-${Math.random()
              .toString(36).slice(2, 9)}`;
            const draft: Record<string, any> = { id: tempId, parentId: null };

            columns.forEach((col) => {
              if (col.editable === false) return;
              const key = findHeaderKey(row, col);
              if (!key) return;
              const raw = row[key];
              if (raw == null || raw === "") return;

              const fieldKey = col.key as string;
              if (col.type === "multi-select" || col.type === "taginput") {
                const sep = col.excelSeparator || /[،,;؛]/;
                const parts = String(raw).split(sep).map((s) => s.trim()).filter(Boolean);
                if (col.type === "taginput") draft[fieldKey] = parts;
                else {
                  const list = col.staticOptions
                    ? col.staticOptions
                    : col.selectionKey ? selectionLists[col.selectionKey] || [] : [];
                  draft[fieldKey] = parts.map((p) => findId(list, p)).filter(Boolean);
                }
              } else if (col.type === "select") {
                const list = col.staticOptions
                  ? col.staticOptions
                  : col.selectionKey ? selectionLists[col.selectionKey] || [] : [];
                const id = findId(list, String(raw));
                if (id) draft[fieldKey] = id;
              } else if (col.type === "boolean") {
                const s = String(raw).toLowerCase();
                draft[fieldKey] = s === "true" || s === "1" || s === "بله" || s === "yes";
              } else if (col.valueType === "number" || col.type === "number") {
                const n = Number(raw);
                draft[fieldKey] = Number.isFinite(n) ? n : null;
              } else {
                draft[fieldKey] = String(raw).trim();
              }
            });

            if (getCreateDefaults) Object.assign(draft, getCreateDefaults());

            snapshot.push(draft as any);
            idxByMatchKey.set(matchVal, snapshot.length - 1);
            addedIds.push(tempId);
            return;
          }

          // ── به‌روزرسانی رکورد موجود (بدون دست‌زدن به parentId اینجا) ──
          const target = snapshot[idx] as any;
          let changed = false;
          columns.forEach((col) => {
            if (String(col.key) === String(excelMatchKey)) return;
            if (col.editable === false) return;
            const key = findHeaderKey(row, col);
            if (!key) return;
            const raw = row[key];
            if (raw == null) return;

            const isMulti = col.type === "multi-select";
            const isSelect = col.type === "select" || isMulti;
            const selectList = col.staticOptions
              ? col.staticOptions
              : col.selectionKey ? selectionLists[col.selectionKey] || [] : [];
            const sep = col.excelSeparator || /[،,;؛]/;

            if (isSelect && selectList.length) {
              if (isMulti) {
                const parts = String(raw).split(sep).map((s) => s.trim()).filter(Boolean);
                const ids = parts.map((p) => findId(selectList, p)).filter(Boolean) as string[];
                const cur = Array.isArray(target[col.key]) ? target[col.key] : [];
                const curIds = cur.map((x: any) => String(x.id ?? x)).sort();
                if (JSON.stringify(curIds) !== JSON.stringify(ids.sort())) {
                  target[col.key] = ids.map((id) => ({
                    id,
                    title:
                      selectList.find((o) => o.value === id)?.display ||
                      selectList.find((o) => o.value === id)?.label || id,
                  }));
                  changed = true;
                }
              } else {
                const id = findId(selectList, String(raw));
                if (id && target[col.key] !== id) {
                  target[col.key] = id;
                  changed = true;
                }
              }
            } else if (col.type === "taginput") {
              const arr = String(raw).split(sep).map((s) => s.trim()).filter(Boolean);
              const cur = Array.isArray(target[col.key]) ? target[col.key] : [];
              if (JSON.stringify(cur) !== JSON.stringify(arr)) {
                target[col.key] = arr;
                changed = true;
              }
            } else {
              const v = col.type === "number" ? Number(raw) : String(raw).trim();
              if (target[col.key] !== v) {
                target[col.key] = v;
                changed = true;
              }
            }
          });
          if (changed) changedIds.add(target.id);
        });

        // ─── Pass 2: حل ارتباط والد (NEW) ───
        let parentResolved = 0;
        let parentUnresolved = 0;
        let parentSelfRef = 0;

        if (parentHeader) {
          prepared.forEach(({ matchVal, parentMatchVal }) => {
            if (!parentMatchVal) return; // صریحاً ریشه
            if (parentMatchVal === matchVal) { parentSelfRef++; return; }

            const idx = idxByMatchKey.get(matchVal);
            if (idx == null) return;

            const parentIdx = idxByMatchKey.get(parentMatchVal);
            if (parentIdx == null) { parentUnresolved++; return; }

            const target = snapshot[idx] as any;
            const parentId = String((snapshot[parentIdx] as any).id);
            if (target.parentId !== parentId) {
              target.parentId = parentId;
              parentResolved++;
              if (!addedIds.includes(target.id)) changedIds.add(target.id);
            }
          });

          // ── چک چرخه + maxDepth روی ساختار جدید ──
          const parentOf = new Map<string, string | null>();
          snapshot.forEach((it) =>
            parentOf.set(String(it.id), it.parentId == null ? null : String(it.parentId))
          );

          const depthOf = new Map<string, number>();
          const visit = (id: string, seen: Set<string>): number => {
            if (depthOf.has(id)) return depthOf.get(id)!;
            if (seen.has(id)) return -1; // cycle
            seen.add(id);
            const pid = parentOf.get(id);
            if (pid == null) { depthOf.set(id, 0); return 0; }
            const d = visit(pid, seen);
            if (d < 0) return -1;
            depthOf.set(id, d + 1);
            return d + 1;
          };

          let brokenByCycle = 0;
          let brokenByDepth = 0;
          const newIdsSet = new Set(addedIds);

          snapshot.forEach((it) => {
            const id = String(it.id);
            if (!newIdsSet.has(id) && !changedIds.has(id)) return; // فقط موارد لمس‌شده

            const d = visit(id, new Set());
            if (d < 0) {
              (it as any).parentId = null;
              parentOf.set(id, null);
              depthOf.delete(id);
              brokenByCycle++;
            } else if (maxDepth != null && d >= maxDepth) {
              (it as any).parentId = null;
              parentOf.set(id, null);
              depthOf.delete(id);
              brokenByDepth++;
            }
          });

          if (brokenByCycle > 0)
            console.warn(`${brokenByCycle} ارتباط به‌دلیل چرخه حذف شد (ریشه شدند).`);
          if (brokenByDepth > 0)
            console.warn(`${brokenByDepth} ارتباط به‌دلیل عبور از maxDepth (${maxDepth}) حذف شد.`);
        }

        // ─── Commit ───
        if (addedIds.length === 0 && changedIds.size === 0) {
          alert(
            skipped > 0
              ? `هیچ ردیف معتبری پیدا نشد (${skipped} ردیف بدون ${String(excelMatchKey)}).`
              : "رکورد منطبقی یافت نشد یا هیچ تغییری اعمال نشد."
          );
          return;
        }

        setItems(snapshot);
        if (addedIds.length > 0) {
          setNewItemIds((prev) => {
            const next = new Set(prev);
            addedIds.forEach((id) => next.add(id));
            return next;
          });
        }

        const extras = [
          parentResolved > 0 && `${parentResolved} ارتباط فرزندی`,
          parentUnresolved > 0 && `${parentUnresolved} والد نامشخص (ریشه)`,
          parentSelfRef > 0 && `${parentSelfRef} خودارجاعی (نادیده)`,
        ].filter(Boolean).join("، ");

        setSuccessMessage(
          `${addedIds.length} رکورد جدید و ${changedIds.size} رکورد به‌روزرسانی از اکسل اعمال شد` +
          (extras ? ` — ${extras}` : "") +
          ` (ذخیره نشده — روی «ذخیره تغییرات» بزنید)`
        );
        setTimeout(() => setSuccessMessage(null), 6000);
      } catch (err: any) {
        setError("خطا در پردازش اکسل: " + (err?.message || ""));
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsArrayBuffer(file);
  },
  [columns, excelMatchKey, excelParentHeader, selectionLists, items, getCreateDefaults, maxDepth]
);

  return {
    items,
    flattenedTree,
    itemsMap,
    selectionLists,
    loading,
    saving,
    isDeleting,
    error,
    successMessage,

    globalSearch,
    setGlobalSearch,
    columnFilters,
    setColumnFilters,
    handleColumnFilterChange: (k: string, v: string) =>
      setColumnFilters((p) => ({ ...p, [k]: v })),

    expandedIds,
    selectedIds,
    lastSelectedId,
    modifiedIds,
    newItemIds,
    hasChanges,
    totalChanges,
    modifiedCount: modifiedIds.size,
    newCount: newItemIds.size,
    draggedIds,
    dragOverId,
    isOverRootZone,

    toggleExpand,
    expandAll,
    collapseAll,
    handleFieldChange,
    handleRowClick,
    isDescendant,
    handleDragStart,
    handleDragOverRow,
    handleDragStartOverRootZone: (v: boolean) => setIsOverRootZone(v),
    handleDragOverId: (id: string | null) => setDragOverId(id),
    handleDropOnRow,
    handleDropOnRoot,
    updateNodesParent,

    handleAddChild,
    handleDiscardNew,

    handleSaveChanges,
    handleResetChanges,

    deleteTarget,
    handleOpenDeleteModal,
    handleCloseDeleteModal,
    handleConfirmDelete,

    fileInputRef,
    handleExcelImport,

    refresh: fetchData,
  };
}