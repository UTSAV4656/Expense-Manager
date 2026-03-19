import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

const nextCoreWebVitals = require("eslint-config-next/core-web-vitals");
const nextTypeScript = require("eslint-config-next/typescript");

export default [...nextCoreWebVitals, ...nextTypeScript];

