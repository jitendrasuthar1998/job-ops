import { NextRequest, NextResponse } from "next/server";
import {
  attachSessionCookie,
  hashPassword,
  signSessionToken,
} from "@/lib/auth";
import { ensureSchema, pool, query } from "@/lib/db";
import { createSeedData } from "@/lib/seedData";
import { generateId } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name?: string;
      email?: string;
      password?: string;
    };

    const name = body.name?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: "Name must be at least 2 characters." },
        { status: 400 }
      );
    }

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    await ensureSchema();

    const existing = await query<{ id: string }>(
      "SELECT id FROM users WHERE email = $1 LIMIT 1",
      [email]
    );
    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const userId = generateId("usr");
    const passwordHash = await hashPassword(password);
    const starterSeed = createSeedData();
    const starterResume =
      starterSeed.baseResumes[starterSeed.baseResumeOrder[0]];

    const client = await pool.connect();
    let createdAt = new Date().toISOString();

    try {
      await client.query("BEGIN");
      const userRes = await client.query<{ created_at: Date }>(
        `INSERT INTO users (id, name, email, password_hash)
         VALUES ($1, $2, $3, $4)
         RETURNING created_at`,
        [userId, name, email, passwordHash]
      );
      createdAt = new Date(userRes.rows[0].created_at).toISOString();

      if (starterResume) {
        const baseId = generateId("base");
        const content = {
          ...starterResume.content,
          header: {
            ...starterResume.content.header,
            fullName: name,
            email,
          },
        };
        await client.query(
          `INSERT INTO base_resumes (id, user_id, title, content)
           VALUES ($1, $2, $3, $4::jsonb)`,
          [baseId, userId, starterResume.title, JSON.stringify(content)]
        );
      }

      await client.query("COMMIT");
    } catch (txErr) {
      await client.query("ROLLBACK");
      throw txErr;
    } finally {
      client.release();
    }

    const token = await signSessionToken({ userId, email });
    const res = NextResponse.json(
      {
        user: {
          id: userId,
          name,
          email,
          createdAt,
        },
      },
      { status: 201 }
    );
    attachSessionCookie(res, token);
    return res;
  } catch (err) {
    console.error("Signup error:", err);
    return NextResponse.json(
      { error: "Failed to create account. Check database connection." },
      { status: 500 }
    );
  }
}
