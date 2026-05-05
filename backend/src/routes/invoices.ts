import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { requireValidInvoice } from '../middleware/validate.js';
import { splitGst, inrInWords } from '../shared/tax.js';

const prisma = new PrismaClient();
export const invoicesRouter = Router();

// List — newest first. Filter by FY via ?financialYear=2026-27
invoicesRouter.get('/', async (req, res) => {
  const fy = typeof req.query.financialYear === 'string' ? req.query.financialYear : undefined;
  const invoices = await prisma.invoice.findMany({
    where: fy ? { financialYear: fy } : undefined,
    orderBy: { createdAt: 'desc' },
    include: { lineItems: true, client: true },
  });
  res.json(invoices);
});

invoicesRouter.get('/:id', async (req, res) => {
  const invoice = await prisma.invoice.findUnique({
    where: { id: req.params.id },
    include: { lineItems: true, client: true },
  });
  if (!invoice) {
    res.status(404).json({ ok: false, error: 'Invoice not found.' });
    return;
  }
  res.json(invoice);
});

invoicesRouter.post('/', requireValidInvoice, async (req, res) => {
  const body = req.body;

  // Compute totals server-side so the persisted record is canonical.
  const sellerStateCode = body.sellerGstin?.slice(0, 2) ?? '';
  const posStateCode = body.placeOfSupply ?? '';

  let subtotal = 0;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  const itemsForDb = (body.lineItems as Array<{
    service: string; hsn: string; qty: number; rate: number; gstRate: number;
  }>).map(it => {
    const amount = it.qty * it.rate;
    const split = splitGst(amount, it.gstRate, sellerStateCode, posStateCode);
    subtotal += amount;
    cgst += split.cgst;
    sgst += split.sgst;
    igst += split.igst;
    return {
      service: it.service,
      hsn: it.hsn,
      qty: it.qty,
      rate: it.rate,
      gstRate: it.gstRate,
      amount,
    };
  });

  const grandTotal = subtotal + cgst + sgst + igst;
  const financialYear = computeFinancialYear(body.invoiceDate);

  const created = await prisma.invoice.create({
    data: {
      invoiceNumber: body.invoiceNumber,
      invoiceDate: body.invoiceDate,
      financialYear,
      placeOfSupply: body.placeOfSupply,
      sellerName: body.sellerName,
      sellerGstin: body.sellerGstin,
      sellerAddress: body.sellerAddress ?? null,
      sellerPan: body.sellerPan ?? null,
      clientName: body.clientName,
      clientGstin: body.clientGstin ?? null,
      clientAddress: body.clientAddress ?? null,
      clientId: body.clientId ?? null,
      subtotal,
      cgst,
      sgst,
      igst,
      grandTotal,
      grandTotalInWords: inrInWords(grandTotal),
      lineItems: { create: itemsForDb },
    },
    include: { lineItems: true },
  });

  res.status(201).json(created);
});

// Indian FY runs April–March. invoiceDate is DD/MM/YYYY at this point.
function computeFinancialYear(ddmmyyyy: string): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(ddmmyyyy);
  if (!m) return '';
  const month = +m[2];
  const year = +m[3];
  const startYear = month >= 4 ? year : year - 1;
  const endTwoDigit = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endTwoDigit}`;
}
