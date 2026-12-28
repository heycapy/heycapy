import { and, eq, type SQL } from "drizzle-orm";
import type { ActionResult } from "@/types/result";
import { BUCKET_NAME_MAX_LENGTH, DUPLICATE_BUCKET_NAME_ERROR } from "@/constants";
import { db } from "@/lib/db";
import { createBucketFromTemplate, findBucketByName } from "@/lib/db/buckets";
import { templates } from "@/lib/db/schema";
import type { BucketKind } from "@heycapy/core/buckets/new";
import { KIND_TEMPLATES } from "./constants";

type Made = Promise<ActionResult<{ bucketId: number }>>;

async function makeBucket(userId: number, name: string, which: SQL | undefined): Made {
  const trimmed = name.trim();
  if (!trimmed) return { ok: false, error: "Name is required" };
  if (trimmed.length > BUCKET_NAME_MAX_LENGTH) return { ok: false, error: "Name too long" };

  if (await findBucketByName(userId, trimmed)) {
    return { ok: false, error: DUPLICATE_BUCKET_NAME_ERROR };
  }

  const template = await db.query.templates.findFirst({ where: which });
  if (!template) return { ok: false, error: "Template not found" };

  const bucketId = await createBucketFromTemplate(userId, template, trimmed);
  if (bucketId === null) return { ok: false, error: "Template data is corrupted." };
  return { ok: true, bucketId };
}

export const makeBucketFromTemplate = (userId: number, name: string, templateId: number): Made =>
  makeBucket(userId, name, eq(templates.id, templateId));

export const makeBucketOfKind = (userId: number, name: string, kind: BucketKind): Made =>
  makeBucket(
    userId,
    name,
    and(eq(templates.name, KIND_TEMPLATES[kind]), eq(templates.isBuiltin, true))
  );
