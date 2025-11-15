#!/usr/bin/env node

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");

const sourceDir = path.resolve(
  projectRoot,
  "node_modules",
  "@nutrient-sdk",
  "viewer",
  "dist",
);
const destinationDir = path.resolve(projectRoot, "public", "nutrient");

function log(message) {
  console.log(`[nutrient-sdk] ${message}`);
}

function ensureAssets() {
  if (!fs.existsSync(sourceDir)) {
    log("Source directory not found. Have you installed dependencies?");
    return;
  }

  fs.mkdirSync(path.dirname(destinationDir), { recursive: true });

  if (fs.existsSync(destinationDir)) {
    fs.rmSync(destinationDir, { recursive: true, force: true });
  }

  fs.cpSync(sourceDir, destinationDir, { recursive: true });

  log(`Copied assets to ${path.relative(projectRoot, destinationDir)}`);
}

try {
  ensureAssets();
} catch (error) {
  console.error("[nutrient-sdk] Failed to copy assets:");
  console.error(error);
  process.exitCode = 1;
}

