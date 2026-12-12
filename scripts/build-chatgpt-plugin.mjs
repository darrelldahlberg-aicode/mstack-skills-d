import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseDocument, stringify } from "yaml";

const root = fileURLToPath(new URL("..", import.meta.url));
const buildRoot = join(root, ".plugin-build");
const sourceManifest = JSON.parse(readFileSync(join(root, ".claude-plugin/plugin.json"), "utf8"));
const manifest = JSON.parse(readFileSync(join(root, "packaging/chatgpt/plugin.json"), "utf8"));
const runtime = readFileSync(join(root, "packaging/chatgpt/runtime.md"), "utf8");
const packageRoot = join(buildRoot, manifest.name);
const archive = join(buildRoot, `${manifest.name}-${manifest.version}.zip`);
const sha256 = (content) => createHash("sha256").update(content).digest("hex");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function yamlObject(content, where) {
  const doc = parseDocument(content, { strict: true, uniqueKeys: true });
  assert(doc.errors.length === 0, `${where}: ${doc.errors.map((e) => e.message).join("; ")}`);
  const result = doc.toJS();
  assert(result && typeof result === "object" && !Array.isArray(result), `${where}: expected YAML object`);
  return result;
}

function files(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    assert(!lstatSync(path).isSymbolicLink(), `Symlink not allowed: ${path}`);
    return entry.isDirectory() ? files(path) : [path];
  });
}

assert(manifest.$schema === "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json", "Wrong manifest schema");
assert(/^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(manifest.name) && manifest.name.length <= 64, "Invalid plugin name");
assert(/^\d+\.\d+\.\d+$/.test(manifest.version), "Expected a strict release version");
const allowedRootKeys = new Set(["$schema", "name", "version", "description", "author", "homepage", "repository", "license", "keywords", "extensions"]);
assert(Object.keys(manifest).every((key) => allowedRootKeys.has(key)), "Unsupported portable manifest field");
const ui = manifest.extensions?.["com.openai"]?.interface;
assert(ui && ui.shortDescription.length > 0 && ui.shortDescription.length <= 30, "Invalid listing subtitle length");
assert(ui.category === "Developer Tools" && Array.isArray(ui.capabilities), "Invalid category or capabilities");
assert(Array.isArray(ui.defaultPrompt) && ui.defaultPrompt.length <= 3 && ui.defaultPrompt.every((p) => typeof p === "string" && p.length <= 128), "Invalid default prompts");
assert(sourceManifest.skills.length === 27, "Promoted set changed; review before packaging");

// Rebuild only a verified generated directory, never a source skill directory.
mkdirSync(buildRoot, { recursive: true });
assert(!lstatSync(buildRoot).isSymbolicLink(), "Build root must not be a symlink or junction");
const realRepo = realpathSync(root);
const realBuild = realpathSync(buildRoot);
assert(dirname(realBuild) === realRepo && basename(realBuild) === ".plugin-build", "Build root must resolve directly inside this repository");
for (const output of [archive, join(buildRoot, "validation.json")]) {
  const stat = lstatSync(output, { throwIfNoEntry: false });
  assert(!stat || (stat.isFile() && !stat.isSymbolicLink() && stat.nlink === 1), `Output must be a regular, unlinked file: ${output}`);
  assert(!stat || dirname(realpathSync(output)) === realBuild, `Output resolves outside the build root: ${output}`);
}
if (existsSync(packageRoot)) {
  assert(resolve(packageRoot) === resolve(buildRoot, manifest.name), "Unsafe generated package path");
  assert(dirname(resolve(packageRoot)) === resolve(buildRoot), "Package must be directly under build root");
  assert(!lstatSync(packageRoot).isSymbolicLink(), "Generated package must not be a symlink or junction");
  const realPackage = realpathSync(packageRoot);
  assert(dirname(realPackage) === realBuild && basename(realPackage) === manifest.name, "Generated package resolves outside the verified build root");
  rmSync(packageRoot, { recursive: true });
}
mkdirSync(join(packageRoot, "skills"), { recursive: true });
mkdirSync(join(packageRoot, "references"));
writeFileSync(join(packageRoot, "plugin.json"), `${JSON.stringify(manifest, null, 2)}\n`);
writeFileSync(join(packageRoot, "references/runtime.md"), runtime);
cpSync(join(root, "LICENSE"), join(packageRoot, "LICENSE"));
cpSync(join(root, "packaging/chatgpt/README.md"), join(packageRoot, "README.md"));

