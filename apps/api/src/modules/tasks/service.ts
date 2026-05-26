import { db, tasks as tasksTable, type NewTask, type Task } from "@aivio/db";
import { eq, and } from "drizzle-orm";

export class TasksService {
  constructor(private tenantId: string) {}

  async create(
    data: Omit<NewTask, "tenantId" | "metadata"> & { metadata?: string | Record<string, any> }
  ): Promise<Task> {
    const metadataValue =
      typeof data.metadata === "string"
        ? data.metadata
        : data.metadata
          ? JSON.stringify(data.metadata)
          : null;
    const { metadata, ...rest } = data;
    const [task] = await db
      .insert(tasksTable)
      .values({
        ...rest,
        metadata: metadataValue,
        tenantId: this.tenantId,
      })
      .returning();
    return task;
  }

  async findById(id: string): Promise<Task | null> {
    const [task] = await db
      .select()
      .from(tasksTable)
      .where(and(eq(tasksTable.id, id), eq(tasksTable.tenantId, this.tenantId)));
    return task || null;
  }

  async findByClientId(clientId: string): Promise<Task[]> {
    return await db
      .select()
      .from(tasksTable)
      .where(and(eq(tasksTable.clientId, clientId), eq(tasksTable.tenantId, this.tenantId)));
  }

  async update(id: string, data: Partial<NewTask>): Promise<Task | null> {
    const [task] = await db
      .update(tasksTable)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(and(eq(tasksTable.id, id), eq(tasksTable.tenantId, this.tenantId)))
      .returning();
    return task || null;
  }

  async complete(id: string): Promise<Task | null> {
    return this.update(id, {
      status: "completed",
      completedAt: new Date(),
    });
  }

  async delete(id: string): Promise<boolean> {
    try {
      await db
        .delete(tasksTable)
        .where(and(eq(tasksTable.id, id), eq(tasksTable.tenantId, this.tenantId)));
      return true;
    } catch {
      return false;
    }
  }
}
