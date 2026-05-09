import { type NextRequest, NextResponse } from "next/server";
import { getServerAuthUser } from "@/lib/server-auth";
import { v4 as uuidv4 } from "uuid";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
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

    if (!user.screenshotOptIn) {
      return NextResponse.json(
        { error: "User has not opted in to screenshot sharing" },
        { status: 403 },
      );
    }

    const { screenshot } = await request.json();

    if (!screenshot) {
      return NextResponse.json(
        { error: "Screenshot is required" },
        { status: 400 },
      );
    }

    const imageData = screenshot.split(",")[1];
    if (!imageData) {
      return NextResponse.json(
        { error: "Invalid screenshot data" },
        { status: 400 },
      );
    }

    const imageBuffer = Buffer.from(imageData, "base64");
    const filename = `screenshot-${uuidv4()}.png`;
    // TODO: persist to object storage (S3 / GCS)
    console.log(
      `Screenshot received: ${filename}, size: ${imageBuffer.length} bytes`,
    );

    return NextResponse.json({
      success: true,
      filename,
      message: "Screenshot uploaded successfully",
    });
  } catch (error) {
    console.error("Error uploading screenshot:", error);
    return NextResponse.json(
      { error: "Failed to upload screenshot" },
      { status: 500 },
    );
  }
}
