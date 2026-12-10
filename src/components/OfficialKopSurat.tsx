import React from 'react';

export const LogoNagekeo: React.FC<{ className?: string }> = ({
  className = 'w-16 h-16',
}) => (
  <img
    src="/assets/aistudio/Logo-Kabupaten-Nagekeo11_936c01d7.png"
    alt="Logo Pemerintah Kabupaten Nagekeo"
    className={`${className} object-contain`}
  />
);

export const LogoPUPR: React.FC<{ className?: string }> = ({
  className = 'w-16 h-16',
}) => (
  <img
    src="/assets/aistudio/PUPR_91b35df7.png"
    alt="Logo Dinas Pekerjaan Umum dan Penataan Ruang"
    className={`${className} object-contain`}
  />
);

interface OfficialKopSuratProps {
  compact?: boolean;
}

export const OfficialKopSurat: React.FC<OfficialKopSuratProps> = ({
  compact = false,
}) => {
  return (
    <div className={compact ? 'w-full mb-4' : 'w-full mb-6'}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex-shrink-0 flex items-center justify-center pl-1 sm:pl-2">
          <LogoNagekeo
            className={
              compact
                ? 'w-14 h-14 sm:w-16 sm:h-16'
                : 'w-20 h-20 sm:w-24 sm:h-24'
            }
          />
        </div>

        <div className="flex-1 text-center font-serif text-black leading-tight space-y-0.5">
          <h2 className="text-sm sm:text-lg font-bold tracking-wider uppercase">
            PEMERINTAH KABUPATEN NAGEKEO
          </h2>
          <h1 className="text-sm sm:text-xl font-extrabold tracking-wide uppercase">
            DINAS PEKERJAAN UMUM DAN PENATAAN RUANG
          </h1>
          <p className="text-[11px] sm:text-sm font-normal text-slate-800">
            Kompleks Bendung Sutami - No. ........... Telp. ...........
          </p>
          <p className="text-xs sm:text-sm font-bold tracking-widest uppercase">
            MBAY
          </p>
        </div>

        <div className="flex-shrink-0 flex items-center justify-center pr-1 sm:pr-2">
          <LogoPUPR
            className={
              compact
                ? 'w-14 h-14 sm:w-16 sm:h-16'
                : 'w-20 h-20 sm:w-24 sm:h-24'
            }
          />
        </div>
      </div>

      {/* Official Government Double Border */}
      <div className="mt-3">
        <div className="border-b-[3px] border-black" />
        <div className="border-b-[1px] border-black mt-[1.5px]" />
      </div>
    </div>
  );
};
