# LotRelay · Supply chain tracking

[Live app](https://vamshi-lotrelay.vercel.app) · [M.R. Vamshi](https://github.com/rvmrv)

Trace a batch from producer to shop with a two-step handover at each stop.

## How it works

[Contract](projects/custody/Custody.sol) · [Tests](tests/contract.test.mjs) · [Interface](web/ui.mjs)

The build compiles Solidity 0.8.39 for Cancun. EthereumJS VM executes the bytecode in a fresh browser session. Ethers v6 encodes calls and decodes events and reverts. The activity panel reports execution gas, excluding network fees.

## Run locally

With Node 24, npm and Python 3 installed, run

    npm ci
    npm test
    python -m http.server 8080 --directory dist --bind 127.0.0.1

Open http://127.0.0.1:8080. Tests rebuild the client. Deploy dist as a static site with the supplied security headers.

## Scope

Recorded handovers are claims by simulated actors. Physical custody needs separate checks. Roles are simulated, with no wallet or external network. State clears on reload. Use sample data only. Independent AI-assisted portfolio work without a third-party audit. Do not use for real funds or protected records.

## Practical walkthrough

Register a batch, cancel an offer, then complete both handovers. Track another reference to compare batches. Each handover has a unique offer number. A cancelled or accepted receipt cannot be reused to take custody. Export the event log as JSON before resetting the session.

## Continuous checks

[Verification runs](https://github.com/rvmrv/vamshi-lotrelay/actions/workflows/verify.yml) test this repository on changes and check the public deployment daily.
