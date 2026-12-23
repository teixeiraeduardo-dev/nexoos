import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Junta classes condicionais e resolve conflitos do Tailwind. É o `cn` que os componentes do shadcn importam. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