const names = new Set();
let invocationChanges = 0;
const skillRecords = [];
for (const declared of sourceManifest.skills) {
  const path = declared.replace(/^\.\//, "");
  assert(/^skills\/(engineering|productivity)\/[a-z0-9-]+$/.test(path), `Unexpected source path: ${path}`);
  const name = path.split("/").at(-1);
  assert(!names.has(name), `Duplicate skill: ${name}`);
  names.add(name);
  const source = join(root, path);
  assert(!lstatSync(source).isSymbolicLink(), `Source skill must not be a symlink or junction: ${path}`);
  assert(realpathSync(source) === resolve(realRepo, path), `Source skill resolves outside its repository path: ${path}`);
  const originalFiles = files(source);
  const target = join(packageRoot, "skills", name);
  cpSync(source, target, { recursive: true });
  const original = readFileSync(join(source, "SKILL.md"), "utf8");
  const match = original.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  assert(match, `${name}: missing frontmatter`);
  const frontmatter = yamlObject(match[1], `${name}/SKILL.md`);
  assert(frontmatter.name === name && typeof frontmatter.description === "string" && frontmatter.description.trim(), `${name}: invalid identity`);
  if (frontmatter["disable-model-invocation"] === true) invocationChanges++;
  delete frontmatter["disable-model-invocation"];
  const preface = "Before applying this workflow, read [mstack runtime guidance](../../references/runtime.md). It governs host capabilities, natural-language selection, and project authorization.\n\n";
  writeFileSync(join(target, "SKILL.md"), `---\n${stringify(frontmatter)}---\n\n${preface}${original.slice(match[0].length)}`);
  const agentPath = join(target, "agents/openai.yaml");
  const agent = yamlObject(readFileSync(agentPath, "utf8"), `${name}/agents/openai.yaml`);
  assert(typeof agent.interface?.display_name === "string" && typeof agent.interface?.short_description === "string", `${name}: missing interface`);
  agent.policy ??= {};
  assert(Object.keys(agent.policy).every((key) => ["allow_implicit_invocation", "products"].includes(key)), `${name}: unsupported policy`);
  agent.policy.allow_implicit_invocation = true;
  writeFileSync(agentPath, stringify(agent));
  skillRecords.push({ name, sourcePath: path, originalFiles: originalFiles.length, sourceSkillSha256: sha256(original), packagedSkillSha256: sha256(readFileSync(join(target, "SKILL.md"))) });
}
assert(invocationChanges === 16, "Command-only set changed; review invocation adaptation");

const provenance = {
  repository: manifest.repository,
  packagingCommit: execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim(),
  skillSourceCommit: execFileSync("git", ["log", "-1", "--format=%H", "--", "skills/engineering", "skills/productivity"], { cwd: root, encoding: "utf8" }).trim(),
  pluginVersion: manifest.version,
  promotedSkillCount: names.size,
  commandOnlyPoliciesAdapted: invocationChanges,
  runtimeGuidanceSha256: sha256(runtime),
  skills: skillRecords,
};
writeFileSync(join(packageRoot, "PROVENANCE.json"), `${JSON.stringify(provenance, null, 2)}\n`);

// Parse the generated components again, independently of the source objects.
for (const name of names) {
  const skill = readFileSync(join(packageRoot, "skills", name, "SKILL.md"), "utf8");
  const match = skill.match(/^---\n([\s\S]*?)\n---\n/);
  const metadata = yamlObject(match?.[1] ?? "", `${name}: packaged frontmatter`);
  assert(metadata.name === name && !metadata["disable-model-invocation"], `${name}: discovery gate remained`);
  assert(Buffer.byteLength(skill) < 1024 * 1024, `${name}: SKILL.md too large`);
  const agent = yamlObject(readFileSync(join(packageRoot, "skills", name, "agents/openai.yaml"), "utf8"), `${name}: packaged agent`);
  assert(agent.policy.allow_implicit_invocation === true, `${name}: natural-language selection disabled`);
  assert(existsSync(resolve(packageRoot, "skills", name, "../../references/runtime.md")), `${name}: broken runtime link`);
}

const expected = files(packageRoot).map((path) => relative(packageRoot, path).replaceAll("\\", "/")).sort();
assert(expected.every((path) => !path.startsWith(".") && !path.includes("/node_modules/") && !/(^|\/)\.env($|\.)/.test(path)), "Unexpected file in package");
const zipScript = String.raw`
import pathlib,sys,zipfile,json
root=pathlib.Path(sys.argv[1]);archive=pathlib.Path(sys.argv[2])
files=sorted(p for p in root.rglob('*') if p.is_file())
with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED) as out:
    for path in files:
        info=zipfile.ZipInfo(path.relative_to(root).as_posix(),date_time=(1980,1,1,0,0,0))
        info.external_attr=0o100644<<16
        info.compress_type=zipfile.ZIP_DEFLATED
        out.writestr(info,path.read_bytes())
with zipfile.ZipFile(archive) as package:
    assert package.testzip() is None
    names=package.namelist()
    assert len(names)==len(set(names))
    assert all(not name.startswith('/') and '..' not in pathlib.PurePosixPath(name).parts for name in names)
    manifest=json.loads(package.read('plugin.json'))
    skills=[name for name in names if len(pathlib.PurePosixPath(name).parts)==3 and name.startswith('skills/') and name.endswith('/SKILL.md')]
    assert len(skills)==27
    assert json.loads(package.read('PROVENANCE.json'))['promotedSkillCount']==27
    print(json.dumps({'archive':str(archive),'archiveFiles':len(names),'portableSkills':len(skills),'bytes':archive.stat().st_size}))
`;
const inspection = JSON.parse(execFileSync("python", ["-B", "-c", zipScript, packageRoot, archive], { encoding: "utf8" }).trim());
assert(inspection.archiveFiles === expected.length, "Archive file inventory mismatch");
const report = { ...inspection, version: manifest.version, sourceFiles: skillRecords.reduce((sum, s) => sum + s.originalFiles, 0), commandOnlyPoliciesAdapted: invocationChanges, archiveSha256: sha256(readFileSync(archive)), inventory: expected };
writeFileSync(join(buildRoot, "validation.json"), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ ...report, inventory: undefined }, null, 2));
