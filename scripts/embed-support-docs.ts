import { drizzle } from 'drizzle-orm/node-postgres';
import { Client } from 'pg';
import * as fs from 'fs';
import * as path from 'path';

// Config
const DB_URL = process.env.DATABASE_URL;
const NEBIUS_API_KEY = process.env.NEBIUS_API_KEY;
const SUPPORT_DOCS_PATH = 'docs/support';

if (!DB_URL) throw new Error('DATABASE_URL is not set');
if (!NEBIUS_API_KEY) throw new Error('NEBIUS_API_KEY is not set');

// Nebius API client (simplified)
async function getEmbedding(text: string): Promise<number[]> {
  // In production, call Nebius API here
  // For now, return dummy embedding
  return Array(1536).fill(0.1);
}

async function main() {
  const client = new Client({ connectionString: DB_URL });
  await client.connect();
  const db = drizzle(client);

  const files = fs.readdirSync(SUPPORT_DOCS_PATH);
  for (const file of files) {
    if (path.extname(file) !== '.md') continue;

    const filePath = path.join(SUPPORT_DOCS_PATH, file);
    const content = fs.readFileSync(filePath, 'utf-8');
    const embedding = await getEmbedding(content);

    const document = {
      content,
      embedding: JSON.stringify(embedding),
      tenantScope: 'global',
      sourceUrl: `/docs/support/${file}`,
      metadata: { filename: file },
    };

    // Insert into support_documents
    // This would use Drizzle ORM in practice
    await client.query(
      `INSERT INTO support_documents (content, embedding, tenant_scope, source_url, metadata) VALUES ($1, $2, $3, $4, $5)`,
      [document.content, document.embedding, document.tenantScope, document.sourceUrl, document.metadata]
    );

    console.log(`Inserted document: ${file}`);
  }

  await client.end();
}

main().catch(console.error);