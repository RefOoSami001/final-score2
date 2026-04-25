import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { useGrades } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
  LogOut,
  Download,
  Trophy,
  Target,
  BookOpen,
  Layers,
  User,
  Award,
  AlertTriangle,
  PartyPopper,
  GraduationCap,
  TrendingUp,
  ChevronDown,
} from "lucide-react";
import { motion } from "framer-motion";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { GradesResponse } from "@workspace/api-client-react";

type Course = GradesResponse["grades_by_year"]["First"]["first_semester"][number];

const YEAR_TRANSLATIONS: Record<string, string> = {
  First: "الفرقة الأولى",
  Second: "الفرقة الثانية",
  Third: "الفرقة الثالثة",
  Fourth: "الفرقة الرابعة",
  Fifth: "الفرقة الخامسة",
};

/** Format any numeric / numeric-string to 1 decimal: 77.11224... -> "77.1" */
function fmt1(n: number | string | null | undefined): string {
  const v = typeof n === "string" ? parseFloat(n) : n ?? 0;
  if (!Number.isFinite(v)) return "0.0";
  return v.toFixed(1);
}

function tierClasses(percentage: number): { bg: string; text: string; ring: string } {
  if (percentage >= 85) return { bg: "bg-violet-500/15", text: "text-violet-300", ring: "ring-violet-500/30" };
  if (percentage >= 75) return { bg: "bg-emerald-500/15", text: "text-emerald-300", ring: "ring-emerald-500/30" };
  if (percentage >= 65) return { bg: "bg-sky-500/15", text: "text-sky-300", ring: "ring-sky-500/30" };
  if (percentage >= 50) return { bg: "bg-amber-500/15", text: "text-amber-300", ring: "ring-amber-500/30" };
  return { bg: "bg-rose-500/15", text: "text-rose-300", ring: "ring-rose-500/30" };
}

function tierLabel(percentage: number): string {
  if (percentage >= 85) return "ممتاز";
  if (percentage >= 75) return "جيد جداً";
  if (percentage >= 65) return "جيد";
  if (percentage >= 50) return "مقبول";
  return "راسب";
}

const CHART_COLORS = {
  excellent: "hsl(262 83% 62%)",
  very_good: "hsl(158 64% 52%)",
  good: "hsl(199 89% 60%)",
  pass: "hsl(38 92% 55%)",
  fail: "hsl(0 72% 55%)",
};

