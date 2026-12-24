import { useState } from 'react';
import type { FormEvent } from 'react';
import { Search } from 'lucide-react';
import { ApiError, lookupApplicationStatus } from '../services/api.ts';
import type { ApplicationStatus, StatusLookupResult } from '../types.ts';

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

const STATUS_STYLE: Record<ApplicationStatus, { text: string; label: string }> = {
  pending: {
    text: 'text-[#EBD288]',
    label: 'Em análise pela liderança',
  },
  approved: {
    text: 'text-[#7CC497]',
    label: 'Aprovada',
  },
  rejected: {
    text: 'text-[#DF8787]',
    label: 'Não aprovada',
  },
};

export function LookupSection() {
  const [protocol, setProtocol] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<StatusLookupResult | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = protocol.trim().toUpperCase();
    if (!cleaned) {
      setError('Introduza o número de candidatura (ex.: VBC-2026-AB12CD).');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await lookupApplicationStatus(cleaned);
      setResult(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Não foi possível consultar o estado neste momento.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      id="consulta"
      className="flex min-h-[calc(100vh-9rem)] items-center bg-[#0A0A0A] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-medium tracking-[0.2em] text-[#C8A45D]">
            Acompanhamento
          </p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-[0.03em] text-[#F4EFE6]">
            Consultar Estado da Candidatura
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#A9A296] sm:text-base">
            Introduza o número único presente no seu comprovativo. Por privacidade, exibimos
            apenas o estado atual e o nome abreviado do candidato.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-stretch"
        >
          <label htmlFor="protocol-lookup" className="sr-only">
            Número de candidatura
          </label>
          <input
            id="protocol-lookup"
            type="text"
            value={protocol}
            onChange={(e) => setProtocol(e.target.value.toUpperCase())}
            placeholder="Ex.: VBC-2026-AB12CD"
            maxLength={20}
            className="min-h-[46px] flex-1 rounded-sm border border-[#D4AF37]/25 bg-[#121210] px-4 font-mono text-sm tracking-wider text-[#F4EFE6] placeholder:text-[#6E675C] focus:border-[#D4AF37] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-sm border border-[#D4AF37]/50 bg-[#D4AF37]/12 px-6 text-sm font-medium text-[#EBD288] transition-colors hover:bg-[#D4AF37] hover:text-[#070707] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Search className="h-4 w-4" />
            {loading ? 'A consultar...' : 'Consultar'}
          </button>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-sm border border-[#B44C4C]/40 bg-[#1B1010] px-4 py-3 text-sm text-[#EAB3B3]"
          >
            {error}
          </div>
        )}

        {result && (
          <div className="mt-6 rounded-sm border border-[#D4AF37]/30 bg-[#11100E] p-6">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#9E9689]">Protocolo</p>
                <p className="mt-1 font-mono text-base font-medium tabular-nums text-[#EBD288]">
                  {result.protocol}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9E9689]">Candidato</p>
                <p className="mt-1 text-base font-medium text-[#F4EFE6]">
                  {result.candidateLabel}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9E9689]">Estado Atual</p>
                <p className={`mt-1 text-sm font-semibold ${STATUS_STYLE[result.status].text}`}>
                  {result.statusLabel}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#9E9689]">Submetida em</p>
                <p className="mt-1 font-mono text-sm tabular-nums text-[#D4CCC0]">
                  {formatDate(result.createdAt)}
                </p>
                {result.reviewedAt && (
                  <p className="mt-1 text-xs text-[#8E8679]">
                    Avaliada em <span className="font-mono tabular-nums">{formatDate(result.reviewedAt)}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
