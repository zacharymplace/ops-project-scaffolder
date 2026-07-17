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

Generated projects declare `@zacharyplace/ops-kit` in `package.json`, so their documented scripts work after a normal `npm install`. Templates resolve relative to the scaffolder itself, allowing the CLI to run from another working directory.
