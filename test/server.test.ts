import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { EXPLAIN_STYLE, SERVER_INSTRUCTIONS } from "../src/engine/persona.js";

it("delivers the teaching style with the current step", async () => {
  const client = new Client({ name: "test", version: "0.0.0" });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ["--import", "tsx", "src/server.ts"],
      env: { NBC_PROJECT_ROOT: mkdtempSync(join(tmpdir(), "nbc-server-")) },
    }),
  );
  const call = async (name: string, args: Record<string, unknown> = {}) => {
    const { content } = await client.callTool({ name, arguments: args });
    return JSON.parse((content as { text: string }[])[0]!.text);
  };

  try {
    assert.ok(SERVER_INSTRUCTIONS.includes(EXPLAIN_STYLE));
    await call("create_plan", { goal: "Search", steps: [{ title: "Debounce", instruction: "Wait for a pause" }] });

    const { step, howToExplain } = await call("current_step");
    assert.equal(step.title, "Debounce");
    assert.equal(howToExplain, EXPLAIN_STYLE);

    await call("skip_step");
    assert.equal(await call("current_step"), null);
  } finally {
    await client.close();
  }
});
