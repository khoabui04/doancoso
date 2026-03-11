import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function LoginPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [mode, setMode] = useState<"login" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const loginMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/auth/login", { email, password });
      return res.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({ title: "Đăng nhập thành công" });
    },
    onError: (error: any) => {
      toast({
        title: "Đăng nhập thất bại",
        description: error?.message || "Vui lòng kiểm tra lại email hoặc mật khẩu.",
        variant: "destructive",
      });
    },
  });

  const forgotMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/auth/forgot-password", { email });
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Đã gửi yêu cầu khôi phục",
        description: "Nếu email tồn tại trong hệ thống, hướng dẫn sẽ được gửi đến hộp thư của bạn.",
      });
      setMode("login");
    },
    onError: (error: any) => {
      toast({
        title: "Không thể gửi yêu cầu",
        description: error?.message || "Vui lòng thử lại sau.",
        variant: "destructive",
      });
    },
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-sky-100 via-cyan-50 to-blue-100 p-4">
      <Card className="w-full max-w-md border-sky-200/80 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-2xl font-bold">
            <ShieldCheck className="h-6 w-6 text-sky-600" />
            Pet Clinic Pro
          </CardTitle>
          <CardDescription>
            {mode === "login" ? "Đăng nhập hệ thống quản lý phòng khám" : "Nhập email để nhận hướng dẫn quên mật khẩu"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="email" className="pl-9" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </div>
          </div>

          {mode === "login" && (
            <div className="space-y-2">
              <Label htmlFor="password">Mật khẩu</Label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="password" type="password" className="pl-9" value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            </div>
          )}

          {mode === "login" ? (
            <>
              <Button
                className="w-full"
                onClick={() => loginMutation.mutate()}
                disabled={loginMutation.isPending || !email.trim() || !password.trim()}
              >
                {loginMutation.isPending ? "Đang đăng nhập..." : "Đăng nhập"}
              </Button>
              <Button type="button" variant="ghost" className="w-full" onClick={() => setMode("forgot")}>
                Quên mật khẩu?
              </Button>
            </>
          ) : (
            <>
              <Button className="w-full" onClick={() => forgotMutation.mutate()} disabled={forgotMutation.isPending || !email.trim()}>
                {forgotMutation.isPending ? "Đang gửi..." : "Gửi yêu cầu"}
              </Button>
              <Button type="button" variant="ghost" className="w-full" onClick={() => setMode("login")}>
                Quay lại đăng nhập
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
