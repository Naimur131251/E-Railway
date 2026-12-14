import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import { auth } from "@/lib/auth";
import { getDb, isDbConfigured } from "@/lib/mongodb";

/**
 * POST /api/admin-manage — admin-only staff account management.
 * Better Auth password hashing must happen here (client side), so
 * creating operator/admin accounts and resetting a passenger PIN /
 * staff password live in this route instead of the Express server.
 * Actions:
 *  - { action:"create-staff", name, email, password, role:"operator"|"admin" }
 *  - { action:"reset-credential", userId, newSecret }  (PIN 4-digit for
 *    passengers, password >=6 for staff; target sessions are revoked)
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function userIdQuery(id: string) {
  return ObjectId.isValid(id) && id.length === 24
    ? { $or: [{ _id: new ObjectId(id) }, { _id: id as never }, { id }] }
    : { $or: [{ _id: id as never }, { id }] };
}

export async function POST(request: Request) {
  if (!isDbConfigured) {
    return NextResponse.json({ error: "ডাটাবেস কনফিগার করা নেই (MONGODB_URI)।" }, { status: 503 });
  }
  const session = await auth.api.getSession({ headers: request.headers }).catch(() => null);
  if (!session?.user) {
    return NextResponse.json({ error: "আগে লগইন করুন।" }, { status: 401 });
  }
  const db = await getDb();
  const me = await db.collection("user").findOne(userIdQuery(session.user.id));
  if (!me || me.role !== "admin") {
    return NextResponse.json({ error: "শুধু অ্যাডমিন এই কাজ করতে পারবেন।" }, { status: 403 });
  }

  let body: Record<string, string>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "সঠিক তথ্য পাঠানো হয়নি।" }, { status: 400 });
  }

  if (body.action === "create-staff") {
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const role = body.role === "admin" ? "admin" : "operator";
    if (name.length < 3) return NextResponse.json({ error: "পুরো নাম দিন।" }, { status: 400 });
    if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "সঠিক ইমেইল দিন।" }, { status: 400 });
    if (password.length < 6)
      return NextResponse.json({ error: "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।" }, { status: 400 });
    const exists = await db.collection("user").findOne({ email });
    if (exists)
      return NextResponse.json({ error: "এই ইমেইল দিয়ে আগেই অ্যাকাউন্ট আছে।" }, { status: 409 });
    try {
      // No headers forwarded: the new staff session cookie must not
      // replace the admin's browser session.
      const created = await auth.api.signUpEmail({
        body: { name, email, password },
      });
      await db
        .collection("user")
        .updateOne(userIdQuery(created.user.id), {
          $set: { role, phoneNumber: null, emailVerified: true, updatedAt: new Date() },
        });
      // Drop the auto-created session for the new account.
      await db.collection("session").deleteMany({ userId: new ObjectId(created.user.id) as never }).catch(() => {});
      return NextResponse.json(
        { user: { id: created.user.id, name, email, phone: "", role } },
        { status: 201 },
      );
    } catch (e) {
      console.error("[admin-manage] create-staff failed:", e);
      return NextResponse.json({ error: "অ্যাকাউন্ট তৈরি করা যায়নি।" }, { status: 500 });
    }
  }

  if (body.action === "reset-credential") {
    const userId = String(body.userId || "");
    const newSecret = String(body.newSecret || "");
    const target = await db.collection("user").findOne(userIdQuery(userId));
    if (!target) return NextResponse.json({ error: "ব্যবহারকারী পাওয়া যায়নি।" }, { status: 404 });
    const isPassenger = (target.role || "passenger") === "passenger";
    if (isPassenger && !/^\d{4}$/.test(newSecret))
      return NextResponse.json({ error: "যাত্রীর নতুন পিন ৪ ডিজিটের হতে হবে।" }, { status: 400 });
    if (!isPassenger && newSecret.length < 6)
      return NextResponse.json({ error: "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।" }, { status: 400 });
    const ctx = await auth.$context;
    const hash = await ctx.password.hash(newSecret);
    const targetId = String(target._id);
    const r = await db
      .collection("account")
      .updateOne(
        {
          // Better Auth mongo adapter stores userId as ObjectId.
          userId: (ObjectId.isValid(targetId)
            ? new ObjectId(targetId)
            : targetId) as never,
          providerId: "credential",
        },
        { $set: { password: hash, updatedAt: new Date() } },
      );
    if (!r.matchedCount)
      return NextResponse.json({ error: "এই ব্যবহারকারীর credential পাওয়া যায়নি।" }, { status: 404 });
    await db
      .collection("session")
      .deleteMany({
        userId: (ObjectId.isValid(targetId)
          ? new ObjectId(targetId)
          : targetId) as never,
      })
      .catch(() => {});
    if (target.phoneNumber)
      await db.collection("pin_login_locks").deleteOne({ phoneNumber: target.phoneNumber }).catch(() => {});
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "অজানা action।" }, { status: 400 });
}
