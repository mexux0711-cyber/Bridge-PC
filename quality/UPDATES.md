# Maintaining the shared editor and data channel

[Source evidence](../bedrock/EVIDENCE.md) · [Automated checks](../bedrock/README.md) · [Rule changes](../changes/BEDROCK.md) · [Script API](../script-update/SCRIPT-API.md)

## One reviewed snapshot, two independent builds

The Android repository is the authoring checkout for shared editor changes. Each checkout contains a complete copy of the reviewed inputs and a versioned [lock file](editor.lock.json). Neither installed app needs the other repository or a network connection to edit or validate a project. The lock hashes text with LF endings. The artifact checks separately compare the bytes packaged for the two hosts.

1. Start with clean Git checkouts of the two intended review branches. Keep platform-specific edits separate. Read the audit, changes to numbered schemas, known version gates, the Creator notes and vanilla examples. Preserve the original input hashes. Never import an upstream package over the final editor.
2. Change the shared sources once. The version gates in [bedrock-rules.js](../app/assets/bedrock-rules.js) feed the build adapter and diagnostics. Keep older branches in [bedrock.py](../changes/bedrock.py). Use [components.json](../changes/components.json) for built-in additions. Review template generation, Script API pins, language keys and tests. Update the snapshot version in [shared.py](shared.py) for a new revision.
3. Stage the reviewed new files in Git so the lock can discover them. Run the following from the authoring checkout. Inspect the copied files and stage them in the PC checkout before the final comparison. A removed or renamed source needs deliberate review on both sides. The sync command does not delete peer files or overwrite pending shared changes.

```sh
python quality/shared.py --lock
python quality/shared.py --sync ../Bridge-PC
# Inspect and stage the reviewed files in both repositories, including the lock.
python quality/shared.py --peer ../Bridge-PC
```

4. Prepare each editor and run the [build and test commands](../BUILD.md). Each build derives its own editor package from pinned assets. Check both final packages with [test-packaged.py](../changes/test-packaged.py) and [artifacts.py](artifacts.py). Use the same verified build for device testing and distribution. Each repository checks the lock and regressions on pushes and pull requests. On main, CI checks the other default branch for drift. Staggered integrations can transiently show a mismatch until both land.
5. Do not distribute before review. Android gets a new signed beta and its own tag. Windows replaces the current installer and ZIP on the existing release after successful verification. Only the current Windows pair stays public.

## Upstream discovery

[Scheduled review](https://github.com/mexux0711-cyber/Bridge-Movile/blob/review/bedrock-beta13/.github/workflows/bedrock-upstream.yml) is owned by Android. Once integrated on the default branch, the job runs on Tuesdays and Fridays at 09:17 UTC or by manual dispatch on main. It checks official releases, compares the numbered and Preview channels separately, generates a data-only proposal and runs checks against both checkouts. The write job can propose a draft PR with only allowlisted report files. Enable GitHub Actions pull-request creation for the repository if the bot is denied. The job has no signing key, app release permission flow or auto-merge step.

Treat discrepancies as review items. Registry presence alone cannot establish removal, a rename, a semantic default, a version gate or the end of an experiment. [Reproduce the source diff](../bedrock/README.md) and compare [official creator updates](https://learn.microsoft.com/minecraft/creator/) with the [game changelogs](https://www.minecraft.net/updates). The watcher is driven by Mojang metadata releases. A prose-only change with no associated release may require manual review. An empty candidate is an inventory result and cannot be installed.

## Independent signed updates

The base package remains embedded. Format 1 updates are **cumulative additions relative to the built-in set**. Each update contains only data for added components, not an APK, a program, an entire vanilla archive, or a chain of downloads. Include prior supported additions in a new revision. The editor uses a signed envelope with a base64 payload and a base64 P-256 ECDSA signature in IEEE P1363 format over the exact UTF-8 payload bytes, using SHA-256. Web Crypto rechecks the signature and the allowlist at startup.

A reviewed payload has numeric `format: 1`, a positive, increasing integer `revision`, a three-part `target` and 1–256 component entries. An entry specifies `kind` (block, entity or item), a Minecraft ID, inclusive `since`, optional exclusive `until`, optional `baseOnly` for blocks, and an inline schema. The restricted subset permits scalar types, arrays, nested object properties, enums, required keys, bounds, simple defaults and descriptions. Code, scripts, reference URLs, extra schema keywords, attempts to replace built-ins and large inputs are refused. New behavior logic, replacements, Script API compiler or type changes and new project-selector branches require the reviewed build path. The existing catalog updater still handles IDs separately.

1. Review the source delta, create a nonempty payload, test both clients with a test key and inspect the rendered suggestions and diagnostics. The runtime overlays version-specific schema paths in memory. A new file format is never written by installing a package.
2. Run `node quality/definitions-test.cjs` for the disposable-key tests. Use a separately protected data key for release signing only. The Android keystore has no role here. This command reads PEM through standard input and verifies the result against the public key in the app. Keep the private key outside the checkout, the shell history and CI. Use an approved local key provider.

```sh
node quality/sign-data.cjs --reviewed reviewed.json signed.json < /protected/external/data-key.pem
```

3. Inspect the signed artifact on isolated devices using **Bedrock definitions → Import package**. After explicit approval, publish only the approved envelope at `bedrock/stable.json` on the Android default branch. This file is the single optional online channel for both apps. No candidate is automatically signed or published. A missing channel file means no available update.
4. **Check for updates** retrieves only that fixed channel. The user chooses **Use definitions** and reopens the editor. The cache stores up to four signed revisions plus the built-in fallback. A failed check leaves the existing selection intact. A failed schema merge falls back to an earlier usable revision or built-ins. Select **Restore** to roll back manually.
5. Preserve a recovery copy of the separate signing key under maintainer control. If it becomes unavailable or compromised, ship a reviewed app update with a new trust anchor. There is no unsigned override.
