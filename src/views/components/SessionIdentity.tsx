"use client";

import React from 'react';
import { getDisplayName, getRoleLabel, getSession } from '@/lib/session';

type SessionIdentityProps = {
  icon?: string;
  variant?: 'blue' | 'purple' | 'teal' | 'orange' | 'gray';
};

function getIconClasses(variant: SessionIdentityProps['variant']) {
  switch (variant) {
    case 'purple':
      return 'bg-purple-100 text-purple-600';
    case 'teal':
      return 'bg-teal-100 text-teal-600';
    case 'orange':
      return 'bg-orange-100 text-orange-600';
    case 'gray':
      return 'bg-gray-100 text-gray-700';
    default:
      return 'bg-blue-100 text-blue-600';
  }
}

export default function SessionIdentity({ icon = '👤', variant = 'blue' }: SessionIdentityProps) {
  const [name, setName] = React.useState('Usuario');
  const [role, setRole] = React.useState('Personal de salud');

  React.useEffect(() => {
    const session = getSession();
    setName(getDisplayName(session));
    setRole(getRoleLabel(session));
  }, []);

  return (
    <div className="flex items-center gap-3 mb-4">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${getIconClasses(variant)}`}>
        {icon}
      </div>
      <div>
        <p className="font-semibold text-gray-900 text-sm">{name}</p>
        <p className="text-gray-600 text-xs">{role}</p>
      </div>
    </div>
  );
}
