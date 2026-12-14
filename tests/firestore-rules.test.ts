/**
 * firestore.rules against the Firestore emulator.
 * Runs with `npm run test:rules` (starts the emulator); plain `npm test` skips it.
 */
import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getDoc, getDocs, query, setDoc, Timestamp, where, type Firestore } from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";
import { panelSalesQuery } from "@/lib/sales/panel-query";

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 11, 14, 18);

// The test contexts hand out the compat Firestore; the modular API accepts it at runtime.
const asModular = (db: unknown) => db as Firestore;

function sale(createdBy: string, ageDays = 0) {
  return {
    numRef: "42",
    mode: "VENDOR",
    concept: "Lente 50 mm",
    amount: 3450,
    status: "PAID",
    codiQrId: "IDC123",
    createdBy,
    createdAt: Timestamp.fromMillis(NOW - ageDays * DAY),
    expiresAt: Timestamp.fromMillis(NOW - ageDays * DAY + 15 * 60 * 1000),
    customer: { legalName: "Cliente", taxId: "XAXX010101000", taxSystem: "616", zip: "64000", email: "c@example.com", cfdiUse: "S01" },
    invoice: { status: "ISSUED" },
  };
}

describe.skipIf(!emulator)("firestore.rules", () => {
  let env: RulesTestEnvironment;

  beforeAll(async () => {
    const [host, port] = (emulator ?? "127.0.0.1:8080").split(":");
    env = await initializeTestEnvironment({
      projectId: "demo-cuadralo",
      firestore: { rules: readFileSync("firestore.rules", "utf8"), host, port: Number(port) },
    });
  });

  afterAll(async () => {
    await env?.cleanup();
  });

  beforeEach(async () => {
    await env.clearFirestore();
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = asModular(ctx.firestore());
      await setDoc(doc(db, "sales/mine-today"), sale("seller"));
      await setDoc(doc(db, "sales/mine-old"), sale("seller", 5));
      await setDoc(doc(db, "sales/theirs"), sale("other"));
      await setDoc(doc(db, "publicSales/mine-today"), { status: "PAID", amount: 3450, concept: "Lente 50 mm", qrString: "QR", mode: "VENDOR" });
      await setDoc(doc(db, "invoiceRequests/tok"), { saleId: "mine-today" });
      await setDoc(doc(db, "counters/sales"), { next: 43 });
      await setDoc(doc(db, "webhookEvents/evt"), { type: "codi.qr.payment_received" });
    });
  });

  const seller = () => asModular(env.authenticatedContext("seller").firestore());
  const other = () => asModular(env.authenticatedContext("other").firestore());
  const anon = () => asModular(env.unauthenticatedContext().firestore());

  describe("sales (private: RFC and email)", () => {
    it("the panel query returns only the signed-in seller's sales, history included", async () => {
      const snap = await assertSucceeds(getDocs(panelSalesQuery(seller(), "seller", NOW - 30 * DAY)));
      const ids = snap.docs.map((d) => d.id).sort();
      if (ids.join() !== "mine-old,mine-today") throw new Error(`unexpected sales: ${ids.join()}`);
    });

    it("a seller can open one of its own sales", async () => {
      await assertSucceeds(getDoc(doc(seller(), "sales/mine-today")));
    });

    it("another signed-in account cannot open or list someone else's sales", async () => {
      await assertFails(getDoc(doc(other(), "sales/mine-today")));
      await assertFails(getDocs(collection(other(), "sales")));
      await assertFails(getDocs(query(collection(other(), "sales"), where("createdBy", "==", "seller"))));
    });

    it("a query without the createdBy filter is rejected, even for the owner", async () => {
      await assertFails(getDocs(collection(seller(), "sales")));
    });

    it("visitors without a session cannot read sales", async () => {
      await assertFails(getDoc(doc(anon(), "sales/mine-today")));
      await assertFails(getDocs(collection(anon(), "sales")));
    });

    it("nobody writes sales from the browser", async () => {
      await assertFails(setDoc(doc(seller(), "sales/new"), sale("seller")));
      await assertFails(setDoc(doc(seller(), "sales/mine-today"), { status: "PAID" }, { merge: true }));
      await assertFails(deleteDoc(doc(seller(), "sales/mine-today")));
    });
  });

  describe("publicSales (/cobro)", () => {
    it("anyone with the link can read one charge", async () => {
      await assertSucceeds(getDoc(doc(anon(), "publicSales/mine-today")));
    });

    it("nobody can list charges or write them", async () => {
      await assertFails(getDocs(collection(anon(), "publicSales")));
      await assertFails(getDocs(collection(seller(), "publicSales")));
      await assertFails(setDoc(doc(anon(), "publicSales/mine-today"), { status: "PAID" }, { merge: true }));
      await assertFails(setDoc(doc(seller(), "publicSales/new"), { status: "PAID" }));
    });
  });

  describe("server-only collections", () => {
    it("invoiceRequests, counters and webhookEvents are closed to the browser", async () => {
      for (const path of ["invoiceRequests/tok", "counters/sales", "webhookEvents/evt", "anything/else"]) {
        await assertFails(getDoc(doc(anon(), path)));
        await assertFails(getDoc(doc(seller(), path)));
        await assertFails(setDoc(doc(seller(), path), { x: 1 }));
      }
      await assertFails(getDocs(collection(seller(), "invoiceRequests")));
    });
  });
});
