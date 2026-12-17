import { Info, ExternalLink, ShieldAlert, Lock, Database } from 'lucide-react';
import { motion } from 'motion/react';

import { ASSUMPTION_CHANGES } from '@/lib/fiscal/assumption-changes';
import { PROFILES } from '@/lib/fiscal';
import { FISCAL_PROFILE } from '@/lib/fiscal-data';
import { RouteGuide } from '../components/RouteGuide';
import {
  FISCAL_PROFILE_JSON_PATH,
  formatFiscalProfileValidity,
  getFiscalProfileChecksumShort,
} from '@/lib/fiscal-profile';

export default function Sources() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-12 pb-16 pt-8">
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 md:text-4xl">
          Informativa e Privacy
        </h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400">
          Condizioni d'uso, privacy by design, storage locale e fonti normative.
        </p>
      </div>

      <motion.div
        variants={containerVariants}
        initial={false}
        animate="visible"
        className="flex flex-col gap-12"
      >
        <motion.div
          variants={itemVariants}
          className="rounded-2xl border border-blue-200 bg-blue-50/50 p-6 dark:border-blue-900/50 dark:bg-blue-950/20 md:p-8"
        >
          <div className="mb-4 flex items-center gap-3">
            <ShieldAlert className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            <h2 className="text-xl font-medium text-blue-900 dark:text-blue-100">
              Condizioni di utilizzo e disclaimer
            </h2>
          </div>
          <div className="space-y-4 leading-relaxed text-blue-900/80 dark:text-blue-200/80">
            <p>
              <strong className="font-semibold text-blue-900 dark:text-blue-100">EasyPIVA</strong> è
              uno strumento informativo per simulazioni fiscali indicative e per la creazione di
              preventivi locali.
            </p>
            <p>
              I risultati mostrati dall'app derivano da assunzioni fiscali documentate e da dati
              inseriti dall'utente, ma{' '}
              <strong className="font-semibold text-blue-900 dark:text-blue-100">
                non costituiscono consulenza fiscale, legale o contabile
              </strong>
              .
            </p>
            <p>
              Prima di prendere decisioni economiche o fiscali, è opportuno verificare i risultati
              con un commercialista o con un consulente del lavoro abilitato.
            </p>
          </div>
        </motion.div>

        <div className="flex flex-col gap-12">
          <motion.div variants={itemVariants} className="flex flex-col gap-4">
            <div className="flex items-center gap-3 border-b border-zinc-200 pb-2 dark:border-zinc-800">
              <Lock className="h-5 w-5 text-zinc-500 dark:text-zinc-400" />
              <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-100">
                Privacy by design
              </h2>
            </div>
            <div className="space-y-4 leading-relaxed text-zinc-600 dark:text-zinc-400">
              <p>
                EasyPIVA adotta un modello{' '}
                <strong className="font-medium text-zinc-900 dark:text-zinc-100">
                  local-first
                </strong>
                : i calcoli e la generazione del preventivo avvengono nel browser, senza account
                utente e senza backend applicativo dedicato.
              </p>
              <ul className="ml-2 list-inside list-disc space-y-2 text-zinc-700 dark:text-zinc-300">
                <li>L'app non richiede registrazione e non crea profili utente.</li>
                <li>
                  I dati inseriti nei calcolatori vengono elaborati localmente sul dispositivo in
                  uso.
                </li>
                <li>Il codice applicativo non implementa analytics o cookie di profilazione.</li>
                <li>
                  Eventuali link verso siti esterni vengono aperti solo su azione esplicita
                  dell'utente.
                </li>
              </ul>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="flex flex-col gap-4">
            <div className="flex items-center gap-3 border-b border-zinc-200 pb-2 dark:border-zinc-800">
              <Database className="h-5 w-5 text-zinc-500 dark:text-zinc-400" />
              <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-100">
                Storage locale nel browser
              </h2>
            </div>
            <div className="space-y-4 leading-relaxed text-zinc-600 dark:text-zinc-400">
              <p>
                EasyPIVA usa il{' '}
                <strong className="font-medium text-zinc-900 dark:text-zinc-100">
                  localStorage
                </strong>{' '}
                del browser solo per finalità tecniche e di continuità d'uso.
              </p>
              <ul className="ml-2 list-inside list-disc space-y-2 text-zinc-700 dark:text-zinc-300">
                <li>Memorizza l'accettazione del disclaimer iniziale.</li>
                <li>Memorizza la preferenza del tema chiaro o scuro.</li>
                <li>
                  Salva automaticamente la bozza del preventivo, inclusi i dati che l'utente decide
                  di inserire nel form.
                </li>
              </ul>
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-100">
                La bozza del preventivo può contenere dati personali o aziendali, come nominativi,
                indirizzi, email, partita IVA, codice fiscale, dettagli di pagamento, note ed
                eventuale logo. Questi dati restano nel browser finché non vengono rimossi.
              </div>
              <p>
                Se utilizzi un dispositivo condiviso, è consigliabile cancellare i dati del sito al
                termine dell'uso.
              </p>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="flex flex-col gap-4">
            <div className="flex items-center gap-3 border-b border-zinc-200 pb-2 dark:border-zinc-800">
              <Info className="h-5 w-5 text-zinc-500 dark:text-zinc-400" />
              <h2 className="text-lg font-medium text-zinc-900 dark:text-zinc-100">
                Fonti normative 2026
              </h2>
            </div>
            <div className="space-y-4 leading-relaxed text-zinc-600 dark:text-zinc-400">
              <p>
                I calcoli si basano sulle assunzioni fiscali documentate nel progetto e sulle fonti
                primarie vigenti al 24 ottobre 2026: il TUIR 2026 (D.Lgs. 117/2026) per imposte e
                regime forfettario, il TU-IVA 2026 (D.Lgs. 10/2026) per l'IVA e le circolari INPS
                per i contributi. I valori possono cambiare con la legge di bilancio.
              </p>
              <p data-testid="fiscal-profile-note">
                Assunzioni fiscali <strong>{FISCAL_PROFILE.year}</strong>, versione{' '}
                <strong>{FISCAL_PROFILE.version}</strong>, {formatFiscalProfileValidity()}. Ogni
                modifica di aliquote, soglie o coefficienti incrementa la versione e viene
                registrata nello storico delle assunzioni, così una stima resta ricondotta
                all'insieme di regole che l'ha prodotta. Checksum:{' '}
                <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs dark:bg-zinc-800">
                  {getFiscalProfileChecksumShort()}
                </code>
                . Il profilo completo è disponibile come{' '}
                <a
                  href={FISCAL_PROFILE_JSON_PATH}
                  data-testid="fiscal-profile-json-link"
                  className="font-medium text-blue-600 underline underline-offset-2 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  JSON pubblico
                </a>
                .
              </p>
              <div className="space-y-3" data-testid="assumption-changes">
                <h3 className="text-base font-medium text-zinc-900 dark:text-zinc-100">
                  Aggiornamenti delle assunzioni
                </h3>
                <ul className="ml-2 list-inside list-disc space-y-3 text-zinc-700 dark:text-zinc-300">
                  {ASSUMPTION_CHANGES.map((entry) => (
                    <li key={entry.version}>
                      <strong className="font-medium text-zinc-900 dark:text-zinc-100">
                        {entry.version}
                      </strong>{' '}
                      ({entry.date}): {entry.summary}
                      <ul className="ml-4 mt-1 list-inside list-[circle] space-y-1 text-sm">
                        {entry.changes.map((change) => (
                          <li key={`${entry.version}-${change.field}`}>
                            <code className="rounded bg-zinc-100 px-1 font-mono text-xs dark:bg-zinc-800">
                              {change.field}
                            </code>
                            : {change.from} → {change.to}
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-3" data-testid="fiscal-profiles">
                <h3 className="text-base font-medium text-zinc-900 dark:text-zinc-100">
                  Profili fiscali
                </h3>
                <ul className="ml-2 list-inside list-disc space-y-1 text-zinc-700 dark:text-zinc-300">
                  {PROFILES.map((profile) => (
                    <li key={profile.version}>
                      versione {profile.version} (
                      {profile.status === 'current' ? 'corrente' : 'archiviato'}
                      ), in vigore dal {profile.validFrom}
                      {profile.validTo ? ` al ${profile.validTo}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
              <ul className="ml-2 list-inside list-disc space-y-2 text-zinc-700 dark:text-zinc-300">
                <li>
                  <strong className="font-medium text-zinc-900 dark:text-zinc-100">
                    Regime forfettario:
                  </strong>{' '}
                  artt. 232-243 e Allegato D del TUIR 2026: limite ricavi a 85.000 euro, uscita
                  immediata a 100.000 euro, imposta sostitutiva al 15% o al 5% nei casi agevolati
                  previsti; il regime non applica la rivalsa IVA sulle operazioni nazionali (art.
                  234).
                </li>
                <li>
                  <strong className="font-medium text-zinc-900 dark:text-zinc-100">
                    Regime ordinario:
                  </strong>{' '}
                  scaglioni IRPEF 2026 (23% / 33% / 43%, art. 11 TUIR 2026), detrazione per redditi
                  di lavoro autonomo (art. 13, commi 5 e 7, TUIR 2026) e addizionali stimate con
                  un'aliquota media del 2%. È un confronto semplificato: non considera tutte le
                  detrazioni, deduzioni, IRAP, INAIL, cassa professionale o la residenza specifica.
                </li>
                <li>
                  <strong className="font-medium text-zinc-900 dark:text-zinc-100">
                    Contributi INPS:
                  </strong>{' '}
                  Gestione Separata 26,07%; Artigiani e Commercianti con minimale 2026 di 18.808€,
                  aliquota aggiuntiva +1% oltre 56.224€ ed eventuale riduzione del 35% per i
                  forfettari con attività d'impresa (art. 241 TUIR 2026). Per Artigiani e
                  Commercianti il massimale è 93.707€ in presenza di anzianità contributiva al 31
                  dicembre 1995 e 122.295€ negli altri casi.
                </li>
                <li>
                  <strong className="font-medium text-zinc-900 dark:text-zinc-100">
                    Preventivo e IVA:
                  </strong>{' '}
                  il preventivo è un documento economico e non una fattura; per l'emissione valgono
                  gli obblighi del TU-IVA 2026, inclusa la fatturazione elettronica.
                </li>
              </ul>
              <div className="mt-4 flex flex-wrap gap-4">
                <a
                  href="https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2026;117"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 transition-colors hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  TUIR 2026 (D.Lgs. 117/2026) <ExternalLink className="h-4 w-4" />
                </a>
                <a
                  href="https://www.normattiva.it/uri-res/N2Ls?urn:nir:stato:decreto.legislativo:2026;10"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 transition-colors hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  TU-IVA 2026 (D.Lgs. 10/2026) <ExternalLink className="h-4 w-4" />
                </a>
                <a
                  href="https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2026.02.circolare-numero-14-del-09-02-2026_15162.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 transition-colors hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  Circolare INPS 14/2026 <ExternalLink className="h-4 w-4" />
                </a>
                <a
                  href="https://www.inps.it/it/it/inps-comunica/atti/circolari-messaggi-e-normativa/dettaglio.circolari-e-messaggi.2026.02.circolare-numero-8-del-03-02-2026_15153.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 transition-colors hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                >
                  Circolare INPS 8/2026 <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </motion.div>

      <RouteGuide path="/informativa" />
    </div>
  );
}
