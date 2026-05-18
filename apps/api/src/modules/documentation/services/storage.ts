import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import * as fs from "node:fs/promises";
import * as path from "node:path";

export const LOCAL_UPLOADS_DIR = process.env["LOCAL_UPLOADS_DIR"] ?? "/tmp/aivio-uploads";
const APP_URL = process.env["APP_URL"] ?? "http://localhost:3001";

function isS3Configured(): boolean {
  return !!(
    process.env["S3_ENDPOINT"] &&
    process.env["S3_ACCESS_KEY_ID"] &&
    process.env["S3_SECRET_ACCESS_KEY"]
  );
}

let s3ClientInstance: S3Client | null = null;

export function getS3Client(): S3Client {
  if (!s3ClientInstance) {
    s3ClientInstance = new S3Client({
      endpoint: process.env["S3_ENDPOINT"],
      region: process.env["S3_REGION"] ?? "eu-central-1",
      credentials: {
        accessKeyId: process.env["S3_ACCESS_KEY_ID"] ?? "",
        secretAccessKey: process.env["S3_SECRET_ACCESS_KEY"] ?? "",
      },
      forcePathStyle: true,
    });
  }
  return s3ClientInstance;
}

export const PHOTO_BUCKET = process.env["S3_BUCKET"] ?? "aivio-photos";

export async function uploadFile(key: string, body: Buffer, contentType: string): Promise<void> {
  if (!isS3Configured()) {
    const filePath = path.join(LOCAL_UPLOADS_DIR, key);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, body);
    await fs.writeFile(`${filePath}.type`, contentType, "utf-8");
    return;
  }
  const client = getS3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: PHOTO_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
}

export async function getPresignedUrl(key: string, expiresIn = 900): Promise<string> {
  if (!isS3Configured()) {
    return `${APP_URL}/api/v1/uploads/${key}`;
  }
  const client = getS3Client();
  const command = new GetObjectCommand({
    Bucket: PHOTO_BUCKET,
    Key: key,
  });
  return getSignedUrl(client, command, { expiresIn });
}

export async function deleteFile(key: string): Promise<void> {
  if (!isS3Configured()) {
    try {
      const filePath = path.join(LOCAL_UPLOADS_DIR, key);
      await fs.unlink(filePath);
      await fs.unlink(`${filePath}.type`).catch(() => {});
    } catch {
      // file may not exist
    }
    return;
  }
  const client = getS3Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: PHOTO_BUCKET,
      Key: key,
    })
  );
}
