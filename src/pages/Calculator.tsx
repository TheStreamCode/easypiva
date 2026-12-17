import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ATECO_CATEGORIES } from '@/lib/fiscal-data';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, Download, ArrowRight, ArrowLeft } from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  Legend,
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { APP_VERSION } from '@/lib/app-version';
import { calculateForfettario } from '@/lib/calculations';
import { FISCAL_PROFILE } from '@/lib/fiscal-data';
import { formatCurrency } from '@/lib/format';
import { formatFiscalProfileLabel, getCalculatorPdfTitle } from '@/lib/fiscal-profile';
import { formatLocalDateInput } from '@/lib/local-date';
import { warningCopy } from '@/lib/public-copy';
import { ContributionHistorySelect } from '../components/ContributionHistorySelect';
import { NumberInput } from '../components/NumberInput';
import { RouteGuide } from '../components/RouteGuide';
const formSchema = z.object({
  atecoId: z.string().min(1, 'Seleziona una categoria ATECO'),
  ricavi: z.number().min(0, 'I ricavi non possono essere negativi'),
  mesiAttivita: z.number().min(1).max(12),
  nuovaAttivita: z.boolean(),
  contributiVersati: z.number().min(0),
  speseDipendenti: z.number().min(0),
  redditoDipendente: z.number().min(0),
  tipoInps: z.enum(['gestioneSeparata', 'artigiani', 'commercianti', 'nessuno']),
  riduzioneInps: z.boolean().optional(),
  contributionHistory: z.enum(['pre1996', 'post1995']).optional(),
});
type FormValues = z.infer<typeof formSchema>;
export default function Calculator() {
  const [step, setStep] = useState(1);
  const totalSteps = 3;
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      atecoId: '',
      ricavi: 0,
      mesiAttivita: 12,
      nuovaAttivita: false,
      contributiVersati: 0,
      speseDipendenti: 0,
      redditoDipendente: 0,
      tipoInps: 'gestioneSeparata',
      riduzioneInps: false,
      contributionHistory: 'post1995',
    },
  });
  const { watch, setValue, trigger } = form;
  const values = watch();
  const nextStep = async () => {
    let valid = false;
    if (step === 1) {
      valid = await trigger(['atecoId', 'ricavi', 'mesiAttivita', 'nuovaAttivita']);
    } else if (step === 2) {
      valid = await trigger([
        'tipoInps',
        'riduzioneInps',
        'contributionHistory',
        'contributiVersati',
      ]);
    } else if (step === 3) {
      valid = await trigger(['speseDipendenti', 'redditoDipendente']);
    }
    if (valid) {
      setStep((prev) => Math.min(prev + 1, totalSteps + 1));
      return;
    }

    const firstError = Object.keys(form.formState.errors)[0];
    if (firstError) {
      document.getElementById(firstError)?.focus();
    }
  };
  const prevStep = () => setStep((prev) => Math.max(prev - 1, 1));
  const result = calculateForfettario({ ...values, riduzioneInps: values.riduzioneInps ?? false });
  const {
    coefficiente,
    contributiConsiderati,
    redditoLordo,
    redditoNettoImponibile,
    aliquotaImposta,
    impostaSostitutiva,
    nettoStimato,
    available,
    warnings,
  } = result;
  const redditoNettoFiscale = Math.max(
    0,
    redditoLordo - contributiConsiderati - impostaSostitutiva,
  );
  const costiForfettari = Math.max(0, values.ricavi - redditoLordo);
  const chartData = [
    {
      name: 'Netto dopo imposte e contributi',
      value: redditoNettoFiscale,
      color: 'var(--color-chart-1)',
    },
    { name: 'Imposta Sostitutiva', value: impostaSostitutiva, color: 'var(--color-chart-2)' },
    { name: 'Contributi INPS', value: contributiConsiderati, color: 'var(--color-chart-3)' },
    {
      name: 'Costi forfettari',
      value: costiForfettari,
      color: 'var(--color-chart-4)',
    },
  ];
  const handleExportPDF = async () => {
    if (!available) {
      return;
    }

    // jsPDF is only needed when the user actually exports, so load it on demand.
    const { jsPDF } = await import('jspdf');
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text(getCalculatorPdfTitle(), 20, 20);
    doc.setFontSize(9);
    doc.text(
      `EasyPIVA v${APP_VERSION} - Assunzioni ${FISCAL_PROFILE.version} - Generato il ${formatLocalDateInput()}`,
      20,
      27,
    );
    doc.setFontSize(12);
    doc.text(`Ricavi: ${formatCurrency(values.ricavi)}`, 20, 40);
    doc.text(`Coefficiente Redditività: ${coefficiente * 100}%`, 20, 50);
    doc.text(`Reddito Lordo: ${formatCurrency(redditoLordo)}`, 20, 60);
    doc.text(`Contributi considerati: ${formatCurrency(contributiConsiderati)}`, 20, 70);
    doc.text(`Reddito Imponibile: ${formatCurrency(redditoNettoImponibile)}`, 20, 80);
    doc.text(
      `Imposta Sostitutiva (${aliquotaImposta * 100}%): ${formatCurrency(impostaSostitutiva)}`,
      20,
      90,
    );
    doc.text(`Disponibile dopo imposte e contributi: ${formatCurrency(nettoStimato)}`, 20, 100);
    doc.text(
      'Il disponibile non sottrae i costi effettivi: il coefficiente ATECO li stima forfettariamente.',
      20,
      110,
    );
    doc.save('easypiva-report.pdf');
  };
  const stepVariants = {
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
    exit: { opacity: 0, x: -20, transition: { duration: 0.3, ease: 'easeIn' as const } },
  };
  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-12 pb-16 pt-8">
      {' '}
      {/* Header */}{' '}
      <div className="flex flex-col gap-4">
        {' '}
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          {' '}
          Calcolatore Forfettario{' '}
        </h1>{' '}
        <p className="text-lg text-zinc-600 dark:text-zinc-400">
          {' '}
          Stima imposte, contributi e netto in tasca per il 2026.{' '}
        </p>{' '}
      </div>{' '}
      {/* Progress Indicator */}{' '}
      {step <= totalSteps && (
        <div
          className="flex gap-2"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          aria-valuenow={Math.min(step, totalSteps)}
          aria-label={`Passo ${Math.min(step, totalSteps)} di ${totalSteps}`}
        >
          {' '}
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i < step ? 'bg-zinc-900 dark:bg-zinc-100' : 'bg-zinc-200 dark:bg-zinc-800'}`}
            />
          ))}{' '}
        </div>
      )}{' '}
      {/* Form Area */}{' '}
      <div className="relative min-h-[400px]">
        {' '}
        <AnimatePresence mode="wait">
          {' '}
          {step === 1 && (
            <motion.div
              key="step1"
              variants={stepVariants}
              initial={false}
              animate="visible"
              exit="exit"
              className="flex flex-col gap-8"
            >
              {' '}
              <div className="flex flex-col gap-2">
                {' '}
                <h2 className="text-xl font-medium text-zinc-900 dark:text-zinc-100">
                  Dati Base
                </h2>{' '}
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {' '}
                  Inserisci i dati principali della tua attività.{' '}
                </p>{' '}
              </div>{' '}
              <div className="space-y-4">
                {' '}
                <Label htmlFor="atecoId">Categoria ATECO</Label>{' '}
                <Select
                  value={values.atecoId}
                  onValueChange={(val) => val && setValue('atecoId', val)}
                >
                  {' '}
                  <SelectTrigger
                    id="atecoId"
                    className="w-full"
                    aria-invalid={form.formState.errors.atecoId ? true : undefined}
                    aria-describedby={form.formState.errors.atecoId ? 'atecoId-error' : undefined}
                  >
                    {' '}
                    <SelectValue placeholder="Seleziona la tua categoria..." />{' '}
                  </SelectTrigger>{' '}
                  <SelectContent>
                    {' '}
                    {ATECO_CATEGORIES.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {' '}
                        {cat.name} ({cat.coefficient}%){' '}
                      </SelectItem>
                    ))}{' '}
                  </SelectContent>{' '}
                </Select>{' '}
                {form.formState.errors.atecoId && (
                  <p id="atecoId-error" role="alert" className="text-sm text-red-500">
                    {form.formState.errors.atecoId.message}
                  </p>
                )}{' '}
              </div>{' '}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {' '}
                <div className="space-y-4">
                  {' '}
                  <Label htmlFor="ricavi">Ricavi/Compensi Annui (€)</Label>{' '}
                  <NumberInput
                    id="ricavi"
                    placeholder="es. 45000"
                    value={values.ricavi}
                    onValueChange={(ricavi) => setValue('ricavi', ricavi)}
                    className="text-lg"
                  />{' '}
                </div>{' '}
                <div className="space-y-4">
                  {' '}
                  <Label htmlFor="mesiAttivita">Mesi di attività nell'anno</Label>{' '}
                  <NumberInput
                    id="mesiAttivita"
                    min="1"
                    max="12"
                    value={values.mesiAttivita}
                    onValueChange={(mesi) =>
                      setValue('mesiAttivita', Math.min(12, Math.max(1, mesi)))
                    }
                    className="text-lg"
                  />{' '}
                </div>{' '}
              </div>{' '}
              <div className="flex items-center justify-between py-4 border-y border-zinc-200 dark:border-zinc-800">
                {' '}
                <div className="space-y-1">
                  {' '}
                  <Label htmlFor="nuovaAttivita" className="text-base">
                    {' '}
                    Nuova Attività (Startup){' '}
                  </Label>{' '}
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    {' '}
                    Aliquota agevolata al 5% per i primi 5 anni{' '}
                  </p>{' '}
                </div>{' '}
                <Switch
                  id="nuovaAttivita"
                  checked={values.nuovaAttivita}
                  onCheckedChange={(checked) => setValue('nuovaAttivita', checked)}
                />{' '}
              </div>{' '}
            </motion.div>
          )}{' '}
          {step === 2 && (
            <motion.div
              key="step2"
              variants={stepVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="flex flex-col gap-8"
            >
              {' '}
              <div className="flex flex-col gap-2">
                {' '}
                <h2 className="text-xl font-medium text-zinc-900 dark:text-zinc-100">
                  {' '}
                  Contributi INPS{' '}
                </h2>{' '}
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Configura la tua cassa previdenziale.
                </p>{' '}
              </div>{' '}
              <div className="space-y-4">
                {' '}
                <Label htmlFor="tipoInps">Cassa Previdenziale</Label>{' '}
                <Select
                  value={values.tipoInps}
                  onValueChange={(val) => {
                    if (val) setValue('tipoInps', val as FormValues['tipoInps']);
                  }}
                >
                  {' '}
                  <SelectTrigger id="tipoInps">
                    {' '}
                    <SelectValue placeholder="Seleziona cassa..." />{' '}
                  </SelectTrigger>{' '}
                  <SelectContent>
                    {' '}
                    <SelectItem value="gestioneSeparata">Gestione Separata INPS</SelectItem>{' '}
                    <SelectItem value="artigiani">Gestione Artigiani INPS</SelectItem>{' '}
                    <SelectItem value="commercianti">Gestione Commercianti INPS</SelectItem>{' '}
                    <SelectItem value="nessuno">Cassa Privata / Altro</SelectItem>{' '}
                  </SelectContent>{' '}
                </Select>{' '}
              </div>{' '}
              {(values.tipoInps === 'artigiani' || values.tipoInps === 'commercianti') && (
                <div className="space-y-6">
                  <ContributionHistorySelect
                    value={values.contributionHistory ?? 'post1995'}
                    onValueChange={(value) => setValue('contributionHistory', value)}
                  />
                  <div className="flex items-center justify-between py-4 border-y border-zinc-200 dark:border-zinc-800">
                    {' '}
                    <div className="space-y-1">
                      {' '}
                      <Label htmlFor="riduzioneInps" className="text-base">
                        {' '}
                        Riduzione INPS 35%{' '}
                      </Label>{' '}
                      <p className="text-sm text-zinc-500 dark:text-zinc-400">
                        {' '}
                        Hai richiesto la riduzione per forfettari?{' '}
                      </p>{' '}
                    </div>{' '}
                    <Switch
                      id="riduzioneInps"
                      checked={values.riduzioneInps}
                      onCheckedChange={(checked) => setValue('riduzioneInps', checked)}
                    />{' '}
                  </div>
                </div>
              )}{' '}
              <div className="space-y-4">
                {' '}
                <div className="space-y-1">
                  {' '}
                  <Label htmlFor="contributiVersati">Contributi Versati (€)</Label>{' '}
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Lascia 0 per usare automaticamente la stima INPS della cassa selezionata.
                  </p>{' '}
                </div>{' '}
                <NumberInput
                  id="contributiVersati"
                  placeholder="es. 3500"
                  value={values.contributiVersati}
                  onValueChange={(contributi) => setValue('contributiVersati', contributi)}
                  className="text-lg"
                />{' '}
              </div>{' '}
            </motion.div>
          )}{' '}
          {step === 3 && (
            <motion.div
              key="step3"
              variants={stepVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="flex flex-col gap-8"
            >
              {' '}
              <div className="flex flex-col gap-2">
                {' '}
                <h2 className="text-xl font-medium text-zinc-900 dark:text-zinc-100">
                  {' '}
                  Verifica Limiti{' '}
                </h2>{' '}
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {' '}
                  Assicurati di rispettare i requisiti del regime.{' '}
                </p>{' '}
              </div>{' '}
              <div className="space-y-4">
                {' '}
                <div className="space-y-1">
                  {' '}
                  <Label htmlFor="speseDipendenti">Spese per dipendenti (€)</Label>{' '}
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Limite massimo 20.000€.
                  </p>{' '}
                </div>{' '}
                <NumberInput
                  id="speseDipendenti"
                  value={values.speseDipendenti}
                  onValueChange={(spese) => setValue('speseDipendenti', spese)}
                  className="text-lg"
                />{' '}
              </div>{' '}
              <div className="space-y-4">
                {' '}
                <div className="space-y-1">
                  {' '}
                  <Label htmlFor="redditoDipendente">
                    {' '}
                    Reddito da lavoro dipendente anno precedente (€){' '}
                  </Label>{' '}
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Limite massimo 30.000€.
                  </p>{' '}
                </div>{' '}
                <NumberInput
                  id="redditoDipendente"
                  value={values.redditoDipendente}
                  onValueChange={(reddito) => setValue('redditoDipendente', reddito)}
                  className="text-lg"
                />{' '}
              </div>{' '}
            </motion.div>
          )}{' '}
          {step > totalSteps && (
            <motion.div
              key="results"
              variants={stepVariants}
              initial="hidden"
              animate="visible"
              className="flex flex-col gap-12"
              role="region"
              aria-live="polite"
              aria-label="Risultati della simulazione"
            >
              {' '}
              {warnings.length > 0 && (
                <div className="flex flex-col gap-3">
                  {' '}
                  {warnings.map((w, i) => (
                    <Alert
                      key={i}
                      variant={w.severity === 'critical' ? 'destructive' : 'default'}
                      className={
                        w.severity !== 'critical'
                          ? 'border-zinc-300 text-zinc-700 dark:text-zinc-300'
                          : ''
                      }
                    >
                      {' '}
                      <AlertCircle className="h-4 w-4" />{' '}
                      <AlertTitle>
                        {' '}
                        {warningCopy[w.code as keyof typeof warningCopy]?.title ??
                          'Attenzione'}{' '}
                      </AlertTitle>{' '}
                      <AlertDescription>
                        {' '}
                        {warningCopy[w.code as keyof typeof warningCopy]?.message ?? w.code}{' '}
                      </AlertDescription>{' '}
                    </Alert>
                  ))}{' '}
                </div>
              )}{' '}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                {' '}
                {/* Riepilogo */}{' '}
                <div className="flex flex-col gap-6">
                  {' '}
                  <h3 className="text-lg font-medium text-zinc-900 dark:text-zinc-100 border-b border-zinc-200 dark:border-zinc-800 pb-2">
                    {' '}
                    Riepilogo Fiscale{' '}
                  </h3>{' '}
                  <div className="flex flex-col gap-4 text-sm">
                    {' '}
                    <div className="flex justify-between items-center">
                      {' '}
                      <span className="text-zinc-500 dark:text-zinc-400">Ricavi Lordi</span>{' '}
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {' '}
                        {formatCurrency(values.ricavi)}{' '}
                      </span>{' '}
                    </div>{' '}
                    <div className="flex justify-between items-center">
                      {' '}
                      <span className="text-zinc-500 dark:text-zinc-400">
                        Reddito Lordo ({coefficiente * 100}%)
                      </span>{' '}
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {' '}
                        {formatCurrency(redditoLordo)}{' '}
                      </span>{' '}
                    </div>{' '}
                    <div className="flex justify-between items-center">
                      {' '}
                      <span className="text-zinc-500 dark:text-zinc-400">
                        Imponibile Netto
                      </span>{' '}
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {' '}
                        {formatCurrency(redditoNettoImponibile)}{' '}
                      </span>{' '}
                    </div>{' '}
                    <div className="h-px bg-zinc-200 dark:bg-zinc-800 my-2" />{' '}
                    <div className="flex justify-between items-center text-zinc-600 dark:text-zinc-400">
                      {' '}
                      <span>Imposta Sostitutiva ({aliquotaImposta * 100}%)</span>{' '}
                      <span>-{formatCurrency(impostaSostitutiva)}</span>{' '}
                    </div>{' '}
                    <div className="flex justify-between items-center text-zinc-600 dark:text-zinc-400">
                      {' '}
                      <span>Contributi considerati</span>{' '}
                      <span>-{formatCurrency(contributiConsiderati)}</span>{' '}
                    </div>{' '}
                    <div className="h-px bg-zinc-900 dark:bg-zinc-100 my-2" />{' '}
                    <div className="flex justify-between items-center text-lg">
                      {' '}
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {' '}
                        Disponibile dopo imposte e contributi{' '}
                      </span>{' '}
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {' '}
                        {formatCurrency(nettoStimato)}{' '}
                      </span>{' '}
                    </div>{' '}
                  </div>{' '}
                  <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    Il disponibile non sottrae i costi effettivi dell'attività (dipendenti,
                    materiali, servizi): il coefficiente ATECO li stima in modo forfettario nella
                    voce &quot;Costi forfettari&quot;.
                  </p>{' '}
                </div>{' '}
                {/* Grafico */}{' '}
                <div className="flex flex-col gap-6">
                  {' '}
                  <h3 className="text-lg font-medium text-zinc-900 dark:text-zinc-100 border-b border-zinc-200 dark:border-zinc-800 pb-2">
                    {' '}
                    Ripartizione{' '}
                  </h3>{' '}
                  <div
                    className="h-[250px] w-full min-w-0"
                    role="img"
                    aria-label={`Ripartizione dei ricavi: costi forfettari ${formatCurrency(costiForfettari)}, contributi ${formatCurrency(contributiConsiderati)}, imposta ${formatCurrency(impostaSostitutiva)} e netto dopo imposte ${formatCurrency(redditoNettoFiscale)}.`}
                  >
                    {' '}
                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                      minWidth={0}
                      minHeight={250}
                      initialDimension={{ width: 520, height: 250 }}
                    >
                      {' '}
                      <PieChart>
                        {' '}
                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={2}
                          dataKey="value"
                          stroke="none"
                        >
                          {' '}
                          {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}{' '}
                        </Pie>{' '}
                        <RechartsTooltip
                          formatter={(value) => formatCurrency(Number(value ?? 0))}
                          contentStyle={{
                            borderRadius: '8px',
                            border: '1px solid #e4e4e7',
                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                          }}
                        />{' '}
                        <Legend
                          iconType="circle"
                          wrapperStyle={{ fontSize: '12px' }}
                          formatter={(value) => <span className="text-foreground">{value}</span>}
                        />{' '}
                      </PieChart>{' '}
                    </ResponsiveContainer>{' '}
                  </div>{' '}
                </div>{' '}
              </div>{' '}
              {/* Azioni */}{' '}
              <div className="flex flex-wrap gap-4 pt-8 border-t border-zinc-200 dark:border-zinc-800">
                {' '}
                {available ? (
                  <Button onClick={handleExportPDF} variant="outline" className="gap-2">
                    {' '}
                    <Download className="w-4 h-4" /> Esporta PDF{' '}
                  </Button>
                ) : (
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Regime forfettario non applicabile con questi dati: la simulazione non è
                    esportabile. Controlla i requisiti di accesso e le soglie indicate sopra.
                  </p>
                )}{' '}
                <Button onClick={() => setStep(1)} variant="ghost" className="ml-auto">
                  {' '}
                  Ricalcola{' '}
                </Button>{' '}
              </div>{' '}
              <p
                data-testid="calculator-fiscal-profile-note"
                className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400"
              >
                Stime basate sulle {formatFiscalProfileLabel()}. Fonti e assunzioni nella{' '}
                <a
                  href="/informativa"
                  className="underline underline-offset-2 hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  pagina Informativa
                </a>
                .
              </p>{' '}
            </motion.div>
          )}{' '}
        </AnimatePresence>{' '}
      </div>{' '}
      {/* Navigation */}{' '}
      {step <= totalSteps && (
        <div className="flex justify-between items-center pt-8 border-t border-zinc-200 dark:border-zinc-800">
          {' '}
          <Button
            variant="ghost"
            onClick={prevStep}
            disabled={step === 1}
            className="gap-2 text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            {' '}
            <ArrowLeft className="w-4 h-4" /> Indietro{' '}
          </Button>{' '}
          <Button
            onClick={nextStep}
            className="gap-2 bg-zinc-900 text-zinc-50 hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {' '}
            {step === totalSteps ? 'Calcola Risultati' : 'Avanti'}{' '}
            {step !== totalSteps && <ArrowRight className="w-4 h-4" />}{' '}
          </Button>{' '}
        </div>
      )}{' '}
      <RouteGuide path="/calcolatore" />
    </div>
  );
}
