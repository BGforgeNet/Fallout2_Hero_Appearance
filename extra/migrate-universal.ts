// One-time migration of the sets to the universal appearance layout.
// Usage: node extra/migrate-universal.ts <critters.lst the sets build on>
//
// Each set's `_<base><anim>` files become `h<gender><set id><armor code><anim>`, ordinary critters.lst entries the
// appearance script selects; sfall's `_` copy of the critter list is no longer needed. A set whose every base holds
// the same images keeps one base. Each set keeps its `_` standing frames: sfall's selection screen previews them.

import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { argv, exit } from "node:process";
import { createHash } from "node:crypto";

const ROOT = resolve(import.meta.dirname, "..");
const SETS = join(ROOT, "appearance");
const TABLE = join(ROOT, "table");

/** The 4-letter armor part of a vanilla critter base -> its 2-letter code. */
const ARMOR_CODES: Record<string, string> = {
    jmps: "jm",
    prim: "pr",
    warr: "wr",
    maxx: "mx",
    lthr: "lt",
    metl: "mt",
    cmbt: "cb",
    powr: "pw",
    npwr: "np",
    robe: "rb",
};
/** Code of a set that looks the same in every armor. */
const ARMOR_INDEPENDENT = "un";

/** Every critter base the engine gives the player, per gender (armor protos and the two unarmored looks). */
const PLAYER_BASES: Record<string, string[]> = {
    m: ["hmjmps", "hmwarr", "hmmaxx", "hmlthr", "hmmetl", "hmcmbt", "hapowr", "hanpwr", "harobe"],
    f: ["hfjmps", "hfprim", "hfmaxx", "hflthr", "hfmetl", "hfcmbt", "hapowr", "hanpwr", "harobe"],
};
/** Unarmored looks (jumpsuit, tribal), whose standing frames sfall previews. */
const PREVIEW_BASES: Record<string, string[]> = { m: ["hmjmps", "hmwarr"], f: ["hfjmps", "hfprim"] };

const BASE_LENGTH = 6;

interface Set {
    dir: string;
    gender: "m" | "f";
    race: number;
    style: number;
    id: string;
    name: string;
}

function sha1(path: string): string {
    return createHash("sha1").update(readFileSync(path)).digest("hex");
}

/** critters.lst name -> its full line, for the alias and flag columns the new entries inherit. */
function readLst(path: string): Map<string, string> {
    const lines = new Map<string, string>();
    for (const line of readFileSync(path, "latin1").split(/\r?\n/)) {
        const name = line.split(/[ ,;\t]/)[0]?.toLowerCase() ?? "";
        if (name !== "" && !lines.has(name)) {
            lines.set(name, line.trim());
        }
    }
    return lines;
}

function setNames(): Map<string, string> {
    const names = new Map<string, string>();
    for (const line of readFileSync(join(ROOT, "docs", "sets.md"), "utf8").split("\n")) {
        const m = /^- (h[mf]r\d\ds\d\d): (.+)$/.exec(line.trim());
        if (m?.[1] !== undefined && m[2] !== undefined) {
            names.set(m[1], m[2]);
        }
    }
    return names;
}

/** Sets with critter art, in folder order, numbered per gender from 01. */
function listSets(): Set[] {
    const names = setNames();
    const counters: Record<string, number> = { m: 0, f: 0 };
    const sets: Set[] = [];
    for (const dir of readdirSync(SETS).sort()) {
        const m = /^h([mf])r(\d\d)s(\d\d)$/.exec(dir);
        if (m === null || !existsSync(join(SETS, dir, "art", "critters"))) {
            continue;
        }
        const gender = m[1] === "f" ? "f" : "m";
        counters[gender] = (counters[gender] ?? 0) + 1;
        sets.push({
            dir,
            gender,
            race: Number(m[2]),
            style: Number(m[3]),
            id: (counters[gender] ?? 0).toString(36).padStart(2, "0"),
            name: names.get(dir) ?? dir,
        });
    }
    return sets;
}

