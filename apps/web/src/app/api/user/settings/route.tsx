import { type NextRequest, NextResponse } from "next/server";
import { getServerAuthUser } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export async function GET(_request: NextRequest) {
  try {
    const authUser = await getServerAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { db, users, eq } = await import("@aivio/db");
    const user = await db.query.users.findFirst({
      where: eq(users.email, authUser.email),
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      language: (user.settings as Record<string, unknown> | null)?.language,
      notifications: (user.settings as Record<string, unknown> | null)
        ?.notifications,
      screenshotOptIn: user.screenshotOptIn,
    });
  } catch (error) {
    console.error("Error fetching user settings:", error);
    return NextResponse.json(
      { error: "Failed to fetch user settings" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const authUser = await getServerAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { db, users, eq } = await import("@aivio/db");
    const user = await db.query.users.findFirst({
      where: eq(users.email, authUser.email),
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const { screenshotOptIn } = await request.json();

    const updatedUser = await db
      .update(users)
      .set({
        screenshotOptIn:
          screenshotOptIn !== undefined
            ? screenshotOptIn
            : user.screenshotOptIn,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning();

    const updated = updatedUser[0];
    return NextResponse.json({
      language: (updated?.settings as Record<string, unknown> | null)?.language,
      notifications: (updated?.settings as Record<string, unknown> | null)
        ?.notifications,
      screenshotOptIn: updated?.screenshotOptIn,
    });
  } catch (error) {
    console.error("Error updating user settings:", error);
    return NextResponse.json(
      { error: "Failed to update user settings" },
      { status: 500 },
    );
  }
}
