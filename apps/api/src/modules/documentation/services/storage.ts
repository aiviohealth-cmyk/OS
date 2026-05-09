import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

let s3ClientInstance: S3Client | null = null;

export function getS3Client(): S3Client {
  if (!s3ClientInstance) {
    s3ClientInstance = new S3Client({
      endpoint: process.env["S3_ENDPOINT"],
      region: process.env["S3_REGION"] ?? "eu-central-1",
      credentials: {
        accessKeyId: process.env["S3_ACCESS_KEY"] ?? "",
        secretAccessKey: process.env["S3_SECRET_KEY"] ?? "",
      },
      forcePathStyle: true,
    });
  }
  return s3ClientInstance;
}

export const PHOTO_BUCKET = process.env["S3_BUCKET"] ?? "aivio-photos";

export async function uploadFile(
  key: string,
  body: Buffer,
  contentType: string,
): Promise<void> {
  const client = getS3Client();
  await client.send(
    new PutObjectCommand({
      Bucket: PHOTO_BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

export async function getPresignedUrl(
  key: string,
  expiresIn = 900,
): Promise<string> {
  const client = getS3Client();
  const command = new GetObjectCommand({
    Bucket: PHOTO_BUCKET,
    Key: key,
  });
  return getSignedUrl(client, command, { expiresIn });
}

export async function deleteFile(key: string): Promise<void> {
  const client = getS3Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: PHOTO_BUCKET,
      Key: key,
    }),
  );
}
