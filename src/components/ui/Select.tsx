import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2, ChevronDown } from 'lucide-react';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
    label?: string;
    error?: string;
    isLoading?: boolean;
    options: { label: string; value: string | number }[];
}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
    ({ label, error, isLoading, options, className, ...props }, ref) => {
        return (
            <div className="w-full">
                {label && (
                    <label className="mb-2 block text-sm font-medium text-[#F0EDE6]">
                        {label}
                    </label>
                )}
                <div className="relative">
                    <select
                        ref={ref}
                        disabled={isLoading || props.disabled}
                        className={cn(
                            'kf-input appearance-none pr-10 cursor-pointer',
                            error && 'border-red-500/50',
                            (isLoading || props.disabled) && 'opacity-60 cursor-not-allowed',
                            className
                        )}
                        {...props}
                    >
                        <option value="">
                            {isLoading ? 'Loading roles...' : 'Select a role'}
                        </option>
                        {options.map((option) => (
                            <option
                                key={option.value}
                                value={option.value}
                                className="bg-[#080C10] text-[#F0EDE6] py-2"
                            >
                                {option.label}
                            </option>
                        ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3">
                        {isLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin text-[#C9A84C]" />
                        ) : (
                            <ChevronDown className="h-4 w-4 text-[#7A8394]" />
                        )}
                    </div>
                </div>
                {error && <p className="mt-1 text-sm text-red-400">{error}</p>}
            </div>
        );
    }
);
Select.displayName = 'Select';

export default Select;
