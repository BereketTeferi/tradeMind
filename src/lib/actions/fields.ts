'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import {
  createFieldSchema,
  updateFieldSchema,
  fieldKeyFromName,
  type CreateFieldInput,
} from '@/lib/field-types';

// === Auth guard ==============================================================

async function requireUser() {
  const session = await auth();
  if (!session?.user?.id) throw new Error('Unauthorized');
  return session.user.id;
}

// === List fields =============================================================

export async function getFields() {
  const userId = await requireUser();
  return prisma.customField.findMany({
    where: { userId },
    orderBy: { order: 'asc' },
    include: {
      options: { orderBy: { order: 'asc' } },
    },
  });
}

// === Create field ============================================================

export async function createField(input: CreateFieldInput) {
  const userId = await requireUser();

  const parsed = createFieldSchema.parse(input);

  // Ensure key is unique per user.
  const existing = await prisma.customField.findUnique({
    where: { userId_key: { userId, key: parsed.key } },
    select: { id: true },
  });
  if (existing) {
    throw new Error(`A field with key "${parsed.key}" already exists`);
  }

  // Append to the end (last order + 1).
  const last = await prisma.customField.findFirst({
    where: { userId },
    orderBy: { order: 'desc' },
    select: { order: true },
  });
  const nextOrder = (last?.order ?? -1) + 1;

  const created = await prisma.customField.create({
    data: {
      userId,
      name: parsed.name.trim(),
      key: parsed.key,
      type: parsed.type,
      required: parsed.required,
      validation: parsed.validation ?? undefined,
      order: nextOrder,
      options:
        parsed.type === 'SELECT' || parsed.type === 'MULTI_SELECT'
          ? {
              create: parsed.options.map((o, i) => ({
                label: o.label.trim(),
                value: o.value,
                order: i,
              })),
            }
          : undefined,
    },
    include: { options: { orderBy: { order: 'asc' } } },
  });

  revalidatePath('/settings/fields');
  return created;
}

// === Update field ============================================================

export async function updateField(
  id: string,
  input: Partial<CreateFieldInput>,
) {
  const userId = await requireUser();
  const parsed = updateFieldSchema.parse(input);

  const existing = await prisma.customField.findFirst({
    where: { id, userId },
    include: { options: true },
  });
  if (!existing) throw new Error('Field not found');

  // Key uniqueness check if key changed.
  if (parsed.key && parsed.key !== existing.key) {
    const dupe = await prisma.customField.findUnique({
      where: { userId_key: { userId, key: parsed.key } },
    });
    if (dupe) throw new Error(`A field with key "${parsed.key}" already exists`);
  }

  const updated = await prisma.customField.update({
    where: { id },
    data: {
      ...(parsed.name !== undefined && { name: parsed.name.trim() }),
      ...(parsed.key !== undefined && { key: parsed.key }),
      ...(parsed.required !== undefined && { required: parsed.required }),
      ...(parsed.validation !== undefined && { validation: parsed.validation }),
      ...(parsed.options &&
        (existing.type === 'SELECT' || existing.type === 'MULTI_SELECT') && {
          options: {
            deleteMany: {},
            create: parsed.options.map((o, i) => ({
              label: o.label.trim(),
              value: o.value,
              order: i,
            })),
          },
        }),
    },
    include: { options: { orderBy: { order: 'asc' } } },
  });

  revalidatePath('/settings/fields');
  return updated;
}

// === Delete field ============================================================

export async function deleteField(id: string) {
  const userId = await requireUser();

  const existing = await prisma.customField.findFirst({
    where: { id, userId },
    select: { id: true },
  });
  if (!existing) throw new Error('Field not found');

  await prisma.customField.delete({ where: { id } });
  revalidatePath('/settings/fields');
  return { id };
}

// === Reorder fields ==========================================================

export async function reorderFields(orderedIds: string[]) {
  const userId = await requireUser();

  // Verify all IDs belong to the user.
  const owned = await prisma.customField.findMany({
    where: { userId, id: { in: orderedIds } },
    select: { id: true },
  });
  if (owned.length !== orderedIds.length) {
    throw new Error('Some fields do not belong to you');
  }

  await prisma.$transaction(
    orderedIds.map((id, idx) =>
      prisma.customField.update({
        where: { id },
        data: { order: idx },
      }),
    ),
  );

  revalidatePath('/settings/fields');
  return { ok: true };
}

// === Helpers =================================================================

export { fieldKeyFromName };
