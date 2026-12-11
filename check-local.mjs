import { createPublicClient, http, keccak256, toHex, parseAbi } from "viem";
import { mainnet } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";

const PRESALE = "0xc35A5169609d6Ef942C92D3e507350552660E50D";
const ORDER_ID = "6d6cfc22-58b0-42ae-a800-8c6e419fc16d";
const BUYER = "0x3701Ad53e9233523729D781416Ac7c0687688438";
const USD6 = 10000000n;
const PAID_AT = 1797013159n;

const abi = parseAbi([
  "function offchainProcessor(address) view returns (bool)",
  "function paused() view returns (bool)",
  "function presaleInventory() view returns (uint256)",
  "function roundAt(uint256) pure returns (uint256)",
  "function quoteOffchainForRound(uint256,uint256) pure returns (uint256)",
  "function recordOffchainPurchase(address,uint256,bytes32,uint256,uint256)",
]);

const rpc = process.env.RPC_URL ?? process.env.NEXT_PUBLIC_RPC_URL;
const client = createPublicClient({ chain: mainnet, transport: http(rpc) });

let account;
try {
  account = privateKeyToAccount(process.env.PROCESSOR_PRIVATE_KEY);
  console.log("1. Key OK. Processor address:", account.address);
} catch (e) {
  console.log("1. KEY PROBLEM:", e.message);
  process.exit(1);
}

const read = (fn, args = []) => client.readContract({ address: PRESALE, abi, functionName: fn, args });

console.log("2. Authorized processor:", await read("offchainProcessor", [account.address]));
console.log("3. Paused:", await read("paused"));
console.log("4. Inventory (MMC):", (await read("presaleInventory")) / 10n ** 18n);
console.log("5. ETH for gas:", Number(await client.getBalance({ address: account.address })) / 1e18);

const round = await read("roundAt", [PAID_AT]);
const minOut = await read("quoteOffchainForRound", [USD6, round]);
console.log("6. Round:", round, "Expected MMC:", minOut / 10n ** 18n);

const paymentId = keccak256(toHex(`nowpayments-order:${ORDER_ID}`));
try {
  await client.simulateContract({
    account, address: PRESALE, abi, functionName: "recordOffchainPurchase",
    args: [BUYER, USD6, paymentId, PAID_AT, minOut],
  });
  console.log("7. Simulation OK. The credit would succeed.");
} catch (e) {
  console.log("7. SIMULATION FAILED:", e.shortMessage ?? e.message);
}