import React from 'react';

interface PregnancyCardProps {
  weeks: number;
  tips: string[];
}

const PregnancyCard: React.FC<PregnancyCardProps> = ({ weeks, tips }) => {
  return (
    <div className="bg-white shadow-md rounded-lg p-6">
      <h3 className="text-xl font-semibold mb-4">Semana {weeks} de embarazo</h3>
      <ul className="list-disc list-inside">
        {tips.map((tip, index) => (
          <li key={index} className="text-gray-700">{tip}</li>
        ))}
      </ul>
    </div>
  );
};

export default PregnancyCard;