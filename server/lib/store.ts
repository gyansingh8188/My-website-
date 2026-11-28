import fs from 'node:fs/promises';
import path from 'node:path';
import type { StorefrontSettings } from './adminControls';
import type { SiteContentConfig } from './siteContent';

export type OrderStatus = 'created' | 'pending_verification' | 'paid' | 'failed';
export type PaymentMethod = 'razorpay_checkout' | 'razorpay_upi_qr' | 'direct_upi_qr';

export interface OrderRecord {
  orderId: string;
  paymentMethod?: PaymentMethod;
  razorpayOrderId?: string;
  razorpayQrId?: string;
  razorpayPaymentId?: string;
  upiUtr?: string;
  upiVpa?: string;
  upiSubmittedAt?: string;
  verifiedBy?: 'razorpay' | 'webhook' | 'admin';
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  amountPaise: number;
  currency: 'INR';
  status: OrderStatus;
  emailSent: boolean;
  emailLastError?: string;
  createdAt: string;
  paidAt?: string;
  failureReason?: string;
}

export interface DownloadTokenRecord {
  tokenId: string;
  orderId: string;
  expiresAt: string;
  maxDownloads: number;
  downloadCount: number;
  createdAt: string;
  lastDownloadedAt?: string;
}

export interface SupportTicketRecord {
  ticketId: string;
  name: string;
  email: string;
  orderId?: string;
  message: string;
  status?: 'open' | 'resolved';
  createdAt: string;
  resolvedAt?: string;
}

export interface SampleLeadRecord {
  id: string;
  email: string;
  source: 'preview_modal';
  createdAt: string;
}

export interface MerchantUpiSettings {
  upiId?: string;
  payeeName: string;
  customQrDataUrl?: string;
  updatedAt: string;
}

interface PersistedDatabase {
  orders: Record<string, OrderRecord>;
  razorpayOrderIndex: Record<string, string>;
  razorpayQrIndex: Record<string, string>;
  utrIndex: Record<string, string>;
  downloadTokens: Record<string, DownloadTokenRecord>;
  supportTickets: SupportTicketRecord[];
  sampleLeads: SampleLeadRecord[];
  adminUserId?: string;
  adminPasswordHash?: string;
  adminRouteSlug?: string;
  merchantUpiSettings?: MerchantUpiSettings;
  storefrontSettings?: StorefrontSettings;
  siteContent?: SiteContentConfig;
}

const EMPTY_DB: PersistedDatabase = {
  orders: {},
  razorpayOrderIndex: {},
  razorpayQrIndex: {},
  utrIndex: {},
  downloadTokens: {},
  supportTickets: [],
  sampleLeads: [],
};

export class OrderStore {
  private readonly filePath: string;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(storePath?: string) {
    const relative = storePath || process.env.ORDER_STORE_PATH || 'data/orders.json';
    this.filePath = path.resolve(process.cwd(), relative);
  }

