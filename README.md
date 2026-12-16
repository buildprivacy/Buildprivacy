# Build Privacy Wallet Address Explorer

A browser-based learning tool that demonstrates a four-step Monero-style wallet address derivation flow:

1. Derive a private view key from a private spend key.
2. Generate spend and view public keys.
3. Build a network-specific CryptoNote Base58 address.
4. Compare a supplied address with the generated address.

All cryptographic calculations run locally in the browser. The app does not send keys to a server or save them between sessions. This project is for learning and experimentation, not for managing real funds.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`.
