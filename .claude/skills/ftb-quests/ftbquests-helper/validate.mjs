#!/usr/bin/env node
import { validateDirectory, supportedVersions } from './lib/validator.mjs';

const usage = `Usage: node validate.mjs <directory> [--version <target>] [--json]

Read-only SNBT and JSON Schema validation for FTB Quests.
Any two loaded chapters may share at most one quest, including quest-link targets.
Input: ftbquests, quests, or its chapters, reward_tables, or lang directory.
  --version <target>  Minecraft format target (default: 1.21.1)
  --json              Print the complete machine-readable report to stdout
  --help, -h          Show this help

Supported targets: ${supportedVersions.join(', ')}
Exit codes: 0 = all passed; 1 = validation failed; 2 = usage/configuration error.
`;

let json = false;
try {
  const args = process.argv.slice(2);
  let directory;
  let version = '1.21.1';
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') { process.stdout.write(usage); process.exit(0); }
    if (arg === '--json') { json = true; continue; }
    if (arg === '--version') {
      if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error('--version requires a target.');
      version = args[++i];
      continue;
    }
    if (arg.startsWith('-')) throw new Error(`Unknown option: ${arg}.`);
    if (directory) throw new Error('Supply exactly one input directory.');
    directory = arg;
  }
  if (!directory) throw new Error('An input directory is required. Run with --help for usage.');
  const report = await validateDirectory(directory, { version });
  if (json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    console.log(`FTB Quests / Minecraft ${report.version}: ${report.root}`);
    console.log(`${report.passed}/${report.total} files passed; ${report.failed} failed (${report.extensions.snbt} .snbt, ${report.extensions.snbtMerged} .snbt_merged).`);
    console.log(`Chapters: ${report.counts.chapter}; reward tables: ${report.counts.rewardTable}; language files/fragments: ${report.counts.lang}.`);
    console.log(`Quests: ${report.objects.quests}; tasks: ${report.objects.tasks}; quest rewards: ${report.objects.rewards}; table entries: ${report.objects.rewardTableEntries}.`);
    if (report.emptyLanguageFiles.length) {
      console.log(`Accepted ${report.emptyLanguageFiles.length} empty optional 1.20.1 locale placeholders as empty translation dictionaries.`);
    }
    let shown = 0;
    const issueCount = report.files.reduce((sum, file) => sum + file.issues.length, 0);
    for (const file of report.files) {
      for (const issue of file.issues) {
        if (shown++ < 50) console.error(`${file.file}${issue.path === '/' ? '' : issue.path}: [${issue.stage}] ${issue.message}`);
      }
    }
    if (issueCount > 50) console.error(`${issueCount - 50} more issues. Use --json for the complete report.`);
    if (report.ignored.length) console.log(`Ignored ${report.ignored.length} non-SNBT files or symbolic links.`);
  }
  process.exitCode = report.valid ? 0 : 1;
} catch (error) {
  if (json) process.stdout.write(`${JSON.stringify({ valid: false, error: error.message })}\n`);
  else console.error(error.message);
  process.exitCode = 2;
}
