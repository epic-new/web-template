import { readFileSync } from "node:fs";
import { BaseSequencer, type TestSpecification } from "vitest/node";

const JSDOM = /@vitest-environment\s+jsdom\b/;

/**
 * Runs the Node files first, then the jsdom ones. A process is only handed
 * another file that wants the environment it already has, so in a mixed queue
 * Vitest would keep starting new ones.
 */
export default class EnvironmentSequencer extends BaseSequencer {
  async sort(files: TestSpecification[]) {
    const sorted = await super.sort(files);
    const jsdom = new Set(
      sorted.filter((file) => JSDOM.test(readFileSync(file.moduleId, "utf8").slice(0, 2_000))),
    );
    return [...sorted.filter((file) => !jsdom.has(file)), ...jsdom];
  }
}
