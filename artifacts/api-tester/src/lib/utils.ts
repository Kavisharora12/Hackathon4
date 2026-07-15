import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

export function methodColorClass(method: string) {
  switch (method.toUpperCase()) {
    case 'GET': return 'text-method-get';
    case 'POST': return 'text-method-post';
    case 'PUT': return 'text-method-put';
    case 'PATCH': return 'text-method-patch';
    case 'DELETE': return 'text-method-delete';
    default: return 'text-method-other';
  }
}
