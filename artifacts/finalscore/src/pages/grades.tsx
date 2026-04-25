import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useGrades } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { LogOut, Download, Trophy, Target, BookOpen, Clock, User, Award, AlertTriangle, PartyPopper } from "lucide-react";
import { motion } from "framer-motion";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import type { GradesResponse } from "@workspace/api-client-react";

const GRADE_DIST_COLORS = {
  excellent: "hsl(var(--primary))",
  very_good: "hsl(var(--chart-3))",
  good: "hsl(var(--chart-4))",
  pass: "hsl(var(--accent))",
  fail: "hsl(var(--destructive))"
};

const YEAR_TRANSLATIONS: Record<string, string> = {
  First: "الفرقة الأولى",
  Second: "الفرقة الثانية",
  Third: "الفرقة الثالثة",
  Fourth: "الفرقة الرابعة",
  Fifth: "الفرقة الخامسة"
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

  const pieData = [
    { name: "ممتاز", value: grades.statistics.grade_distribution.excellent, color: GRADE_DIST_COLORS.excellent },
    { name: "جيد جداً", value: grades.statistics.grade_distribution.very_good, color: GRADE_DIST_COLORS.very_good },
    { name: "جيد", value: grades.statistics.grade_distribution.good, color: GRADE_DIST_COLORS.good },
    { name: "مقبول", value: grades.statistics.grade_distribution.pass, color: GRADE_DIST_COLORS.pass },
    { name: "راسب", value: grades.statistics.grade_distribution.fail, color: GRADE_DIST_COLORS.fail },
  ].filter(d => d.value > 0);

  const barData = Object.entries(grades.statistics.year_statistics).map(([year, stats]) => ({
    name: YEAR_TRANSLATIONS[year] || year,
    percentage: stats.percentage
  }));

  const getTierColor = (percentage: number) => {
    if (percentage >= 85) return "bg-primary text-primary-foreground";
    if (percentage >= 75) return "bg-[#10b981] text-white"; // Success green
    if (percentage >= 65) return "bg-accent text-accent-foreground";
    if (percentage >= 50) return "bg-orange-500 text-white"; // Warning orange
    return "bg-destructive text-destructive-foreground";
  };

  const renderCourseTable = (courses: any[]) => {
    if (!courses || courses.length === 0) return <div className="p-4 text-center text-slate-500">لا توجد مواد</div>;
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-right">
          <thead className="text-xs text-slate-500 bg-slate-50 border-b border-slate-100">
            <tr>
              <th className="px-4 py-3 font-semibold">المادة</th>
              <th className="px-4 py-3 font-semibold text-center">الدرجة</th>
              <th className="px-4 py-3 font-semibold text-center">التقدير</th>
              <th className="px-4 py-3 font-semibold text-center">النسبة</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((course, idx) => (
              <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                <td className="px-4 py-3 font-medium text-slate-800">{course.course_name}</td>
                <td className="px-4 py-3 text-center text-slate-600" dir="ltr">{course.total_score} / {course.max_score}</td>
                <td className="px-4 py-3 text-center font-bold text-slate-700">{course.grade}</td>
                <td className="px-4 py-3 text-center">
                  <Badge className={`font-bold shadow-sm ${getTierColor(course.percentage)}`} variant="outline">
                    {course.percentage}%
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="min-h-[100dvh] bg-slate-50 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-slate-200 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
              <Award className="w-5 h-5" />
            </div>
            <h1 className="font-bold text-lg text-slate-800">نتائج الطلاب</h1>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleLogout}
            className="text-slate-600 hover:text-destructive hover:bg-destructive/10 transition-colors"
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4 rtl:ml-2 ltr:mr-2" />
            <span className="hidden sm:inline">تسجيل الخروج</span>
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-8 space-y-8">
        {/* Profile Card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
          <Card className="overflow-hidden border-none shadow-md bg-white">
            <div className="h-24 bg-gradient-to-r from-primary to-accent opacity-90"></div>
            <div className="px-6 pb-6 relative">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12">
                <div className="flex items-end gap-4">
                  <Avatar className="w-24 h-24 border-4 border-white shadow-lg bg-white">
                    {grades.img_data_url ? (
                      <AvatarImage src={grades.img_data_url} alt={grades.name} className="object-cover" />
                    ) : (
                      <AvatarFallback className="bg-slate-100 text-slate-400">
                        <User className="w-10 h-10" />
                      </AvatarFallback>
                    )}
                  </Avatar>
                  <div className="mb-1">
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
                      {grades.name} <span>❤️</span>
                    </h2>
                    <p className="text-slate-500 font-medium mt-1 font-mono text-sm" dir="ltr">رقم الطالب: {grades.student_code}</p>
                  </div>
                </div>
                <Button 
                  onClick={handleExport}
                  variant="outline" 
                  className="shrink-0 border-slate-200 text-slate-700 hover:bg-slate-50"
                  data-testid="button-export-json"
                >
                  <Download className="w-4 h-4 ml-2" />
                  تصدير JSON
                </Button>
              </div>
            </div>
          </Card>
        </motion.div>

        {/* KPIs */}
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="border-none shadow-sm bg-white">
              <CardContent className="p-4 sm:p-6 flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-3">
                  <Target className="w-6 h-6" />
                </div>
                <p className="text-sm text-slate-500 font-medium mb-1">النسبة المئوية</p>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900" dir="ltr">{grades.statistics.overall_percentage}%</p>
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm bg-white">
              <CardContent className="p-4 sm:p-6 flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-3">
                  <Trophy className="w-6 h-6" />
                </div>
                <p className="text-sm text-slate-500 font-medium mb-1">المعدل التراكمي</p>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900" dir="ltr">{grades.statistics.gpa.toFixed(2)}</p>
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm bg-white">
              <CardContent className="p-4 sm:p-6 flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-blue-500/10 text-blue-600 flex items-center justify-center mb-3">
                  <BookOpen className="w-6 h-6" />
                </div>
                <p className="text-sm text-slate-500 font-medium mb-1">إجمالي المواد</p>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900" dir="ltr">{grades.statistics.total_courses}</p>
              </CardContent>
            </Card>
            <Card className="border-none shadow-sm bg-white">
              <CardContent className="p-4 sm:p-6 flex flex-col items-center text-center">
                <div className="w-12 h-12 rounded-full bg-amber-500/10 text-amber-600 flex items-center justify-center mb-3">
                  <Clock className="w-6 h-6" />
                </div>
                <p className="text-sm text-slate-500 font-medium mb-1">السنوات المسجلة</p>
                <p className="text-2xl sm:text-3xl font-bold text-slate-900" dir="ltr">{grades.statistics.total_years}</p>
              </CardContent>
            </Card>
          </div>
        </motion.section>

        {/* Highlights */}
        {(grades.statistics.best_subject || grades.statistics.worst_subject) && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.2 }} className="grid md:grid-cols-2 gap-4">
            {grades.statistics.best_subject && (
              <Card className="border border-emerald-100 bg-emerald-50/50 shadow-sm overflow-hidden relative">
                <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500"></div>
                <CardContent className="p-5">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2 text-emerald-700 font-bold">
                      <Trophy className="w-5 h-5" />
                      <h3>أفضل مادة</h3>
                    </div>
                    <Badge className="bg-emerald-500 text-white hover:bg-emerald-600 font-bold" dir="ltr">
                      {grades.statistics.best_subject.percentage}%
                    </Badge>
                  </div>
                  <h4 className="text-lg font-semibold text-slate-900 mt-2">{grades.statistics.best_subject.name}</h4>
                  <p className="text-emerald-700 font-medium mt-1">التقدير: {grades.statistics.best_subject.grade}</p>
                </CardContent>
              </Card>
            )}
            {grades.statistics.worst_subject && (
              <Card className="border border-rose-100 bg-rose-50/50 shadow-sm overflow-hidden relative">
                <div className="absolute top-0 left-0 w-2 h-full bg-rose-500"></div>
                <CardContent className="p-5">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2 text-rose-700 font-bold">
                      <AlertTriangle className="w-5 h-5" />
                      <h3>أقل مادة</h3>
                    </div>
                    <Badge className="bg-rose-500 text-white hover:bg-rose-600 font-bold" dir="ltr">
                      {grades.statistics.worst_subject.percentage}%
                    </Badge>
                  </div>
                  <h4 className="text-lg font-semibold text-slate-900 mt-2">{grades.statistics.worst_subject.name}</h4>
                  <p className="text-rose-700 font-medium mt-1">التقدير: {grades.statistics.worst_subject.grade}</p>
                </CardContent>
              </Card>
            )}
          </motion.div>
        )}

        {/* Charts */}
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.3 }} className="grid md:grid-cols-2 gap-6">
          <Card className="border-none shadow-sm bg-white">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-slate-800">توزيع التقديرات</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip formatter={(value: number) => [value, "المواد"]} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-4 mt-4">
                {pieData.map((entry, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm font-medium text-slate-600">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }}></div>
                    {entry.name} ({entry.value})
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-white">
            <CardHeader>
              <CardTitle className="text-lg font-bold text-slate-800">تطور النسبة المئوية</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} domain={[0, 100]} />
                    <RechartsTooltip 
                      cursor={{ fill: '#f8fafc' }}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Bar dataKey="percentage" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={50} name="النسبة" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </motion.section>

        {/* Years Accordion */}
        <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.4 }}>
          <h3 className="text-xl font-bold text-slate-800 mb-4 px-1">السنوات الدراسية</h3>
          <div className="space-y-4">
            {Object.entries(grades.grades_by_year)
              .filter(([_, data]) => data.first_semester.length > 0 || data.second_semester.length > 0)
              .map(([yearKey, yearData], idx) => {
                const yearName = YEAR_TRANSLATIONS[yearKey] || yearKey;
                const totalPercent = grades.percentages_by_year[yearKey]?.total || "0";
                
                return (
                  <Accordion type="single" collapsible key={yearKey} className="bg-white rounded-xl shadow-sm border-none overflow-hidden">
                    <AccordionItem value={yearKey} className="border-none">
                      <AccordionTrigger className="px-6 py-4 hover:no-underline hover:bg-slate-50 transition-colors" data-testid={`accordion-year-${yearKey}`}>
                        <div className="flex flex-1 items-center justify-between ml-4">
                          <span className="font-bold text-lg text-slate-800">{yearName}</span>
                          <Badge variant="secondary" className="font-bold text-sm bg-primary/10 text-primary">
                            {totalPercent}%
                          </Badge>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="px-6 pb-6 pt-2 bg-slate-50/50">
                        <div className="space-y-6">
                          {yearData.first_semester.length > 0 && (
                            <div className="bg-white rounded-xl border border-slate-100 overflow-hidden shadow-sm">
                              <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                                <h4 className="font-bold text-slate-800">الفصل الدراسي الأول</h4>
                                <Badge variant="outline" className="font-bold text-slate-600 bg-white">
                                  {grades.percentages_by_year[yearKey]?.first_semester || "0"}%
                                </Badge>
                              </div>
                              {renderCourseTable(yearData.first_semester)}
                            </div>
                          )}
                          
                          {yearData.second_semester.length > 0 && (
                            <div className="bg-white rounded-xl border border-slate-100 overflow-hidden shadow-sm">
                              <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                                <h4 className="font-bold text-slate-800">الفصل الدراسي الثاني</h4>
                                <Badge variant="outline" className="font-bold text-slate-600 bg-white">
                                  {grades.percentages_by_year[yearKey]?.second_semester || "0"}%
                                </Badge>
                              </div>
                              {renderCourseTable(yearData.second_semester)}
                            </div>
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
        <DialogContent className="sm:max-w-md text-center p-8 border-none shadow-2xl bg-gradient-to-b from-white to-amber-50">
          <DialogHeader>
            <div className="mx-auto w-20 h-20 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mb-4">
              <PartyPopper className="w-10 h-10" />
            </div>
            <DialogTitle className="text-2xl font-bold text-slate-900 mb-2">تهانينا!</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-lg font-medium text-slate-700 leading-relaxed">
              {grades.congrats_message}
            </p>
          </div>
          <Button onClick={() => setShowCongrats(false)} className="w-full h-12 text-lg font-bold rounded-xl bg-amber-500 hover:bg-amber-600 text-white border-none mt-2">
            شكراً لك
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
