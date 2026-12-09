#!/usr/bin/env bun
import { runMain } from "citty";

import { main } from "./cli.js";

if (import.meta.main) {
  await runMain(main);
}
