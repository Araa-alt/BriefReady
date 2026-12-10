import "dotenv/config";
import { analyzeClientRequest } from "./analyzer.ts";
import { ENGINE_TEST_CASES } from "./testCases.ts";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractRetryDelayMs(err: unknown): number | null {
  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(/Please retry in (\d+(?:\.\d+)?)s/);
  if (match) {
    return Math.ceil(parseFloat(match[1]) * 1000) + 1500;
  }
  return null;
}

async function runWithQuotaWait(clientRequest: string) {
  try {
    return await analyzeClientRequest(clientRequest, { maxRetries: 2 });
  } catch (err) {
    const delayMs = extractRetryDelayMs(err);
    if (delayMs) {
      console.log(`Rate limit hit; waiting ${Math.ceil(delayMs / 1000)}s for quota reset...`);
      await sleep(delayMs);
      return await analyzeClientRequest(clientRequest, { maxRetries: 1 });
    }
    throw err;
  }
}

async function main() {
  const argIndex = process.argv[2] !== undefined ? Number(process.argv[2]) : null;
  const casesToRun =
    argIndex !== null && !Number.isNaN(argIndex) && ENGINE_TEST_CASES[argIndex]
      ? [ENGINE_TEST_CASES[argIndex]]
      : ENGINE_TEST_CASES;

  console.log("=== BriefReady Analysis Engine Test Suite ===\n");

  let allPassed = true;

  for (let i = 0; i < casesToRun.length; i++) {
    const tc = casesToRun[i];
    if (i > 0) {
      // Pace calls at ~15s intervals to stay safely within free-tier 5 RPM limit
      await sleep(15000);
    }

    console.log(`------------------------------------------------------------`);
    console.log(`${tc.label}`);
    console.log(`Category: ${tc.category}`);
    console.log(`Input:\n"${tc.clientRequest}"\n`);

    try {
      const result = await runWithQuotaWait(tc.clientRequest);
      console.log(`Model: ${result.model} | Duration: ${result.durationMs}ms`);
      console.log(`Schema Valid: ${result.validation.schemaValid}`);
      console.log(`Markdown Fences Present: ${result.validation.hasMarkdownFences}`);
      console.log(`Verbatim Quote Audit Passed: ${result.validation.quoteAuditPassed}`);

      if (!result.validation.quoteAuditPassed) {
        allPassed = false;
        console.log("Quote Audit Issues:");
        console.log(JSON.stringify(result.validation.quoteAuditIssues, null, 2));
      }

      console.log("\nStructured JSON Output:");
      console.log(JSON.stringify(result.analysis, null, 2));
    } catch (err) {
      allPassed = false;
      console.error(
        `FAILED (${tc.id}):`,
        err instanceof Error ? err.message : String(err)
      );
    }

    console.log("\n");
  }

  console.log(`=== Suite Complete. All audits passed: ${allPassed} ===`);
  if (!allPassed) {
    process.exitCode = 1;
  }
}

main();
