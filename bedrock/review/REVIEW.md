# Bedrock update review

This is a data-only proposal. Review each difference against the changelog and a world using the relevant file format before approving any runtime update.

## Stable

[Mojang samples v1.26.70.3](https://github.com/Mojang/bedrock-samples/releases/tag/v1.26.70.3) · [Mojang schemas v1.26.70.3](https://github.com/Mojang/bedrock-schemas/releases/tag/v1.26.70.3)

150 added, 4 removed and 279 changed source documents. 101 changed documents contain rule or form differences. Script API module versions have 8 additions and 4 removals.

| Registry | Added | Removed | Changed schemas | Possible graduations |
| --- | ---: | ---: | ---: | ---: |
| block | 1 | 0 | 2 | 0 |
| entity | 1 | 0 | 10 | 0 |
| item | 0 | 0 | 1 | 0 |
| biome | 0 | 0 | 0 | 0 |

## Preview

[Mojang samples v1.27.0.22-preview](https://github.com/Mojang/bedrock-samples/releases/tag/v1.27.0.22-preview) · [Mojang schemas v1.27.0.20-preview](https://github.com/Mojang/bedrock-schemas/releases/tag/v1.27.0.20-preview)

Upstream builds differ. Keep channels and sources separate.

No new upstream tag or content digest.

## Review gates

0 simple numbered additions passed the candidate filter. Empty proposals must not be signed. Revision numbers are suggestions. Check the last signed revision before signing.

- [ ] Inspect [the machine-readable delta](diff.json), including removed properties, type changes, new constraints and module signatures. Check for renames before removing anything.
- [ ] Check experiment flags, individual file versions and dependency compatibility. Beta-only and possible graduation entries require explicit verification.
- [ ] Review [the proposed additions](candidate.json) separately. Reconcile cross-source contradictions and reject any unsupported rules.
- [ ] Test the reviewed definitions against both final apps and a test world. Keep signing and distribution separate.
