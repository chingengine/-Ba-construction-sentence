import React from 'react';

interface BlockProps {
  id: string;
  text: string;
  colorClass: string;
  index: number;
  onDragStart: (e: React.DragEvent<HTMLDivElement>, index: number) => void;
  onDragOver: (e: React.DragEvent<HTMLDivElement>, index: number) => void;
  onDrop: (e: React.DragEvent<HTMLDivElement>, index: number) => void;
  disabled?: boolean;
}

export const Block: React.FC<BlockProps> = ({
  id,
  text,
  colorClass,
  index,
  onDragStart,
  onDragOver,
  onDrop,
  disabled
}) => {
  return (
    <div
      draggable={!disabled}
      onDragStart={(e) => onDragStart(e, index)}
      onDragOver={(e) => onDragOver(e, index)}
      onDrop={(e) => onDrop(e, index)}
      className={`
        ${colorClass}
        border-2 border-b-4 rounded-xl
        px-4 py-6 md:px-6 md:py-8
        flex items-center justify-center
        text-lg md:text-2xl font-bold
        shadow-sm cursor-move select-none
        transition-all duration-200
        ${disabled ? 'cursor-default opacity-90' : 'hover:-translate-y-1 active:scale-95'}
      `}
    >
      {text}
    </div>
  );
};
