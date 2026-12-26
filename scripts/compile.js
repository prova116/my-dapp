// Compiles contracts/PaymentLedger.sol into src/utils/PaymentLedger.json.
import { readFileSync, writeFileSync } from "node:fs";
import process from "node:process";
import { fileURLToPath } from "node:url";
import solc from "solc";

const path = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url));

export const compile = () => {
  const file = "contracts/PaymentLedger.sol";
  const output = JSON.parse(
    solc.compile(
      JSON.stringify({
        language: "Solidity",
        sources: { [file]: { content: readFileSync(path(file), "utf8") } },
        settings: {
          evmVersion: "paris",
          optimizer: { enabled: true, runs: 200 },
          outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
        },
      })
    )
  );
  const problems = output.errors || [];
  if (problems.length) throw new Error(problems.map((p) => p.formattedMessage).join("\n"));
  const { abi, evm } = output.contracts[file].PaymentLedger;
  return { contractName: "PaymentLedger", compiler: solc.version(), abi, bytecode: `0x${evm.bytecode.object}` };
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(path("src/utils/PaymentLedger.json"), `${JSON.stringify(compile(), null, 2)}\n`);
  console.log("Saved src/utils/PaymentLedger.json");
}
