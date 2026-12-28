/**
 * Self-check for photo uploads: signatures, folder ownership, and shop isolation.
 * Uses fake Cloudinary keys and a throwaway database, dropped at the end.
 * Usage: npm run check:images
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { config } from "dotenv";
import mongoose from "mongoose";

config({ path: ".env.local" });
Object.assign(process.env, { CLOUDINARY_CLOUD_NAME: "demo", CLOUDINARY_API_KEY: "key", CLOUDINARY_API_SECRET: "secret" });

const reply = (publicId: string, version = 1, secret = "secret") => ({
  publicId,
  version,
  signature: createHash("sha1").update(`public_id=${publicId}&version=${version}${secret}`).digest("hex"),
});

async function main() {
  const { resolveImages, uploadImage } = await import("../src/lib/cloudinary");
  const { mongoRepo: repo } = await import("../src/lib/repos/mongo");
  const { Shop } = await import("../src/models/Shop");
  const { User } = await import("../src/models/User");
  const { slugify } = await import("../src/lib/slug");
  const { productSchema } = await import("../src/lib/validation/seller");

  const { isPhoto } = await import("../src/lib/image-file");

  const file = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  for (const ok of ["\xff\xd8\xff\xe0", "\x89PNG\r\n\x1a\n", "RIFF\0\0\0\0WEBPVP8 ", "\0\0\0\x18ftypheic", "\0\0\0\x1cftypavif"])
    assert.ok(isPhoto(file(ok)), JSON.stringify(ok));
  for (const bad of ["", "<script>alert(1)</script>", "<svg onload=alert(1)>", "<?php ", "MZ\x90\0", "%PDF-1.7", "GIF89a", "\0\0\0\x18ftypmp42", "RIFF\0\0\0\0WAVE"])
    assert.ok(!isPhoto(file(bad)), JSON.stringify(bad));

  // The request sent to Cloudinary: right folder, WebP, and a signature over every parameter.
  const realFetch = globalThis.fetch;
  let sent = new FormData();
  globalThis.fetch = async (_url, init) => {
    sent = init!.body as FormData;
    return new Response("{}", { status: 400 });
  };
  assert.equal(await uploadImage(file("x"), "u1"), "rejected");
  globalThis.fetch = realFetch;
  const get = (k: string) => String(sent.get(k));
  assert.match(get("public_id"), /^pirveli\/u1\//);
  assert.match(get("transformation"), /f_webp/);
  const signed = ["allowed_formats", "public_id", "timestamp", "transformation"].map((k) => `${k}=${get(k)}`);
  assert.equal(get("signature"), createHash("sha1").update(signed.join("&") + "secret").digest("hex"));

  const resolve = (images: unknown, existing: { url: string; publicId: string }[] = []) =>
    resolveImages(JSON.stringify(images), "u1", existing);
  assert.equal(resolve([reply("pirveli/u1/a", 7)])?.[0].url, "https://res.cloudinary.com/demo/image/upload/v7/pirveli/u1/a");
  assert.equal(resolve([reply("pirveli/u2/a")]), null, "another merchant's photo");
  assert.equal(resolve([reply("pirveli/u1/a", 1, "wrong")]), null, "forged signature");
  assert.equal(resolve([{ publicId: "pirveli/u1/a" }]), null, "unsigned");
  assert.equal(resolve([{ ...reply("pirveli/u1/a"), signature: "ა".repeat(40) }]), null, "non-ASCII signature");
  assert.equal(resolveImages("not json", "u1", []), null);
  const kept = { url: "x", publicId: "pirveli/u1/old" };
  assert.deepEqual(resolve([{ publicId: kept.publicId }], [kept]), [kept]);
  assert.equal(resolve(Array.from({ length: 11 }, (_, i) => reply(`pirveli/u1/${i}`))), null, "over 10 photos");

  assert.match(slugify("თიხის დოქი"), /^tikhis-doki-[0-9a-f]{6}$/);
  const form = { title: "დოქი", categoryId: "a".repeat(24), description: "", price: "12,50", stock: "" };
  assert.deepEqual([productSchema.parse(form).price, productSchema.parse(form).stock], [1250, null]);
  assert.equal(productSchema.safeParse({ ...form, price: "0" }).success, false);
  assert.equal(productSchema.safeParse({ ...form, stock: "-1" }).success, false);

  await mongoose.connect(process.env.MONGODB_URI!, { dbName: `pirveli_check_${Date.now()}` });
  try {
    await Promise.all([User.init(), Shop.init()]);
    const [ana, beka] = await Promise.all(
      ["a@x.ge", "b@x.ge"].map((email) => repo.createUser({ name: "T", email, passwordHash: "h" })),
    );
    assert.equal(await repo.getOwnShop(ana.id), null);
    const input = { name: "ანას სახელოსნო", bio: "", shipping: { tbilisi: 500, regions: 900, processingDays: 3 } };
    await repo.openShop(ana.id, input);
    await repo.openShop(ana.id, input); // a double submit must not create a second shop
    await repo.openShop(beka.id, input);
    assert.equal(await Shop.countDocuments(), 2);
    assert.equal((await repo.findUserById(ana.id))?.role, "seller");

    const shopA = (await repo.getOwnShop(ana.id))!;
    const shopB = (await repo.getOwnShop(beka.id))!;
    assert.equal(shopA.status, "pending");
    const product = { title: "დოქი", description: "", categoryId: "a".repeat(24), price: 1000, stock: null, images: [kept] };
    await repo.createProduct(shopA.id, product);
    const [own] = await repo.listOwnProducts(shopA.id);
    assert.equal(await repo.getOwnProduct(shopB.id, own.id), null, "another shop's product is unreachable");
    assert.equal(await repo.updateOwnProduct(shopB.id, own.id, product), false);
    await assert.rejects(repo.createProduct(shopA.id, { ...product, images: [] }), "at least one photo");

    assert.equal((await repo.listProducts()).length, 0, "pending shop is hidden from buyers");
    assert.equal(await repo.getShop(shopA.slug), null);
    await Shop.updateOne({ _id: shopA.id }, { $set: { status: "approved" } });
    assert.equal((await repo.listProducts({ shopId: shopA.id })).length, 1);
    assert.equal((await repo.listProducts({ shopId: shopB.id })).length, 0);

    await repo.updateOwnShop(ana.id, { ...input, logo: kept, banner: null });
    assert.deepEqual((await repo.getOwnShop(ana.id))?.logo, kept);
    await repo.updateOwnShop(ana.id, { ...input, logo: null, banner: null });
    assert.equal((await repo.getOwnShop(ana.id))?.logo, null);
    console.log("image upload checks passed");
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
