import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import './feedback.css';

interface SkeletonProps { variant?: 'text' | 'circle' | 'rect'; width?: CSSProperties['width']; height?: CSSProperties['height']; className?: string }
export function Skeleton({ variant = 'rect', width, height, className = '' }: SkeletonProps) {
  return <span aria-hidden="true" className={`feedback-skeleton ${className}`} data-variant={variant} style={{ width, height }} />;
}
export function useDelayedLoading(loading: boolean, delay = 200) {
  const [visible, setVisible] = useState(false);
  useEffect(() => { if (!loading) { setVisible(false); return; } const timer = window.setTimeout(() => setVisible(true), delay); return () => window.clearTimeout(timer); }, [loading, delay]);
  return visible;
}
function LoadingRegion({ children }: { children: ReactNode }) { return <div aria-busy="true" className="feedback-skeleton-region">{children}</div>; }
export function SkeletonCard() { return <LoadingRegion><div className="feedback-skeleton-card"><Skeleton width="42%" height="1rem" /><Skeleton width="78%" height="1.7rem" /><Skeleton width="58%" height=".8rem" /></div></LoadingRegion>; }
export function SkeletonList({ rows = 5 }: { rows?: number }) { return <LoadingRegion><div className="feedback-skeleton-list">{Array.from({ length: rows }, (_, i) => <div className="feedback-skeleton-row" key={i}><Skeleton variant="circle" width="2rem" height="2rem" /><span><Skeleton width="min(15rem, 65%)" height=".9rem" /><Skeleton width="min(9rem, 42%)" height=".7rem" /></span></div>)}</div></LoadingRegion>; }
export function SkeletonTable({ rows = 5, columns = 4 }: { rows?: number; columns?: number }) { return <LoadingRegion><div className="feedback-skeleton-table">{Array.from({ length: rows + 1 }, (_, row) => <div className="feedback-skeleton-table-row" key={row}>{Array.from({ length: columns }, (_, col) => <Skeleton key={col} height={row ? '.85rem' : '1rem'} width={`${row ? 65 + (col * 13) % 30 : 48 + col * 8}%`} />)}</div>)}</div></LoadingRegion>; }
export function SkeletonStat() { return <LoadingRegion><div className="feedback-skeleton-stat"><Skeleton width="55%" height=".8rem" /><Skeleton width="35%" height="1.8rem" /><Skeleton width="70%" height=".7rem" /></div></LoadingRegion>; }
