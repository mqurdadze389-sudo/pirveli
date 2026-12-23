/**
 * Self-check for Google account creation and linking. Uses a throwaway database, dropped at the end.
 * Usage: npm run check:google
 */
import assert from "node:assert/strict";
import { config } from "dotenv";
import mongoose from "mongoose";
import { User } from "../src/models/User";
import { mongoRepo as repo } from "../src/lib/repos/mongo";

config({ path: ".env.local" });

async function main() {
  await mongoose.connect(process.env.MONGODB_URI!, { dbName: `pirveli_check_${Date.now()}` });
  try {
    await User.init();
    const raw = (email: string) => User.findOne({ email }).select("+passwordHash +refreshTokens").lean();

    // New account, then the same Google id signs in again even if the Google email changed.
    const created = await repo.findOrCreateGoogleUser({ googleId: "g1", email: "new@x.ge", name: "New" });
    assert.equal(created.emailVerified, true);
    const again = await repo.findOrCreateGoogleUser({ googleId: "g1", email: "changed@x.ge", name: "New" });
    assert.equal(again.id, created.id);

    // Verified password account: linked, password kept.
    const verified = await repo.createUser({ name: "V", email: "v@x.ge", passwordHash: "hash" });
    await repo.updateUser(verified.id, { emailVerified: true });
    assert.equal((await repo.findOrCreateGoogleUser({ googleId: "g2", email: "v@x.ge", name: "V" })).id, verified.id);
    assert.equal((await raw("v@x.ge"))?.passwordHash, "hash");

    // Unverified account may belong to someone else: its password and sessions must die on linking.
    const squatted = await repo.createUser({ name: "S", email: "s@x.ge", passwordHash: "attacker" });
    await repo.addRefreshToken(squatted.id, "attacker-session", new Date(Date.now() + 60_000), 10);
    const linked = await repo.findOrCreateGoogleUser({ googleId: "g3", email: "s@x.ge", name: "Owner" });
    assert.equal(linked.id, squatted.id);
    assert.equal(linked.emailVerified, true);
    const after = await raw("s@x.ge");
    assert.equal(after?.passwordHash, undefined);
    assert.equal(after?.refreshTokens.length, 0);

    // An email already tied to another Google account is refused.
    await assert.rejects(repo.findOrCreateGoogleUser({ googleId: "g4", email: "v@x.ge", name: "Other" }));
    console.log("google sign-in checks passed");
  } finally {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
