#!/usr/bin/env node

/**
 * CLI Entry Point — AI Workflow Evaluator
 *
 * Usage:
 *   npx ts-node src/cli/index.ts ./transcripts/session1.json
 *   npx ts-node src/cli/index.ts ./transcripts/*.json --compare
 *   npx ts-node src/cli/index.ts ./transcripts/session1.md --llm --format json
 */

import { Command } from 'commander';
import * as fs from 'fs';
import * as path from 'path';
import chalk from 'chalk';
import ora from 'ora';
import * as dotenv from 'dotenv';

import { ParserRegistry } from '../parser';
import { extractFeatures } from '../features';
import { evaluate, compareReports } from '../evaluator';
import { enhanceWithLLM } from '../llm';
import { formatReport, formatComparison, OutputFormat } from './formatter';
import { EvaluationReport } from '../types';

// Load .env from project root
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const parser = new ParserRegistry();
const program = new Command();

program
  .name('ai-eval')
  .description('Evaluates AI-assisted coding workflow quality from session transcripts')
  .version('1.0.0')
  .argument('<files...>', 'Transcript file path(s) — supports glob patterns')
  .option('-f, --format <type>', 'Output format: table or json', 'table')
  .option('-o, --output <path>', 'Write report to file instead of stdout')
  .option('--compare', 'Compare multiple transcripts side by side')
  .option('--llm', 'Enable LLM-enhanced semantic analysis (requires OPENAI_API_KEY)')
  .option('--verbose', 'Show per-turn signal details')
  .action(async (files: string[], options) => {
    const format = options.format as OutputFormat;

    // ------------------------------------------------------------------
    // Resolve and validate input files
    // ------------------------------------------------------------------
    const resolvedFiles = resolveFiles(files);

    if (resolvedFiles.length === 0) {
      console.error(chalk.red('Error: No transcript files found.'));
      console.error(chalk.gray('Provide file paths as arguments, e.g.: ai-eval ./transcripts/session.json'));
      process.exit(1);
    }

    console.log(chalk.gray(`\n  Found ${resolvedFiles.length} transcript(s) to evaluate\n`));

    // ------------------------------------------------------------------
    // Process each transcript
    // ------------------------------------------------------------------
    const reports: EvaluationReport[] = [];

    for (const filePath of resolvedFiles) {
      const spinner = ora(`Processing ${path.basename(filePath)}`).start();

      try {
        // 1. Read file
        const content = fs.readFileSync(filePath, 'utf-8');
        const fileName = path.basename(filePath);

        // 2. Parse transcript via registry
        const session = parser.process(content, fileName);
        spinner.text = `Parsed ${session.turns.length} turns from ${fileName}`;

        // 3. Extract features
        const features = extractFeatures(session);

        // 4. Evaluate
        let report = evaluate(features, fileName, session.format);

        // 5. Optional LLM enhancement
        if (options.llm) {
          spinner.text = `Running LLM analysis on ${fileName}...`;
          report = await enhanceWithLLM(session, report) as EvaluationReport;
        }

        reports.push(report);
        spinner.succeed(`Evaluated ${fileName}: ${report.composite.grade} (${report.composite.score})`);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        spinner.fail(`Failed to process ${path.basename(filePath)}: ${message}`);
      }
    }

    if (reports.length === 0) {
      console.error(chalk.red('\nNo transcripts were successfully processed.'));
      process.exit(1);
    }

    // ------------------------------------------------------------------
    // Output results
    // ------------------------------------------------------------------
    let output: string;

    if (options.compare && reports.length > 1) {
      const comparison = compareReports(reports);
      output = formatComparison(comparison, format);
    } else {
      // Output each report
      output = reports.map((r) => formatReport(r, format)).join('\n');
    }

    if (options.output) {
      const outputPath = path.resolve(options.output);
      fs.writeFileSync(outputPath, output, 'utf-8');
      console.log(chalk.green(`\n  Report written to ${outputPath}\n`));
    } else {
      console.log(output);
    }
  });

// ---------------------------------------------------------------------------
// File resolution
// ---------------------------------------------------------------------------

function resolveFiles(patterns: string[]): string[] {
  const resolved: string[] = [];

  for (const pattern of patterns) {
    const absPath = path.resolve(pattern);

    if (fs.existsSync(absPath)) {
      const stat = fs.statSync(absPath);
      if (stat.isDirectory()) {
        // Read all supported files in directory
        const dirFiles = fs.readdirSync(absPath)
          .filter((f) => /\.(json|md|txt|log)$/i.test(f))
          .map((f) => path.join(absPath, f));
        resolved.push(...dirFiles);
      } else {
        resolved.push(absPath);
      }
    } else {
      console.warn(chalk.yellow(`  Warning: file not found — ${pattern}`));
    }
  }

  return [...new Set(resolved)]; // Deduplicate
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

program.parse();
