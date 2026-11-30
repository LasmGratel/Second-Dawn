#!/usr/bin/env node
// FTB Quests helper. Usage:
//   node ftbq.mjs ids [n]        generate n unique 16-hex uppercase ids (default 1)
//   node ftbq.mjs tolong <HEX>   hex id -> signed-64-bit table_id (with L suffix)
//   node ftbq.mjs tohex <LONG>   signed-64-bit long -> 16-hex uppercase id
import crypto from "crypto";

const [cmd, arg] = process.argv.slice(2);
const id = () => crypto.randomBytes(8).toString("hex").toUpperCase();

switch (cmd) {
  case "ids":
    for (let i = 0; i < (parseInt(arg) || 1); i++) console.log(id());
    break;
  case "tolong":
    console.log(BigInt.asIntN(64, BigInt("0x" + arg.replace(/[^0-9a-fA-F]/g, ""))).toString() + "L");
    break;
  case "tohex":
    console.log(BigInt.asUintN(64, BigInt(arg.replace(/L$/i, ""))).toString(16).toUpperCase().padStart(16, "0"));
    break;
  default:
    console.error("usage: ftbq.mjs ids [n] | tolong <HEX> | tohex <LONG>");
    process.exit(1);
}
