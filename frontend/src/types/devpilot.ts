export type DevProjectStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ARCHIVED';
export type StudyTrackStatus = 'PLANNED' | 'IN_PROGRESS' | 'COMPLETED' | 'PAUSED';

export interface DevProject {
  id: number;
  name: string;
  description?: string;
  languages?: string;
  stack?: string;
  githubRepo?: string;
  localPath?: string;
  status: DevProjectStatus;
  projectId?: number;
  projectName?: string;
  sessionsCount: number;
  snippetsCount: number;
  errorsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface DevProjectRequest {
  name: string;
  description?: string;
  languages?: string;
  stack?: string;
  githubRepo?: string;
  localPath?: string;
  status?: DevProjectStatus;
  projectId?: number | null;
}

export interface DevSession {
  id: number;
  devProjectId: number;
  devProjectName: string;
  sessionDate: string;
  durationMinutes: number;
  activitySummary: string;
  challenges?: string;
  nextSteps?: string;
  createdAt: string;
}

export interface DevSessionRequest {
  devProjectId: number;
  sessionDate: string;
  durationMinutes: number;
  activitySummary: string;
  challenges?: string;
  nextSteps?: string;
}

export interface Snippet {
  id: number;
  title: string;
  description?: string;
  language: string;
  codeContent: string;
  tags?: string;
  devProjectId?: number;
  devProjectName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SnippetRequest {
  title: string;
  description?: string;
  language: string;
  codeContent: string;
  tags?: string;
  devProjectId?: number | null;
}

export interface ErrorSolution {
  id: number;
  errorTitle: string;
  errorMessage?: string;
  stackTrace?: string;
  language?: string;
  technology?: string;
  rootCause: string;
  solution: string;
  isVerified: boolean;
  devProjectId?: number;
  devProjectName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ErrorSolutionRequest {
  errorTitle: string;
  errorMessage?: string;
  stackTrace?: string;
  language?: string;
  technology?: string;
  rootCause: string;
  solution: string;
  isVerified?: boolean;
  devProjectId?: number | null;
}

export interface StudyTrackStep {
  id: number;
  studyTrackId: number;
  stepOrder: number;
  title: string;
  description?: string;
  resourceUrl?: string;
  noteId?: number;
  noteTitle?: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
}

export interface StudyTrackStepRequest {
  id?: number;
  stepOrder?: number;
  title: string;
  description?: string;
  resourceUrl?: string;
  noteId?: number | null;
  completed?: boolean;
}

export interface StudyTrack {
  id: number;
  title: string;
  description?: string;
  category: string;
  targetCompletionDate?: string;
  status: StudyTrackStatus;
  totalSteps: number;
  completedSteps: number;
  progressPercentage: number;
  steps: StudyTrackStep[];
  createdAt: string;
  updatedAt: string;
}

export interface StudyTrackRequest {
  title: string;
  description?: string;
  category?: string;
  targetCompletionDate?: string;
  status?: StudyTrackStatus;
  steps?: StudyTrackStepRequest[];
}

