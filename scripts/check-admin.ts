/**
 * Self-check for the admin panel's data layer: every collection can be listed, filtered, created, viewed,
 * edited and deleted, secrets stay hidden, and the guards hold.
 * Uses fake Cloudinary keys and a throwaway database, dropped at the end.
 * Usage: npm run check:admin
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { config } from "dotenv";
import mongoose from "mongoose";

config({ path: ".env.local" });
const DB = `pirveli_check_${Date.now()}`;
Object.assign(process.env, {
  CLOUDINARY_CLOUD_NAME: "demo",
  CLOUDINARY_API_KEY: "key",
  CLOUDINARY_API_SECRET: "secret",
  // The data layer connects by itself, so the address must already name the throwaway database.
  MONGODB_URI: process.env.MONGODB_URI!.replace(/^(mongodb(?:\+srv)?:\/\/[^/?]+)\/?[^?]*/, `$1/${DB}`),
});

const photo = (publicId: string) => ({
  publicId,
  version: 1,
  signature: createHash("sha1").update(`public_id=${publicId}&version=1secret`).digest("hex"),
});

async function main() {
  const { connectDB } = await import("../src/lib/db");
  const { COLLECTIONS, editableFields, fieldsOf, findCollection } = await import("../src/lib/admin/collections");
  const { collectionStats, deleteRecord, filterFields, getForm, getRecord, listRecords, saveRecord } = await import(
    "../src/lib/admin/records"
  );
  const { parseLocal, parseMoney, parseNumber, toLocalInput } = await import("../src/lib/admin/values");
  const { mongoRepo: repo } = await import("../src/lib/repos/mongo");
  const { verifyPassword } = await import("../src/lib/auth/crypto");
  const { AuthToken } = await import("../src/models/AuthToken");
  const { Cart, Product, Shop, User } = await import("../src/models");
  const { t } = await import("../src/i18n/ka");

  // Every collection, field and value has a Georgian name.
  assert.equal(COLLECTIONS.length, Object.keys(mongoose.models).length, "a model is missing from the admin panel");
  for (const c of COLLECTIONS) {
    assert.ok(t.admin.collections[c.slug], c.slug);
    for (const f of fieldsOf(c)) {
      assert.ok(f.path in t.admin.fields, `no label for ${c.slug}.${f.path}`);
      for (const v of f.options ?? []) assert.ok(v in t.admin.values, `no label for value ${v}`);
      assert.ok(!["ref", "refs", "category"].includes(f.kind) || f.ref, `${c.slug}.${f.path} points nowhere`);
    }
  }

  const noon = parseLocal("2026-03-05T12:00")!;
  assert.equal(noon.toISOString(), "2026-03-05T08:00:00.000Z");
  assert.equal(toLocalInput(noon), "2026-03-05T12:00:00");
  assert.equal(parseLocal("2026-13-05"), null);
  assert.deepEqual([parseMoney("12,50"), parseMoney("-1"), parseMoney("x"), parseNumber("0,1")], [1250, null, null, 0.1]);

  // Cloudinary is never really called; deletions are recorded instead.
  const realFetch = globalThis.fetch;
  const erased: string[] = [];
  globalThis.fetch = async (_url, init) => {
    erased.push(new URLSearchParams(String(init?.body)).get("public_id")!);
    return new Response("{}");
  };

  await connectDB();
  assert.equal(mongoose.connection.name, DB, "refusing to run outside the throwaway database");
  try {
    // Before any collection exists.
    assert.ok((await collectionStats()).every((s) => s.total === 0));
    await Promise.all(COLLECTIONS.map((c) => c.model.init()));

    const col = (slug: string) => findCollection(slug)!;
    const admin = await repo.createUser({ name: "Admin", email: "admin@x.ge", passwordHash: "h" });
    await User.updateOne({ _id: admin.id }, { $set: { role: "admin" } });

    /** Submits the form the way a browser does: every field, with some changed. */
    const submit = async (slug: string, id: string | null, changes: Record<string, string>, version?: string) => {
      const form = (await getForm(col(slug), id))!;
      const values = Object.fromEntries(
        form.fields.map((f) => [f.path, f.kind === "images" ? JSON.stringify(f.images) : f.value.replace(/\n/g, "\r\n")]),
      );
      return saveRecord(col(slug), id, { ...values, ...changes }, admin, version ?? form.version);
    };
    const create = async (slug: string, changes: Record<string, string>) => {
      const result = await submit(slug, null, changes);
      assert.ok("id" in result, `${slug}: ${JSON.stringify(result)}`);
      return result.id;
    };
    const errorsOf = async (result: ReturnType<typeof submit>) => {
      const r = await result;
      assert.ok(!("id" in r), "should have been refused");
      return r;
    };

    const user = await create("users", { email: "Nino@X.ge", name: "ნინო", passwordHash: "secret123" });
    const shop = await create("shops", { owner: "NINO@x.ge", name: "თიხა", "shipping.tbilisi": "5,50", logo: JSON.stringify([photo(`pirveli/${admin.id}/logo`)]) });
    const category = await create("categories", { name: "კერამიკა" });
    const product = await create("products", {
      shop, category, title: "დოქი (დიდი)", price: "45,50", tags: "თიხა, დოქი",
      images: JSON.stringify([photo(`pirveli/${admin.id}/a`), photo(`pirveli/${admin.id}/b`)]),
      variants: '[{"optionValues":{"ზომა":"M"},"price":4550,"stock":2}]',
    });
    const cart = await create("carts", { user: "nino@x.ge", items: `[{"product":"${product}","qty":2}]` });
    const order = await create("orders", {
      number: "HC-1", user: "nino@x.ge", "contact.name": "ნინო", "contact.email": "n@x.ge", "contact.phone": "5",
      "shippingAddress.city": "თბილისი", "shippingAddress.line1": "1", "shippingAddress.zone": "tbilisi",
      itemsTotal: "91", shippingTotal: "5,5", grandTotal: "96,5", "payment.provider": "mock", commissionRate: "0.1",
      guestAccessToken: "TOP-SECRET-1",
    });
    const suborder = await create("suborders", {
      order: "HC-1", shop, items: `[{"product":"${product}","title":"დოქი","unitPrice":4550,"qty":2}]`,
      itemsTotal: "91", shippingFee: "5,5", commission: "9,1", sellerEarnings: "87,4",
    });
    const payout = await create("payouts", { shop, amount: "87,4", createdBy: "admin@x.ge", subOrders: suborder });
    const settings = await create("settings", {});
    const token = await create("authtokens", { user: "nino@x.ge", type: "verify_email", tokenHash: "TOP-SECRET-2", expiresAt: "2030-01-01T00:00" });
    const limit = await create("ratelimits", { key: "k", count: "3", expiresAt: "2030-01-01T00:00" });
    const ids: Record<string, string> = {
      users: user, shops: shop, categories: category, products: product, carts: cart, orders: order,
      suborders: suborder, payouts: payout, settings, authtokens: token, ratelimits: limit,
    };

    const saved = (await User.findById(user).select("+passwordHash").lean())!;
    assert.equal(saved.email, "nino@x.ge");
    assert.equal(saved.role, "seller", "opening a shop makes a buyer a seller");
    assert.ok(await verifyPassword("secret123", saved.passwordHash!));
    const stored = (await Product.findById(product).lean())!;
    assert.deepEqual([stored.price, stored.stock, stored.tags, stored.images.length], [4550, null, ["თიხა", "დოქი"], 2]);
    assert.match(stored.slug, /^doki-didi-[0-9a-f]{6}$/);

    // List, view and an unchanged save, for every collection. Nothing secret is ever shown.
    const hidden = ["TOP-SECRET-1", "TOP-SECRET-2", saved.passwordHash!];
    await Promise.all(
      COLLECTIONS.map(async (c) => {
        const id = ids[c.slug];
        const before = await c.model.findById(id).lean();
        const list = await listRecords(c, {});
        assert.ok(list.rows.some((r) => r.id === id && r.cells.length === c.columns.length), c.slug);
        const [view, form, filters] = await Promise.all([getRecord(c, id), getForm(c, id), filterFields(c)]);
        assert.equal(view!.shown.length, fieldsOf(c).length);
        assert.equal(form!.fields.length, editableFields(c).length);
        assert.equal(filters.length, c.filters.length);
        const text = JSON.stringify([list, view, form]);
        for (const secret of hidden) assert.ok(!text.includes(secret), `${c.slug} shows a secret`);
        const same = await submit(c.slug, id, {});
        assert.deepEqual(same, { id }, `${c.slug}: unchanged save`);
        assert.deepEqual(await c.model.findById(id).lean(), before, `${c.slug}: an unchanged save must write nothing`);
        assert.equal(await getRecord(c, "nope"), null);
        assert.equal(await getRecord(c, "a".repeat(24)), null);
      }),
    );

    // Filters.
    const count = async (slug: string, sp: Record<string, string | string[]>) => (await listRecords(col(slug), sp)).total;
    const cases: [string, Record<string, string | string[]>, number][] = [
      ["users", { q: "NINO" }, 1],
      ["users", { q: user }, 1],
      ["users", { q: ".*" }, 0],
      ["users", { role: "admin" }, 1],
      ["users", { role: "nonsense" }, 2],
      ["users", { role: ["seller", "admin"] }, 1],
      ["users", { emailVerified: "true" }, 0],
      ["products", { q: "(დიდი" }, 1],
      ["products", { "price.min": "45,50", "price.max": "46" }, 1],
      ["products", { "price.min": "46" }, 0],
      ["products", { "price.min": "x" }, 1],
      ["products", { category }, 1],
      ["products", { shop: "no-such-shop" }, 0],
      ["orders", { user: "Nino@x.ge", paymentStatus: "pending", "shippingAddress.zone": "tbilisi" }, 1],
      ["suborders", { order: "HC-1" }, 1],
      ["suborders", { q: "დოქი" }, 1],
      ["authtokens", { "expiresAt.from": "2030-01-01", "expiresAt.to": "2030-01-01" }, 1],
      ["authtokens", { "expiresAt.to": "2029-12-31" }, 0],
      ["authtokens", { q: "x" }, 0],
      ["ratelimits", { "count.min": "4" }, 0],
      ["settings", { commissionRate: "ignored", "commissionRate.max": "0.1" }, 1],
    ];
    await Promise.all(cases.map(async ([slug, sp, n]) => assert.equal(await count(slug, sp), n, `${slug} ${JSON.stringify(sp)}`)));

    // Pages.
    const RateLimit = col("ratelimits").model;
    await RateLimit.insertMany(Array.from({ length: 30 }, (_, i) => ({ key: `p${i}`, count: 1, expiresAt: new Date("2030-01-01") })));
    const last = await listRecords(col("ratelimits"), { page: "99" });
    assert.deepEqual([last.total, last.page, last.pages, last.rows.length], [31, 2, 2, 6]);
    assert.equal((await listRecords(col("ratelimits"), { page: "-1" })).page, 1);

    // Editing.
    await User.updateOne({ _id: user }, { $set: { refreshTokens: [{ hash: "x", expiresAt: new Date("2030-01-01") }] } });
    assert.ok("id" in (await submit("users", user, { phone: "599", passwordHash: "another456" })));
    const edited = (await User.findById(user).select("+passwordHash +refreshTokens").lean())!;
    assert.equal(edited.phone, "599");
    assert.equal(edited.refreshTokens.length, 0, "a new password signs every device out");
    assert.ok(await verifyPassword("another456", edited.passwordHash!));

    assert.ok("id" in (await submit("shops", shop, { status: "approved" })));
    assert.ok((await Shop.findById(shop).lean())!.approvedAt);
    assert.ok("id" in (await submit("products", product, { stock: "7", images: JSON.stringify([{ publicId: `pirveli/${admin.id}/b` }]) })));
    assert.deepEqual(erased.splice(0), [`pirveli/${admin.id}/a`], "the replaced photo is deleted");
    assert.ok("id" in (await submit("products", product, { stock: "" })));
    assert.equal((await Product.findById(product).lean())!.stock ?? null, null);
    assert.ok("id" in (await submit("categories", await create("categories", { name: "ჭიქები", parent: category }), { parent: "" })));

    // Refusals land on the right field.
    const e = t.admin.errors;
    const refused: [string, string | null, Record<string, string>, string, string?][] = [
      ["users", null, { name: "x", email: "nino@x.ge" }, "email", e.taken],
      ["users", null, { name: "x", email: "nope" }, "email"],
      ["users", null, { name: "x", email: "z@x.ge", passwordHash: "short" }, "passwordHash"],
      ["users", user, { name: "" }, "name", e.required],
      ["users", user, { role: "king" }, "role", e.invalid],
      ["users", user, { status: "" }, "status", e.required],
      ["shops", null, { name: "x" }, "owner", e.required],
      ["shops", null, { name: "x", owner: "ghost@x.ge" }, "owner", e.ref],
      ["shops", null, { name: "x", owner: "nino@x.ge" }, "owner", e.taken],
      ["products", product, { price: "abc" }, "price", e.money],
      ["products", product, { title: "x".repeat(141) }, "title", e.maxLength(140)],
      ["products", product, { stock: "-1" }, "stock", e.min(0)],
      ["products", product, { images: "[]" }, "images"],
      ["products", product, { images: JSON.stringify([{ publicId: "pirveli/x/forged" }]) }, "images", e.photos],
      ["products", product, { variants: "{bad" }, "variants", e.json],
      ["products", product, { variants: "[1]" }, "variants", e.json],
      ["carts", cart, { items: `[{"product":"${product}","qty":0}]` }, "items"],
      ["categories", category, { parent: category }, "parent", e.invalid],
      ["payouts", payout, { subOrders: "a".repeat(24) }, "subOrders", e.ref],
      ["authtokens", token, { expiresAt: "soon" }, "expiresAt", e.date],
      ["authtokens", null, { user: "nino@x.ge", type: "verify_email", expiresAt: "2030-01-01" }, "tokenHash", e.required],
    ];
    await Promise.all(
      refused.map(async ([slug, id, changes, field, message]) => {
        const name = `${slug} ${JSON.stringify(changes).slice(0, 80)}`;
        const { fieldErrors } = await errorsOf(submit(slug, id, changes));
        assert.ok(fieldErrors?.[field]?.length, `${name}: ${JSON.stringify(fieldErrors)}`);
        if (message) assert.equal(fieldErrors[field]![0], message, name);
      }),
    );

    // Guards.
    assert.equal((await errorsOf(submit("users", admin.id, { role: "buyer" }))).error, e.self);
    assert.equal((await errorsOf(submit("users", admin.id, { status: "banned" }))).error, e.self);
    assert.ok("id" in (await submit("users", admin.id, { name: "Boss" })), "but may edit the rest");
    assert.equal((await errorsOf(submit("users", user, { name: "x" }, "2020-01-01T00:00:00.000Z"))).error, e.stale);
    assert.equal((await errorsOf(saveRecord(col("users"), "a".repeat(24), {}, admin, ""))).error, e.notFound);

    const del = (slug: string, id = ids[slug]) => deleteRecord(col(slug), id, admin);
    assert.equal(await del("users", admin.id), e.deleteSelf);
    assert.equal(await del("users", "nope"), e.notFound);
    for (const slug of ["users", "shops", "categories", "orders", "suborders"]) {
      assert.match((await del(slug)) ?? "", /ვერ წაიშლება/, `${slug} is in use`);
      assert.ok(await getRecord(col(slug), ids[slug]));
    }

    const stats = await collectionStats();
    const users = stats.find((s) => s.slug === "users")!;
    assert.deepEqual([users.total, users.recent, users.groups.length], [2, 2, 2]);
    assert.equal(stats.find((s) => s.slug === "ratelimits")!.recent, null);
    console.log(`storage figures: ${users.bytes === null ? "not available on this server" : "available"}`);

    // Deleting, dependents first.
    assert.equal(await del("products"), null);
    assert.equal((await Cart.findById(cart).lean())!.items.length, 0, "a deleted product leaves carts");
    assert.deepEqual(erased, [], "an ordered product keeps its photos");
    for (const slug of ["payouts", "suborders", "orders", "shops", "categories", "settings", "ratelimits"]) {
      assert.equal(await del(slug), null, slug);
    }
    assert.deepEqual(erased, [`pirveli/${admin.id}/logo`]);
    assert.equal(await del("users"), null);
    assert.deepEqual([await Cart.countDocuments(), await AuthToken.countDocuments()], [0, 0], "a user's cart and links go too");
    const spareCart = await create("carts", { guestId: "g" });
    const spareToken = await create("authtokens", { user: admin.id, type: "reset_password", tokenHash: "h", expiresAt: "2030-01-01" });
    assert.deepEqual([await del("carts", spareCart), await del("authtokens", spareToken)], [null, null]);
    console.log("admin checks passed");
  } finally {
    globalThis.fetch = realFetch;
    if (mongoose.connection.name === DB) await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
