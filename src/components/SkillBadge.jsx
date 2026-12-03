import React from 'react';
import { Tag } from 'lucide-react';

export default function SkillBadge({ skill, type = 'offered' }) {
  const isOffered = type === 'offered';

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${
        isOffered
          ? 'bg-red-50 text-primary border-primary/30'
          : 'bg-blue-50 text-tertiary border-tertiary/30'
      }`}
    >
      <Tag className="w-3 h-3 opacity-70" />
      <span>{skill.title}</span>
      {skill.category && (
        <span className="text-[10px] uppercase tracking-wider font-label opacity-60 ml-1 px-1 bg-black/5 rounded">
          {skill.category}
        </span>
      )}
    </div>
  );
}
