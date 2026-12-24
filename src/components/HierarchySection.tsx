import { OFFICIAL_HIERARCHY } from '../shared/constants.ts';

export function HierarchySection() {
  const alfa = OFFICIAL_HIERARCHY[0];
  const beta = OFFICIAL_HIERARCHY[1];
  const councilAndSenior = OFFICIAL_HIERARCHY.slice(2);

  return (
    <section
      id="hierarquia"
      className="min-h-[calc(100vh-4rem)] bg-[#0A0A0A] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.2em] text-[#C8A45D]">
            Estrutura de Comando
          </p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-[0.03em] text-[#F4EFE6] sm:text-4xl">
            Hierarquia Oficial
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#B7AFA2]">
            A estabilidade do Vanderbilt Clã assenta numa liderança íntegra, transparente e
            comprometida com a honra de toda a família.
          </p>
        </div>

        {/* High Command: Alfa & Beta */}
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {[alfa, beta].map((member) => (
            <article
              key={member.name}
              className="flex flex-col justify-between rounded-sm border border-[#D4AF37]/30 bg-[#11100E] p-7 sm:p-8"
            >
              <div>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-xs font-medium tracking-[0.18em] text-[#D4AF37]">
                    {member.rank}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[#8E8679]">
                    {member.order}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-2xl font-semibold tracking-[0.02em] text-[#F4EFE6] sm:text-[1.7rem]">
                  {member.name}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#B7AFA2]">
                  {member.roleDescription}
                </p>
              </div>
              <div className="gold-hairline mt-6 h-px w-full" />
            </article>
          ))}
        </div>

        {/* Conselho Superior & Membro Sénior */}
        <div className="mt-8 grid gap-px overflow-hidden rounded-sm border border-[#D4AF37]/15 bg-[#D4AF37]/15 sm:grid-cols-2 lg:grid-cols-4">
          {councilAndSenior.map((member) => (
            <article key={member.name} className="bg-[#0E0E0D] p-6 transition-colors hover:bg-[#141311]">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium tracking-[0.14em] text-[#C8A45D]">
                  {member.rank}
                </span>
                <span className="font-mono text-xs tabular-nums text-[#7C7569]">
                  {member.order}
                </span>
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-[#F4EFE6] break-words">
                {member.name}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#A9A296]">
                {member.roleDescription}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
