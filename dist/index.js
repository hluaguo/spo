#!/usr/bin/env node
import { logger } from "./lib/logger";
async function main() {
    logger.info("spo — Simulated Public Opinion");
}
main().catch((err) => logger.error(err));
