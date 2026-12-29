# Script import and classification

The pinned editor can match several file definitions for a single JS or TS
extension. Choosing the first match sent ordinary Minecraft modules to
**BP/commands/**. Changing the order would still leave an ambiguous extension.
The detector in [script-detect.js](../app/assets/script-detect.js) and the
planner in [script-files.js](../app/assets/script-files.js) inspect the source
before the importer selects a destination. Both work offline. Neither runs,
imports, transpiles or evaluates the supplied source.

## What distinguishes the formats

| Format | Default destination | Evidence and reference |
| --- | --- | --- |
| Minecraft JavaScript or TypeScript | BP/scripts | The [Script API](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/?view=minecraft-bedrock-stable) uses modules in the @minecraft namespace. Runtime code can also be a helper, a class, a constant, a relative import or a script entry point. |
| Commands registered in game | BP/scripts | The [custom command registry](https://learn.microsoft.com/en-us/minecraft/creator/documents/scripting/custom-commands) and [Dimension.runCommand](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/dimension?view=minecraft-bedrock-stable) are runtime APIs. Calling a command or registering a custom component also keeps the module in scripts. |
| Dash command | BP/commands | [Dash commands](https://bridge-core.app/guide/advanced/custom-commands/index.html) export a default callback, optionally wrapped with defineCommand. The callback sets the name and template. The optional schema describes command arguments. |
| Dash component | BP/components/item, BP/components/block or BP/components/entity | [Dash components](https://bridge-core.app/guide/advanced/custom-components/index.html) can use defineComponent and can create JSON at Minecraft component paths. A missing category requires review. The suggested category in that case is entity. |
| Molang AST transformation | BP/scripts/molang | The [bridge preset](https://github.com/bridge-core/editor-packages/blob/main/packages/minecraftBedrock/preset/simpleFile/molangAST/script.js) exports a function accepting an AST. The [file type list](https://bridge-core.app/extensions/misc/file-types.html) distinguishes these scripts from .molang source files. |
| Generator | Original content folder | [Generators](https://bridge-core.app/guide/advanced/generator-scripts/) export data or a file collection and can import @bridge/generate. Their location affects their output. A standalone generator without a known content folder needs review. BP is the initial suggestion. |
| Minecraft function | BP/functions | [Functions](https://learn.microsoft.com/en-us/minecraft/creator/documents/functionsintroduction) are command lists stored in .mcfunction files. |

The [Dash plugin configuration](https://bridge-core.app/guide/advanced/dash/)
controls which transforms are active. A recognized transform with a missing
plugin needs review. Legacy Bridge.register signatures are recognized using
command_name and component_name in the bundled compiler's v1 compatibility
adapters. No compiler plugin is started during detection.

## Calling the detector

Both browser scripts and CommonJS tests use the same API.

~~~js
const suggestion = ScriptDetect.classify({
  path: 'BP/commands/main.ts',
  text: 'import { world } from "@minecraft/server"',
  config: { packs: { behaviorPack: './BP' } },
  manifest: { modules: [{ type: 'script', entry: 'scripts/main.js' }] }
})
// suggestion.kind === 'script'
// suggestion.dir === 'BP/scripts'
~~~

The optional folder field is a user-selected project-relative destination.
The optional refs input is a boolean indicating an incoming runtime reference,
or an array or set of resolved paths. The result contains kind, dir, a stable
reason key for translation, ambiguous, unsafe and refs. ScriptDetect.dir
returns a default for a kind, the project config and an optional component
category. The project can override pack roots in config.packs. The
[pack manifest](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/addonsreference/packmanifest?view=minecraft-bedrock-stable)
can associate a compiled JS entry point with a TS source file.

ScriptDetect.refs returns literal module references in source order. Each
specifier occupies the half-open UTF-16 range [start, end) without quotes.
Apply replacements from right to left. The scanner understands static imports,
re-exports, type-only imports, reference paths in TypeScript directives,
literal dynamic imports, require and require.resolve. It skips comments, string
contents and regular expression bodies. Template expressions are scanned
separately. The array's nonenumerable unsafe flag reports computed imports,
escaped specifiers, certain lexical errors or analysis limits. A caller must
check that flag before attempting to rewrite references.

This is a bounded lexical analysis. It does not validate JS or TS grammar,
resolve every alias, predict computed module names or guarantee Minecraft
supports the referenced module version. Analysis stops at 2 Mi UTF-16 code
units, 160,000 tokens or a nesting depth above 1,024. Incomplete scans are
unsafe for automatic reference edits. The importer also caps input at 256
files, 2 MiB per file and 8 MiB total.

## Destination review

1. Explicit folder choices take precedence. Whole projects or packs with
   config.json or manifest.json go through the existing project importer.
2. Preserve recognized pack roots and subdirectories. If a source script
   already sits in commands, suggest the matching scripts subfolder and
   require review. A stale entry point or dependency under commands cannot
   silently put a runtime module there again.
3. For loose files, use a unique missing runtime reference or script entry
   when available. Follow relative links from roots through the batch. Each
   file is assigned at most once, including cycles. Dash files keep their
   category. A conflicting dependency blocks the plan. Unresolved links
   produce warnings. Source text stays intact during import.
4. Compare Unicode-normalized names case-insensitively, check folder and file
   collisions and reserve the compiled JS name for TS sources. Identical
   duplicates at the same path are skipped. Existing content that differs
   requires explicit replacement approval in the importer.
5. Existing-project repair is a separate preview. Mixed Dash/runtime sources
   stay protected. Import suggestions alone never authorize a move.

## Regression checks

Run from the repository root with Node.js.

~~~sh
node v3/script-detect-test.cjs
node v3/script-files-test.cjs
node --test v3/script-*-test.cjs
~~~

On 2026-12-29 the first suite passed 66 classifications covering cases 1–15
and additional checks for reference offsets, computed imports, inert input and
analysis limits. The planner passed 37 scenarios including case 16, duplicate
names, plus folder-handle and read failure tests. The combined run passed
27 Node test entries across detection, planning, index updates, recovery and
repair. These checks exercise local data and simulated adapters. They do not
verify a physical Android picker, a running game or a native device restart.
