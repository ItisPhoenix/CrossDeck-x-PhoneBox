# Local PhoneBox OpenCode integration

Based on upstream v0.10.20. Keep official auto-updates enabled; an official update can overwrite this local build. Reapply and retest against the new release if necessary. Do not downgrade.

- Normalize OpenCode's IPv4 wildcard advertisement to localhost before the existing loopback guard.
- Offer OpenCode in the Clock provider choices.
- When OpenCode quota is selected on an enabled widget, query the official HTTPS Go usage endpoint every three minutes. Read the existing OpenCode API key locally, use it only at opencode.ai, disable redirects, never return or log it, and never refresh or modify it.
- Only quota percentages and reset times are sent to PhoneBox clients. No prepaid credit balance is inferred. Failed requests do not create zero usage.
- Official update repository and approval settings are unchanged.