  private async readDb(): Promise<PersistedDatabase> {
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedDatabase>;
      return {
        orders: parsed.orders || {},
        razorpayOrderIndex: parsed.razorpayOrderIndex || {},
        razorpayQrIndex: parsed.razorpayQrIndex || {},
        utrIndex: parsed.utrIndex || {},
        downloadTokens: parsed.downloadTokens || {},
        supportTickets: Array.isArray(parsed.supportTickets) ? parsed.supportTickets : [],
        sampleLeads: Array.isArray(parsed.sampleLeads) ? parsed.sampleLeads : [],
        adminUserId: typeof parsed.adminUserId === 'string' ? parsed.adminUserId : undefined,
        adminPasswordHash: typeof parsed.adminPasswordHash === 'string' ? parsed.adminPasswordHash : undefined,
        adminRouteSlug: typeof parsed.adminRouteSlug === 'string' ? parsed.adminRouteSlug : undefined,
        merchantUpiSettings:
          parsed.merchantUpiSettings && typeof parsed.merchantUpiSettings === 'object'
            ? parsed.merchantUpiSettings
            : undefined,
        storefrontSettings:
          parsed.storefrontSettings && typeof parsed.storefrontSettings === 'object'
            ? parsed.storefrontSettings
            : undefined,
        siteContent:
          parsed.siteContent && typeof parsed.siteContent === 'object'
            ? parsed.siteContent
            : undefined,
      };
    } catch (error: unknown) {
      if ((error as NodeJS.ErrnoException)?.code === 'ENOENT') {
        return structuredClone(EMPTY_DB);
      }
      throw error;
    }
  }

  private async writeDb(db: PersistedDatabase): Promise<void> {
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
    const tempPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(tempPath, JSON.stringify(db, null, 2), 'utf8');
    await fs.rename(tempPath, this.filePath);
  }

  private enqueue<T>(operation: () => Promise<T>): Promise<T> {
    const run = this.writeQueue.then(operation, operation);
    this.writeQueue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  async createOrder(order: OrderRecord): Promise<OrderRecord> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      db.orders[order.orderId] = order;
      if (order.razorpayOrderId) {
        db.razorpayOrderIndex[order.razorpayOrderId] = order.orderId;
      }
      if (order.razorpayQrId) {
        db.razorpayQrIndex[order.razorpayQrId] = order.orderId;
      }
      await this.writeDb(db);
      return order;
    });
  }

  async getOrderById(orderId: string): Promise<OrderRecord | null> {
    const db = await this.readDb();
    return db.orders[orderId] || null;
  }

  async getOrderByRazorpayOrderId(razorpayOrderId: string): Promise<OrderRecord | null> {
    const db = await this.readDb();
    const orderId = db.razorpayOrderIndex[razorpayOrderId];
    if (!orderId) return null;
    return db.orders[orderId] || null;
  }

  async getOrderByRazorpayQrId(qrId: string): Promise<OrderRecord | null> {
    const db = await this.readDb();
    const orderId = db.razorpayQrIndex[qrId];
    if (!orderId) return null;
    return db.orders[orderId] || null;
  }

  async getOrderByUpiUtr(utr: string): Promise<OrderRecord | null> {
    const db = await this.readDb();
    const orderId = db.utrIndex[utr];
    if (!orderId) return null;
    return db.orders[orderId] || null;
  }

  async claimUtrForOrder(
    orderId: string,
    utr: string
  ): Promise<{ ok: true; order: OrderRecord } | { ok: false; reason: 'ORDER_NOT_FOUND' | 'ALREADY_PAID' | 'DUPLICATE_UTR' }> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      const existing = db.orders[orderId];
      if (!existing) {
        return { ok: false, reason: 'ORDER_NOT_FOUND' };
      }
      if (existing.status === 'paid') {
        return { ok: false, reason: 'ALREADY_PAID' };
      }
      const claimedBy = db.utrIndex[utr];
      if (claimedBy && claimedBy !== orderId) {
        return { ok: false, reason: 'DUPLICATE_UTR' };
      }

      const updated: OrderRecord = {
        ...existing,
        upiUtr: utr,
        status: 'pending_verification',
        upiSubmittedAt: existing.upiSubmittedAt || new Date().toISOString(),
        failureReason: undefined,
      };
      db.orders[orderId] = updated;
      db.utrIndex[utr] = orderId;
      await this.writeDb(db);
      return { ok: true, order: updated };
    });
  }

  async updateOrder(orderId: string, patch: Partial<OrderRecord>): Promise<OrderRecord | null> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      const existing = db.orders[orderId];
      if (!existing) return null;
      const updated: OrderRecord = { ...existing, ...patch };
      db.orders[orderId] = updated;
      if (updated.razorpayOrderId) {
        db.razorpayOrderIndex[updated.razorpayOrderId] = orderId;
      }
      if (updated.razorpayQrId) {
        db.razorpayQrIndex[updated.razorpayQrId] = orderId;
      }
      if (updated.upiUtr) {
        db.utrIndex[updated.upiUtr] = orderId;
      }
      await this.writeDb(db);
      return updated;
    });
  }

  async listOrders(): Promise<OrderRecord[]> {
    const db = await this.readDb();
    return Object.values(db.orders).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async saveDownloadToken(record: DownloadTokenRecord): Promise<DownloadTokenRecord> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      db.downloadTokens[record.tokenId] = record;
      await this.writeDb(db);
      return record;
    });
  }

  async getDownloadToken(tokenId: string): Promise<DownloadTokenRecord | null> {
    const db = await this.readDb();
    return db.downloadTokens[tokenId] || null;
  }

  async incrementDownloadCount(tokenId: string): Promise<DownloadTokenRecord | null> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      const record = db.downloadTokens[tokenId];
      if (!record) return null;
      record.downloadCount += 1;
      record.lastDownloadedAt = new Date().toISOString();
      db.downloadTokens[tokenId] = record;
      await this.writeDb(db);
      return record;
    });
  }

  async createSupportTicket(ticket: SupportTicketRecord): Promise<SupportTicketRecord> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      db.supportTickets.push(ticket);
      await this.writeDb(db);
      return ticket;
    });
  }

  async recordSampleLead(lead: SampleLeadRecord): Promise<SampleLeadRecord> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      const normalized = lead.email.toLowerCase();
      const alreadyExists = db.sampleLeads.some((item) => item.email.toLowerCase() === normalized);
      if (!alreadyExists) {
        db.sampleLeads.push(lead);
        await this.writeDb(db);
      }
      return lead;
    });
  }

  async listSampleLeads(): Promise<SampleLeadRecord[]> {
    const db = await this.readDb();
    return [...db.sampleLeads].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async listSupportTickets(): Promise<SupportTicketRecord[]> {
    const db = await this.readDb();
    return [...db.supportTickets].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getAdminPasswordHash(): Promise<string | null> {
    const db = await this.readDb();
    return db.adminPasswordHash || null;
  }

  async getAdminCredentials(): Promise<{ userId: string | null; passwordHash: string | null }> {
    const db = await this.readDb();
    return {
      userId: db.adminUserId || null,
      passwordHash: db.adminPasswordHash || null,
    };
  }

  async claimAdminPasswordHashOnce(hash: string): Promise<boolean> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      if (db.adminPasswordHash) {
        return false;
      }
      db.adminPasswordHash = hash;
      await this.writeDb(db);
      return true;
    });
  }

  async claimAdminCredentialsOnce(userId: string, hash: string): Promise<boolean> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      if (db.adminPasswordHash) {
        return false;
      }
      db.adminUserId = userId;
      db.adminPasswordHash = hash;
      await this.writeDb(db);
      return true;
    });
  }

  async getMerchantUpiSettings(): Promise<MerchantUpiSettings | null> {
    const db = await this.readDb();
    return db.merchantUpiSettings || null;
  }

  async saveMerchantUpiSettings(settings: MerchantUpiSettings): Promise<MerchantUpiSettings> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      db.merchantUpiSettings = settings;
      await this.writeDb(db);
      return settings;
    });
  }

  async clearMerchantUpiSettings(): Promise<void> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      delete db.merchantUpiSettings;
      await this.writeDb(db);
    });
  }

  async deleteOrder(orderId: string): Promise<boolean> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      const existing = db.orders[orderId];
      if (!existing) return false;
      delete db.orders[orderId];
      if (existing.razorpayOrderId && db.razorpayOrderIndex[existing.razorpayOrderId] === orderId) {
        delete db.razorpayOrderIndex[existing.razorpayOrderId];
      }
      if (existing.razorpayQrId && db.razorpayQrIndex[existing.razorpayQrId] === orderId) {
        delete db.razorpayQrIndex[existing.razorpayQrId];
      }
      if (existing.upiUtr && db.utrIndex[existing.upiUtr] === orderId) {
        delete db.utrIndex[existing.upiUtr];
      }
      for (const [tokenId, tok] of Object.entries(db.downloadTokens)) {
        if (tok.orderId === orderId) {
          delete db.downloadTokens[tokenId];
        }
      }
      await this.writeDb(db);
      return true;
    });
  }

  async deleteSampleLead(id: string): Promise<boolean> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      const before = db.sampleLeads.length;
      db.sampleLeads = db.sampleLeads.filter((item) => item.id !== id);
      if (db.sampleLeads.length === before) return false;
      await this.writeDb(db);
      return true;
    });
  }

  async updateSupportTicketStatus(
    ticketId: string,
    status: 'open' | 'resolved'
  ): Promise<SupportTicketRecord | null> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      const idx = db.supportTickets.findIndex((item) => item.ticketId === ticketId);
      if (idx === -1) return null;
      const updated: SupportTicketRecord = {
        ...db.supportTickets[idx],
        status,
        resolvedAt: status === 'resolved' ? new Date().toISOString() : undefined,
      };
      db.supportTickets[idx] = updated;
      await this.writeDb(db);
      return updated;
    });
  }

  async deleteSupportTicket(ticketId: string): Promise<boolean> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      const before = db.supportTickets.length;
      db.supportTickets = db.supportTickets.filter((item) => item.ticketId !== ticketId);
      if (db.supportTickets.length === before) return false;
      await this.writeDb(db);
      return true;
    });
  }

  async updateAdminCredentials(userId: string, hash: string): Promise<void> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      db.adminUserId = userId;
      db.adminPasswordHash = hash;
      await this.writeDb(db);
    });
  }

  async getStorefrontSettings(): Promise<StorefrontSettings | null> {
    const db = await this.readDb();
    return db.storefrontSettings || null;
  }

  async saveStorefrontSettings(settings: StorefrontSettings): Promise<StorefrontSettings> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      db.storefrontSettings = settings;
      await this.writeDb(db);
      return settings;
    });
  }

  async clearStorefrontSettings(): Promise<void> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      delete db.storefrontSettings;
      await this.writeDb(db);
    });
  }

  async getSiteContent(): Promise<SiteContentConfig | null> {
    const db = await this.readDb();
    return db.siteContent || null;
  }

  async saveSiteContent(content: SiteContentConfig): Promise<SiteContentConfig> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      db.siteContent = content;
      await this.writeDb(db);
      return content;
    });
  }

  async clearSiteContent(): Promise<void> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      delete db.siteContent;
      await this.writeDb(db);
    });
  }

  async getAdminRouteSlug(): Promise<string> {
    const db = await this.readDb();
    return db.adminRouteSlug || '';
  }

  async saveAdminRouteSlug(slug: string): Promise<string> {
    return this.enqueue(async () => {
      const db = await this.readDb();
      if (slug) {
        db.adminRouteSlug = slug;
      } else {
        delete db.adminRouteSlug;
      }
      await this.writeDb(db);
      return slug;
    });
  }
}
