import { NavigationTab } from '../components/layout/Shell';

export type SearchResultType =
  | 'TASK'
  | 'PROJECT'
  | 'GOAL'
  | 'HABIT'
  | 'NOTE'
  | 'DEV_PROJECT'
  | 'DEV_SESSION'
  | 'SNIPPET'
  | 'ERROR_SOLUTION'
  | 'STUDY_TRACK';

export interface SearchResultItem {
  type: SearchResultType;
  id: number;
  title: string;
  snippet?: string;
  targetTab: NavigationTab;
  metadata?: Record<string, string>;
}

export interface GlobalSearchResponse {
  query: string;
  totalHits: number;
  groups: Partial<Record<SearchResultType, SearchResultItem[]>>;
  allResults: SearchResultItem[];
}

