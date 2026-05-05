import { Router } from 'express';
import { PrismaClient } from '@prisma/client';
import { validateGstin, required } from '../shared/validators.js';

const prisma = new PrismaClient();
export const clientsRouter = Router();

clientsRouter.get('/', async (_req, res) => {
  const clients = await prisma.client.findMany({ orderBy: { name: 'asc' } });
  res.json(clients);
});

clientsRouter.get('/:id', async (req, res) => {
  const client = await prisma.client.findUnique({ where: { id: req.params.id } });
  if (!client) {
    res.status(404).json({ ok: false, error: 'Client not found.' });
    return;
  }
  res.json(client);
});

clientsRouter.post('/', async (req, res) => {
  const { name, address, gstin, defaultPos } = req.body ?? {};
  const errors: { field: string; error: string }[] = [];
  const nameCheck = required('Client name')(name);
  if (!nameCheck.valid) errors.push({ field: 'name', error: nameCheck.error });
  if (gstin) {
    const gstinCheck = validateGstin(gstin);
    if (!gstinCheck.valid) errors.push({ field: 'gstin', error: gstinCheck.error });
  }
  if (errors.length > 0) {
    res.status(400).json({ ok: false, errors });
    return;
  }
  const created = await prisma.client.create({
    data: { name, address: address ?? null, gstin: gstin ?? null, defaultPos: defaultPos ?? null },
  });
  res.status(201).json(created);
});

clientsRouter.put('/:id', async (req, res) => {
  const { name, address, gstin, defaultPos } = req.body ?? {};
  const updated = await prisma.client.update({
    where: { id: req.params.id },
    data: { name, address, gstin, defaultPos },
  });
  res.json(updated);
});

clientsRouter.delete('/:id', async (req, res) => {
  await prisma.client.delete({ where: { id: req.params.id } });
  res.status(204).send();
});
