import type { Express } from "express";
import { createServer, type Server } from "http";
import nodemailer from "nodemailer";
import { storage } from "./storage";
import { generateTempToken, verifyPassword } from "./auth-utils";
import { processRemindersOnce } from "./reminders";
import {
  insertAppointmentSchema,
  insertCameraStreamSchema,
  insertCustomerSchema,
  insertDoctorSchema,
  insertDoctorShiftSchema,
  insertInventorySchema,
  insertInvoiceItemSchema,
  insertInvoiceSchema,
  insertMedicalRecordSchema,
  insertPaymentSchema,
  insertPetSchema,
  insertStockBatchSchema,
} from "@shared/schema";

function parseDateQuery(date?: string): Date | undefined {
  if (!date) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return new Date(`${date}T00:00:00`);
  }
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth
  app.post("/api/auth/login", async (req, res) => {
    try {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const password = String(req.body?.password || "");
      if (!email || !password) {
        return res.status(400).json({ error: "Email và mật khẩu là bắt buộc" });
      }

      const user = await storage.getUserByEmail(email);
      if (!user || !verifyPassword(password, user.passwordHash) || !user.isActive) {
        return res.status(401).json({ error: "Thông tin đăng nhập không hợp lệ" });
      }

      req.session.userId = user.id;
      req.session.userRole = user.role;
      req.session.userName = user.name;

      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl || null,
      });
    } catch {
      res.status(500).json({ error: "Không thể đăng nhập" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => {
      res.status(204).send();
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    try {
      if (!req.session.userId) return res.status(401).json({ error: "Chưa đăng nhập" });
      const user = await storage.getUserById(req.session.userId);
      if (!user) return res.status(401).json({ error: "Phiên đăng nhập không hợp lệ" });

      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatarUrl: user.avatarUrl || null,
      });
    } catch {
      res.status(500).json({ error: "Không thể lấy thông tin người dùng" });
    }
  });

  app.post("/api/auth/forgot-password", async (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    if (!email) return res.status(400).json({ error: "Email là bắt buộc" });

    try {
      const user = await storage.getUserByEmail(email);
      if (user) {
        const host = process.env.SMTP_HOST;
        const smtpUser = process.env.SMTP_USER;
        const pass = process.env.SMTP_PASS;
        const from = process.env.REMINDER_EMAIL_FROM || smtpUser;

        if (host && smtpUser && pass && from) {
          const transporter = nodemailer.createTransport({
            host,
            port: parseInt(process.env.SMTP_PORT || "587", 10),
            secure: process.env.SMTP_SECURE === "true",
            auth: { user: smtpUser, pass },
          });

          const token = generateTempToken(24);
          await transporter.sendMail({
            from,
            to: email,
            subject: "Khôi phục mật khẩu - Pet Clinic Pro",
            text: `Yêu cầu đặt lại mật khẩu đã được ghi nhận.\nMã xác minh tạm thời: ${token}\nVui lòng liên hệ quản trị viên để đặt lại mật khẩu.`,
          });
        }
      }

      res.json({
        ok: true,
        message: "Nếu email tồn tại trong hệ thống, hướng dẫn khôi phục đã được gửi.",
      });
    } catch {
      res.status(500).json({ error: "Không thể xử lý yêu cầu quên mật khẩu" });
    }
  });

  // Customers
  app.get("/api/customers", async (req, res) => {
    try {
      const { limit, offset, search, active } = req.query;
      const customers = await storage.getCustomers(
        limit ? parseInt(limit as string, 10) : undefined,
        offset ? parseInt(offset as string, 10) : undefined,
        search as string | undefined,
        typeof active === "string" ? active === "true" : undefined,
      );
      res.json(customers);
    } catch (error) {
      res.status(500).json({ error: "Không thể tải danh sách khách hàng" });
    }
  });

  app.get("/api/customers/:id", async (req, res) => {
    try {
      const customer = await storage.getCustomerById(req.params.id);
      if (!customer) return res.status(404).json({ error: "Không tìm thấy khách hàng" });
      res.json(customer);
    } catch {
      res.status(500).json({ error: "Không thể tải thông tin khách hàng" });
    }
  });

  app.post("/api/customers", async (req, res) => {
    try {
      const payload = insertCustomerSchema.parse(req.body);
      const customer = await storage.createCustomer(payload);
      res.status(201).json(customer);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Dữ liệu khách hàng không hợp lệ" });
    }
  });

  app.patch("/api/customers/:id", async (req, res) => {
    try {
      const customer = await storage.updateCustomer(req.params.id, req.body);
      if (!customer) return res.status(404).json({ error: "Không tìm thấy khách hàng" });
      res.json(customer);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Không thể cập nhật khách hàng" });
    }
  });

  app.post("/api/customers/:id/approve", async (req, res) => {
    try {
      const updated = await storage.updateCustomer(req.params.id, { isActive: true } as any);
      if (!updated) return res.status(404).json({ error: "Không tìm thấy khách hàng" });
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Không thể duyệt khách hàng" });
    }
  });

  app.post("/api/customers/:id/deactivate", async (req, res) => {
    try {
      const updated = await storage.updateCustomer(req.params.id, { isActive: false } as any);
      if (!updated) return res.status(404).json({ error: "Không tìm thấy khách hàng" });
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Không thể tạm khóa khách hàng" });
    }
  });

  // Pets
  app.get("/api/pets", async (req, res) => {
    try {
      const { customerId, customerName } = req.query;
      const pets = await storage.getPets(
        customerId as string | undefined,
        customerName as string | undefined,
      );
      res.json(pets);
    } catch {
      res.status(500).json({ error: "Không thể tải danh sách thú cưng" });
    }
  });

  app.get("/api/pets/:id", async (req, res) => {
    try {
      const pet = await storage.getPetById(req.params.id);
      if (!pet) return res.status(404).json({ error: "Không tìm thấy thú cưng" });
      res.json(pet);
    } catch {
      res.status(500).json({ error: "Không thể tải thông tin thú cưng" });
    }
  });

  app.post("/api/pets", async (req, res) => {
    try {
      const payload = insertPetSchema.parse(req.body);
      const pet = await storage.createPet(payload);
      res.status(201).json(pet);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Dữ liệu thú cưng không hợp lệ" });
    }
  });

  app.patch("/api/pets/:id", async (req, res) => {
    try {
      const pet = await storage.updatePet(req.params.id, req.body);
      if (!pet) return res.status(404).json({ error: "Không tìm thấy thú cưng" });
      res.json(pet);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Không thể cập nhật thú cưng" });
    }
  });

  // Appointments
  app.get("/api/appointments", async (req, res) => {
    try {
      const { date, status, search } = req.query;
      const filterDate = parseDateQuery(date as string | undefined);
      const appointments = await storage.getAppointments(
        filterDate,
        status as string | undefined,
        search as string | undefined,
      );
      res.json(appointments);
    } catch {
      res.status(500).json({ error: "Không thể tải danh sách lịch hẹn" });
    }
  });

  app.get("/api/appointments/:id", async (req, res) => {
    try {
      const appointment = await storage.getAppointmentById(req.params.id);
      if (!appointment) return res.status(404).json({ error: "Không tìm thấy lịch hẹn" });
      res.json(appointment);
    } catch {
      res.status(500).json({ error: "Không thể tải thông tin lịch hẹn" });
    }
  });

  app.post("/api/appointments", async (req, res) => {
    try {
      const payload = insertAppointmentSchema.parse(req.body);
      const appointment = await storage.createAppointment(payload);
      try {
        await processRemindersOnce(storage);
      } catch (reminderError) {
        console.error("[reminder] immediate trigger failed:", reminderError);
      }
      res.status(201).json(appointment);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Dữ liệu lịch hẹn không hợp lệ" });
    }
  });

  app.patch("/api/appointments/:id", async (req, res) => {
    try {
      const appointment = await storage.updateAppointment(req.params.id, req.body);
      if (!appointment) return res.status(404).json({ error: "Không tìm thấy lịch hẹn" });
      res.json(appointment);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Không thể cập nhật lịch hẹn" });
    }
  });

  app.delete("/api/appointments/:id", async (req, res) => {
    try {
      await storage.deleteAppointment(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Không thể hủy lịch hẹn" });
    }
  });

  // Medical records
  app.get("/api/medical-records", async (req, res) => {
    try {
      const { petId } = req.query;
      const records = await storage.getMedicalRecords(petId as string | undefined);
      res.json(records);
    } catch {
      res.status(500).json({ error: "Không thể tải hồ sơ khám" });
    }
  });

  app.get("/api/medical-records/:id", async (req, res) => {
    try {
      const record = await storage.getMedicalRecordById(req.params.id);
      if (!record) return res.status(404).json({ error: "Không tìm thấy hồ sơ khám" });
      res.json(record);
    } catch {
      res.status(500).json({ error: "Không thể tải chi tiết hồ sơ khám" });
    }
  });

  app.post("/api/medical-records", async (req, res) => {
    try {
      const payload = insertMedicalRecordSchema.parse(req.body);
      const record = await storage.createMedicalRecord(payload);
      res.status(201).json(record);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Dữ liệu hồ sơ khám không hợp lệ" });
    }
  });

  // Inventory
  app.get("/api/inventory", async (req, res) => {
    try {
      const { search } = req.query;
      const inventory = await storage.getInventory(search as string | undefined);
      res.json(inventory);
    } catch {
      res.status(500).json({ error: "Không thể tải dữ liệu kho" });
    }
  });

  app.get("/api/inventory/low-stock", async (_req, res) => {
    try {
      const items = await storage.getLowStockItems();
      res.json(items);
    } catch {
      res.status(500).json({ error: "Không thể tải danh sách sắp hết" });
    }
  });

  app.get("/api/inventory/:id", async (req, res) => {
    try {
      const item = await storage.getInventoryById(req.params.id);
      if (!item) return res.status(404).json({ error: "Không tìm thấy vật tư trong kho" });
      res.json(item);
    } catch {
      res.status(500).json({ error: "Không thể tải chi tiết vật tư" });
    }
  });

  app.post("/api/inventory", async (req, res) => {
    try {
      const payload = insertInventorySchema.parse(req.body);
      const item = await storage.createInventoryItem(payload);
      res.status(201).json(item);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Dữ liệu vật tư không hợp lệ" });
    }
  });

  app.patch("/api/inventory/:id", async (req, res) => {
    try {
      const item = await storage.updateInventoryItem(req.params.id, req.body);
      if (!item) return res.status(404).json({ error: "Không tìm thấy vật tư trong kho" });
      res.json(item);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Không thể cập nhật vật tư" });
    }
  });

  app.delete("/api/inventory/:id", async (req, res) => {
    try {
      await storage.deleteInventoryItem(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Không thể xóa vật tư" });
    }
  });

  app.post("/api/inventory/:id/adjust-stock", async (req, res) => {
    try {
      const quantity = Number(req.body?.quantity);
      if (Number.isNaN(quantity)) return res.status(400).json({ error: "Số lượng phải là số" });
      await storage.updateInventoryStock(req.params.id, quantity);
      const updated = await storage.getInventoryById(req.params.id);
      res.json(updated);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Không thể điều chỉnh tồn kho" });
    }
  });

  // Stock batches
  app.get("/api/stock-batches", async (req, res) => {
    try {
      const { inventoryId } = req.query;
      if (!inventoryId) return res.status(400).json({ error: "Thiếu mã vật tư (inventoryId)" });
      const batches = await storage.getStockBatches(inventoryId as string);
      res.json(batches);
    } catch {
      res.status(500).json({ error: "Không thể tải lô nhập kho" });
    }
  });

  app.get("/api/stock-batches/expiring", async (req, res) => {
    try {
      const days = parseInt((req.query.days as string) || "60", 10);
      const batches = await storage.getExpiringBatches(days);
      res.json(batches);
    } catch {
      res.status(500).json({ error: "Không thể tải danh sách sắp hết hạn" });
    }
  });

  app.post("/api/stock-batches", async (req, res) => {
    try {
      const payload = insertStockBatchSchema.parse(req.body);
      const batch = await storage.createStockBatch(payload);
      res.status(201).json(batch);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Dữ liệu lô nhập không hợp lệ" });
    }
  });

  // Invoices
  app.get("/api/invoices", async (req, res) => {
    try {
      const invoices = await storage.getInvoices(req.query.customerId as string | undefined);
      res.json(invoices);
    } catch {
      res.status(500).json({ error: "Không thể tải danh sách hóa đơn" });
    }
  });

  app.get("/api/invoices/:id", async (req, res) => {
    try {
      const invoice = await storage.getInvoiceById(req.params.id);
      if (!invoice) return res.status(404).json({ error: "Không tìm thấy hóa đơn" });
      res.json(invoice);
    } catch {
      res.status(500).json({ error: "Không thể tải thông tin hóa đơn" });
    }
  });

  app.post("/api/invoices", async (req, res) => {
    try {
      const payload = insertInvoiceSchema.parse(req.body);
      const invoice = await storage.createInvoice(payload);
      res.status(201).json(invoice);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Dữ liệu hóa đơn không hợp lệ" });
    }
  });

  app.patch("/api/invoices/:id/status", async (req, res) => {
    try {
      const status = req.body?.status;
      if (!status) return res.status(400).json({ error: "Thiếu trạng thái (status)" });
      await storage.updateInvoiceStatus(req.params.id, status);
      const invoice = await storage.getInvoiceById(req.params.id);
      res.json(invoice);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Không thể cập nhật trạng thái hóa đơn" });
    }
  });

  // Invoice items
  app.get("/api/invoices/:invoiceId/items", async (req, res) => {
    try {
      const items = await storage.getInvoiceItems(req.params.invoiceId);
      res.json(items);
    } catch {
      res.status(500).json({ error: "Không thể tải chi tiết hóa đơn" });
    }
  });

  app.post("/api/invoice-items", async (req, res) => {
    try {
      const payload = insertInvoiceItemSchema.parse(req.body);
      const item = await storage.createInvoiceItem(payload);
      res.status(201).json(item);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Dữ liệu dòng hóa đơn không hợp lệ" });
    }
  });

  // Payments
  app.get("/api/invoices/:invoiceId/payments", async (req, res) => {
    try {
      const payments = await storage.getPayments(req.params.invoiceId);
      res.json(payments);
    } catch {
      res.status(500).json({ error: "Không thể tải thanh toán" });
    }
  });

  app.post("/api/payments", async (req, res) => {
    try {
      const payload = insertPaymentSchema.parse(req.body);
      const payment = await storage.createPayment(payload);

      const invoice = await storage.getInvoiceById(payload.invoiceId);
      if (invoice && parseFloat(payment.amount) >= parseFloat(invoice.totalAmount)) {
        await storage.updateInvoiceStatus(invoice.id, "paid");
      }

      res.status(201).json(payment);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Dữ liệu thanh toán không hợp lệ" });
    }
  });

  // Camera streams
  app.get("/api/camera-streams", async (req, res) => {
    try {
      const streams = await storage.getCameraStreams(req.query.petId as string | undefined);
      res.json(streams);
    } catch {
      res.status(500).json({ error: "Không thể tải luồng camera" });
    }
  });

  app.post("/api/camera-streams", async (req, res) => {
    try {
      const payload = insertCameraStreamSchema.parse(req.body);
      const stream = await storage.createCameraStream(payload);
      res.status(201).json(stream);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Dữ liệu camera không hợp lệ" });
    }
  });

  app.patch("/api/camera-streams/:id", async (req, res) => {
    try {
      const stream = await storage.updateCameraStream(req.params.id, req.body);
      if (!stream) return res.status(404).json({ error: "Không tìm thấy luồng camera" });
      res.json(stream);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Không thể cập nhật luồng camera" });
    }
  });

  // Doctor shifts
  app.get("/api/doctor-shifts", async (req, res) => {
    try {
      const { veterinarianId, date } = req.query;
      const shifts = await storage.getDoctorShifts(
        veterinarianId as string | undefined,
        parseDateQuery(date as string | undefined),
      );
      res.json(shifts);
    } catch {
      res.status(500).json({ error: "Không thể tải ca trực bác sĩ" });
    }
  });

  app.post("/api/doctor-shifts", async (req, res) => {
    try {
      const payload = insertDoctorShiftSchema.parse(req.body);
      const shift = await storage.createDoctorShift(payload);
      res.status(201).json(shift);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Dữ liệu ca trực không hợp lệ" });
    }
  });

  app.patch("/api/doctor-shifts/:id", async (req, res) => {
    try {
      const shift = await storage.updateDoctorShift(req.params.id, req.body);
      if (!shift) return res.status(404).json({ error: "Không tìm thấy ca trực" });
      res.json(shift);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Không thể cập nhật ca trực" });
    }
  });

  app.delete("/api/doctor-shifts/:id", async (req, res) => {
    try {
      await storage.deleteDoctorShift(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Không thể xóa ca trực" });
    }
  });

  // Users
  app.get("/api/users", async (req, res) => {
    try {
      const users = await storage.getUsers(req.query.role as string | undefined);
      res.json(
        users.map((user) => ({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          avatarUrl: user.avatarUrl,
          isActive: user.isActive,
          createdAt: user.createdAt,
        })),
      );
    } catch {
      res.status(500).json({ error: "Không thể tải danh sách người dùng" });
    }
  });

  // Doctors
  app.get("/api/doctors", async (req, res) => {
    try {
      const { search, active } = req.query;
      const doctors = await storage.getDoctors(
        search as string | undefined,
        typeof active === "string" ? active === "true" : undefined,
      );
      res.json(doctors);
    } catch {
      res.status(500).json({ error: "Không thể tải danh sách bác sĩ" });
    }
  });

  app.get("/api/doctors/:id", async (req, res) => {
    try {
      const doctor = await storage.getDoctorById(req.params.id);
      if (!doctor) return res.status(404).json({ error: "Không tìm thấy bác sĩ" });
      res.json(doctor);
    } catch {
      res.status(500).json({ error: "Không thể tải thông tin bác sĩ" });
    }
  });

  app.post("/api/doctors", async (req, res) => {
    try {
      const payload = insertDoctorSchema.parse(req.body);
      const doctor = await storage.createDoctor(payload);
      res.status(201).json(doctor);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Dữ liệu bác sĩ không hợp lệ" });
    }
  });

  app.patch("/api/doctors/:id", async (req, res) => {
    try {
      const payload = insertDoctorSchema.partial().parse(req.body);
      const doctor = await storage.updateDoctor(req.params.id, payload);
      if (!doctor) return res.status(404).json({ error: "Không tìm thấy bác sĩ" });
      res.json(doctor);
    } catch (error: any) {
      res.status(400).json({ error: error?.message || "Không thể cập nhật bác sĩ" });
    }
  });

  // CSV export
  app.get("/api/export/customers", async (_req, res) => {
    try {
      const customers = await storage.getCustomers(10000, 0);
      const headers = ["CustomerID", "Name", "Email", "Phone", "Address", "Active", "CreatedAt"];
      const rows = [headers.join(",")].concat(
        customers.map((c) =>
          [
            c.id,
            JSON.stringify(c.name),
            c.email,
            c.phone,
            JSON.stringify(c.address || ""),
            c.isActive ? "true" : "false",
            c.createdAt,
          ].join(","),
        ),
      );
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="customers.csv"');
      res.send(rows.join("\n"));
    } catch {
      res.status(500).json({ error: "Không thể xuất dữ liệu khách hàng" });
    }
  });

  app.get("/api/export/pets", async (_req, res) => {
    try {
      const pets = await storage.getPets();
      const headers = ["PetID", "CustomerID", "CustomerName", "Name", "Species", "Breed", "Age", "Gender", "Microchip", "Active", "CreatedAt"];
      const rows = [headers.join(",")].concat(
        pets.map((p: any) =>
          [
            p.id,
            p.customerId,
            JSON.stringify(p.customerName || ""),
            JSON.stringify(p.name),
            JSON.stringify(p.species),
            JSON.stringify(p.breed || ""),
            p.age ?? "",
            JSON.stringify(p.gender || ""),
            JSON.stringify(p.microchip || ""),
            p.isActive ? "true" : "false",
            p.createdAt,
          ].join(","),
        ),
      );
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="pets.csv"');
      res.send(rows.join("\n"));
    } catch {
      res.status(500).json({ error: "Không thể xuất dữ liệu thú cưng" });
    }
  });

  // Reports & dashboard
  app.get("/api/reports/overview", async (_req, res) => {
    try {
      const overview = await storage.getRevenueOverview();
      res.json(overview);
    } catch {
      res.status(500).json({ error: "Không thể tải báo cáo tổng quan" });
    }
  });

  app.get("/api/reports/revenue-daily", async (req, res) => {
    try {
      const days = Number.parseInt((req.query.days as string) || "15", 10);
      const points = await storage.getRevenueDaily(days);
      res.json(points);
    } catch {
      res.status(500).json({ error: "Không thể tải báo cáo doanh thu theo ngày" });
    }
  });

  app.get("/api/reports/revenue-period", async (req, res) => {
    try {
      const periodRaw = String(req.query.period || "month");
      const period = periodRaw === "week" || periodRaw === "month" || periodRaw === "year" ? periodRaw : "month";
      const report = await storage.getRevenueReport(period);
      res.json(report);
    } catch {
      res.status(500).json({ error: "Không thể tải báo cáo doanh thu theo kỳ" });
    }
  });

  app.get("/api/dashboard/stats", async (_req, res) => {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const [appointments, lowStock, overview] = await Promise.all([
        storage.getAppointments(today),
        storage.getLowStockItems(),
        storage.getRevenueOverview(),
      ]);

      res.json({
        todayAppointments: appointments.length,
        lowStockCount: lowStock.length,
        monthlyRevenue: overview.revenue,
        orderCount: overview.orderCount,
        medicineCount: overview.medicineCount,
        remainingStock: overview.remainingStock,
      });
    } catch {
      res.status(500).json({ error: "Không thể tải số liệu tổng quan" });
    }
  });

  return createServer(app);
}
