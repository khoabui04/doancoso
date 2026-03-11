import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

type RevenuePoint = {
  date: string;
  label: string;
  revenue: number;
};

type RevenueReport = {
  period: "week" | "month" | "year";
  totalRevenue: number;
  orderCount: number;
  points: RevenuePoint[];
};

function formatVnd(value: number) {
  return `${value.toLocaleString("vi-VN")} VND`;
}

export default function RevenuePage() {
  const [period, setPeriod] = useState<"week" | "month" | "year">("month");

  const { data, isLoading } = useQuery<RevenueReport>({
    queryKey: ["/api/reports/revenue-period", { period }],
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-bold">Báo cáo doanh thu</h1>
          <p className="mt-1 text-muted-foreground">Theo dõi doanh thu theo tuần, tháng, năm.</p>
        </div>
        <Select value={period} onValueChange={(value: "week" | "month" | "year") => setPeriod(value)}>
          <SelectTrigger className="w-[220px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="week">Theo tuần (7 ngày)</SelectItem>
            <SelectItem value="month">Theo tháng (30 ngày)</SelectItem>
            <SelectItem value="year">Theo năm (12 tháng)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <p className="text-muted-foreground">Đang tải dữ liệu doanh thu...</p>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Tổng doanh thu kỳ chọn</CardTitle>
              </CardHeader>
              <CardContent className="text-3xl font-bold text-sky-700">{formatVnd(data?.totalRevenue ?? 0)}</CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Số đơn đã thanh toán</CardTitle>
              </CardHeader>
              <CardContent className="text-3xl font-bold">{data?.orderCount ?? 0}</CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Biểu đồ doanh thu</CardTitle>
              <Badge variant="outline">{period === "week" ? "Tuần" : period === "month" ? "Tháng" : "Năm"}</Badge>
            </CardHeader>
            <CardContent>
              {!data?.points?.length ? (
                <p className="py-10 text-center text-muted-foreground">Chưa có dữ liệu doanh thu.</p>
              ) : (
                <div className="h-[360px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.points}>
                      <defs>
                        <linearGradient id="revenuePeriodGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0284c7" stopOpacity={0.45} />
                          <stop offset="100%" stopColor="#0284c7" stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" stroke="rgba(2,132,199,0.15)" />
                      <XAxis dataKey="label" />
                      <YAxis tickFormatter={(value) => `${Math.round(value / 1000)}k`} />
                      <Tooltip formatter={(value: number) => formatVnd(Number(value))} labelFormatter={(label) => `Mốc: ${label}`} />
                      <Area type="monotone" dataKey="revenue" stroke="#0284c7" strokeWidth={3} fill="url(#revenuePeriodGradient)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