/** base -> (animation suffix with extension -> file name), for the `_` files of a set. */
function setFiles(dir: string): Map<string, Map<string, string>> {
    const bases = new Map<string, Map<string, string>>();
    for (const file of readdirSync(dir)) {
        const lower = file.toLowerCase();
        if (!lower.startsWith("_")) {
            throw new Error(`${dir}/${file}: not a hero set file`);
        }
        const base = lower.slice(1, 1 + BASE_LENGTH);
        const suffix = lower.slice(1 + BASE_LENGTH);
        const files = bases.get(base) ?? new Map<string, string>();
        files.set(suffix, file);
        bases.set(base, files);
    }
    return bases;
}

/** Whether every base holds the same suffixes with the same bytes. */
function armorIndependent(dir: string, bases: Map<string, Map<string, string>>): boolean {
    const all = [...bases.values()];
    const first = all[0];
    if (first === undefined || all.length < 2) {
        return false;
    }
    return all.every(
        (files) =>
            files.size === first.size &&
            [...first].every(([suffix, file]) => {
                const other = files.get(suffix);
                return other !== undefined && sha1(join(dir, other)) === sha1(join(dir, file));
            }),
    );
}

function main(): void {
    const lstPath = argv[2];
    if (lstPath === undefined) {
        console.error("usage: migrate-universal.ts <critters.lst>");
        exit(2);
    }
    const lst = readLst(lstPath);
    const lstOut: string[] = [];
    const iniOut: string[] = [
        "; Hero rows: the critter base the engine chooses for the player -> the set's base.",
        "; [Hero_<gender>_<race>_<style>], race and style as in the set folder name h<gender>r<race>s<style>.",
    ];
    const dropped: string[] = [];

    for (const set of listSets()) {
        const dir = join(SETS, set.dir, "art", "critters");
        const bases = setFiles(dir);
        const prefix = "h" + set.gender + set.id;
        const independent = armorIndependent(dir, bases);
        const map = new Map<string, string>();

        // A base outside critters.lst is unreachable art.
        for (const base of [...bases.keys()]) {
            if (!lst.has(base)) {
                for (const file of bases.get(base)?.values() ?? []) {
                    rmSync(join(dir, file));
                    dropped.push(`${set.dir}/${file}`);
                }
                bases.delete(base);
            }
        }

        const previews = new Map<string, string>();
        for (const base of PREVIEW_BASES[set.gender] ?? []) {
            const file = bases.get(base)?.get("aa.frm");
            if (file !== undefined) {
                previews.set(file, readFileSync(join(dir, file)).toString("latin1"));
            }
        }

        const kept = independent ? [[...bases.keys()][0] ?? ""] : [...bases.keys()];
        for (const [base, files] of bases) {
            const code = independent ? ARMOR_INDEPENDENT : ARMOR_CODES[base.slice(2)];
            if (code === undefined) {
                throw new Error(`${set.dir}: no armor code for ${base}`);
            }
            const target = prefix + code;
            for (const [suffix, file] of files) {
                if (kept.includes(base)) {
                    renameSync(join(dir, file), join(dir, target + suffix));
                } else {
                    rmSync(join(dir, file));
                }
            }
            if (kept.includes(base)) {
                // An armor-independent set takes the jumpsuit base's alias and flags.
                const source = independent ? (PREVIEW_BASES[set.gender]?.[0] ?? base) : base;
                const columns = (lst.get(source) ?? source).slice(source.length);
                lstOut.push(target + columns);
            }
            map.set(base, target);
        }
        if (independent) {
            const target = prefix + ARMOR_INDEPENDENT;
            for (const base of PLAYER_BASES[set.gender] ?? []) {
                map.set(base, target);
            }
        }
        for (const [file, bytes] of previews) {
            writeFileSync(join(dir, file), Buffer.from(bytes, "latin1"));
        }

        iniOut.push("", `; ${set.name} (${set.dir})`, `[Hero_${set.gender.toUpperCase()}_${set.race}_${set.style}]`);
        for (const [from, to] of map) {
            iniOut.push(`${from}=${to}`);
        }
    }

    mkdirSync(TABLE, { recursive: true });
    writeFileSync(join(TABLE, "critters.lst"), lstOut.join("\r\n") + "\r\n", "latin1");
    writeFileSync(join(TABLE, "appearance.ini"), iniOut.join("\r\n") + "\r\n", "latin1");
    console.log(`${lstOut.length} critters.lst entries; dropped unreachable: ${dropped.join(", ") || "none"}`);
}

main();
