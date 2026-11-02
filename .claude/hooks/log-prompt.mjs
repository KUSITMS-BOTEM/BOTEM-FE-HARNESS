#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { appendLogEntry } from "./lib/log-path.mjs";

const data = JSON.parse(readFileSync(0, "utf8"));

const entry = { ts: new Date().toISOString(), type: "prompt", content: data.prompt };
appendLogEntry(data.session_id, entry);
