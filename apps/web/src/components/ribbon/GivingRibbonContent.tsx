import React from 'react';
import { GivingAccount } from '../../data/sampleData';

interface GivingRibbonContentProps {
  giving: GivingAccount;
  isCompact?: boolean;
  is35?: boolean;
}

export const GivingRibbonContent: React.FC<GivingRibbonContentProps> = ({
  giving,
  isCompact = false,
  is35 = false
}) => {
  const isDual = Boolean(giving.bankName2 && giving.accountNumber2);

  return (
    <div
      className={`w-full h-full flex flex-col justify-center text-center overflow-hidden transition-all duration-300 ${
        isCompact
          ? is35
            ? 'space-y-0.5 py-0.5'
            : 'space-y-0 py-0'
          : is35
          ? 'space-y-1 md:space-y-2 py-1'
          : 'space-y-0.5 md:space-y-1 py-0.5'
      }`}
    >
      {/* LINE 1: Purpose (All Caps, Bold White Header) */}
      {giving.purpose && (
        <p
          className={`font-black uppercase tracking-wider md:tracking-widest text-white truncate ${
            isCompact
              ? is35
                ? 'text-[10px] leading-tight'
                : 'text-[9px] leading-none'
              : is35
              ? 'text-sm md:text-lg lg:text-xl'
              : 'text-xs md:text-sm lg:text-base'
          }`}
        >
          {giving.purpose}
        </p>
      )}

      {isDual ? (
        /* DUAL ACCOUNT SETUP: 2-Column Side-by-Side */
        <div className="grid grid-cols-2 gap-3 md:gap-8 text-center items-center">
          {/* Account 1 */}
          <div className="flex flex-col items-center justify-center space-y-0.5 min-w-0">
            <p
              className={`font-mono font-black text-amber-300 tracking-[0.18em] md:tracking-[0.25em] leading-tight select-all truncate w-full ${
                isCompact
                  ? is35
                    ? 'text-xs md:text-sm'
                    : 'text-[11px]'
                  : is35
                  ? 'text-xl md:text-3xl lg:text-4xl'
                  : 'text-lg md:text-2xl lg:text-3xl'
              }`}
            >
              {giving.accountNumber}
            </p>
            <p
              className={`font-black uppercase tracking-wider text-slate-100 truncate w-full ${
                isCompact
                  ? 'text-[8.5px]'
                  : is35
                  ? 'text-xs md:text-sm'
                  : 'text-[11px] md:text-xs'
              }`}
            >
              {giving.bankName}
              {giving.accountName && (
                <span className="opacity-75 font-semibold text-slate-300 ml-1.5 hidden md:inline">
                  • {giving.accountName}
                </span>
              )}
            </p>
          </div>

          {/* Account 2 */}
          <div className="flex flex-col items-center justify-center space-y-0.5 min-w-0">
            <p
              className={`font-mono font-black text-amber-300 tracking-[0.18em] md:tracking-[0.25em] leading-tight select-all truncate w-full ${
                isCompact
                  ? is35
                    ? 'text-xs md:text-sm'
                    : 'text-[11px]'
                  : is35
                  ? 'text-xl md:text-3xl lg:text-4xl'
                  : 'text-lg md:text-2xl lg:text-3xl'
              }`}
            >
              {giving.accountNumber2}
            </p>
            <p
              className={`font-black uppercase tracking-wider text-slate-100 truncate w-full ${
                isCompact
                  ? 'text-[8.5px]'
                  : is35
                  ? 'text-xs md:text-sm'
                  : 'text-[11px] md:text-xs'
              }`}
            >
              {giving.bankName2}
              {giving.accountName2 && (
                <span className="opacity-75 font-semibold text-slate-300 ml-1.5 hidden md:inline">
                  • {giving.accountName2}
                </span>
              )}
            </p>
          </div>
        </div>
      ) : (
        /* SINGLE ACCOUNT SETUP: Matching Exact Feelworld L4 Church Broadcast Display */
        <div className="flex flex-col items-center justify-center space-y-0.5">
          {/* LINE 2 (HERO): Vibrant Gold Account Number with Wide Broadcast Kerning */}
          <p
            className={`font-mono font-black text-amber-300 tracking-[0.22em] md:tracking-[0.3em] leading-none select-all ${
              isCompact
                ? is35
                  ? 'text-sm md:text-base'
                  : 'text-xs md:text-sm'
                : is35
                ? 'text-3xl md:text-5xl lg:text-6xl xl:text-7xl py-1'
                : 'text-2xl md:text-4xl lg:text-5xl py-0.5'
            }`}
          >
            {giving.accountNumber}
          </p>

          {/* LINE 3: Bank Name & Optional Account Name (Crisp Bold White) */}
          <p
            className={`font-black uppercase tracking-[0.15em] text-slate-100 ${
              isCompact
                ? is35
                  ? 'text-[9.5px]'
                  : 'text-[8.5px]'
                : is35
                ? 'text-xs md:text-base lg:text-lg'
                : 'text-[11px] md:text-sm lg:text-base'
            }`}
          >
            {giving.bankName}
            {giving.accountName && (
              <span className="opacity-80 font-bold text-slate-300 ml-2">
                • {giving.accountName}
              </span>
            )}
          </p>
        </div>
      )}
    </div>
  );
};
