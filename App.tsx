
import React, { useMemo, useState } from "react";
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "./components/ui/Card";
import { Input } from "./components/ui/Input";
import { Label } from "./components/ui/Label";
import { Sparkles, ChevronRight, Info } from "./components/icons";

// ================= Utils =================
const fmt = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 });
const parseNum = (v: string) => (v === undefined || v === null || v === "" ? 0 : Number(String(v).replace(/[\s\u00A0]/g, "").replace(",", "."))) || 0;

// ================= Constants =================
const VAT5 = 0.05;

// ================= Small UI Components =================

interface FieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
}

const Field: React.FC<FieldProps> = ({ label, value, onChange }) => {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm">{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} inputMode="numeric" placeholder="0" className="bg-white/80" />
    </div>
  );
};

interface StepCardProps {
  step: number;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

const StepCard: React.FC<StepCardProps> = ({ step, title, subtitle, children }) => {
  return (
    <div className="mt-6">
      <Card className="shadow-sm border-indigo-100/60">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-indigo-700 text-sm font-medium">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100">{step}</span>
                <span>Шаг {step}</span>
                <ChevronRight className="h-4 w-4"/>
                <span className="text-slate-800">{title}</span>
              </div>
              {subtitle && <div className="text-slate-500 text-sm mt-2">{subtitle}</div>}
            </div>
            <Info className="h-5 w-5 text-slate-400 flex-shrink-0" />
          </div>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  );
};


interface BadgeRowProps {
  left: string;
  right: string;
}

const BadgeRow: React.FC<BadgeRowProps> = ({ left, right }) => {
  return (
    <div className="flex items-center justify-between rounded-xl px-3 py-2 bg-slate-50 border border-slate-200">
      <span className="text-slate-600">{left}</span>
      <span className="font-semibold text-slate-800">{right}</span>
    </div>
  );
};

interface StatusPillProps {
  ok: boolean;
  label: string;
}

const StatusPill: React.FC<StatusPillProps> = ({ ok, label }) => {
  return (
    <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${ok ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-rose-50 text-rose-700 border-rose-200"}`}>{label}</span>
  );
};

// ================= Main App =================
function TaxPlanner2026() {
  // ---------- STEP 1: ВЫРУЧКА ----------
  const [revTrainings, setRevTrainings] = useState("8000000");
  const [revCamps, setRevCamps] = useState("0");
  const [revRoyalty, setRevRoyalty] = useState("6000000");
  const [revGoods, setRevGoods] = useState("1000000");

  // ---------- STEP 2: РАСХОДЫ ----------
  const [usnProfitExpenses, setUsnProfitExpenses] = useState("1200000");
  const [ausnProfitExpenses, setAusnProfitExpenses] = useState("1200000");

  // ---------- STEP 3: Порог НДС и ПСН ----------
  const [prevYearRevenue, setPrevYearRevenue] = useState("15000000");
  const [vatThreshold, setVatThreshold] = useState("10000000");
  const [psnPatentCost, setPsnPatentCost] = useState("200000");

  // ---------- Aggregations ----------
  const totals = useMemo(() => {
    const trainings = parseNum(revTrainings);
    const camps = parseNum(revCamps);
    const royalty = parseNum(revRoyalty);
    const goods = parseNum(revGoods);
    const sport = trainings + camps;
    const taxable = royalty + goods;
    const total = sport + taxable;
    return { trainings, camps, royalty, goods, sport, taxable, total };
  }, [revTrainings, revCamps, revRoyalty, revGoods]);

  const isVatPayer = parseNum(prevYearRevenue) > parseNum(vatThreshold);

  // ---------- Scenarios ----------
  const usn6 = useMemo(() => {
    const usnTax = totals.taxable * 0.06;
    const vat = isVatPayer ? totals.taxable * VAT5 : 0;
    return {
      key: "usn6",
      label: "ПСН + УСН 6%",
      components: { "Патент": parseNum(psnPatentCost), "УСН": usnTax, "НДС 5%": vat },
      totalTax: parseNum(psnPatentCost) + usnTax + vat,
    };
  }, [totals, psnPatentCost, isVatPayer]);

  const usn15 = useMemo(() => {
    const base = Math.max(0, totals.taxable - parseNum(usnProfitExpenses));
    const usnTax = base * 0.15;
    const vat = isVatPayer ? totals.taxable * VAT5 : 0;
    return {
      key: "usn15",
      label: "ПСН + УСН 15%",
      components: { "Патент": parseNum(psnPatentCost), "УСН": usnTax, "НДС 5%": vat },
      totalTax: parseNum(psnPatentCost) + usnTax + vat,
    };
  }, [totals, psnPatentCost, usnProfitExpenses, isVatPayer]);

  const ausn8 = useMemo(() => {
    const tax = totals.total * 0.08;
    return { key: "ausn8", label: "АУСН 8% (доход)", components: { "АУСН": tax }, totalTax: tax };
  }, [totals]);

  const ausn20 = useMemo(() => {
    const base = Math.max(0, totals.total - parseNum(ausnProfitExpenses));
    const tax = base * 0.20;
    return { key: "ausn20", label: "АУСН 20% (прибыль)", components: { "АУСН": tax }, totalTax: tax };
  }, [totals, ausnProfitExpenses]);

  const scenarios = [usn6, usn15, ausn8, ausn20];
  const best = useMemo(() => scenarios.reduce((a, b) => (a.totalTax < b.totalTax ? a : b)), [scenarios]);

  const chartData = useMemo(() => scenarios.map((s) => ({ name: s.label, value: Math.round(s.totalTax) })), [scenarios]);

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 via-white to-indigo-50 text-slate-800">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:py-12">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 rounded-2xl bg-indigo-100"><Sparkles className="h-7 w-7 text-indigo-600"/></div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Налоговый планировщик 2026</h1>
        </div>
        <p className="text-slate-600 max-w-4xl text-base">
          Этот калькулятор поможет сравнить налоговые режимы для вашего бизнеса.
          <span className="block mt-2 text-sm text-slate-500">
            Шаги: (1) введите выручку, (2) укажите расходы, (3) подтвердите порог НДС и стоимость патента — и получите сравнение режимов. <br/>
            Подсказки: ПСН — только тренировки и лагеря (льгота по НДС). УСН — применяется к «голове»: royalty и товары. АУСН нельзя совмещать с ПСН в одном лице; сценарии АУСН показаны для сравнения «как если бы всё было в одном контуре».
          </span>
        </p>

        <StepCard step={1} title="Выручка за год" subtitle="Разделите деятельность по видам для корректного расчета">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Field label="Тренировки (спорт, льгота НДС)" value={revTrainings} onChange={setRevTrainings} />
            <Field label="Лагеря (спорт, льгота НДС)" value={revCamps} onChange={setRevCamps} />
            <Field label="Royalty (облагаемая часть)" value={revRoyalty} onChange={setRevRoyalty} />
            <Field label="Товары (облагаемая часть)" value={revGoods} onChange={setRevGoods} />
          </div>
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm text-slate-600">
            <BadgeRow left="Всего" right={fmt.format(totals.total)} />
            <BadgeRow left="Спорт (ПСН/льгота)" right={fmt.format(totals.sport)} />
            <BadgeRow left="Облагаемая база (голова)" right={fmt.format(totals.taxable)} />
          </div>
        </StepCard>

        <StepCard step={2} title="Расходы" subtitle="Учитываются только для режимов «доходы-минус-расходы»">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Расходы по 'голове' (для УСН 15%)" value={usnProfitExpenses} onChange={setUsnProfitExpenses} />
            <Field label="Расходы общие (для АУСН 20%)" value={ausnProfitExpenses} onChange={setAusnProfitExpenses} />
          </div>
        </StepCard>

        <StepCard step={3} title="Порог НДС и патент" subtitle="Если доход прошлого года выше порога — включается НДС 5% на облагаемую часть">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Доход прошлого года" value={prevYearRevenue} onChange={setPrevYearRevenue} />
            <Field label="Порог НДС (гипотеза)" value={vatThreshold} onChange={setVatThreshold} />
            <Field label="ПСН: годовая стоимость (спорт)" value={psnPatentCost} onChange={setPsnPatentCost} />
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm">
            <StatusPill ok={!isVatPayer} label={isVatPayer ? "Плательщик НДС в текущем году" : "Без НДС в текущем году"} />
            <span className="text-slate-500">НДС 5% применяется только к royalty и товарам.</span>
          </div>
        </StepCard>

        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 mt-8">
          <Card className="shadow-sm border-indigo-100/60 xl:col-span-3">
            <CardHeader><CardTitle>Сравнение сценариев (налог за год)</CardTitle></CardHeader>
            <CardContent>
              <div className="h-96 pr-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 13 }} />
                    <YAxis tickFormatter={(v) => `${(v as number) / 1000}k`} tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} width={40} />
                    <Tooltip formatter={(v: number) => fmt.format(v)} cursor={{ fill: 'rgba(239, 246, 255, 0.5)' }} />
                    <Bar dataKey="value" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-indigo-100/60 xl:col-span-2">
            <CardHeader><CardTitle>Итог: лучший режим</CardTitle></CardHeader>
            <CardContent>
              <div className="rounded-2xl p-4 bg-gradient-to-r from-indigo-50 to-sky-50 border border-indigo-100">
                <div className="text-slate-600 text-sm">Минимальная общая нагрузка</div>
                <div className="text-3xl font-bold mt-1 text-indigo-700">{fmt.format(best.totalTax)}</div>
                <div className="mt-2 text-slate-700 font-semibold">{best.label}</div>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                  {Object.entries(best.components).filter(([,v]) => v > 0).map(([k, v]) => (
                    <div key={k} className="rounded-xl p-3 bg-white/80 border border-slate-200">
                      <div className="text-slate-500 text-xs">{k}</div>
                      <div className="font-semibold text-slate-800">{fmt.format(v as number)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 text-xs text-slate-500 max-w-5xl space-y-2">
          <p>ℹ️ Справка: базовая ставка НДС (22%) оставлена как контекст, но в расчёты не включена. Модель считает только опцию НДС 5% (без вычетов) при превышении порога.</p>
          <p>⚠️ АУСН нельзя совмещать с ПСН в одном лице. Сценарии «ВСЁ на АУСН» — для ориентировочного сравнения целесообразности переноса всех потоков в единый контур.</p>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return <TaxPlanner2026 />;
}
