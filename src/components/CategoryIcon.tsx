import React from 'react';
import {
  BookOpen,
  Briefcase,
  Calendar,
  Code2,
  Compass,
  Cpu,
  Folder,
  Heart,
  Layers,
  Target,
  User,
  Wallet,
  Zap,
} from 'lucide-react';
import type { AccentPreset } from '../types/taskflow';

export const CATEGORY_ICON_OPTIONS = [
  { id: 'Briefcase', label: 'Work' },
  { id: 'Cpu', label: 'Deep Work' },
  { id: 'User', label: 'Personal' },
  { id: 'Heart', label: 'Health' },
  { id: 'Wallet', label: 'Finance' },
  { id: 'Code2', label: 'Code' },
  { id: 'BookOpen', label: 'Study' },
  { id: 'Target', label: 'Goals' },
  { id: 'Calendar', label: 'Schedule' },
  { id: 'Layers', label: 'Projects' },
  { id: 'Compass', label: 'Planning' },
  { id: 'Zap', label: 'Quick' },
];

export const CategoryIcon: React.FC<{ name: string; className?: string; color?: string }> = ({
  name,
  className = 'w-4 h-4',
  color,
}) => {
  const style = color ? { color } : undefined;
  switch (name) {
    case 'Briefcase':
      return <Briefcase className={className} style={style} />;
    case 'Cpu':
      return <Cpu className={className} style={style} />;
    case 'User':
      return <User className={className} style={style} />;
    case 'Heart':
      return <Heart className={className} style={style} />;
    case 'Wallet':
      return <Wallet className={className} style={style} />;
    case 'Code2':
      return <Code2 className={className} style={style} />;
    case 'BookOpen':
      return <BookOpen className={className} style={style} />;
    case 'Target':
      return <Target className={className} style={style} />;
    case 'Calendar':
      return <Calendar className={className} style={style} />;
    case 'Layers':
      return <Layers className={className} style={style} />;
    case 'Compass':
      return <Compass className={className} style={style} />;
    case 'Zap':
      return <Zap className={className} style={style} />;
    default:
      return <Folder className={className} style={style} />;
  }
};

export const ACCENT_PRESETS: Record<
  AccentPreset,
  { label: string; primary: string; hover: string; soft: string; ring: string }
> = {
  violet: {
    label: 'Electric Violet',
    primary: '#7C3AED',
    hover: '#6D28D9',
    soft: 'rgba(124, 58, 237, 0.13)',
    ring: 'rgba(124, 58, 237, 0.35)',
  },
  cyan: {
    label: 'Crisp Cyan',
    primary: '#0891B2',
    hover: '#0E7490',
    soft: 'rgba(8, 145, 178, 0.13)',
    ring: 'rgba(8, 145, 178, 0.35)',
  },
  indigo: {
    label: 'Linear Indigo',
    primary: '#4F46E5',
    hover: '#4338CA',
    soft: 'rgba(79, 70, 229, 0.13)',
    ring: 'rgba(79, 70, 229, 0.35)',
  },
  emerald: {
    label: 'Emerald Focus',
    primary: '#059669',
    hover: '#047857',
    soft: 'rgba(5, 150, 105, 0.13)',
    ring: 'rgba(5, 150, 105, 0.35)',
  },
  amber: {
    label: 'Warm Amber',
    primary: '#D97706',
    hover: '#B45309',
    soft: 'rgba(217, 119, 6, 0.13)',
    ring: 'rgba(217, 119, 6, 0.35)',
  },
};
