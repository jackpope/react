# Attribute Behavior Fixture

**WIP:** This is an MVP, still needs polish.

## Instructions

Build React from the repository root:

```
yarn build react/index,react-dom/index,react-dom/client,react-dom-server.browser,react-dom-server-legacy.browser,scheduler --type=NODE_DEV --release-channel=experimental
```

Then start the fixture:

```
cd fixtures/attribute-behavior && yarn install && yarn dev
```

`yarn dev` bundles the local build into `public/react-next.js`. The latest
stable React is loaded from esm.sh. To compare against another version, open
`http://localhost:3000/?stable=19.0.0`, or use `?stable=none` to only run the
local build.

## Updating the snapshot

`AttributeTableSnapshot.md` records the results of the local build. To
regenerate it in a headless browser, run:

```
yarn playwright install chromium # once
yarn snapshot
```

This starts the dev server on port 3000, waits for the table to finish and
writes the snapshot. Attributes that resolve URLs include the page's origin, so
keep port 3000 when committing the snapshot. Pass `--url` to use a dev server
that is already running. The "Save latest results to a file" button in the page
produces the same file.

## Interpretation

Each row is an attribute which could be set on some DOM component. Some of
them are invalid or mis-capitalized or mixed up versions of real ones.
Each column is a value which can be passed to that attribute.
Every cell has a box on the left and a box on the right.
The left box shows the property (or attribute) assigned by the latest stable release of React, and the
right box shows the property (or attribute) assigned by the locally built version of React.

A purple outline calls out cases where the assigned property (or attribute)
differs between the stable release and the local build.

---


This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

You can find the guide for how to do things in a CRA [here](https://github.com/facebook/create-react-app/blob/main/packages/cra-template/template/README.md).
