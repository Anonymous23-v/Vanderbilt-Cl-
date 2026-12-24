import { ArrowDownRight } from 'lucide-react';
import { MOTTO, VANDERBILT_ASSETS } from '../shared/constants.ts';

interface HeroSectionProps {
  onStartApplication: () => void;
  onViewCode: () => void;
}

export function HeroSection({ onStartApplication, onViewCode }: HeroSectionProps) {
  return (
    <section
      id="inicio"
      className="relative isolate flex min-h-[calc(100vh-4rem)] items-center overflow-hidden"
    >
      {/* Background architectural photograph with measured scrim */}
      <div className="absolute inset-0 -z-10">
        <img
          src={VANDERBILT_ASSETS.heroEstate}
          alt="Salão nobre Vanderbilt em mármore negro e iluminação dourada"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#070707]/85 via-[#070707]/68 to-[#070707]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#070707]/90 via-[#070707]/45 to-[#070707]/80"
        />
      </div>

      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Editorial lead column */}
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-[0.22em] text-[#C8A45D]">
              {MOTTO}
            </p>

            <h1 className="mt-5 font-display text-[clamp(2.4rem,5vw,4.15rem)] font-semibold leading-[1.08] tracking-[0.04em] text-[#F4EFE6]">
              Vanderbilt Clã
            </h1>

            <p className="mt-4 font-editorial text-2xl italic leading-snug text-[#EBD288] sm:text-3xl">
              Um nome. Uma família. Um legado.
            </p>

            <p className="mt-6 max-w-xl text-base leading-relaxed text-[#D0C8BA] sm:text-[1.05rem]">
              Tradição, união e respeito absoluto. Este é o portal oficial de admissão do
              Vanderbilt Clã — reservado a candidatos dispostos a honrar o nosso código de
              conduta, preservar a nossa hierarquia e fortalecer uma história de prestígio.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStartApplication}
                className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-sm bg-[#D4AF37] px-7 py-3 text-sm font-semibold text-[#070707] transition-colors hover:bg-[#EBD288]"
              >
                Iniciar Candidatura
                <ArrowDownRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onViewCode}
                className="inline-flex min-h-[46px] items-center whitespace-nowrap rounded-sm border border-[#D4AF37]/40 bg-[#0D0D0D]/70 px-6 py-3 text-sm font-medium text-[#EBD288] transition-colors hover:border-[#D4AF37] hover:bg-[#161512]"
              >
                Ler Código de Conduta
              </button>
            </div>
          </div>

          {/* Official crest focal showcase */}
          <div className="flex justify-center lg:col-span-5 lg:justify-end">
            <div className="relative flex w-full max-w-[380px] flex-col items-center overflow-hidden rounded-sm border border-[#D4AF37]/35 bg-[#090909]/90 p-3 shadow-[0_24px_80px_rgba(0,0,0,0.65)] backdrop-blur-sm">
              <img
                src={VANDERBILT_ASSETS.crest}
                alt="Logótipo oficial do Vanderbilt Clã"
                referrerPolicy="no-referrer"
                className="aspect-square w-full rounded-[2px] object-cover"
              />
            </div>
          </div>
        </div>

        {/* Quiet 3-pillar institutional strip */}
        <div className="mt-16 grid gap-8 border-t border-[#D4AF37]/15 pt-9 sm:grid-cols-3">
          <div>
            <p className="font-display text-sm font-semibold tracking-[0.08em] text-[#EBD288]">
              01. Prestígio e Tradição
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#A9A296]">
              Uma casa erguida sobre reputação, discrição e fidelidade entre os seus membros.
            </p>
          </div>
          <div>
            <p className="font-display text-sm font-semibold tracking-[0.08em] text-[#EBD288]">
              02. Processo Criterioso
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#A9A296]">
              Cada inscrição recebe protocolo próprio e é avaliada individualmente pela liderança.
            </p>
          </div>
          <div>
            <p className="font-display text-sm font-semibold tracking-[0.08em] text-[#EBD288]">
              03. Hierarquia Definida
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#A9A296]">
              Autoridade clara, conselho ativo e decisões tomadas em benefício do coletivo.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
