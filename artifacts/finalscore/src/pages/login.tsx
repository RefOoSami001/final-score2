import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useFetchGrades } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { useGrades } from "@/lib/store";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff, Loader2, GraduationCap } from "lucide-react";
import { motion } from "framer-motion";

const loginSchema = z.object({
  username: z.string().min(1, "الرقم القومي مطلوب").max(14, "الرقم القومي يجب أن يكون 14 رقماً").regex(/^[0-9]+$/, "يجب إدخال أرقام إنجليزية فقط"),
  password: z.string().min(1, "كلمة المرور مطلوبة"),
});

export default function Login() {
  const [, setLocation] = useLocation();
  const { setGrades } = useGrades();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const fetchGrades = useFetchGrades();

  const onSubmit = (values: z.infer<typeof loginSchema>) => {
    fetchGrades.mutate(
      { data: values },
      {
        onSuccess: (data) => {
          setGrades(data);
          setLocation("/grades");
        },
        onError: (error: any) => {
          toast({
            variant: "destructive",
            title: "خطأ في تسجيل الدخول",
            description: error?.error || "حدث خطأ غير متوقع. حاول مرة أخرى.",
          });
        },
      }
    );
  };

  return (
    <div className="min-h-[100dvh] w-full flex items-center justify-center bg-gradient-to-br from-indigo-50 to-amber-50/30 p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }} 
        animate={{ opacity: 1, y: 0 }} 
        transition={{ duration: 0.5 }}
        className="w-full max-w-md"
      >
        <div className="bg-white/80 backdrop-blur-xl border border-white/20 shadow-2xl rounded-3xl p-8 sm:p-10">
          <div className="flex flex-col items-center mb-8 text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center mb-4 text-primary">
              <GraduationCap className="w-8 h-8" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">بوابة نتائج طلاب المنيا</h1>
            <p className="text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full inline-block font-medium">غير تابع لجهة رسمية</p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-700 font-semibold">الرقم القومي</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="أدخل الرقم القومي (14 رقم)"
                        className="h-12 bg-white/50 border-slate-200 text-lg transition-all focus:bg-white"
                        maxLength={14}
                        data-testid="input-username"
                        dir="ltr"
                        {...field}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (/[٠-٩]/.test(val)) {
                            toast({
                              title: "تنبيه",
                              description: "يرجى كتابة الأرقام باللغة الإنجليزية",
                            });
                          }
                          field.onChange(val.replace(/[^0-9]/g, ""));
                        }}
                      />
                    </FormControl>
                    <FormMessage className="text-destructive font-medium" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-slate-700 font-semibold">كلمة المرور</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showPassword ? "text" : "password"}
                          placeholder="أدخل كلمة مرور البوابة"
                          className="h-12 bg-white/50 border-slate-200 pr-12 text-lg transition-all focus:bg-white"
                          data-testid="input-password"
                          dir="ltr"
                          {...field}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-0 top-0 h-12 w-12 flex items-center justify-center text-slate-400 hover:text-slate-600 select-none transition-colors"
                          data-testid="button-toggle-password"
                        >
                          {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage className="text-destructive font-medium" />
                  </FormItem>
                )}
              />

              <Button
                type="submit"
                className="w-full h-12 text-lg font-bold rounded-xl shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all"
                disabled={fetchGrades.isPending}
                data-testid="button-submit-login"
              >
                {fetchGrades.isPending ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  "تسجيل الدخول"
                )}
              </Button>
            </form>
          </Form>

          <div className="mt-8 flex flex-col items-center space-y-4">
            <a
              href="https://www.instagram.com/rival_eg"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-gradient-to-r from-pink-500 via-red-500 to-yellow-500 text-white px-4 py-2 rounded-full text-sm font-medium hover:opacity-90 transition-opacity shadow-sm"
              data-testid="link-instagram"
            >
              تابعنا على Instagram @rival_eg
            </a>
            <a
              href="https://t.me/RefOoSami"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-slate-400 hover:text-slate-600 transition-colors font-medium"
              data-testid="link-telegram"
            >
              Made with ❤️ by RefOo Sami
            </a>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
