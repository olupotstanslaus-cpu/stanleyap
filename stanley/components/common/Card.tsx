
import React from 'react';

interface CardProps {
  title: string;
  value: string;
  // FIX: Update icon prop type to be more specific to resolve the cloneElement type error.
  icon?: React.ReactElement<{ className?: string }>;
}

const Card: React.FC<CardProps> = ({ title, value, icon }) => {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md flex items-center">
      {/* FIX: Merge className with existing classes instead of overwriting to preserve styles like color. */}
      {icon && <div className="mr-4 text-blue-500">{React.cloneElement(icon, { className: [icon.props.className, 'w-10 h-10'].filter(Boolean).join(' ') })}</div>}
      <div>
        <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">{title}</h3>
        <p className="mt-1 text-3xl font-semibold text-gray-900">{value}</p>
      </div>
    </div>
  );
};

export default Card;
