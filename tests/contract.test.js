import { beforeEach, describe, expect, it } from "vitest";
import { createEVM } from "@ethereumjs/evm";
import { createAccount, createAddressFromString, hexToBytes, bytesToHex } from "@ethereumjs/util";
import { Interface } from "ethers";
import artifact from "../src/utils/PaymentLedger.json";
import { compile } from "../scripts/compile";

const SENDER = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
const RECEIVER = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
const START = 10n ** 18n;
const abi = new Interface(artifact.abi);
let evm;
let ledger;

const deploy = async () =>
  (await evm.runCall({ caller: createAddressFromString(SENDER), data: hexToBytes(artifact.bytecode) })).createdAddress;

const call = async (name, args = [], value = 0n) => {
  const { execResult } = await evm.runCall({
    caller: createAddressFromString(SENDER),
    to: ledger,
    data: hexToBytes(abi.encodeFunctionData(name, args)),
    value,
  });
  const data = bytesToHex(execResult.returnValue);
  if (execResult.exceptionError) return { error: abi.parseError(data)?.name ?? "unknown" };
  const values = abi.decodeFunctionResult(name, data);
  return { result: values.length ? values[0] : undefined };
};

const balance = async (address) => {
  const account = await evm.stateManager.getAccount(
    typeof address === "string" ? createAddressFromString(address) : address
  );
  return account?.balance ?? 0n;
};

const expectNothingChanged = async () => {
  expect((await call("getTransactionCount")).result).toBe(0n);
  expect(await balance(SENDER)).toBe(START);
};

beforeEach(async () => {
  evm = await createEVM();
  await evm.stateManager.putAccount(createAddressFromString(SENDER), createAccount({ balance: START }));
  ledger = await deploy();
});

describe("PaymentLedger", () => {
  it("matches the compiled file used by the app", () => {
    expect(compile().bytecode).toBe(artifact.bytecode);
  }, 30000);

  it("sends the ETH and saves the record together", async () => {
    expect((await call("sendAndRecord", [RECEIVER, "চা for you", "tea"], 500n)).error).toBeUndefined();
    expect(await balance(RECEIVER)).toBe(500n);
    expect(await balance(SENDER)).toBe(START - 500n);
    expect(await balance(ledger)).toBe(0n);
    const [record] = (await call("getAllTransactions")).result;
    expect([record.sender, record.receiver, record.amount, record.message, record.keyword]).toEqual([
      SENDER, RECEIVER, 500n, "চা for you", "tea",
    ]);
    expect((await call("getTransactionCount")).result).toBe(1n);
  });

  it("refuses a payment without ETH", async () => {
    expect((await call("sendAndRecord", [RECEIVER, "Hi", "tea"])).error).toBe("NoAmount");
    await expectNothingChanged();
  });

  it("refuses the zero address and its own address", async () => {
    for (const to of [`0x${"0".repeat(40)}`, ledger.toString()]) {
      expect((await call("sendAndRecord", [to, "Hi", "tea"], 1n)).error).toBe("BadReceiver");
    }
    await expectNothingChanged();
  });

  it("refuses text that is too long", async () => {
    expect((await call("sendAndRecord", [RECEIVER, "a".repeat(481), "tea"], 1n)).error).toBe("TextTooLong");
    expect((await call("sendAndRecord", [RECEIVER, "Hi", "a".repeat(121)], 1n)).error).toBe("TextTooLong");
    await expectNothingChanged();
  });

  it("returns the ETH and saves nothing when the receiver cannot accept it", async () => {
    const closed = await deploy(); // this contract has no way to receive plain ETH
    expect((await call("sendAndRecord", [closed.toString(), "Hi", "tea"], 1n)).error).toBe("PaymentFailed");
    await expectNothingChanged();
  });
});
