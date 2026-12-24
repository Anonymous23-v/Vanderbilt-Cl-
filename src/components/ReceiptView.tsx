import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, RotateCcw } from 'lucide-react';
import type { ApplicationRecord } from '../types.ts';
import { MOTTO, VANDERBILT_ASSETS, WHATSAPP_GROUP_URL } from '../shared/constants.ts';
import { downloadReceiptPdf, downloadReceiptPng } from '../services/receiptExport.ts';

interface ReceiptViewProps {
  application: ApplicationRecord;
  onReset: () => void;
}

function formatPtDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('pt-PT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(d);
}

export function ReceiptView({ application, onReset }: ReceiptViewProps) {
  const [exporting, setExporting] = useState<'pdf' | 'png' | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleCopyProtocol = async () => {
    try {
      await navigator.clipboard.writeText(application.protocol);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Silent fallback if clipboard API is unavailable
    }
  };

  const handleDownloadPdf = async () => {
    setExporting('pdf');
    setExportError(null);
    try {
      await downloadReceiptPdf(application);
    } catch {
      setExportError('Não foi possível gerar o PDF. Tente novamente.');
    } finally {
      setExporting(null);
    }
  };

  const handleDownloadPng = async () => {
    setExporting('png');
    setExportError(null);
    try {
      await downloadReceiptPng(application);
    } catch {
      setExportError('Não foi possível gerar a imagem PNG. Tente novamente.');
    } finally {
      setExporting(null);
    }
  };

  return (
    <section
      id="comprovativo"
      className="min-h-[calc(100vh-4rem)] bg-[#070707] py-12 sm:py-20"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Confirmation header */}
        <div className="text-center">
          <img
            src={VANDERBILT_ASSETS.crest}
            alt="Logótipo oficial Vanderbilt Clã"
            referrerPolicy="no-referrer"
            className="mx-auto h-28 w-28 rounded-sm border border-[#D4AF37]/45 object-cover shadow-lg sm:h-32 sm:w-32"
          />
          <p className="mt-4 text-xs font-medium tracking-[0.22em] text-[#C8A45D]">{MOTTO}</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-[0.03em] text-[#F4EFE6] sm:text-4xl">
            Comprovativo de Cadastro
          </h2>
          <p className="mt-3 text-sm font-medium text-[#EBD288] sm:text-base">
            Cadastro recebido — Aguardando aprovação da liderança
          </p>
        </div>

        {/* Receipt document card */}
        <article className="mt-10 rounded-sm border border-[#D4AF37]/40 bg-[#0D0C0A] p-6 sm:p-10">
          {/* Protocol + timestamp bar */}
          <div className="grid gap-5 border-b border-[#D4AF37]/20 pb-7 sm:grid-cols-2 sm:items-end">
            <div>
              <p className="text-xs text-[#9E9689]">Número único de candidatura</p>
              <div className="mt-1.5 flex items-center gap-3">
                <span className="font-mono text-2xl font-semibold tracking-wider tabular-nums text-[#EBD288] sm:text-3xl">
                  {application.protocol}
                </span>
                <button
                  type="button"
                  onClick={handleCopyProtocol}
                  aria-label="Copiar número de candidatura"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-[#D4AF37]/30 text-[#EBD288] transition-colors hover:bg-[#D4AF37]/15"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-xs text-[#9E9689]">Data e hora de submissão</p>
              <p className="mt-1.5 font-mono text-base tabular-nums text-[#F4EFE6]">
                {formatPtDateTime(application.createdAt)}
              </p>
            </div>
          </div>

          {/* All submitted data */}
          <div className="mt-8 space-y-8">
            <div>
              <h3 className="font-display text-sm font-semibold tracking-[0.12em] text-[#D4AF37]">
                Informações Pessoais
              </h3>
              <dl className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-[#9E9689]">Nome completo</dt>
                  <dd className="mt-1 text-sm font-medium text-[#F4EFE6]">
                    {application.fullName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9E9689]">Username</dt>
                  <dd className="mt-1 text-sm font-medium text-[#F4EFE6]">
                    @{application.username}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9E9689]">Idade</dt>
                  <dd className="mt-1 text-sm font-medium tabular-nums text-[#F4EFE6]">
                    {application.age} anos
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9E9689]">Cidade</dt>
                  <dd className="mt-1 text-sm font-medium text-[#F4EFE6]">{application.city}</dd>
                </div>
              </dl>
            </div>

            <div className="border-t border-[#D4AF37]/15 pt-7">
              <h3 className="font-display text-sm font-semibold tracking-[0.12em] text-[#D4AF37]">
                Informações Familiares
              </h3>
              <dl className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-[#9E9689]">Já pertenceu a outro clã?</dt>
                  <dd className="mt-1 text-sm font-medium text-[#F4EFE6]">
                    {application.previousClan
                      ? `Sim — ${application.previousClanName}`
                      : 'Não'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9E9689]">Quem recomendou a entrada?</dt>
                  <dd className="mt-1 text-sm font-medium text-[#F4EFE6]">
                    {application.recommendedBy || 'Não informado'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9E9689]">Conhece algum membro atual?</dt>
                  <dd className="mt-1 text-sm font-medium text-[#F4EFE6]">
                    {application.knowsMember
                      ? `Sim — ${application.knowsMemberDetails}`
                      : 'Não'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#9E9689]">Estado</dt>
                  <dd className="mt-1 text-sm font-medium text-[#EBD288]">
                    Cadastro recebido — Aguardando aprovação da liderança
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-[#9E9689]">
                    Por que deseja entrar no Vanderbilt Clã?
                  </dt>
                  <dd className="mt-2 whitespace-pre-line rounded-sm border border-[#D4AF37]/15 bg-[#12110E] p-4 text-sm leading-relaxed text-[#E5DEC9]">
                    {application.reason}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="border-t border-[#D4AF37]/15 pt-6 text-sm text-[#CFC7B9]">
              <p>✓ Li e compreendi o código de conduta e o juramento do Vanderbilt Clã.</p>
              <p className="mt-2">
                ✓ Aceito os termos e comprometo-me a respeitar as regras, princípios e hierarquia.
              </p>
            </div>
          </div>

          {/* Download actions */}
          <div className="mt-9 flex flex-wrap items-center gap-3 border-t border-[#D4AF37]/20 pt-7">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exporting !== null}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-sm bg-[#D4AF37] px-6 py-2.5 text-sm font-semibold text-[#070707] transition-colors hover:bg-[#EBD288] disabled:opacity-60 sm:flex-initial"
            >
              <Download className="h-4 w-4" />
              {exporting === 'pdf' ? 'A gerar PDF...' : 'Descarregar PDF'}
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={exporting !== null}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-sm border border-[#D4AF37]/45 bg-[#141310] px-6 py-2.5 text-sm font-medium text-[#EBD288] transition-colors hover:border-[#D4AF37] hover:bg-[#1C1A15] disabled:opacity-60 sm:flex-initial"
            >
              <Download className="h-4 w-4" />
              {exporting === 'png' ? 'A gerar PNG...' : 'Descarregar PNG'}
            </button>
          </div>

          {exportError && (
            <p role="alert" className="mt-3 text-xs text-[#E89B9B]">
              {exportError}
            </p>
          )}
        </article>

        {/* Official WhatsApp Group CTA + Disclaimer */}
        <div className="mt-8 rounded-sm border border-[#D4AF37]/30 bg-[#11100C] p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-xl">
              <h3 className="font-display text-lg font-semibold text-[#F4EFE6]">
                Acesso ao Grupo Oficial
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#B7AFA2]">
                Aceda ao grupo oficial do Vanderbilt Clã no WhatsApp para acompanhar as
                orientações iniciais enquanto a liderança analisa o seu cadastro.
              </p>
              <p className="mt-2 text-xs font-medium text-[#EBD288]">
                Aviso importante: a entrada no WhatsApp não significa aprovação automática.
              </p>
            </div>
            <a
              href={WHATSAPP_GROUP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-sm border border-[#D4AF37] bg-[#D4AF37]/15 px-6 py-2.5 text-sm font-semibold text-[#EBD288] transition-colors hover:bg-[#D4AF37] hover:text-[#070707]"
            >
              Entrar no WhatsApp
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#A9A296] transition-colors hover:text-[#EBD288]"
          >
            <RotateCcw className="h-4 w-4" />
            Realizar nova candidatura
          </button>
        </div>
      </div>
    </section>
  );
}
