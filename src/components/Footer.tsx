import { MOTTO, VANDERBILT_ASSETS } from '../shared/constants.ts';

export function Footer() {
  return (
    <footer
      aria-label="Rodapé oficial Vanderbilt Clã"
      className="fixed bottom-2.5 left-2.5 right-2.5 z-30 mx-auto max-w-5xl sm:bottom-4 sm:left-6 sm:right-6"
    >
      <div className="flex items-center justify-between gap-4 rounded-sm border border-[#D4AF37]/30 bg-[#0B0A09]/92 px-3.5 py-2 shadow-[0_14px_40px_rgba(0,0,0,0.75)] backdrop-blur-md sm:px-5 sm:py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src={VANDERBILT_ASSETS.crest}
            alt="Vanderbilt Clã"
            referrerPolicy="no-referrer"
            className="h-7 w-7 shrink-0 rounded-[2px] border border-[#D4AF37]/40 object-cover sm:h-8 sm:w-8"
          />
          <div className="min-w-0 leading-tight">
            <p className="truncate font-display text-[10.5px] font-semibold tracking-[0.14em] text-[#EBD288] sm:text-xs">
              VANDERBILT CLÃ © 2026
            </p>
            <p className="truncate text-[9.5px] tracking-[0.1em] text-[#C8A45D] sm:text-[10.5px]">
              {MOTTO}
            </p>
          </div>
        </div>

        <div className="hidden shrink-0 items-center gap-2.5 text-right md:flex">
          <span className="text-[11px] font-medium tracking-[0.16em] text-[#B7AFA2]">
            VIDA NA BANDA
          </span>
          <span className="text-[#D4AF37]/40" aria-hidden="true">
            ·
          </span>
          <span className="font-editorial text-[15px] italic text-[#F4EFE6]">
            Um nome. Uma família. Um legado.
          </span>
        </div>

        <p className="shrink-0 text-right font-editorial text-[11px] italic leading-tight text-[#E5DEC9] md:hidden">
          <span className="block font-sans text-[9px] not-italic tracking-[0.12em] text-[#A9A296]">
            VIDA NA BANDA
          </span>
          Um nome. Uma família. Um legado.
        </p>
      </div>
    </footer>
  );
}
