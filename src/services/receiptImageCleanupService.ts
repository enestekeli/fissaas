import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "../db/prisma.js";

function cutoffDate(now = new Date()) {
  return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
}

function localPathFromImageUrl(imageUrl: string) {
  const uploadsMarker = "/uploads/";
  const markerIndex = imageUrl.indexOf(uploadsMarker);

  if (markerIndex === -1) {
    return null;
  }

  const relativePath = imageUrl.slice(markerIndex + uploadsMarker.length);
  return path.join(process.cwd(), "uploads", relativePath);
}

export async function deleteReceiptImage(imageUrl: string) {
  const localPath = localPathFromImageUrl(imageUrl);

  if (!localPath) {
    return;
  }

  await fs.rm(localPath, { force: true });
}

export async function cleanupExpiredReceiptImages(now = new Date()) {
  const expiredReceipts = await prisma.receipt.findMany({
    where: {
      imageUrl: { not: null },
      createdAt: {
        lt: cutoffDate(now)
      }
    },
    select: {
      id: true,
      imageUrl: true
    }
  });

  let deletedCount = 0;

  for (const receipt of expiredReceipts) {
    if (!receipt.imageUrl) {
      continue;
    }

    await deleteReceiptImage(receipt.imageUrl);
    await prisma.receipt.update({
      where: { id: receipt.id },
      data: { imageUrl: null }
    });
    deletedCount += 1;
  }

  return { scanned: expiredReceipts.length, deleted: deletedCount };
}
