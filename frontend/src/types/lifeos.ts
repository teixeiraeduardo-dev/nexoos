// NexoOS — Tipagens completas do LifeOS (Tarefas, Projetos, Objetivos, Hábitos e Revisão Semanal)

export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type ProjectStatus = 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED' | 'CANCELLED';
export type GoalHorizon = 'SHORT_TERM' | 'MEDIUM_TERM' | 'LONG_TERM';
export type GoalStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'ACHIEVED' | 'PAUSED' | 'ABANDONED';
export type HabitFrequency = 'DAILY' | 'WEEKLY' | 'CUSTOM';

export interface Task {
  id: number;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: Priority;
  dueDate?: string | null;
  completedAt?: string | null;
  projectId?: number | null;
  projectName?: string | null;
  goalId?: number | null;
  goalTitle?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskRequest {
  title: string;
  description?: string;
  status: TaskStatus;
  priority: Priority;
  dueDate?: string | null;
  projectId?: number | null;
  goalId?: number | null;
}

export interface Milestone {
  id: number;
  title: string;
  dueDate?: string | null;
  completed: boolean;
  completedAt?: string | null;
  createdAt: string;
}

export interface Project {
  id: number;
  name: string;
  description?: string | null;
  category: string;
  status: ProjectStatus;
  priority: Priority;
  startDate?: string | null;
  targetDate?: string | null;
  repositoryUrl?: string | null;
  localPath?: string | null;
  totalMilestones: number;
  completedMilestones: number;
  progressPercent: number;
  taskCount: number;
  milestones: Milestone[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectRequest {
  name: string;
  description?: string;
  category?: string;
  status: ProjectStatus;
  priority: Priority;
  startDate?: string | null;
  targetDate?: string | null;
  repositoryUrl?: string | null;
  localPath?: string | null;
}

export interface Goal {
  id: number;
  title: string;
  description?: string | null;
  horizon: GoalHorizon;
  status: GoalStatus;
  targetDate?: string | null;
  totalMilestones: number;
  completedMilestones: number;
  progressPercent: number;
  linkedTaskCount: number;
  milestones: Milestone[];
  createdAt: string;
  updatedAt: string;
}

export interface GoalRequest {
  title: string;
  description?: string;
  horizon: GoalHorizon;
  status: GoalStatus;
  targetDate?: string | null;
}

export interface Habit {
  id: number;
  name: string;
  description?: string | null;
  frequency: HabitFrequency;
  targetDaysPerWeek: number;
  color: string;
  archived: boolean;
  currentStreak: number;
  longestStreak: number;
  completionsThisWeek: number;
  createdAt: string;
  updatedAt: string;
}

export interface HabitRequest {
  name: string;
  description?: string;
  frequency: HabitFrequency;
  targetDaysPerWeek: number;
  color: string;
  archived?: boolean;
}

export interface HabitLog {
  id: number;
  habitId: number;
  logDate: string;
  completed: boolean;
  notes?: string | null;
  createdAt: string;
}

export interface WeeklyReview {
  id: number;
  weekStartDate: string;
  weekEndDate: string;
  summary: string;
  learnings?: string | null;
  difficulties?: string | null;
  prioritiesNextWeek?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyReviewRequest {
  weekStartDate: string;
  weekEndDate: string;
  summary: string;
  learnings?: string;
  difficulties?: string;
  prioritiesNextWeek?: string;
}

export interface DashboardUpcomingTask {
  id: number;
  title: string;
  priority: string;
  dueDate: string;
  projectName?: string | null;
}

export interface DashboardData {
  totalTasks: number;
  pendingTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  overdueTasks: number;
  totalProjects: number;
  activeProjects: number;
  totalGoals: number;
  inProgressGoals: number;
  achievedGoals: number;
  activeHabits: number;
  habitWeeklyRate: number;
  upcomingTasks: DashboardUpcomingTask[];
  overdueTasksList: DashboardUpcomingTask[];
}
