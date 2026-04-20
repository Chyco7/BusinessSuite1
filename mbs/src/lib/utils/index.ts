import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatNaira(amount: number, compact = false): string {
  if (compact && amount >= 1_000_000) return `₦${(amount / 1_000_000).toFixed(1)}M`
  if (compact && amount >= 1_000)     return `₦${(amount / 1_000).toFixed(0)}K`
  return new Intl.NumberFormat('en-NG', {
    style: 'currency', currency: 'NGN',
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(date: string | Date, style: 'short' | 'long' | 'relative' = 'short'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  if (style === 'relative') {
    const days = Math.floor((Date.now() - d.getTime()) / 86_400_000)
    if (days === 0) return 'Today'
    if (days === 1) return 'Yesterday'
    if (days < 7)  return `${days} days ago`
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`
  }
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric', month: style === 'long' ? 'long' : 'short', year: 'numeric',
  }).format(d)
}

export function daysUntil(date: string | Date): number {
  const d = typeof date === 'string' ? new Date(date) : date
  const now = new Date(); now.setHours(0,0,0,0); d.setHours(0,0,0,0)
  return Math.round((d.getTime() - now.getTime()) / 86_400_000)
}

export function getInitials(name: string): string {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
}

export function shortId(prefix = ''): string {
  return `${prefix}${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2,5).toUpperCase()}`
}
