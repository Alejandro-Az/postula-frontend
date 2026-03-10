import React from 'react';
import { X } from 'lucide-react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children, size = 'md' }) => {
  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-2xl',
    lg: 'max-w-4xl',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#080C10]/72"
        onClick={onClose}
      />

      <div
        className={`relative w-full ${sizeClasses[size]} rounded-xl border border-[#C9A84C]/30 bg-[#0B1015] shadow-2xl`}
      >
        <div className="flex items-center justify-between border-b border-[#C9A84C]/20 p-6">
          <h2 className="text-2xl font-semibold text-[#F0EDE6]">{title}</h2>
          <button
            onClick={onClose}
            className="cursor-pointer text-[#7A8394] transition-colors hover:text-[#C9A84C]"
            type="button"
          >
            <X size={24} />
          </button>
        </div>

        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

export default Modal;
