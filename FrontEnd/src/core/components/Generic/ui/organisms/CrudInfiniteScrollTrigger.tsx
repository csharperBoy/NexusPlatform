import React, { useEffect, useRef } from 'react';

interface CrudInfiniteScrollTriggerProps {
  hasMore: boolean;
  isLoading: boolean;
  onLoadMore: () => void;
}

export function CrudInfiniteScrollTrigger({
  hasMore,
  isLoading,
  onLoadMore,
}: CrudInfiniteScrollTriggerProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hasMore || isLoading) return;
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) onLoadMore();
      },
      { threshold: 0.1, rootMargin: '200px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, isLoading, onLoadMore]);

  if (!hasMore) return null;

  return (
    <div ref={ref} className="py-8 text-center text-sm text-gray-400">
      {isLoading ? 'در حال بارگذاری...' : 'برای مشاهده بیشتر اسکرول کنید'}
    </div>
  );
}