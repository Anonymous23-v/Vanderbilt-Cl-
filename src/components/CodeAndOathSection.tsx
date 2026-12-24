import { FAMILY_OATH, TEN_OFFICIAL_RULES, VANDERBILT_ASSETS } from '../shared/constants.ts';

interface CodeAndOathSectionProps {
  onProceedToForm: () => void;
}

export function CodeAndOathSection({ onProceedToForm }: CodeAndOathSectionProps) {
  return (
    <section
      id="codigo"
      className="min-h-[calc(100vh-4rem)] bg-[#070707] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-stretch gap-12 lg:grid-cols-12">
          {/* Editorial heading + parchment image */}
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <p className="text-xs font-medium tracking-[0.2em] text-[#C8A45D]">
                Princípios da Casa
              </p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-[0.03em] text-[#F4EFE6] sm:text-4xl">
                Código de Conduta e Juramento
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#B7AFA2]">
                Antes de submeter a candidatura, leia atentamente as dez regras oficiais do
                Vanderbilt Clã e o juramento que orienta todos os membros admitidos.
              </p>
            </div>

            <figure className="mt-8 overflow-hidden rounded-sm border border-[#D4AF37]/20 bg-[#0E0E0E]">
              <img
                src={VANDERBILT_ASSETS.sealDetail}
                alt="Carta em pergaminho escuro com borda dourada e selo de cera"
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="px-5 py-3.5 font-editorial text-sm italic text-[#B7AFA2]">
                Carta de Princípios · O compromisso precede o pertencimento.
              </figcaption>
            </figure>
          </div>

          {/* 10 Official Rules */}
          <div className="lg:col-span-7">
            <div className="divide-y divide-[#D4AF37]/15 border-y border-[#D4AF37]/20">
              {TEN_OFFICIAL_RULES.map((rule) => (
                <div
                  key={rule.number}
                  className="grid grid-cols-[2.75rem_1fr] gap-4 py-4 sm:gap-5 sm:py-4.5"
                >
                  <span className="font-mono text-sm font-medium tabular-nums text-[#D4AF37] pt-0.5">
                    {rule.number}
                  </span>
                  <div>
                    <h3 className="text-[0.98rem] font-semibold text-[#F4EFE6]">
                      {rule.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[#A9A296]">
                      {rule.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Official Family Oath */}
        <div className="mt-16 rounded-sm border border-[#D4AF37]/30 bg-[#0E0D0B] px-6 py-10 text-center sm:px-12 sm:py-14">
          <p className="text-xs font-medium tracking-[0.22em] text-[#D4AF37]">
            Juramento Oficial da Família
          </p>
          <blockquote className="mx-auto mt-6 max-w-3xl font-editorial text-xl italic leading-relaxed text-[#F4EFE6] sm:text-2xl">
            “{FAMILY_OATH}”
          </blockquote>
          <div className="gold-hairline mx-auto my-7 h-px w-40" />
          <button
            type="button"
            onClick={onProceedToForm}
            className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-sm border border-[#D4AF37]/50 bg-[#D4AF37]/10 px-6 py-2.5 text-sm font-medium text-[#EBD288] transition-colors hover:bg-[#D4AF37] hover:text-[#070707]"
          >
            Avançar para o Cadastro
          </button>
        </div>
      </div>
    </section>
  );
}
