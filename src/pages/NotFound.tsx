import { Link } from 'react-router';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Calculator,
  Scale,
  PiggyBank,
  FileText,
  Info,
  Home,
  type LucideIcon,
} from 'lucide-react';

const helpfulLinks: Array<{ href: string; label: string; description: string; icon: LucideIcon }> =
  [
    {
      href: '/calcolatore',
      label: 'Calcolatore Forfettario',
      description: 'Stima imposta sostitutiva, contributi INPS e netto.',
      icon: Calculator,
    },
    {
      href: '/confronto',
      label: 'Confronto Regimi',
      description: 'Forfettario e ordinario a confronto nel 2026.',
      icon: Scale,
    },
    {
      href: '/contributi',
      label: 'Contributi INPS',
      description: 'Gestione Separata, Artigiani e Commercianti.',
      icon: PiggyBank,
    },
    {
      href: '/preventivo',
      label: 'Preventivo',
      description: 'Anteprima A4 ed export PDF nel browser.',
      icon: FileText,
    },
    {
      href: '/informativa',
      label: 'Informativa',
      description: 'Fonti normative, metodo, privacy e disclaimer.',
      icon: Info,
    },
    {
      href: '/',
      label: 'Dashboard',
      description: "Tutti gli strumenti di EasyPIVA in un colpo d'occhio.",
      icon: Home,
    },
  ];

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center gap-10 py-8 text-center">
      <motion.div initial={false} className="flex flex-col items-center gap-4">
        <p className="text-sm font-medium tracking-[0.24em] text-zinc-500 uppercase dark:text-zinc-400">
          Errore 404
        </p>
        <h1 className="text-5xl font-semibold tracking-tight text-zinc-900 md:text-7xl dark:text-zinc-50">
          Pagina non trovata
        </h1>
        <p className="max-w-xl text-lg text-zinc-600 dark:text-zinc-400">
          L&apos;indirizzo che hai inserito non esiste o è stato spostato. Controlla l&apos;URL
          oppure riparti da uno degli strumenti di EasyPIVA: i collegamenti qui sotto portano alle
          pagine principali.
        </p>
      </motion.div>

      <nav aria-label="Link utili" className="grid w-full gap-3 text-left sm:grid-cols-2">
        {helpfulLinks.map((item) => (
          <Link
            key={item.href}
            to={item.href}
            className="group flex items-start gap-3 rounded-xl border border-zinc-200 p-4 transition-colors hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:border-zinc-700 dark:hover:bg-zinc-900/50"
          >
            <item.icon className="mt-0.5 h-5 w-5 shrink-0 text-zinc-500 dark:text-zinc-400" />
            <span>
              <span className="block text-sm font-medium text-zinc-900 group-hover:underline dark:text-zinc-100">
                {item.label}
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {item.description}
              </span>
            </span>
          </Link>
        ))}
      </nav>

      <Link
        to="/"
        className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-6 py-3 font-medium text-zinc-50 transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        <ArrowLeft className="h-4 w-4" />
        Torna alla Dashboard
      </Link>
    </div>
  );
}
