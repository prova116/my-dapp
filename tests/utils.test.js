import { describe, expect, it } from "vitest";
import { validate } from "../src/utils/ledger";
import { buildRequestUrl, filterRecords, readRequest, summarize, toCsv } from "../src/utils/records";

const ME = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
const FRIEND = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
const records = [
  { from: ME, to: FRIEND, amount: "0.1", keyword: "coffee", message: "Thanks", time: 0 },
  { from: FRIEND, to: ME, amount: "0.2", keyword: "lunch", message: '=SUM(1,2) "hi"', time: 1000 },
];

describe("validate", () => {
  const form = { addressTo: ME, amount: "0.5", keyword: "tea", message: "Hi" };

  it("accepts a complete form", () => expect(validate(form, "1.0")).toEqual({}));
  it("reports every empty field", () => {
    const errors = validate({ addressTo: "", amount: "", keyword: " ", message: "" });
    expect(Object.keys(errors)).toEqual(["addressTo", "amount", "keyword", "message"]);
  });
  it("rejects zero, negative and too large amounts", () => {
    for (const amount of ["0", "-1", "2", "abc"]) expect(validate({ ...form, amount }, "1.0").amount).toBeTruthy();
  });
  it("rejects an address with a wrong checksum", () => {
    expect(validate({ ...form, addressTo: ME.replace("C8", "c8") }).addressTo).toBeTruthy();
  });
});

describe("records", () => {
  it("filters by direction, ignoring letter case", () => {
    const account = ME.toLowerCase();
    expect(filterRecords(records, { view: "sent", account })).toEqual([records[0]]);
    expect(filterRecords(records, { view: "received", account })).toEqual([records[1]]);
  });
  it("searches messages and keywords", () => {
    expect(filterRecords(records, { query: " COFFEE " })).toEqual([records[0]]);
    expect(filterRecords(records, { query: "nothing" })).toEqual([]);
  });
  it("adds amounts without rounding errors", () => {
    expect(summarize(records)).toEqual({ count: 2, total: "0.3", people: 2 });
    expect(summarize([]).total).toBe("0");
  });
  it("makes a CSV that spreadsheets cannot run as a formula", () => {
    expect(toCsv(records).split("\r\n")).toHaveLength(3);
    expect(toCsv(records)).toContain(`"'=SUM(1,2) ""hi"""`);
  });
});

describe("payment requests", () => {
  it("reads back the link it creates", () => {
    const url = buildRequestUrl("https://example.com/", { to: ME, amount: "0.01", message: "চা & tea #1" });
    expect(readRequest(new URL(url).hash)).toEqual({ addressTo: ME, amount: "0.01", message: "চা & tea #1", keyword: "" });
  });
  it("ignores bad links", () => {
    expect(readRequest("#send")).toBeNull();
    expect(readRequest("#pay?to=hello")).toBeNull();
    expect(readRequest(`#pay?to=${ME}&amount=1e9`).amount).toBe("");
  });
});
