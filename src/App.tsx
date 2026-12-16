import { useState } from 'react'
import {
  buildAddress,
  derivePrivateViewKey,
  derivePublicKeys,
  isPrivateKeyFormat,
  type Network,
} from './monero'
import './App.css'

const networks: { label: string; value: Network }[] = [
  { label: 'Mainnet', value: 'mainnet' },
  { label: 'Testnet', value: 'testnet' },
  { label: 'Stagenet', value: 'stagenet' },
]

function KeyOutput({ label, value }: { label: string; value: string }) {
  return (
    <div className="key-output">
      <span>{label}</span>
      <code>{value}</code>
    </div>
  )
}

function App() {
  const [spendKey, setSpendKey] = useState('')
  const [privateViewKey, setPrivateViewKey] = useState('')
  const [publicKeys, setPublicKeys] = useState<ReturnType<typeof derivePublicKeys> | null>(null)
  const [network, setNetwork] = useState<Network>('mainnet')
  const [address, setAddress] = useState<ReturnType<typeof buildAddress> | null>(null)
  const [addressToCompare, setAddressToCompare] = useState('')
  const [comparison, setComparison] = useState<boolean | null>(null)
  const [error, setError] = useState('')

  const canDeriveViewKey = isPrivateKeyFormat(spendKey)

  function handleSpendKeyChange(value: string) {
    setSpendKey(value.trim())
    setPrivateViewKey('')
    setPublicKeys(null)
    setAddress(null)
    setComparison(null)
    setError('')
  }

  function handleDeriveViewKey() {
    try {
      setPrivateViewKey(derivePrivateViewKey(spendKey))
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to derive the private view key.')
    }
  }

  function handleGeneratePublicKeys() {
    try {
      setPublicKeys(derivePublicKeys(spendKey, privateViewKey))
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to generate public keys.')
    }
  }

  function handleBuildAddress() {
    if (!publicKeys) return

    try {
      setAddress(buildAddress(publicKeys, network))
      setComparison(null)
      setError('')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to build the address.')
    }
  }

  function handleCompareAddress() {
    setComparison(addressToCompare.trim() === address?.address)
  }

  function handleNetworkChange(value: Network) {
    setNetwork(value)
    setAddress(null)
    setComparison(null)
  }

  return (
    <main className="page-shell">
      <header className="site-header">
        <a className="brand" href="#top" aria-label="Build Privacy home">
          <span className="brand-mark" aria-hidden="true">B</span>
          <span>buildprivacy<span className="brand-dot">.</span>org</span>
        </a>
        <a className="header-link" href="#how-it-works">How it works</a>
      </header>

      <section className="intro" id="top">
        <p className="eyebrow"><span className="eyebrow-dot" /> PRIVACY, BY DESIGN</p>
        <h1>Build a privacy wallet address</h1>
        <p className="intro-copy">
          Follow the key-derivation process step by step and see how a private spend key
          becomes a public address.
        </p>
        <div className="privacy-note">
          <span className="note-icon" aria-hidden="true">i</span>
          <p>
            This tool runs entirely in your browser. Your keys are never sent to a server.
            It is for learning and experimentation, not for managing real funds.
          </p>
        </div>
      </section>

      <section className="steps" aria-label="Wallet address derivation steps">
        <article className={`step-card ${privateViewKey ? 'step-card-complete' : ''}`}>
          <div className="step-status">
            <span className="step-badge">STEP 1</span>
            <span className="status-text">{privateViewKey ? 'Complete' : 'Not started'}</span>
          </div>
          <h2>Create your Private View Key</h2>
          <p className="step-summary">
            <strong>You do:</strong> Paste your private spend key.<br />
            <strong>You get:</strong> A derived private view key.
          </p>
          <div className="how-it-works" id="how-it-works">
            <strong>How it works:</strong> Starting with your private spend key (a 256-bit
            scalar), we reduce it modulo the curve order, then hash it with Keccak-256 and
            reduce again. The resulting private view key can reveal incoming transactions
            without granting spending authority.
          </div>
          <label className="field-label" htmlFor="spend-key">
            Private spend key <span>(64 hex characters)</span>
          </label>
          <input
            autoComplete="new-password"
            className="text-input secret-input"
            id="spend-key"
            maxLength={64}
            onChange={(event) => handleSpendKeyChange(event.target.value)}
            placeholder="Paste your 64-character hex private key"
            spellCheck={false}
            type="password"
            value={spendKey}
          />
          <p className="field-hint">Use a 64-character hexadecimal key (0–9, a–f).</p>
          <button
            className="primary-button"
            disabled={!canDeriveViewKey}
            onClick={handleDeriveViewKey}
            type="button"
          >
            Derive private view key from spend key
          </button>
          {privateViewKey && (
            <div className="result-panel">
              <p className="result-title">Your private view key</p>
              <KeyOutput label="Private view key" value={privateViewKey} />
              <p className="field-hint">Keep this secret. Anyone with it may view incoming activity.</p>
            </div>
          )}
        </article>

        <article className={`step-card ${publicKeys ? 'step-card-complete' : ''}`}>
          <div className="step-status">
            <span className="step-badge">STEP 2</span>
            <span className="status-text">{publicKeys ? 'Complete' : 'Not started'}</span>
          </div>
          <h2>Generate Public Keys</h2>
          <p className="step-summary">
            <strong>You do:</strong> Use your private spend and private view keys.<br />
            <strong>You get:</strong> Your public spend and public view keys.
          </p>
          <div className="how-it-works">
            <strong>How it works:</strong> Both private keys are scalars. Each is multiplied
            by the Ed25519 base point G to produce a public key: P = k × G.
          </div>
          <button
            className="primary-button"
            disabled={!privateViewKey}
            onClick={handleGeneratePublicKeys}
            type="button"
          >
            Generate public keys (spend + view)
          </button>
          {!privateViewKey && (
            <p className="field-hint">Enter a spend key and complete Step 1 to enable this action.</p>
          )}
          {publicKeys && (
            <div className="result-panel">
              <p className="result-title">Your public keys</p>
              <KeyOutput label="Public spend key" value={publicKeys.spendPublicKey} />
              <KeyOutput label="Public view key" value={publicKeys.viewPublicKey} />
              <p className="field-hint">Public keys can be shared; they do not let others spend your funds.</p>
            </div>
          )}
        </article>

        <article className={`step-card ${address ? 'step-card-complete' : ''}`}>
          <div className="step-status">
            <span className="step-badge">STEP 3</span>
            <span className="status-text">{address ? 'Complete' : 'Not started'}</span>
          </div>
          <h2>Build the Wallet Address</h2>
          <p className="step-summary">
            <strong>You do:</strong> Combine your public keys with the network prefix.<br />
            <strong>You get:</strong> A Base58 address and its byte breakdown.
          </p>
          <div className="how-it-works">
            <strong>How it works:</strong> Add the network prefix to the public spend and view
            keys, hash the payload with Keccak-256, append the first four checksum bytes,
            then encode the result in CryptoNote Base58.
          </div>
          <label className="field-label" htmlFor="network">Network</label>
          <select
            className="text-input"
            id="network"
            onChange={(event) => handleNetworkChange(event.target.value as Network)}
            value={network}
          >
            {networks.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <button
            className="primary-button"
            disabled={!publicKeys}
            onClick={handleBuildAddress}
            type="button"
          >
            Build address from public keys
          </button>
          {!publicKeys && <p className="field-hint">Generate public keys in Step 2 to enable this action.</p>}
          {address && (
            <div className="result-panel">
              <p className="result-title">Your {network} address</p>
              <KeyOutput label="Wallet address" value={address.address} />
              <p className="result-title">Address byte breakdown</p>
              <KeyOutput label="Network prefix" value={address.prefixHex} />
              <KeyOutput label="Public spend key" value={address.spendPublicKeyHex} />
              <KeyOutput label="Public view key" value={address.viewPublicKeyHex} />
              <KeyOutput label="Checksum (first 4 bytes)" value={address.checksumHex} />
              <p className="field-hint">The checksum is appended before CryptoNote Base58 encoding.</p>
            </div>
          )}
        </article>

        <article className={`step-card ${comparison !== null ? 'step-card-complete' : ''}`}>
          <div className="step-status">
            <span className="step-badge">STEP 4</span>
            <span className="status-text">{comparison !== null ? 'Complete' : 'Not started'}</span>
          </div>
          <h2>Check Your Address</h2>
          <p className="step-summary">
            <strong>You do:</strong> Paste an address to compare.<br />
            <strong>You get:</strong> A clear match or mismatch confirmation.
          </p>
          <div className="how-it-works">
            <strong>How it works:</strong> Paste a destination address and compare it with
            the one computed from your keys. If they match, you have confirmed how the
            key-derivation pipeline produces a privacy blockchain address.
          </div>
          <label className="field-label" htmlFor="address-check">Address to compare</label>
          <input
            className="text-input"
            id="address-check"
            onChange={(event) => {
              setAddressToCompare(event.target.value.trim())
              setComparison(null)
            }}
            placeholder="Paste the address you want to check"
            spellCheck={false}
            type="text"
            value={addressToCompare}
          />
          <button
            className="primary-button"
            disabled={!address || !addressToCompare}
            onClick={handleCompareAddress}
            type="button"
          >
            Compare addresses
          </button>
          {!address && <p className="field-hint">Build an address in Step 3, then paste an address to compare.</p>}
          {comparison !== null && (
            <p className={`comparison-result ${comparison ? 'match' : 'mismatch'}`} role="status">
              <span aria-hidden="true">{comparison ? '✓' : '!'}</span>
              {comparison ? 'The addresses match.' : 'The addresses do not match.'}
            </p>
          )}
        </article>
      </section>

      {error && <p className="error-message" role="alert">{error}</p>}

      <footer className="site-footer">
        <span>BUILD PRIVACY</span>
        <span>Keys stay on this device.</span>
      </footer>
    </main>
  )
}

export default App
