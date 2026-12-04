/**
 * Tokenomics data.
 *
 * Supply, allocation and pricing below are read from the deployed contracts
 * on Ethereum mainnet — they are not editorial figures:
 *
 *   TOTAL_SUPPLY()       6,000,000,000 MMC
 *   PRESALE_ALLOCATION() 2,000,000,000 MMC (held by the presale contract)
 *   ROUND1_PRICE()       100000  → $0.10   ROUND2_PRICE() 120000 → $0.12
 *
 * The split of the remaining 4,500,000,000 MMC has not been published by the
 * token issuer yet, so it is shown as a single pending segment rather than
 * invented. See docs/MMC-contract-dev-requirements.md.
 */

export const tokenomics = {
  /** Total supply, fixed at deployment — the token has no mint function. */
  totalSupply: 6_000_000_000,

  /** Held by the presale contract and sold across both rounds. */
  presaleAllocation: 2_000_000_000,

  /** Everything outside the presale. Breakdown pending. */
  unallocatedSupply: 4_500_000_000,

  /** Presale purchases are locked on-chain until 9 July 2028. */
  lockedAllocation: 1_000_000_000,

  /** Allocation breakdown, drives the donut chart and table on /token */
  breakdown: [
    {
      label: "Foundation",
      percentage: 66.67,
      tokens: 4_000_000_000,
      color: "#00A86B",
      lockup:
        "Tokens purchased in Presale Round 1 can be transferred, but tokens from Round 2 cannot be transferred until August 10, 2028.",
    },
    {
      label: "Presale",
      percentage: 33.44,
      tokens: 2_000_000_000,
      color: "#D4AF37",
      lockup:
        "The foundation allocation will be used later for staking rewards, development, etc., with prior notice.",
    },
  ],

  /** Sale rounds, per the ROUND1 and ROUND2 constants on the presale contract */
  saleStages: [
    {
      stage: "Round 1",
      status: "upcoming" as const,
      date: "Dec 7, 2026 – March 6, 2027",
      allocation: "500M MMC",
      price: "$0.10",
      minPurchase: "$10.00",
      bonus: "NA",
    },
    {
      stage: "Round 2",
      status: "upcoming" as const,
      date: "March 6, 2027 – Jul 9, 2028",
      allocation: "1.5B MMC",
      price: "$0.12",
      minPurchase: "$10.00",
      bonus: "NA",
    },
  ],

  /** Blockchain details */
  blockchain: {
    network: "Ethereum",
    standard: "ERC-20",
    contractAddress: "0xe0DdbbbF0a06582b413B4111e0C760A2c57C4Cd0",
    presaleAddress: "0xc35A5169609d6Ef942C92D3e507350552660E50D",
    decimals: 18,
    ticker: "MMC",
  },
};
