import { createPublicClient, createWalletClient, http, keccak256, toHex, parseAbi } from "viem";
import { mainnet } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";

const PRESALE = "0xc35A5169609d6Ef942C92D3e507350552660E50D";
const BUYER = "0x3701Ad53e9233523729D781416Ac7c0687688438";
const USD6 = 10000000n;


const ORDERS = [
  { id: "a8308b02-ee82-48b9-b42b-9a4257d7779c", paidAt: 1796735917n },
  { id: "6d6cfc22-58b0-42ae-a800-8c6e419fc16d", paidAt: 1797013159n },
  { id: "4dec125d-2f41-4b9f-bfb4-7fd7d96986fa", paidAt: 1797016267n },
  { id: "399528d6-d582-43d9-b462-5c2058c893c4", paidAt: 1797018402n },
];

const abi = parseAbi([
  "function quoteOffchainForRound(uint256,uint256) pure returns (uint256)",
  "function recordOffchainPurchase(address,uint256,bytes32,uint256,uint256)",
]);

const rpc = process.env.RPC_URL ?? process.env.NEXT_PUBLIC_RPC_URL;
const rawKey = (process.env.PROCESSOR_PRIVATE_KEY ?? "").trim();
const account = privateKeyToAccount(rawKey.startsWith("0x") ? rawKey : `0x${rawKey}`);
const publicClient = createPublicClient({ chain: mainnet, transport: http(rpc) });
const wallet = createWalletClient({ account, chain: mainnet, transport: http(rpc) });
const send = process.argv[2] === "send";

for (const o of ORDERS) {
  const paymentId = keccak256(toHex(`nowpayments-order:${o.id}`));
  const minOut = await publicClient.readContract({
    address: PRESALE, abi, functionName: "quoteOffchainForRound", args: [USD6, 1n],
  });
  const args = [BUYER, USD6, paymentId, o.paidAt, minOut];
  try {
    await publicClient.simulateContract({
      account, address: PRESALE, abi, functionName: "recordOffchainPurchase", args,
    });
    console.log(o.id, "simulation OK, MMC:", minOut / 10n ** 18n);
    if (send) {
      const hash = await wallet.writeContract({
        address: PRESALE, abi, functionName: "recordOffchainPurchase", args,
      });
      await publicClient.waitForTransactionReceipt({ hash });
      console.log(o.id, "SENT", hash);
    }
  } catch (e) {
    console.log(o.id, "SKIPPED:", e.shortMessage ?? e.message);
  }
}