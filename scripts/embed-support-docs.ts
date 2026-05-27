import * as fs from "node:fs";
import * as path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import OpenAI from "openai";
import { Client } from "pg";
import { supportDocuments } from "../packages/db/src/schema/support_chat";

// Initialize OpenAI client with Nebius endpoint
const nebius = new OpenAI({
  apiKey: process.env.NEBIUS_API_KEY,
  baseURL: "https://api.studio.nebius.ai/v1/",
});

const client = new Client({
  connectionString: process.env.DATABASE_URL,
});
await client.connect();
const db = drizzle(client);

async function generateEmbedding(text: string): Promise<number[]> {
  const response = await nebius.embeddings.create({
    model: "BAAI/bge-en-icl",
    input: text,
  });
  return response.data[0].embedding;
}

async function main() {
  const docsDir = path.join(__dirname, "../docs/support");

  // Create docs directory if it doesn't exist
  if (!fs.existsSync(docsDir)) {
    fs.mkdirSync(docsDir, { recursive: true });
  }

  // Sample support document
  const sampleDoc = {
    filename: "how-to-use-aivio.md",
    content: `# How to Use Aivio

Aivio is a comprehensive care management platform designed to streamline documentation, billing, and care coordination for ambulatory care services in Germany.

## Getting Started

1. Sign up for an account at https://app.aivio.health
2. Complete the onboarding wizard to set up your organization
3. Add patients and staff members
4. Configure your billing settings for SGB XI/V compliance

## Key Features

### Documentation
- Create and manage patient care documentation
- Use voice-to-text for faster documentation
- Access standardized documentation templates

### Billing
- Automated billing for SGB XI/V services
- DTA §302 export for insurance claims
- Real-time billing validation

### Scheduling
- Create and manage care tours
- Assign staff to tours
- Track tour completion and documentation

### Compliance
- Built-in rule engine for SGB XI/V regulations
- Automatic compliance checks
- Audit trail for all changes

For more information, contact support@aivio.health.
    `,
    sourceUrl: "https://docs.aivio.health/support/how-to-use-aivio",
    metadata: {
      version: "1.0",
      category: "getting-started",
      lastUpdated: new Date().toISOString(),
    },
  };

  // Write sample document to file
  const docPath = path.join(docsDir, sampleDoc.filename);
  fs.writeFileSync(docPath, sampleDoc.content);

  // Check if document already exists in database
  const existingDoc = await db
    .select()
    .from(supportDocuments)
    .where(sql`source_url = ${sampleDoc.sourceUrl}`)
    .limit(1);

  if (existingDoc.length > 0) {
    console.log("Document already exists in database, skipping...");
    return;
  }

  // Generate embedding
  console.log("Generating embedding for document...");
  const embedding = await generateEmbedding(sampleDoc.content);

  // Insert document with embedding
  await db.insert(supportDocuments).values({
    content: sampleDoc.content,
    embedding: embedding,
    tenantScope: "global",
    sourceUrl: sampleDoc.sourceUrl,
    metadata: sampleDoc.metadata,
    createdAt: new Date(),
  });

  console.log("Document and embedding inserted successfully!");
}

main().catch(console.error);