export default function GradesDashboard() {
  const [, setLocation] = useLocation();
  const { grades, setGrades } = useGrades();
  const [showCongrats, setShowCongrats] = useState(false);

  useEffect(() => {
    if (!grades) {
      setLocation("/");
    } else if (grades.congrats_message) {
      setShowCongrats(true);
    }
  }, [grades, setLocation]);

  const pieData = useMemo(() => {
    if (!grades) return [];
    return [
      { name: "ممتاز", value: grades.statistics.grade_distribution.excellent, color: CHART_COLORS.excellent },
      { name: "جيد جداً", value: grades.statistics.grade_distribution.very_good, color: CHART_COLORS.very_good },
      { name: "جيد", value: grades.statistics.grade_distribution.good, color: CHART_COLORS.good },
      { name: "مقبول", value: grades.statistics.grade_distribution.pass, color: CHART_COLORS.pass },
      { name: "راسب", value: grades.statistics.grade_distribution.fail, color: CHART_COLORS.fail },
    ].filter((d) => d.value > 0);
  }, [grades]);

  const barData = useMemo(() => {
    if (!grades) return [];
    return Object.entries(grades.statistics.year_statistics).map(([year, stats]) => ({
      name: YEAR_TRANSLATIONS[year] || year,
      percentage: Number(fmt1(stats.percentage)),
    }));
  }, [grades]);

  if (!grades) return null;

  const handleLogout = () => {
    setGrades(null);
    setLocation("/");
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(grades.grades_by_year, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `grades_${grades.student_code}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const overall = Number(fmt1(grades.statistics.overall_percentage));
  const overallTier = tierClasses(overall);

  const renderCourseRow = (course: Course, idx: number) => {
    const t = tierClasses(course.percentage);
    return (
      <motion.div
        key={`${course.course_name}-${idx}`}
        initial={{ opacity: 0, x: 8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: idx * 0.03 }}
        className="grid grid-cols-12 items-center gap-3 px-4 py-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] border border-transparent hover:border-white/10 transition-colors"
      >
        <div className="col-span-12 sm:col-span-6 font-semibold text-foreground/95 text-sm sm:text-base">
          {course.course_name}
        </div>
        <div className="col-span-4 sm:col-span-2 text-center text-muted-foreground tabular text-sm" dir="ltr">
          {course.total_score} / {course.max_score}
        </div>
        <div className="col-span-4 sm:col-span-2 text-center text-foreground/90 font-bold text-sm">
          {course.grade}
        </div>
        <div className="col-span-4 sm:col-span-2 flex justify-center">
          <span
            className={`inline-flex items-center justify-center min-w-[64px] px-3 py-1 rounded-full ring-1 ${t.bg} ${t.text} ${t.ring} font-bold tabular text-sm`}
            dir="ltr"
          >
            {course.percentage}%
          </span>
        </div>
      </motion.div>
    );
  };

  const renderSemesterBlock = (
    title: string,
    courses: Course[],
    pct: string | undefined,
  ) => {
    if (!courses || courses.length === 0) return null;
    return (
      <div className="rounded-2xl bg-black/20 border border-white/5 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 bg-white/[0.03] border-b border-white/5">
          <h4 className="font-bold text-foreground">{title}</h4>
          <Badge
            variant="outline"
            className="border-white/10 bg-white/5 text-foreground/90 font-bold tabular"
            dir="ltr"
          >
            {fmt1(pct)}%
          </Badge>
        </div>
        <div className="hidden sm:grid grid-cols-12 gap-3 px-4 py-2 text-[11px] uppercase tracking-wider text-muted-foreground/70 font-semibold">
          <div className="col-span-6">المادة</div>
          <div className="col-span-2 text-center">الدرجة</div>
          <div className="col-span-2 text-center">التقدير</div>
          <div className="col-span-2 text-center">النسبة</div>
        </div>
        <div className="p-2 space-y-1.5">
          {courses.map(renderCourseRow)}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[100dvh] pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/70 border-b border-white/5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-[0_8px_24px_-8px_hsl(var(--primary))]">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="leading-tight">
              <p className="text-[11px] text-muted-foreground">FinalScore</p>
              <h1 className="font-extrabold text-foreground text-sm">نتائج طلاب المنيا</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={handleExport}
              variant="ghost"
              size="sm"
              className="text-foreground/80 hover:text-foreground hover:bg-white/5 rounded-xl"
              data-testid="button-export-json"
            >
              <Download className="w-4 h-4 ml-2" />
              <span className="hidden sm:inline">تصدير JSON</span>
            </Button>
            <Button
              onClick={handleLogout}
              variant="ghost"
              size="sm"
              className="text-foreground/80 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl"
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4 ml-2" />
              <span className="hidden sm:inline">خروج</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        {/* Hero bento: profile + overall */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="grid lg:grid-cols-5 gap-4"
        >
          {/* Profile */}
          <div className="lg:col-span-3 glass-card glow-border rounded-3xl p-6 sm:p-8 relative overflow-hidden">
            <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
            <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <Avatar className="w-20 h-20 sm:w-24 sm:h-24 ring-2 ring-white/10 shadow-xl shrink-0">
                {grades.img_data_url ? (
                  <AvatarImage src={grades.img_data_url} alt={grades.name} className="object-cover" />
                ) : (
                  <AvatarFallback className="bg-white/5 text-foreground/60">
                    <User className="w-10 h-10" />
                  </AvatarFallback>
                )}
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground mb-1">مرحباً،</p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground leading-tight truncate">
                  {grades.name}
                </h2>
                <div className="mt-3 inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-foreground/80 font-mono tabular" dir="ltr">
                  <span className="text-muted-foreground">ID</span>
                  {grades.student_code}
                </div>
              </div>
            </div>
          </div>

          {/* Overall percentage hero */}
          <div className="lg:col-span-2 glass-card rounded-3xl p-6 sm:p-8 relative overflow-hidden">
            <div className="absolute -bottom-20 -right-20 w-60 h-60 rounded-full bg-accent/15 blur-3xl pointer-events-none" />
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                المعدل العام
              </span>
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${overallTier.bg} ${overallTier.text} ring-1 ${overallTier.ring}`}>
                {tierLabel(overall)}
              </span>
            </div>
            <div className="flex items-end gap-2 mt-3">
              <div className="text-6xl sm:text-7xl font-black text-foreground tabular leading-none" dir="ltr">
                {fmt1(grades.statistics.overall_percentage)}
              </div>
              <div className="text-2xl font-bold text-muted-foreground mb-2">%</div>
            </div>
            <div className="mt-5 h-2 rounded-full bg-white/5 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, overall)}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-primary via-primary/80 to-accent"
              />
            </div>
            <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <TrendingUp className="w-3.5 h-3.5 text-accent" />
              <span>مجموع {grades.statistics.total_courses} مادة على مدار {grades.statistics.total_years} سنوات</span>
            </div>
          </div>
        </motion.section>

        {/* KPI mini cards */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.05 }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {[
            {
              icon: <Target className="w-5 h-5" />,
              label: "النسبة المئوية",
              value: `${fmt1(grades.statistics.overall_percentage)}%`,
              tint: "text-violet-300 bg-violet-500/10",
            },
            {
              icon: <Trophy className="w-5 h-5" />,
              label: "المعدل التراكمي",
              value: grades.statistics.gpa.toFixed(2),
              tint: "text-emerald-300 bg-emerald-500/10",
            },
            {
              icon: <BookOpen className="w-5 h-5" />,
              label: "إجمالي المواد",
              value: String(grades.statistics.total_courses),
              tint: "text-sky-300 bg-sky-500/10",
            },
            {
              icon: <Layers className="w-5 h-5" />,
              label: "السنوات المسجلة",
              value: String(grades.statistics.total_years),
              tint: "text-amber-300 bg-amber-500/10",
            },
          ].map((k, i) => (
            <div
              key={i}
              className="glass-card rounded-2xl p-4 sm:p-5 flex items-center gap-3"
            >
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${k.tint}`}>
                {k.icon}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">
                  {k.label}
                </p>
                <p className="text-lg sm:text-xl font-extrabold text-foreground tabular truncate" dir="ltr">
                  {k.value}
                </p>
              </div>
            </div>
          ))}
        </motion.section>

        {/* Best / Worst */}
        {(grades.statistics.best_subject || grades.statistics.worst_subject) && (
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="grid md:grid-cols-2 gap-4"
          >
            {grades.statistics.best_subject && (
              <div className="glass-card rounded-2xl p-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-1 h-full bg-emerald-500" />
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 text-emerald-300 font-bold">
                    <Trophy className="w-4 h-4" />
                    <h3 className="text-sm">أفضل مادة</h3>
                  </div>
                  <Badge className="bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30 hover:bg-emerald-500/15 font-bold tabular" dir="ltr">
                    {fmt1(grades.statistics.best_subject.percentage)}%
                  </Badge>
                </div>
                <h4 className="text-base sm:text-lg font-bold text-foreground">
                  {grades.statistics.best_subject.name}
                </h4>
                <p className="text-emerald-300/90 text-sm font-medium mt-1">
                  التقدير: {grades.statistics.best_subject.grade}
                </p>
              </div>
            )}
            {grades.statistics.worst_subject && (
              <div className="glass-card rounded-2xl p-5 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-1 h-full bg-rose-500" />
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 text-rose-300 font-bold">
                    <AlertTriangle className="w-4 h-4" />
                    <h3 className="text-sm">أقل مادة</h3>
                  </div>
                  <Badge className="bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30 hover:bg-rose-500/15 font-bold tabular" dir="ltr">
                    {fmt1(grades.statistics.worst_subject.percentage)}%
                  </Badge>
                </div>
                <h4 className="text-base sm:text-lg font-bold text-foreground">
                  {grades.statistics.worst_subject.name}
                </h4>
                <p className="text-rose-300/90 text-sm font-medium mt-1">
                  التقدير: {grades.statistics.worst_subject.grade}
                </p>
              </div>
            )}
          </motion.section>
        )}

        {/* Charts */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.15 }}
          className="grid md:grid-cols-2 gap-4"
        >
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-bold text-foreground">توزيع التقديرات</h3>
              <Award className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                  >
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    cursor={{ fill: "transparent" }}
                    contentStyle={{
                      background: "hsl(230 30% 9% / 0.95)",
                      border: "1px solid hsl(230 25% 22%)",
                      borderRadius: 12,
                      color: "hsl(210 40% 98%)",
                    }}
                    formatter={(value: number) => [`${value} مادة`, ""]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap justify-center gap-3 mt-2">
              {pieData.map((entry, idx) => (
                <div key={idx} className="flex items-center gap-1.5 text-xs text-foreground/85 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                  {entry.name} <span className="text-muted-foreground">({entry.value})</span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-base font-bold text-foreground">تطور النسبة المئوية</h3>
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} margin={{ top: 16, right: 8, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(262 83% 62%)" stopOpacity={0.95} />
                      <stop offset="100%" stopColor="hsl(262 83% 62%)" stopOpacity={0.35} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(230 25% 18%)" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "hsl(217 12% 65%)", fontSize: 11 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "hsl(217 12% 65%)", fontSize: 11 }}
                    domain={[0, 100]}
                  />
                  <RechartsTooltip
                    cursor={{ fill: "hsl(230 25% 14% / 0.5)" }}
                    contentStyle={{
                      background: "hsl(230 30% 9% / 0.95)",
                      border: "1px solid hsl(230 25% 22%)",
                      borderRadius: 12,
                      color: "hsl(210 40% 98%)",
                    }}
                    formatter={(value: number) => [`${fmt1(value)}%`, "النسبة"]}
                  />
                  <Bar
                    dataKey="percentage"
                    fill="url(#barGrad)"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={56}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.section>

        {/* Year accordions */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.2 }}
        >
          <div className="flex items-center justify-between mb-4 px-1">
            <h3 className="text-lg font-extrabold text-foreground">السنوات الدراسية</h3>
            <span className="text-xs text-muted-foreground">اضغط على السنة لعرض المواد</span>
          </div>

          <div className="space-y-3">
            {Object.entries(grades.grades_by_year)
              .filter(([, data]) => data.first_semester.length > 0 || data.second_semester.length > 0)
              .map(([yearKey, yearData]) => {
                const yearName = YEAR_TRANSLATIONS[yearKey] || yearKey;
                const totalPercentRaw = grades.percentages_by_year[yearKey]?.total ?? "0";
                const totalPercent = fmt1(totalPercentRaw);
                const t = tierClasses(parseFloat(totalPercent));

                return (
                  <Accordion
                    key={yearKey}
                    type="single"
                    collapsible
                    className="glass-card rounded-2xl overflow-hidden"
                  >
                    <AccordionItem value={yearKey} className="border-none">
                      <AccordionTrigger
                        className="px-5 py-4 hover:no-underline group [&>svg]:hidden"
                        data-testid={`accordion-year-${yearKey}`}
                      >
                        <div className="flex flex-1 items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${t.bg} ${t.text} ring-1 ${t.ring}`}>
                              <Award className="w-5 h-5" />
                            </div>
                            <div className="text-right">
                              <span className="block font-extrabold text-foreground text-base">
                                {yearName}
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                {yearData.first_semester.length + yearData.second_semester.length} مادة
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={`px-3 py-1 rounded-full ring-1 ${t.bg} ${t.text} ${t.ring} font-bold tabular text-sm`} dir="ltr">
                              {totalPercent}%
                            </span>
                            <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
                          </div>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-5 pb-5 pt-1">
                        <div className="space-y-4">
                          {renderSemesterBlock(
                            "الفصل الدراسي الأول",
                            yearData.first_semester,
                            grades.percentages_by_year[yearKey]?.first_semester,
                          )}
                          {renderSemesterBlock(
                            "الفصل الدراسي الثاني",
                            yearData.second_semester,
                            grades.percentages_by_year[yearKey]?.second_semester,
                          )}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                );
              })}
          </div>
        </motion.section>
      </main>

      {/* Congrats Modal */}
      <Dialog open={showCongrats} onOpenChange={setShowCongrats}>
        <DialogContent className="sm:max-w-md text-center p-8 border-white/10 bg-card text-foreground rounded-3xl shadow-2xl">
          <DialogHeader>
            <div className="mx-auto w-20 h-20 bg-gradient-to-br from-amber-400 to-amber-600 rounded-2xl flex items-center justify-center mb-4 shadow-[0_15px_40px_-10px_hsl(38_92%_55%)]">
              <PartyPopper className="w-10 h-10 text-amber-950" />
            </div>
            <DialogTitle className="text-2xl font-extrabold text-foreground mb-1">
              تهانينا!
            </DialogTitle>
          </DialogHeader>
          <p className="text-base font-medium text-foreground/90 leading-relaxed py-4">
            {grades.congrats_message}
          </p>
          <Button
            onClick={() => setShowCongrats(false)}
            className="w-full h-12 text-base font-bold rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-500/90 hover:to-amber-600/90 text-amber-950 border-none mt-2"
          >
            شكراً لك
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
