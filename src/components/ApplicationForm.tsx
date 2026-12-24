import { useState } from 'react';
import type { FormEvent } from 'react';
import { Check, Send } from 'lucide-react';
import { ApiError, submitApplication } from '../services/api.ts';
import type { ApplicationRecord } from '../types.ts';

interface ApplicationFormProps {
  onSuccess: (application: ApplicationRecord) => void;
  onReviewCode: () => void;
}

export function ApplicationForm({ onSuccess, onReviewCode }: ApplicationFormProps) {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [age, setAge] = useState('');
  const [city, setCity] = useState('');
  const [previousClan, setPreviousClan] = useState<'nao' | 'sim'>('nao');
  const [previousClanName, setPreviousClanName] = useState('');
  const [reason, setReason] = useState('');
  const [recommendedBy, setRecommendedBy] = useState('');
  const [knowsMember, setKnowsMember] = useState<'nao' | 'sim'>('nao');
  const [knowsMemberDetails, setKnowsMemberDetails] = useState('');
  const [acceptedCodeRead, setAcceptedCodeRead] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});

  const getFieldError = (name: string): string | undefined => fieldErrors[name]?.[0];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setFieldErrors({});

    const parsedAge = Number.parseInt(age, 10);
    if (!fullName.trim() || fullName.trim().length < 3) {
      setErrorMessage('Informe o seu nome completo (mínimo 3 caracteres).');
      return;
    }
    if (!username.trim()) {
      setErrorMessage('Informe o seu username.');
      return;
    }
    if (!Number.isFinite(parsedAge) || parsedAge < 13 || parsedAge > 120) {
      setErrorMessage('Informe uma idade válida (mínimo 13 anos).');
      return;
    }
    if (!city.trim()) {
      setErrorMessage('Informe a sua cidade.');
      return;
    }
    if (previousClan === 'sim' && previousClanName.trim().length < 2) {
      setErrorMessage('Indique a que clã anterior já pertenceu.');
      return;
    }
    if (reason.trim().length < 15) {
      setErrorMessage('Descreva por que deseja entrar no Vanderbilt Clã (mínimo 15 caracteres).');
      return;
    }
    if (knowsMember === 'sim' && knowsMemberDetails.trim().length < 2) {
      setErrorMessage('Informe qual membro atual conhece.');
      return;
    }
    if (!acceptedCodeRead || !acceptedTerms) {
      setErrorMessage('É obrigatório assinalar as duas confirmações do código e do juramento.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await submitApplication({
        fullName: fullName.trim(),
        username: username.trim().replace(/^@+/, ''),
        age: parsedAge,
        city: city.trim(),
        previousClan: previousClan === 'sim',
        previousClanName: previousClan === 'sim' ? previousClanName.trim() : '',
        reason: reason.trim(),
        recommendedBy: recommendedBy.trim(),
        knowsMember: knowsMember === 'sim',
        knowsMemberDetails: knowsMember === 'sim' ? knowsMemberDetails.trim() : '',
        acceptedCodeRead,
        acceptedTerms,
      });
      onSuccess(created);
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMessage(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        setErrorMessage('Não foi possível enviar a candidatura. Verifique a ligação e tente novamente.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-2 min-h-[46px] w-full rounded-sm border border-[#D4AF37]/22 bg-[#11100E] px-4 text-sm text-[#F4EFE6] placeholder:text-[#6C655B] transition-colors focus:border-[#D4AF37] focus:outline-none';

  return (
    <section
      id="cadastro"
      className="min-h-[calc(100vh-4rem)] bg-[#070707] py-14 sm:py-20"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-[0.2em] text-[#C8A45D]">
            Formulário Oficial
          </p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-[0.03em] text-[#F4EFE6] sm:text-4xl">
            Cadastro de Novos Membros
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#B7AFA2]">
            Preencha todas as informações com verdade e precisão. Após o envio será gerado o
            seu comprovativo oficial com número único de candidatura.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="mt-10 rounded-sm border border-[#D4AF37]/25 bg-[#0C0B0A] p-6 sm:p-10"
        >
          {/* Section I: Informações pessoais */}
          <div>
            <h3 className="font-display text-lg font-semibold tracking-[0.05em] text-[#EBD288]">
              01. Informações Pessoais
            </h3>
            <div className="mt-2 h-px w-full bg-[#D4AF37]/15" />

            <div className="mt-6 grid gap-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="fullName" className="block text-sm font-medium text-[#E5DEC9]">
                  Nome completo <span className="text-[#D4AF37]">*</span>
                </label>
                <input
                  id="fullName"
                  name="fullName"
                  type="text"
                  required
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Digite o seu nome completo"
                  className={inputClass}
                />
                {getFieldError('fullName') && (
                  <p className="mt-1.5 text-xs text-[#E89B9B]">{getFieldError('fullName')}</p>
                )}
              </div>

              <div>
                <label htmlFor="username" className="block text-sm font-medium text-[#E5DEC9]">
                  Username <span className="text-[#D4AF37]">*</span>
                </label>
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  maxLength={50}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Ex.: Nome_Vanderbilt"
                  className={inputClass}
                />
                {getFieldError('username') && (
                  <p className="mt-1.5 text-xs text-[#E89B9B]">{getFieldError('username')}</p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-[120px_1fr]">
                <div>
                  <label htmlFor="age" className="block text-sm font-medium text-[#E5DEC9]">
                    Idade <span className="text-[#D4AF37]">*</span>
                  </label>
                  <input
                    id="age"
                    name="age"
                    type="number"
                    min={13}
                    max={120}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="Ex.: 22"
                    className={`${inputClass} tabular-nums`}
                  />
                  {getFieldError('age') && (
                    <p className="mt-1.5 text-xs text-[#E89B9B]">{getFieldError('age')}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="city" className="block text-sm font-medium text-[#E5DEC9]">
                    Cidade <span className="text-[#D4AF37]">*</span>
                  </label>
                  <input
                    id="city"
                    name="city"
                    type="text"
                    required
                    maxLength={100}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Sua cidade"
                    className={inputClass}
                  />
                  {getFieldError('city') && (
                    <p className="mt-1.5 text-xs text-[#E89B9B]">{getFieldError('city')}</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Section II: Informações familiares */}
          <div className="mt-10">
            <h3 className="font-display text-lg font-semibold tracking-[0.05em] text-[#EBD288]">
              02. Informações Familiares
            </h3>
            <div className="mt-2 h-px w-full bg-[#D4AF37]/15" />

            <div className="mt-6 space-y-6">
              <div className="grid gap-6 sm:grid-cols-2">
                <fieldset>
                  <legend className="block text-sm font-medium text-[#E5DEC9]">
                    Já pertenceu a outro clã? <span className="text-[#D4AF37]">*</span>
                  </legend>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(['nao', 'sim'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setPreviousClan(opt);
                          if (opt === 'nao') setPreviousClanName('');
                        }}
                        aria-pressed={previousClan === opt}
                        className={`min-h-[46px] rounded-sm border px-4 text-sm font-medium transition-colors ${
                          previousClan === opt
                            ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#EBD288]'
                            : 'border-[#D4AF37]/20 bg-[#11100E] text-[#A9A296] hover:border-[#D4AF37]/40 hover:text-[#F4EFE6]'
                        }`}
                      >
                        {opt === 'sim' ? 'Sim' : 'Não'}
                      </button>
                    ))}
                  </div>
                </fieldset>

                {previousClan === 'sim' && (
                  <div>
                    <label
                      htmlFor="previousClanName"
                      className="block text-sm font-medium text-[#E5DEC9]"
                    >
                      Se sim, qual? <span className="text-[#D4AF37]">*</span>
                    </label>
                    <input
                      id="previousClanName"
                      name="previousClanName"
                      type="text"
                      required
                      maxLength={120}
                      value={previousClanName}
                      onChange={(e) => setPreviousClanName(e.target.value)}
                      placeholder="Nome do clã anterior"
                      className={inputClass}
                    />
                    {getFieldError('previousClanName') && (
                      <p className="mt-1.5 text-xs text-[#E89B9B]">
                        {getFieldError('previousClanName')}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="reason" className="block text-sm font-medium text-[#E5DEC9]">
                  Por que deseja entrar no Vanderbilt Clã?{' '}
                  <span className="text-[#D4AF37]">*</span>
                </label>
                <textarea
                  id="reason"
                  name="reason"
                  rows={4}
                  required
                  maxLength={1200}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explique as suas motivações, valores e como pretende contribuir para a família..."
                  className="mt-2 w-full rounded-sm border border-[#D4AF37]/22 bg-[#11100E] px-4 py-3 text-sm leading-relaxed text-[#F4EFE6] placeholder:text-[#6C655B] transition-colors focus:border-[#D4AF37] focus:outline-none"
                />
                <div className="mt-1 flex items-center justify-between text-xs text-[#8E8679]">
                  <span>Mínimo 15 caracteres</span>
                  <span className="font-mono tabular-nums">{reason.length}/1200</span>
                </div>
                {getFieldError('reason') && (
                  <p className="mt-1 text-xs text-[#E89B9B]">{getFieldError('reason')}</p>
                )}
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="recommendedBy"
                    className="block text-sm font-medium text-[#E5DEC9]"
                  >
                    Quem recomendou a entrada?
                  </label>
                  <input
                    id="recommendedBy"
                    name="recommendedBy"
                    type="text"
                    maxLength={120}
                    value={recommendedBy}
                    onChange={(e) => setRecommendedBy(e.target.value)}
                    placeholder="Opcional — nome ou username"
                    className={inputClass}
                  />
                </div>

                <fieldset>
                  <legend className="block text-sm font-medium text-[#E5DEC9]">
                    Conhece algum membro atual? <span className="text-[#D4AF37]">*</span>
                  </legend>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {(['nao', 'sim'] as const).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setKnowsMember(opt);
                          if (opt === 'nao') setKnowsMemberDetails('');
                        }}
                        aria-pressed={knowsMember === opt}
                        className={`min-h-[46px] rounded-sm border px-4 text-sm font-medium transition-colors ${
                          knowsMember === opt
                            ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#EBD288]'
                            : 'border-[#D4AF37]/20 bg-[#11100E] text-[#A9A296] hover:border-[#D4AF37]/40 hover:text-[#F4EFE6]'
                        }`}
                      >
                        {opt === 'sim' ? 'Sim' : 'Não'}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </div>

              {knowsMember === 'sim' && (
                <div>
                  <label
                    htmlFor="knowsMemberDetails"
                    className="block text-sm font-medium text-[#E5DEC9]"
                  >
                    Qual membro atual conhece? <span className="text-[#D4AF37]">*</span>
                  </label>
                  <input
                    id="knowsMemberDetails"
                    name="knowsMemberDetails"
                    type="text"
                    required
                    maxLength={200}
                    value={knowsMemberDetails}
                    onChange={(e) => setKnowsMemberDetails(e.target.value)}
                    placeholder="Indique o nome ou username do membro"
                    className={inputClass}
                  />
                  {getFieldError('knowsMemberDetails') && (
                    <p className="mt-1.5 text-xs text-[#E89B9B]">
                      {getFieldError('knowsMemberDetails')}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Section III: Confirmações obrigatórias */}
          <div className="mt-10">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-semibold tracking-[0.05em] text-[#EBD288]">
                03. Confirmações Obrigatórias
              </h3>
              <button
                type="button"
                onClick={onReviewCode}
                className="text-xs font-medium text-[#C8A45D] underline underline-offset-4 transition-colors hover:text-[#EBD288]"
              >
                Rever regras e juramento
              </button>
            </div>
            <div className="mt-2 h-px w-full bg-[#D4AF37]/15" />

            <div className="mt-5 space-y-3.5">
              <label className="flex cursor-pointer items-start gap-3.5 rounded-sm border border-[#D4AF37]/18 bg-[#11100E] p-4 transition-colors hover:border-[#D4AF37]/40">
                <input
                  type="checkbox"
                  checked={acceptedCodeRead}
                  onChange={(e) => setAcceptedCodeRead(e.target.checked)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                    acceptedCodeRead
                      ? 'border-[#D4AF37] bg-[#D4AF37] text-[#070707]'
                      : 'border-[#D4AF37]/45 bg-transparent'
                  }`}
                >
                  {acceptedCodeRead && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
                <span className="text-sm leading-relaxed text-[#E5DEC9]">
                  Li e compreendi o código.
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3.5 rounded-sm border border-[#D4AF37]/18 bg-[#11100E] p-4 transition-colors hover:border-[#D4AF37]/40">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border transition-colors ${
                    acceptedTerms
                      ? 'border-[#D4AF37] bg-[#D4AF37] text-[#070707]'
                      : 'border-[#D4AF37]/45 bg-transparent'
                  }`}
                >
                  {acceptedTerms && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
                <span className="text-sm leading-relaxed text-[#E5DEC9]">
                  Aceito os termos e comprometo-me a respeitar as regras, princípios e hierarquia.
                </span>
              </label>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mt-6 rounded-sm border border-[#B44C4C]/45 bg-[#1B1010] px-4 py-3 text-sm text-[#EAB3B3]"
            >
              {errorMessage}
            </div>
          )}

          <div className="mt-8 flex flex-col items-stretch justify-between gap-4 border-t border-[#D4AF37]/15 pt-7 sm:flex-row sm:items-center">
            <p className="text-xs leading-relaxed text-[#9E9689]">
              Os seus dados pessoais são armazenados de forma protegida e acessíveis apenas à
              liderança autorizada.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-sm bg-[#D4AF37] px-8 py-3 text-sm font-semibold text-[#070707] transition-colors hover:bg-[#EBD288] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'A registar...' : 'Enviar Candidatura'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
