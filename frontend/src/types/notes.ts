// NexoOS — Tipagens do Second Brain (Notas de Conhecimento, Tags e Relações)

export type RelationTargetType = 'TASK' | 'PROJECT' | 'GOAL';

export interface NoteRelationRequest {
  targetType: RelationTargetType;
  targetId: number;
}

export interface NoteRelation {
  id: number;
  targetType: RelationTargetType;
  targetId: number;
  targetTitle?: string;
}

export interface Note {
  id: number;
  title: string;
  content: string | null;
  isFavorite: boolean;
  isArchived: boolean;
  tags: string[];
  relations: NoteRelation[];
  createdAt: string;
  updatedAt: string;
}

export interface NoteRequest {
  title: string;
  content?: string;
  isFavorite?: boolean;
  isArchived?: boolean;
  tags?: string[];
  relations?: NoteRelationRequest[];
}
