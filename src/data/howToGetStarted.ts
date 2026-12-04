export interface GettingStartedItem {
  question: string;
  answer: string;
  category: string;
}

export const gettingStartedItems: GettingStartedItem[] = [
  {
    category: "Getting Started",
    question: "What is a crypto wallet, and which one should I use?",
    answer:
      "A crypto wallet is an app that lets you view, receive, and send tokens. To receive Manumit Core (MMC), choose a wallet that supports Ethereum Mainnet, such as MetaMask or Coinbase's Base app (formerly Coinbase Wallet). If you want to follow one set of instructions from start to finish, start with MetaMask.",
  },
  {
    category: "Getting Started",
    question: "How do I create my first crypto wallet?",
    answer:
      "Download your chosen wallet from its official website or verified app store listing. Open it, choose the option to create a new wallet, and follow the setup prompts. If the app gives you a recovery phrase, write it down and keep it somewhere private. Anyone with that phrase can access your wallet. You can share your public wallet address to receive tokens. Keep your recovery phrase and private key to yourself, including when contacting support.",
  },
  {
    category: "Buying MMC",
    question: "How do I buy MMC on the Manumit website?",
    answer:
      "When the presale is open, go to the Presale page on the official Manumit website. Choose an available payment method and follow the checkout instructions. If checkout asks you to connect a wallet, select Connect Wallet and approve the connection in your wallet app. Before confirming, check the amount, the payment network shown at checkout, any fees, and the wallet address that will receive your MMC. Save your order confirmation and any transaction ID so you can check the purchase later.",
  },
  {
    category: "Managing MMC",
    question: "I bought MMC. Why can't I see it in my wallet?",
    answer:
      "Make sure you're viewing the wallet address you used at checkout. MMC is delivered on Ethereum Mainnet. New tokens may need to be added manually before they appear in your wallet.\n\nMetaMask: Open Tokens and look for Add or Import tokens. Choose Ethereum Mainnet if prompted, then paste the official MMC token contract address from the Manumit website. Confirm the import and check your token balance.\n\nCoinbase's Base app: If your app lets you search by contract address, paste the official MMC contract address and look for the Ethereum result. If you see a star, tap it to save the token for easy access.\n\nTo verify that you actually received MMC, look up your public wallet address on Etherscan and check your token transfers.\n\nIf you still can't find an incoming MMC transfer, contact Manumit support with your order confirmation, receiving address, and transaction ID if you have one.",
  },
  {
    category: "Managing MMC",
    question: "How do I send or receive MMC?",
    answer:
      "To receive MMC, open your wallet, tap Receive, and copy your public Ethereum wallet address. Share that address with the sender and tell them to send MMC on Ethereum Mainnet.\n\nTo send MMC, select it in your wallet, tap Send, paste the recipient's Ethereum wallet address, and enter the amount. Double-check the address and network before confirming. You'll generally need a small amount of ETH on Ethereum Mainnet to pay the network fee, also called gas. If it's your first time sending to that address, start with a small test transfer.",
  },
];