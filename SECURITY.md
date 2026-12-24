# Security policy

Kokonut UI components are copied into other people's projects, so please report security problems privately. Don't open a public issue or pull request for one.

## Report a problem

Email [hi@kokonutui.pro](mailto:hi@kokonutui.pro) with "Security" in the subject. Include:

- the component, URL or file affected
- the steps to reproduce it, or a proof of concept
- what an attacker could do with it

We'll reply by email, keep you updated while we work on a fix, and credit you when it's out if you'd like. Please give us time to ship the fix before you publish details.

## What's covered

- Components, hooks and utilities in this repo
- The registry files served from `kokonutui.com/r/`
- The MCP server at `kokonutui.com/mcp` and the agent plugin in `plugins/`
- The website, kokonutui.com
- The GitHub Actions workflows in this repo

For a problem in a package we depend on, report it to that package first. Tell us too if a Kokonut UI component makes it exploitable.

Kokonut UI Pro isn't in this repo, but you can report problems with it to the same address.

## Supported versions

Only the latest version of each component is supported. Installed components are your own copy and don't update by themselves. To get a fix, add the component again:

```bash
npx shadcn@latest add @kokonutui/<name> --overwrite
```

This replaces your copy, so commit your own changes first. Security fixes are listed in the [changelog](https://kokonutui.com/docs/changelog).
