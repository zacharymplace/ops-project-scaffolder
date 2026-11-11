# Ops Project Scaffolder

A small CLI for generating durable project foundations with consistent structure, scripts, documentation, testing, and portfolio-ready defaults.

## Goal

Make new systems projects easier to start without rebuilding the same repo structure every time.

## Generated Project Shape

- README
- package.json
- scripts
- tests
- docs
- operations reports
- portfolio directory
- project structure document

## Usage

```bash
node bin/create-ops-project.mjs my-new-project
```

Preview a scaffold without creating files:

```bash
node bin/create-ops-project.mjs my-new-project --template=governance --preview
```

Preview validates the project target and template, prints the planned destination, and leaves the filesystem unchanged.

Normal scaffold creation is transactional:

- files are generated in a temporary sibling directory;
- required files and the generated package manifest are validated;
- the completed scaffold is promoted into place with a final rename;
- failed generation removes the temporary directory;
- the requested destination remains absent after failure;
- existing destinations are never overwritten.

Generated projects declare `@zacharyplace/ops-kit` in `package.json`, so their documented scripts work after a normal `npm install`. Templates resolve relative to the scaffolder itself, allowing the CLI to run from another working directory.

## Local verification

Use a writable disposable checkout. The smoke test temporarily removes and
restores `templates/base/PROJECT_STRUCTURE.md` and writes generated projects to
the system temporary directory. Place an `ops-kit` checkout beside the
scaffolder, at revision `d54f05f448f51af75910ac1392e7cdf0a83036b4`.
From the scaffolder checkout, run:

```bash
npm_config_offline=true npm_config_audit=false npm_config_fund=false npm test
